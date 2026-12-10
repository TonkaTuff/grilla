#!/usr/bin/env node
// Release check for grilla. Run from anywhere: node tools/release-check.mjs [--deny <file>]
// 1. Installs this folder into a fresh temp skills dir and smoke-tests server.mjs:
//    new, patch (one question), serve, an HTTP GET of the page, then stops the server.
// 2. Scans every text file git would publish (tracked, plus untracked files not ignored)
//    for leaks; ignored files such as .journey/ are skipped. Outside a git repo it scans everything: absolute home paths, email addresses, and any
//    extra patterns (one per line, case-insensitive) from --deny <file>. Keep that file
//    outside the repo. base64 data: payloads are skipped (random letters match anything).
// Exits 1 on any failure.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const denyFile = args.includes("--deny") ? args[args.indexOf("--deny") + 1] : null;
const fails = [];

// Files git would publish: tracked plus untracked-but-not-ignored. null outside a git repo.
const ls = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" });
const published = ls.status === 0 ? ls.stdout.split("\0").filter(Boolean).map((f) => path.join(ROOT, f)).filter((f) => fs.existsSync(f)) : null;

// --- 1. clean install smoke ---
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "grilla-release-"));
const skill = path.join(tmp, "skills", "grilla");
const proj = path.join(tmp, "proj");
if (published) for (const f of published) fs.cpSync(f, path.join(skill, path.relative(ROOT, f)));
else fs.cpSync(ROOT, skill, { recursive: true, filter: (p) => !p.split(path.sep).includes(".git") });
fs.mkdirSync(proj);
const env = { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT ?? "", GRILL_HOME: path.join(tmp, ".grilla") };
const node = (argv, input) =>
  spawnSync(process.execPath, [path.join(skill, "server.mjs"), ...argv], { cwd: proj, env, input, encoding: "utf8", timeout: 60_000 });

let server;
try {
  const made = node(["new", "--topic", "release check", "--doc", "docs/release-check-design.md"]);
  const session = JSON.parse(made.stdout.trim().split("\n").pop()).session;
  const question = { agent: { status: "waiting" }, questions: [{ id: "q1", round: 1, title: "Smoke?", level: "skim",
    levelReason: "low stakes", options: [{ k: "A", text: "yes" }, { k: "B", text: "no" }], rec: { option: "A", why: "smoke" } }] };
  const patched = node(["patch", "--session", session], JSON.stringify(question));
  if (!patched.stdout.includes('"ok":true')) fails.push(`patch failed: ${patched.stdout || patched.stderr}`);

  server = spawn(process.execPath, [path.join(skill, "server.mjs"), "serve", "--session", session], { cwd: proj, env });
  const url = await new Promise((resolve, reject) => {
    let buf = "";
    const timer = setTimeout(() => reject(new Error("serve did not print ready within 20 s")), 20_000);
    server.stdout.on("data", (d) => {
      buf += d;
      const line = buf.split("\n").find((l) => l.includes('"ready"'));
      if (line) { clearTimeout(timer); resolve(JSON.parse(line).url); }
    });
    server.on("exit", (code) => { clearTimeout(timer); reject(new Error(`serve exited early (${code})`)); });
  });
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  const body = await res.text();
  if (res.status !== 200) fails.push(`page GET returned ${res.status}`);
  if (!/grilla/i.test(body)) fails.push("page body does not look like grilla");
  console.log(`smoke: patch ok, GET ${res.status}`);
} catch (e) {
  fails.push(`smoke: ${e.message}`);
} finally {
  server?.kill();
  fs.rmSync(tmp, { recursive: true, force: true });
}

// --- 2. leak scan ---
const B64 = /data:[a-z0-9/+.-]+;base64,[A-Za-z0-9+/=]+/gi;
const builtIn = [/[a-z]:\\users\\/i, /\/users\/[a-z]/i, /\/home\/[a-z]/i, /\/c\/users\//i, /[\w.+-]+@[\w-]+\.[\w.]+/];
const extra = denyFile ? fs.readFileSync(denyFile, "utf8").split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];
const allowEmail = (m) => /@(example\.com|users\.noreply\.github\.com)$/i.test(m);
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.name === ".git" ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
for (const file of published ?? walk(ROOT)) {
  const rel = path.relative(ROOT, file);
  if (rel === path.join("tools", "release-check.mjs")) continue; // its own patterns would match
  let text;
  try { text = fs.readFileSync(file, "utf8"); } catch { continue; }
  if (text.includes("\u0000")) continue; // binary
  text = text.replace(B64, "");
  for (const re of builtIn) {
    const m = text.match(re);
    if (m && !allowEmail(m[0])) fails.push(`leak: ${rel}: ${m[0]}`);
  }
  for (const word of extra) if (text.toLowerCase().includes(word.toLowerCase())) fails.push(`leak: ${rel}: deny-list entry #${extra.indexOf(word) + 1}`);
}
console.log(`leak scan: ${published ? `${published.length} files git would publish` : "all files (not a git repo)"}, ${extra.length} deny-list entries plus built-in path and email patterns`);

if (fails.length) { console.log(fails.map((f) => `FAIL ${f}`).join("\n")); process.exit(1); }
console.log("release check: PASS");
