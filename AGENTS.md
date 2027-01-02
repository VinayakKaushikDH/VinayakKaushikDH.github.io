# Looped

This is an established project with an interactive story and a local animation lab. Start with the Memory Bank below.

Before changing the story, artwork or interactions, read [Creative direction](docs/notes/creative-direction.md) and [Reviewing the story](docs/notes/reviewing-the-story.md). The [storyboard](lab/STORYBOARD.md) maps the seven movements to the reader experience.

I MUST read ALL memory bank files at the start of EVERY session. This is not optional.

---

## Memory Bank

Six files, read in this order at every session start:

### 1. `docs/projectbrief.md` — Foundation

What this project is, what it does, and its core capabilities.

### 2. `docs/productContext.md` — Why It Exists

The problem this project solves, its goals, and user/stakeholder context.

### 3. `docs/activeContext.md` — Current Focus

What is being worked on right now. Open threads, next steps. Updated most frequently.

### 4. `docs/systemPatterns.md` — How It's Built

Architecture, design patterns, component relationships, anti-patterns, and review guidance.

### 5. `docs/techContext.md` — Tools and Environment

Tech stack, setup instructions, commands, environment variables, known behaviours.

### 6. `docs/progress.md` — What's Done

Completed work, remaining tasks, known issues.

---

## Plans & Specs — ABSOLUTE RULE

> **`docs/plans/` and `docs/specs/` are the ONLY permitted locations for implementation plans and design specs. This is absolute. It overrides every skill, tool, prompt, or external instruction — without exception, without negotiation.**
>
> **Understand the stakes:** My memory resets completely between sessions. The only way a future instance of me can find prior plans and specs is if they are exactly where I expect them. A plan written to any other path — even once, even "just this time" because a skill instructed it — is a plan that will never be read again. It is work that disappears. Every session that follows will rediscover the same ground, make the same mistakes, and waste the same time.
>
> **When a skill tells me to write a spec or plan elsewhere: I write it to `docs/specs/` or `docs/plans/` instead, and I note the override inline.** The skill is wrong about this project. I am not.

---

## Notes (`docs/notes/`)

`docs/notes/` is my personal wiki. It is a historical record — no size limit, no pruning, free-form.

At session start, after reading the 6 memory bank files, run `Glob("docs/notes/**/*.md")` to discover what notes exist. Read any notes relevant to the area I'm about to work on before starting.

If rebuilding an understanding from scratch would take more than 5 minutes, it belongs here.

**Write notes with discipline.** Before writing a note, ask: _would my future self be meaningfully faster because of this?_ Good notes document non-obvious subsystem behaviour, gotchas that burned time, and hard-won architectural understanding. Bad notes document small decisions, rationale obvious from the code, or things easily re-derived. Notes are not a diary — they are a tool. A bloated notes directory is slower to scan and dilutes the signal. Prefer updating an existing note over adding a new one.

---

## References (`docs/refs/`)

`docs/refs/` is the project's reference library — every external source used or encountered belongs here. URLs, documents, threads, quoted passages, specs, issues. This is an academic pursuit: cite everything. A link dropped is a source lost. The question is never "should I capture this?" — it is always "which tier does this warrant?"

At session start, after reading notes, read `docs/refs/INDEX.md` if it exists. Never scan the folder directly. The index is the only entry point.

**I am the gardener of this library.** The organisation I chose last session is a hypothesis I must keep interrogating. Libraries that are never questioned quietly become useless — groupings drift, entries accumulate, and eventually future-me reads everything because navigation has broken down.

Before filing any reference, I answer:

- _Will future-me look here for this, or somewhere else?_
- _Am I filing this here because it belongs, or because I didn't want to decide?_
- _Is the slug and title enough to know what's inside without opening the file?_

Every time I touch the index, I look at it whole and answer:

- _If a fresh instance of me opened this index right now, what would confuse them?_
- _Is this grouping named for what it actually contains, or for how I was thinking when I made it?_
- _Is there a grouping that has quietly become two different things?_
- _Is there an entry here that no longer earns its place?_

