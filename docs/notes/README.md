# Notes

This is my personal wiki. Free-form, no pruning, no size limit.

## Grammatik

- [Exercise survey](grammatik-exercises.md) counts interaction types across both books.

## Looped

- [Creative direction](creative-direction.md) explains the human experience behind the story and artwork.
- [Reviewing the story](reviewing-the-story.md) gives practical checks for the timing, color, ink and navigation.

## When to write a note

Threshold: would rebuilding this understanding from scratch take more than **5 minutes** of non-obvious investigation?

If yes, and it's not already captured in the memory bank files, write it here.

**Good notes:**

- Non-obvious subsystem behaviour
- Gotchas that burned real time
- Hard-won architectural understanding not derivable from the code in a few minutes

**Bad notes:**

- Small decisions
- Rationale obvious from the code
- Things easily re-derived
- Why a minor naming choice was made

## How to organise

Use subdirectories for subsystems. Prefer extending an existing note over creating a new file. A bloated notes directory is slower to scan and dilutes the signal.

## Example structure

```
docs/notes/
├── README.md               ← this file
├── example-note.md         ← remove when you have real notes
└── <subsystem>/
    └── <topic>.md
```

The `example-note.md` exists to show the format. Remove it once you have real notes — but only after the directory contains enough real content that its absence won't leave an orientation gap.
