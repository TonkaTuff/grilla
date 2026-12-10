---
name: grilla
license: MIT
description: Grill the user relentlessly about a plan, decision, or idea until you share one understanding, then write it up as a design doc. Runs as question cards in the terminal, or on a local browser page for big designs (per-question threads, any-order answers, one Send button, a live prototype). Use when the user wants to stress-test their thinking, uses any 'grill' trigger phrase ("grill me", "grilling", "grilla", "grill with ui", "grill me in the browser"), invokes /grilla with a topic, or says "/grilla resume".
---

# grilla

Interview the user relentlessly until you reach a shared understanding. Map the topic as a
**design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are
already settled: the questions you can ask _now_ without guessing at answers you haven't heard
yet. Ask the whole frontier in one round, each question with your recommended answer, then wait
for the answers. Settled decisions push the frontier outward; recompute it and ask the next
round. A question whose answer depends on another question still open in this round belongs to
a later round.

Give every question a **level**, so the user knows where to spend attention:

- **Skim**: low stakes, whatever the answer.
- **Check**: high stakes, clear answer; read the why and confirm.
- **Careful**: high stakes, close call; this is where their time goes.
- **Your call**: pure preference (naming, wording, taste); give your lean anyway.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the
environment (filesystem, tools, docs), dispatch a subagent to find it; never ask the user for
anything you could look up. Don't block on it: only the questions downstream of a running
lookup wait for it. The _decisions_ are the user's: put each to them and wait.

The session is done when the frontier is empty: every branch visited, nothing silently
assumed. Do not act on the result until the user confirms you have reached a shared
understanding.

## Flow

```mermaid
flowchart LR
    A["1 Start"] --> B["2 Explore"] --> C{"3 Terminal or browser"}
    C --> D["4 Map the design tree"] --> E["5 Find the frontier"] --> F["6 Ask the round"] --> G["7 User answers"] --> H["8 Record"] --> I{"9 Questions left?"}
    I -->|"yes"| E
    I -->|"no"| J["10 Confirm"] --> K["11 Design doc"]
```

1. **Start**: `/grilla <topic>`, `/grilla --ui <topic>`, or `/grilla resume`.
2. **Explore**: read the code and docs, `CONTEXT.md` and `docs/adr/` (Project docs). Look facts up, never ask for them.
3. **Terminal or browser**: Choose the mode. Browser mode follows browser.md from here on.
4. **Map the design tree**: every decision and the decisions that hang off it.
5. **Find the frontier**: decisions whose prerequisites are settled.
6. **Ask the round**: the whole frontier, each with options, a recommendation and a level.
7. **User answers**: cards, a numbered list, or the browser page. A non-answer means ask again.
8. **Record**: settled decisions; terms into `CONTEXT.md` as they settle; offer an ADR when all three gates pass.
9. **Questions left?** Yes: back to 5. No: go on.
10. **Confirm**: the user agrees you share one understanding. Act on nothing before this.
11. **Design doc**: write `docs/<topic>-design.md` (Terminal mode Finish, or browser.md Finish).

## Project docs (glossary and ADRs)

Both modes do this when the grill is about a codebase. Skip it for topics with no repo.

