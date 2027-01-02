# System Patterns

## Echo recording and playback

In `site/echo/app.js`, start `getUserMedia()` directly from both **Record** and **Try again**, before awaiting audio startup or loading the capture worklet. Report a worklet failure separately so a learner who already granted access knows to retry the recorder.

Keep word selection and playback on the same timeline in `site/echo/app.js`. A matched take has its own bounds. Freeze them for the current playback and apply each track’s alignment delay only when converting between display time and buffer time.

Apply a verified device offset once at the start of Shadow capture. Keep it separate from speech onset alignment so the waveform, playback, word timings and pitch use the same recorded samples.

Keep non-sentence practice items in a separate catalog from `a1.tsv`. Their audio and source metadata may not follow the Tatoeba schema. Add each source clip to the explicit local-server allowlist, and set its exact display and capture duration from the decoded reference before practice starts.

## Story navigation

- `site/looper/index.html` maps ten scroll positions to seven movements. Use the zero-based scene index for navigation and the `movement` array for the displayed number.
- Keep manual scroll restoration in the document head. Consume `?practice` and `?ending` once via `history.replaceState` so refreshing returns to the opening drop.

## Rendering and interaction

- `unfolding` drives both directions of the drop transition. Preserve its current progress when reversing, including during rapid navigation.
- Clip the color wash to the sphere and restore the canvas context before drawing thread strokes. Clipping both cuts the thick thread at the rim.
- `practice()` and `soak()` store local blooms and lasting residue by position along the moving thread. Screen coordinates would leave stains behind or transfer them across unrelated strands at crossings.
- `practiceFocus` changes stroke weight and opacity independently of `colorLife`. Keep that separation so the palette survives the transition into practice.

## Wortpost

Freeze the 2026 order in `site/wortpost/frequency.txt`. Starter entries retain their `words.js` IDs, other IDs equal 100000 plus rank and the legacy greeting stays unranked. Key glossary entries by source spelling. Apply spelling repairs only after assigning IDs.

Use the catalog meaning for both generation paths. Freeze one style ID per image job. Compare pending images against the existing image, manual art direction and style preference. Text edits must leave the image job intact.

Treat `wm-` recording IDs as headword pronunciations. Their editable gap sentence is silent. Sentence audio follows its transcript. Preserve the `tv21-` and `tv22-` prefixes because Thorsten releases can reuse IDs.

Keep Anki GUIDs and template positions stable. Advance the model timestamp in `wortpost/template.py` when revising card faces so older imports receive the update. Keep the progress card in the parent deck. Anki can clear its suspension during import. The `WPStatus02` note stores the builder snapshot and references media for unfinished drafts so Anki retains those files on re-export.

## Grammatik aktiv

The B2–C1 extractor groups lettered parts under the numbered exercise. A key may start inside a table or image. Keep 68.4 despite its missing anchor and 82.1 despite its image-only prompt. Track 20 serves both 34 and 35.

Version 2 backups wrap the original progress format in `books.a1b1` and `books.b2c1`. Validate both before writing either. Every version 1 file targets A1–B1, even when imported from ultraaktiv.

Preserve the order of saved fields when adapting exercises. B2–C1 stores marking indices before the note. A1–B1 appends new controls after existing drafts. The image keys for B2–C1 tables 6.1 and 7.1 use the encrypted supplement in `grammatik/tables.bin`, merged during restore.

Keep EPUB exercise IDs stable in progress files. Split answer paragraphs at each link, including links inside a line. Chapters 43 and 62 include image keys and chapter 71 combines two answers under the previous exercise.

The Fahrkarte sets `stamped` only on unfinished exercises. Removing the stamp restores earlier work. Keep these flags in progress exports and leave typed answers in place.

Keep the Grammatik overview's remembered level filter in its own local-storage key, separate from exported exercise progress. The journey rail and chapter/exercise totals follow the selected level; the status filter narrows only the chapter list.