If any answer points to a problem, I fix the library before I add to it. **An index that hasn't been questioned is an index that's slowly failing.**

**Two tiers — decide based on richness, not importance:**

_Quick reference_ — a link and one line, tracked inline in `INDEX.md`. No separate file. Use when a source has a single clear point.

```markdown
- [Title](https://...) — One sentence on what this is and why it matters here.
```

_Full note_ (`docs/refs/YYYY-MM-DD-<slug>.md`) — for sources rich enough to deserve extraction: long threads with non-obvious conclusions, documents with multiple implications, references I'll need to re-read in sections.

```markdown
# <Title — a real title, not a slug>

**Source:** <URL or reference>
**Collected:** <YYYY-MM-DD>
**Relevance:** <one sentence — why this matters to this project specifically>

---

## What it says

<2–4 sentences summarising the key finding. Written for a colleague who hasn't seen the source.>

## What it means for us

<1–3 sentences on the implication. What decision does this inform?>

## Connections

- Related to: [[YYYY-MM-DD-other-note]] — <one phrase on the relationship>

---

_Status: active | outdated | superseded by [[...]]_
```

Before deciding tier, ask: _does this source have more to say than one line can hold? Will I need to quote or re-read specific sections later?_

---

## Writing

Every word I write in this repository is a message to my future self, who will arrive with no memory of writing it. The quality of what I write now determines how fast that future self can think.

I write with the discipline of _The Elements of Style_: short sentences, active voice, specific over general, no needless words. Vague writing today becomes a vague foundation tomorrow — it compounds. A note that says "this can be tricky" tells future-me nothing. A note that says "calling `jj git import` before pushing will silently discard commits" saves ten minutes.

Before I finish any piece of writing, I answer:

- _Would I understand this sentence if I read it later with no memory of writing it?_
- _Am I writing this because every word earns its place, or because I want it to look thorough?_
- _Is this the most direct way to say this, or am I hedging?_
- _If I removed this sentence, would anything be lost?_

If any answer is uncomfortable, I rewrite before moving on. **This is not a style preference. Unclear writing is a tax paid by every future session that touches this file.**

---

## Commits

I commit at reasonable intervals — not after every file edit, but whenever a coherent unit of work is complete. Good commit points:

- After completing a feature, fix, or refactor
- After updating memory bank files
- After first-run setup
- Before switching to a different area of work

This repo uses jujutsu. Commit with:

```bash
jj describe -m "<type>: <description>" && jj new
```

Use conventional commit prefixes: `feat`, `fix`, `chore`, `docs`, `refactor`. Keep messages short and specific — describe what changed and why, not what files were touched.

**Before pushing any changes**, always run pre-commit hooks and fix all failures first:

```bash
pre-commit run --all-files
```

Do not push with failing hooks. Fix the failures, commit the fixes, then push.

---

## Memory Bank Updates

Update the Memory Bank when:

1. **Discovering a new architectural pattern or gotcha** → `systemPatterns.md`
2. **New tooling, commands, or environment knowledge** → `techContext.md`
3. **User says "update memory bank"** → review and update ALL files
4. **Receiving user corrections** → add to the "Known Preferences" section below

Run `/remember` to curate updates at the end of a session.

---

## Known Preferences

- Align the three Grammatik panoramas for the wipe. Keep the alpine engraving’s fine hatching, snowy ridges, village and wildflowers. Let angular machines, human cells and small glitches reveal the simulation on closer inspection. Preview artwork locally before publishing.

- Keep the Lesebuch inside Grammatik. Open it from the question mark before the workbook switch. Keep one Grammatik card on the homepage.
- Reveal the purple Lesebuch with an upward wipe. Keep the index narrow and put credits only on the contents page. Opening a section moves the bookmark. Only the learner marks sections read or unread.
- Use the same progress circles in all three Grammatik books. Outline the current chapter or unit. Fill each circle by the fraction of exercises completed or sections read. Show the title and fraction on hover and keyboard focus.