- **Read first.** While exploring, look for `CONTEXT.md` at the root (the project's glossary)
  and `docs/adr/`. A `CONTEXT-MAP.md` at the root means several contexts: it says where each
  one's `CONTEXT.md` and `docs/adr/` live.
- **Challenge against the glossary.** When the user uses a term that conflicts with
  `CONTEXT.md`, say so at once: "Your glossary defines 'cancellation' as X, but you seem to
  mean Y. Which is it?"
- **Sharpen fuzzy language.** When a term is vague or overloaded, propose one canonical term
  and ask the user to pick.
- **Test with scenarios.** When relationships between concepts are in play, invent concrete
  edge-case scenarios that force the boundaries to be precise.
- **Cross-check the code.** When the user states how something works, check the code. Surface
  any contradiction as a question.
- **Update `CONTEXT.md` as terms settle**, not in a batch at the end, in the format of
  [CONTEXT-FORMAT.md](CONTEXT-FORMAT.md). It is a glossary only: no implementation details,
  no specs, no scratch notes. Create it lazily, when the first term is resolved.
- **Offer an ADR sparingly**, only when a decision is all three: hard to reverse, surprising
  to a future reader without context, and the result of a real trade-off. Write it to
  `docs/adr/NNNN-<slug>.md` in the format of [ADR-FORMAT.md](ADR-FORMAT.md); create the
  folder lazily. The design doc still records every decision; ADRs are the few that must
  outlive it.

## Choose the mode

- **Terminal mode** (default): small or medium topics, quick decisions, anything a few rounds
  will settle.
- **Browser mode**: the user asks for it ("in the browser", "with ui", "--ui", "/grilla
  resume"), or the tree is large (roughly 12+ open questions, linked decisions, or a session
  the user will pause and come back to), or seeing a prototype matters. When a terminal session
  grows that large, offer to move it. On a yes, follow browser.md's Start, and in the round 1
  patch add every settled decision as an answered question so nothing is asked twice:

  ```json
  { "id": "q1", "round": 1, "status": "answered", "level": "check",
    "levelReason": "high stakes, clear answer", "title": "Where do staged answers live?",
    "options": [ { "k": "A", "text": "Session folder" }, { "k": "B", "text": "localStorage" } ],
    "rec": { "option": "A", "why": "Survives a second browser." },
    "answer": { "kind": "option", "option": "A" }, "durable": true }
  ```

  Set `durable: true` on each migrated decision that passes the three ADR gates (Project docs),
  or it will be missing from the doc's Locked decisions. Leave `ratings` out: they were never
  given, and the doc shows a dash for an unrated axis. Settled terms go in `terms`. Then ask the
  open frontier as new questions in the same patch.

## Terminal mode

**With the `AskUserQuestion` tool** (Claude Code): ask each round through it.

- One call takes 1-4 questions, each with 2-4 options.
- Start each question's text with its level in brackets: `[Careful] Which queue owns retries?`.
- Give each question a `header`: a chip label of 12 characters or fewer naming the decision
  (`Retry owner`).
- Put your recommendation first, with "(Recommended)" at the end of its label. Give every
  option a one-line description of what choosing it means.
- When the options do not exclude each other (which channels, which checks), set
  `multiSelect: true` and recommend a set in the question text.
- Use `preview` only on single-select questions, when options are layouts, code or text the
  user should compare side by side.
- The user can always pick "Other" and type, so never add an "Other" option.
- A frontier of more than 4 questions goes in several calls, back to back, before you react to
  any answer. The round ends when every call is answered; only then recompute the frontier.
- A question with no sensible fixed options (a name, a number, an open "why") goes in plain
  text instead.

**Without it** (Codex, omp, other harnesses), or for open questions, format the round as:

```
❓ **Q1** - **<question title>** `[<level>]`: <question body, multiple choices if any>

➡️ <your recommended answer>

---

❓ **Q2** - ...
```

Word each plain-text question so "yes" accepts your recommendation. A reply that answers none of the open questions ("continue?", "go on", a new topic) is not an answer: ask the open questions again. Only an explicit "yes" (or "accept all") accepts every recommendation. Never move to the next round on assumed answers.

**Finish:** when the frontier is empty and the user confirms, write the design doc to
`docs/<slug-of-topic>-design.md` under the project root (ask only if the project already keeps
designs elsewhere). Use the same sections as browser mode's [Finish](browser.md#finish) step 1, except
the ratings tables: terminal mode has no ratings. A **locked decision** is one that passes the
three ADR gates (Project docs): give each with the rejected options and why each lost. Every
other answered question is a routine choice, one bullet each. Print one line with the doc
path. End.

**Visuals:** when a picture would settle a question faster than words (a layout, a flow, an
architecture), draw it inline in the chat if the harness can render one; otherwise suggest
browser mode.

# Browser mode

Read [browser.md](browser.md) in full before starting or resuming a browser session, and
follow it. Do not read it for terminal mode.
