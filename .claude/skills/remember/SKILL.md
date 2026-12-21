---
name: remember
description: Curate session learnings into the memory bank (docs/). Hands off to a background Sonnet subagent — non-blocking for the main session.
---

# /remember — Memory Bank Curator

Always spawns a background Sonnet subagent to do the curation work. The main session returns immediately.

Works in any project — derives all paths from the current working directory.

- **No arguments**: subagent reads the current session JSONL (most recently modified).
- **`prev`**: subagent reads the **previous** session JSONL (second most recently modified) — use this right after Claude Code compacts your conversation into a new session.

---

## Workflow (main session)

### Step 1 — Resolve project context

```bash
pwd
```

Call the result `PROJECT_DIR`. The last path component is `PROJECT_NAME`.

### Step 2 — Find the target session JSONL

- **No args**: most recently modified file:

  ```bash
  ls -t ~/.claude/projects/$(pwd | tr '/.' '-')/*.jsonl 2>/dev/null | head -1
  ```

- **`prev`**: the session whose last message timestamp is the most recent one _before_ the current session's first message timestamp. Run:

  ```bash
  python3 -c "
  import json, sys
  from pathlib import Path
  project_dir = Path.home() / '.claude/projects' / '$(pwd | tr \"/\" -)'
  sessions = list(project_dir.glob('*.jsonl'))

  def get_bounds(f):
      first = last = None
      try:
          with open(f) as fp:
              for line in fp:
                  try:
                      ts = json.loads(line).get('timestamp')
                      if ts:
                          if first is None: first = ts
                          last = ts
                  except: pass
      except: pass
      return first, last

  current = max(sessions, key=lambda f: f.stat().st_mtime)
  cur_start, _ = get_bounds(current)
  if not cur_start: sys.exit(1)

  best = best_end = None
  for f in sessions:
      if f == current: continue
      _, end = get_bounds(f)
      if end and end < cur_start and (best_end is None or end > best_end):
          best_end, best = end, f

  if best: print(best)
  "
  ```

If the result is empty, report "No session file found." and stop. Call the result `JSONL_PATH`.

### Step 3 — Spawn a background Sonnet subagent

Call `Agent` with:

- `subagent_type: "general-purpose"`
- `model: "sonnet"`
- `run_in_background: true`
- The subagent prompt below, substituting:
  - `{PROJECT_DIR}` — absolute path from Step 1
  - `{PROJECT_NAME}` — last component of the path
  - `{JSONL_PATH}` — the path from Step 2

Return immediately. A notification will arrive when the subagent completes.

---

## Subagent Prompt