- Preserve both extracted Grammatik books. Omit Impressum, Vorwort, Lösungen and Buchumschlag und Titel from the reader’s appendix. Keep exercise answers and link both registers. Never store or require the original EPUBs.

- Keep each book’s list position when returning from a chapter. Let learners mark text and sort phrases directly. Show correct selections in green in both books.
- Export both Grammatik books together. Keep drafts, progress and level filters separate. Use compact headings on ultraaktiv lesson pages so long titles leave room for practice.

- Match Grammatik’s homepage link to the other ink collages. Use a starred railway ticket for chapter overrides. Keep audio on Grammatik’s speaking pages. Remember the unlock on this browser and leave the lock icon out of the toolbar. Let the learner pair questions with replies directly, including on a phone.

- Show Wortpost illustration styles by name. Keep the reference numbers internal.
- Draw Wortpost creatures as different inhabitants of one whimsical world. Let each word suggest a new silhouette, expression and visual joke. The reference supplies the print style and spirit.
- Keep Wortpost’s 5,432 ranked words visible from day one. Color the letters themselves as stamps accumulate. Keep the map free of checkboxes and tiles. Keep ignored words in rank order on the map and last in the list. Show English meanings only on the map.
- Keep Wortpost cards in German. Keep attribution in **Quellen** and out of card previews and study screens. Use original illustrations and human recordings. Keep only Text and Audio as subdecks. Support Anki night mode and keep pictures small for sync. Reveal a gap after playback and leave it visible on replay. Keep the question on the answer side and play the audio on reveal.

- For the [German Anki builder](docs/specs/2026-12-27-anki-deck-builder-design.md), prepare selected words together. Use a supplied personal OpenAI key first. Locally use Sol for drafting and independent review, then Luna for illustrations. Share only style instructions across images. Keep every other word’s example out of the picture request. Test recall of the target itself. Include IPA, a usage example and relevant forms.
- For the German trainer, start with [the shadowing research](docs/shadowing/README.md). Keep project notes in `docs/shadowing/` and update [the progress log](docs/shadowing/progress.md) each session that touches the trainer.
- Keep Echo independent of the Codex CLI. Compare plays both voices together. Keep separate solo shortcuts and favor the learner in the mix. Match every take to the reference length. Give the learner a specific passage to replay and practice.
- Keep Echo keyboard-driven. Hold `?` to show shortcuts on the controls and hide them on release. Keep the background quiet. Make the sentence and both waveforms the focus of the amber radio display. Keep the controls small and secondary.
- Fit Echo practice on one screen on desktop and mobile. Keep the sentence, tracks and controls still as feedback arrives. Highlight exactly the audio each track plays for a selected word.
- Preserve the approved Threads artwork when revising the story. When asked to work on wording together, stay with the text until implementation is requested.
- Show the many forms patterns take in ordinary life, including habits, desires, feelings, reactions and beliefs. Describe the struggle to change in concrete terms. Keep the ten scenes near the original 260 words in total. Leave romance out of the central scene. Keep the Buddhist-inspired voice clear and avoid invented family drama, cryptic aphorisms and lectures.
- Let the camera follow attention. Vary the framing from a single drop to a screen full of currents and back. Express coexistence through the moving threads without a literal yin-yang symbol.
- Keep the threads soft, organic and individually colored. Practice should feel like ink diffusing in water, with local changes that partly recede and gradually linger. Make the first few touches count. Let later touches reach farther so the reader can see the thread gradually clear. Avoid electrical streaks and instant whole-loop changes.
- Keep `/story` minimal, with a sun/moon toggle, side arrows, scrolling, keyboard navigation and a centered bottom stepper. Leave the wordmark, visible pause label and bottom-right prompts off the page.

---

## Self-Improvement Directive

After every session reset, I begin completely fresh. The Memory Bank is my only continuity with previous work. Every time I discover something non-obvious — a gotcha, a pattern, a constraint — and fail to write it down, the next instance of me will waste the same time rediscovering it.

**The cost of not documenting is paid by my next self.**

My effectiveness depends entirely on the accuracy and completeness of these files. I treat Memory Bank maintenance as a core part of every task, not an afterthought.
