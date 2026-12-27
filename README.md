# From the top of my head

Preview the public site from the repository root with `python3 -m http.server 8046 --bind 127.0.0.1 --directory site`. Open [the homepage](http://127.0.0.1:8046/), [Looper](http://127.0.0.1:8046/looper/), [Echo](http://127.0.0.1:8046/echo/) or [Wortpost](http://127.0.0.1:8046/wortpost/).

GitHub Actions publishes `site/` to [GitHub Pages](https://vinayakkaushikdh.github.io/) when changes to that folder or the deployment workflow reach `main`. There is no build step. Add each experiment in its own folder with an `index.html` and link to it from the homepage. Future posts can live under `site/blog/`.

[Echo](https://vinayakkaushikdh.github.io/echo/) is a German shadowing trainer. Recordings of your voice stay in the browser. See the [practice guide](docs/shadowing/README.md) for local Word check and [credits and reuse](docs/shadowing/library.md#credits-and-reuse) for the noncommercial A1 audio collection.

[Wortpost](wortpost/README.md) turns a selection of illustrated German words into paired speaking and listening cards for Anki.

The [local lab](lab/README.md) serves the same Looper file at `/story` alongside experimental studies and feedback tools.

---

## AI Agent Memory

This project uses a persistent memory bank to keep AI agents (Claude Code) effective across sessions. The memory bank is six markdown files in `docs/`:

| File                     | Contents                                                      |
| ------------------------ | ------------------------------------------------------------- |
| `docs/projectbrief.md`   | What the project does and its core capabilities               |
| `docs/productContext.md` | Why it exists, the problems it solves, stakeholder context    |
| `docs/activeContext.md`  | Current focus, open threads, next steps                       |
| `docs/systemPatterns.md` | Architecture, design patterns, anti-patterns, review guidance |
| `docs/techContext.md`    | Tooling, commands, setup, environment variables               |
| `docs/progress.md`       | Completed work, remaining tasks, known issues                 |

At the start of every session, the agent reads all six files. `docs/notes/` holds a free-form wiki of deeper subsystem notes. `docs/plans/` and `docs/specs/` hold implementation plans and design specs.

### Improving the agent after a session

Run `/remember` at the end of any session where non-obvious things were discovered — a gotcha, a constraint, a pattern that took effort to figure out. It spawns a background subagent that reads the session transcript, extracts genuinely valuable learnings, and updates the relevant memory bank files. The main session returns immediately.

```
/remember        # curate learnings from the current session
/remember prev   # curate from the previous session (use after Claude Code compacts the conversation)
```