```
You are the memory bank curator for {PROJECT_NAME} at {PROJECT_DIR}.

Your task: read the full session transcript, extract only genuinely valuable learnings, and update docs/.

## Step 1 — Extract the full conversation from the session transcript

The session JSONL is at: {JSONL_PATH}

Run this command to extract all user and assistant text turns in order:

python3 -c "
import json, sys
for line in sys.stdin:
    try:
        obj = json.loads(line)
        msg = obj.get('message', {})
        role = msg.get('role', '')
        if role not in ('user', 'assistant'):
            continue
        content = msg.get('content', '')
        text = ''
        if isinstance(content, list):
            for block in content:
                if isinstance(block, dict) and block.get('type') == 'text':
                    text += block['text']
        elif isinstance(content, str):
            text = content
        text = text.strip()
        if text:
            print(f'[{role.upper()}]')
            print(text)
            print()
    except Exception:
        pass
" < {JSONL_PATH} 2>/dev/null

This outputs the full conversation as alternating [USER] / [ASSISTANT] blocks. Tool use payloads are excluded — only text is shown. Read the entire output before drawing conclusions.

## Step 2 — Capture all references

Scan the conversation for every external source surfaced during the session — URLs, documents, referenced threads, quoted passages, linked specs, any external link mentioned. List every one before deciding anything.

This is an academic pursuit: every source used belongs in the references index. The question is never whether to capture — it is which tier the source warrants.

For each source, ask:
- Does this source have more to say than one line can hold?
- Will I need to quote or re-read specific sections of this later?

If yes to either: create a full note at {PROJECT_DIR}/docs/refs/YYYY-MM-DD-<slug>.md and add a pointer to the index.
If no: add a quick reference — one line — directly to {PROJECT_DIR}/docs/refs/INDEX.md.

After adding references, read the full index and answer the gardener questions:
- If a fresh instance of me opened this index right now, what would confuse them?
- Is there a grouping that has quietly become two different things?
- Is there an entry here that no longer earns its place?

Fix any problems before moving on. If you reorganised something or noticed a pattern worth recording, add a dated line to the Gardener Notes section of the index.

## Step 3 — Hunt for high-value signals

Scan the conversation for these specific signal types, in priority order:

**1. User corrections and feedback** (highest value)
Look for user turns that:
- Push back on an approach: "no", "don't", "wrong", "actually", "that's not right"
- Reveal a constraint that wasn't obvious: "this breaks because...", "the reason we do X is..."
- Confirm a non-obvious choice: "yes exactly", "perfect, keep doing that"
These are feedback memories — the user is telling a future agent how to behave differently.

**2. Decisions where an alternative was rejected**
When the session shows "we tried X, it failed because Y, used Z instead" — that's worth capturing. The rejected path is the gotcha.

**3. Non-obvious implementation constraints**
Things that look like they'd work one way but don't. Ordering dependencies. Silent failure modes. Schema conflicts. API quirks discovered during the session.

## Step 4 — Read the current memory bank

Read all docs/*.md files in parallel:
- {PROJECT_DIR}/docs/projectbrief.md
- {PROJECT_DIR}/docs/productContext.md
- {PROJECT_DIR}/docs/systemPatterns.md
- {PROJECT_DIR}/docs/techContext.md

(Read whatever docs/*.md files actually exist at the root level — skip subdirectories.)

Also discover existing notes:

  bash find {PROJECT_DIR}/docs/notes -name '*.md' ! -name 'README.md' 2>/dev/null

For each subsystem touched in the session, check if a note already exists before writing a new one. If an existing note covers the area, extend it rather than creating a new file.

## Step 5 — Apply the curation filter

**Default is: do not edit.** Every edit to the memory bank costs human review time. Only write when you can clearly articulate why a future agent would act *differently* without this specific information.

For each candidate signal, ALL of these must be true:
1. Not already captured anywhere in the memory bank.
2. Project-specific — not generic language/framework advice.
3. A future agent would act differently because of this.
4. Still true next week — no ephemeral details (current error messages, PR numbers, what's currently in progress).
5. Came from this session's work — not a discovery made while reading code to fill gaps. If you noticed something incidental while researching, skip it.

**One home per fact.** Duplication is noise.

Do NOT apply a paragraph-length test as a reason to skip — if something is non-obvious and a future agent needs it, write it concisely. Notes (Step 7) handle deep explanations.

## Step 6 — Update docs/

| What changed | Likely file |
|---|---|
| New architectural pattern, component relationship, gotcha | systemPatterns.md |
| New tool, dev environment gotcha | techContext.md |

Rules:
- Prefer updating existing entries over adding new ones
- Prefer deleting stale content; wrong info is worse than no info
- New entries: 1–2 sentences max; include file paths and function names when they matter
- No boilerplate ("As discovered in this session...", "Note that...")
- For feedback memories (user corrections): add to the "Known Preferences" section in CLAUDE.md

## Step 7 — Consider writing a note

Before writing a note, apply this filter: would a future agent be meaningfully faster because of this specific note?

Good notes: non-obvious subsystem behaviour, gotchas that burned real time, hard-won architectural understanding that isn't derivable from the code in a few minutes.

Bad notes: small decisions, rationale that's obvious from the code, things easily re-derived, why a minor naming choice was made.

**Default is: do not write.** A bloated notes directory is slower to scan and dilutes the signal. If the session involved no genuine discovery — just routine feature work with no surprises — write nothing.

If you do write, prefer extending an existing note over creating a new file. Check existing notes first.

Threshold: would rebuilding this specific understanding take a fresh agent more than 5 minutes of non-obvious investigation? If yes, and the understanding isn't already captured, write the note.

Use subdirectories whenever it makes sense. Maintain your notes like a personal wiki.

## Step 8 — Report

Output a brief summary:
- What you added or updated in docs/
- What notes you wrote
- What references you captured (quick references added to index, full notes created)
- What you skipped in docs/notes and why (be specific — "already in systemPatterns.md §5.3" is useful)
```
