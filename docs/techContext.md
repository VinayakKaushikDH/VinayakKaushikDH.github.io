# Tech Context

## Stack

Plain HTML, CSS, and JavaScript. The reader experience is static and dependency free. The local browser lab uses Canvas 2D and a small Node.js server; Playwright runs browser checks.

## Setup

Prerequisites: a modern browser and any static file server for local development. Preview with `python3 -m http.server 8046 --bind 127.0.0.1 --directory site`. The Pages workflow uploads only `site/` from `main`. The repository itself is public. Keep feedback and captures ignored.

## German trainer

[Echo](shadowing/README.md) shares its browser code, [A1 catalog](shadowing/library.md) and licensed reference audio between Pages and the local server. Pages serves `site/echo/` directly. Keep learner recordings, speech models and candidate clips outside `site/`.

The Pages workflow adds `?rev=<commit>` to relative Echo script, stylesheet and font URLs during packaging. Keep imports and the recorder module in that set so cached assets from an earlier deployment cannot break the mobile grid.

Run `npm --prefix shadowing run dev` from the repository root with Node 22 for local practice. Only this loopback server injects a session token for optional [Word check](shadowing/README.md#word-check). The public app downloads reference audio on demand and keeps microphone audio in the tab.

To check Echo’s permission recovery in Playwright, launch with `channel: "chromium"` and `--use-fake-device-for-media-stream`. Omit `--use-fake-ui-for-media-stream` so you can observe the denial, grant `microphone` for the Pages origin with `context.grantPermissions()`, then tap **Try again**.

## Browser lab

Run these commands from `lab/`:

| Command                           | Purpose                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------ |
| `npm ci`                          | Install the locked dependencies.                                               |
| `npx playwright install chromium` | Install the matching browser if missing.                                       |
| `npm run dev`                     | Open `/story` on the printed localhost URL. Set `PORT` to select another port. |
| `node story-test.js`              | Check layouts, navigation, transitions, color and local ink response.          |
| `npm test`                        | Run all three browser suites.                                                  |

Review screenshots in `lab/captures/check/` and user-saved frames and notes in `lab/captures/feedback/`. Both directories are ignored by version control.

## Key Commands

| Command                   | Purpose                              |
| ------------------------- | ------------------------------------ |
| `npm ci` (in `lab/`)      | Install the locked lab dependencies. |
| `npm run dev` (in `lab/`) | Start the local server.              |
| `npm test` (in `lab/`)    | Run all browser suites.              |

## Environment Variables

`PORT` optionally selects the local server port.

## Code Checks

Pre-commit runs basic file checks, ESLint for JavaScript, and Prettier for Markdown. Install pre-commit separately if you want to run the hooks locally.

## Pre-Commit Hooks

Pre-commit is configured in `.pre-commit-config.yaml`. Install hooks after cloning:

```bash
pip install pre-commit
pre-commit install
```

Run manually against all files:

```bash
pre-commit run --all-files
```

### What runs on every commit

| Hook             | Purpose                                                                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| pre-commit-hooks | Trailing whitespace, EOF, merge conflicts, large files, private key detection, YAML/JSON/TOML validity, AST check, debug statements |
| black            | Python formatter (line length 119)                                                                                                  |
| isort            | Python import sorter (reads `pyproject.toml`)                                                                                       |
| autoflake        | Removes unused imports and variables                                                                                                |
| mypy             | Python static type checker (reads `pyproject.toml`)                                                                                 |
| flake8           | Python linter (max line 120, black-compatible ignores)                                                                              |
| bandit           | Python security scanner (reads `pyproject.toml`)                                                                                    |
| pyupgrade        | Upgrades Python syntax to minimum supported version                                                                                 |
| eslint           | JS/TS linter — runs globally on all `.js/.ts/.jsx/.tsx` files                                                                       |
| prettier         | Markdown formatter                                                                                                                  |

### Customising for this project

- **Python version**: update `--target-version` in the `black` hook and `--py3XX-plus` in `pyupgrade`
- **mypy dependencies**: add project-specific type stubs to `additional_dependencies` under the `mypy` hook
- **Not a Python project**: remove the Python hooks (black, isort, autoflake, mypy, flake8, bandit, pyupgrade)
- **Not a JS/TS project**: remove the eslint hook
- **Proto files**: already excluded at the top-level `exclude` block

## Wortpost

[Wortpost checks and rebuilds](../wortpost/README.md) cover browser navigation and headless Anki imports. Use `127.0.0.1:8055` consistently for local work. Changing host or port changes browser storage. The server loads recording indexes at startup. Restart it after [rebuilding audio](../wortpost/README.md#rebuild-the-local-recording-indexes).

An in-memory personal key selects direct API requests. Otherwise Wortpost uses fresh `gpt-6.2-sol` sessions for drafting and review, then `gpt-6-luna` with one `--image` style reference. Luna returned 1,254 × 1,254 when asked for 816 × 816. Keep the WebP budget check. Read the CLI’s JSON thread ID to find that run’s PNG. A successful image job may return no path in its final message.

## Grammatik aktiv

Keep the Pages package job on Ubuntu 24.04 until the lab upgrades Playwright. Version 1.58.2 cannot install its Chromium headless shell on Ubuntu 26.04.

Run `node lab/reading-test.mjs` for the [Lesebuch](../grammatik/README.md#lesebuch). Without `BOOK_PASSWORD` it uses sample workbooks and the complete guide.

Run `node lab/grammatik-interactions.mjs` for gestures and list navigation. Run `node lab/grammatik-survey.mjs` for counts by control.

Use [the workbook instructions](../grammatik/README.md) to prepare private media and run the browser checks on port 8056. Both editions use the same workbook password. Keep the two archive keys separate from it. IndexedDB stores the unlock key. On startup, delete only the old `a1b1` import from the `books` store. Local storage holds progress separately.
