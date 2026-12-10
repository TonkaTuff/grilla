<p align="center"><img src="assets/grilla-logo.jpg" width="220" alt="grilla logo: a roaring gorilla in black ink"></p>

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
flowchart LR
    subgraph P1["1 Explore"]
        A1["Read code and docs"] --> A2["Look up facts"]
    end
    subgraph P2["2 Rounds"]
        B1["Find the frontier"] --> B2["Ask the round"] --> B3["You answer"] --> B4["Record decisions, glossary, ADRs"]
        B4 -->|"next round"| B1
    end
    subgraph P3["3 Confirm"]
        C1["Shared understanding?"]
    end
    subgraph P4["4 Design doc"]
        D1["Write docs/topic-design.md"]
    end
    P1 --> P2 --> P3 --> P4
```

| Phase | Steps |
|---|---|
| 1. Explore | **Read code and docs**: the agent reads your code, `CONTEXT.md` (the glossary) and `docs/adr/`.<br>**Look up facts**: anything it can find, it finds itself, often in a subagent. It only asks you for decisions. |
| 2. Rounds | **Find the frontier**: every decision whose prerequisites are settled, so it can be asked without guessing.<br>**Ask the round**: the whole frontier at once, each question with options, a recommendation and a level (Skim, Check, Careful, Your call).<br>**You answer**: question cards, a numbered list, or the browser page. "yes" accepts every recommendation; a reply that answers nothing gets the questions asked again.<br>**Record**: decisions are written down, new terms go into `CONTEXT.md`, and a hard-to-reverse trade-off gets an ADR offer. Then the next round, until no questions are left. |
| 3. Confirm | **Shared understanding?** You confirm you and the agent agree. Nothing is acted on before this. In the browser, press **Finish grill**. |
| 4. Design doc | **Write the doc**: `docs/<topic>-design.md` with a summary, terms, locked decisions and the options you turned down, routine choices, verified facts, risks, deferred questions and open threads. |

Rounds run in the terminal or on the browser page. That is a mode, not a phase: see [Use](#use).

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
