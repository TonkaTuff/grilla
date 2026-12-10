<p align="center"><img src="assets/favicon.svg" width="120" alt="grilla logo: a blue gorilla face"></p>

# grilla

An agent skill that interviews you about a plan, a decision or an idea until you and the agent agree on it, then writes the result up as a design doc.

![The grilla browser page: questions in rounds on the left, one question with rated options in the middle, its discussion thread on the right](assets/browser-page.png)

## What it does

The agent asks questions in rounds. Each round holds every question it can ask without guessing at an answer you have not given yet. Every question comes with options, a recommendation and the reason for it, and a level that tells you how much attention it needs:

| Level | Meaning |
|---|---|
| Skim | Low stakes. Accept unless something jumps out. |
| Check | High stakes, clear answer. Read the reason and confirm. |
| Careful | High stakes, close call. Spend your time here. |
| Your call | Taste or preference. The agent only gives its lean. |

The agent looks up facts in your code and docs itself. It only asks you for decisions.

By default each round shows up in the terminal, as question cards in Claude Code or as a numbered list in Codex and other agents. For bigger designs there is a browser mode: a local page with a discussion thread per question, answers in any order, one Send button, rating chips per option, and a live prototype or diagram on request.

grilla is tested with Claude Code, in both modes. In Codex and omp it starts and asks its rounds correctly, but a full run through to the design doc is untested there.

At the end you get `docs/<topic>-design.md`: a summary, the terms you settled on, the locked decisions with the options you turned down and why, routine choices, verified facts, risks, deferred questions and open threads. In a codebase, grilla also keeps `CONTEXT.md` (the project glossary) up to date as terms settle, and offers an ADR (`docs/adr/NNNN-<slug>.md`) for a decision that is hard to reverse, would surprise a later reader and was a real trade-off.

## How it works

```mermaid
flowchart TD
    A["Start: /grilla topic"] --> B["Explore the code and docs"]
    B --> C{"Terminal or browser?"}
    C -->|"default"| D["Map the design tree"]
    C -->|"browser: --ui or 12+ questions"| D
    D --> E["Find the frontier"]
    E --> F["Ask the round"]
    F --> G["You answer"]
    G --> H["Record decisions, update the glossary, offer ADRs"]
    H --> I{"Questions left?"}
    I -->|"yes"| E
    I -->|"no"| J["Confirm you agree"]
    J --> K["Write docs/topic-design.md"]
```

1. **Start.** Run `/grilla <topic>`, say "grill me on <topic>", or use `/grilla --ui <topic>` for the browser. `/grilla resume` picks up a paused browser session.
2. **Explore.** The agent reads your code and docs first, including `CONTEXT.md` (the project glossary) and `docs/adr/` if they exist. Facts it can look up, it looks up, often in a subagent. It never asks you for something it could find itself.
3. **Terminal or browser.** Small and medium topics stay in the terminal. The browser page is for big designs (roughly 12 or more open questions, linked decisions, a session you will pause) or when you want to see a prototype. A terminal grill that grows can move to the browser without asking anything twice.
4. **Map the design tree.** Every decision branches into the decisions that depend on it.
5. **Find the frontier.** The frontier is every decision whose prerequisites are already settled: what can be asked now without guessing at an answer you have not given.
6. **Ask the round.** The whole frontier goes out at once. Each question has options, a recommended answer with the reason, and a level (Skim, Check, Careful, Your call) so you know where to spend your attention.
7. **You answer.** In the terminal you pick from question cards (Claude Code) or reply to a numbered list (other agents); "yes" accepts every recommendation. In the browser you answer in any order, discuss each question in its own thread, and press **Send to Agent** when ready. A reply that answers nothing gets the questions asked again.
8. **Record.** Settled decisions are written down as they happen. In a codebase, new terms go into `CONTEXT.md` straight away, and a decision that is hard to reverse, would surprise a later reader and was a real trade-off gets an offer of an ADR.
9. **Repeat.** Settled answers open up the next decisions, so the frontier is worked out again and the next round is asked. This continues until no questions are left.
10. **Confirm.** Nothing is acted on until you agree the two of you share one understanding. In the browser, that is the **Finish grill** button.
11. **Write the design doc.** `docs/<topic>-design.md` gets a summary, terms, why, locked decisions with the rejected options and why they lost, routine choices, verified facts, risks, deferred questions and open threads. In browser mode the latest visual is exported beside it.

## When to use it

| Situation | Use it? | Mode |
|---|---|---|
| A new feature, product or project plan | Yes | Terminal; the browser if it grows past about 12 open questions |
| Architecture, data model, vendor or hosting; anything hard to undo | Yes | Browser |
| UI or UX design where seeing it helps | Yes | Browser, with Visualize |
| A fuzzy request before writing a spec | Yes | Terminal |
| Stress-testing your own idea | Yes | Terminal |
| A bug with a known fix, a one-line edit | No | Just do it |
| A question with one factual answer | No | Ask it or look it up |

## Install

grilla is a plain folder. The browser page runs on Node with no install step and no dependencies.

With the [skills CLI](https://www.npmjs.com/package/skills):

```sh
npx skills add TonkaTuff/grilla
```

Or by hand:

```sh
git clone https://github.com/TonkaTuff/grilla.git
cp -r grilla ~/.claude/skills/grilla     # Claude Code
cp -r grilla ~/.agents/skills/grilla     # Codex and other agents that read ~/.agents/skills
```

## Use

| You want | Do this |
|---|---|
| A grill in the terminal | `/grilla <topic>`, or say "grill me on <topic>" |
| The browser page | `/grilla --ui <topic>`, or "grill with ui: <topic>" |
| To pick up a paused browser grill | `/grilla resume` |
| To move a terminal grill to the browser | Say "move it to the browser" |
| To finish | Answer until no questions are left, then confirm. In the browser, press **Finish grill**. |

In the browser, pick an option or type in the discussion box, then press **Send to Agent** (Ctrl+Enter). Nothing reaches the agent until you send. **Explore deeper** gives a pros and cons table for one question. **Visualize** draws the design so far. Open the page from the URL the agent prints: it carries the session's access token.

To answer from a second device on your network (a tablet, say), ask the agent to start the page with `--lan` and open the LAN URL it prints on that device. Share that URL only with your own device: the token in it is the only access control.

Sessions are stored under `~/.grilla` (set `GRILL_HOME` to change that).

## Credits

grilla builds on two MIT-licensed projects:

- [grill-with-ui](https://github.com/jasonku09/grill-with-ui) by Jason Ku: the browser page, server, levels, ratings, Visualize and the design doc format.
- [mattpocock/skills](https://github.com/mattpocock/skills) by Matt Pocock: the rounds-of-questions method, and the glossary and ADR rules from `grill-with-docs`.

Their licence notices are in [THIRD-PARTY.md](THIRD-PARTY.md). The page embeds the Schibsted Grotesk and IBM Plex Mono fonts under the SIL Open Font License; see [THIRD-PARTY.md](THIRD-PARTY.md).

## Licence

MIT. See [LICENSE](LICENSE).
