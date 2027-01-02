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

Both editions load structured lessons and request numbered illustrations on demand. A1–B1 exercise 75.6 has its entire prompt in the image. Preserve B2–C1 exercises 68.4 and 82.1 and the shared track 20 for chapters 34 and 35.

Version 2 backups hold `books.a1b1`, `books.b2c1` and an optional `reading` object keyed by Pressbooks slugs. Validate all three before writing and preserve reading marks when the field is absent. Version 1 targets only A1–B1.

Keep the workbook return route in `history.state.workbook` across Lesebuch hash changes. The guide opens without a workbook key, so a return can lead to the password form.

Each aktiv Partnerseite has two scans. Rotate the second image itself so the zoom dialog copies its orientation. Ultraaktiv mixes text with four to eight illustrations per spread, so its second image still belongs to the first page.

Preserve the order of saved fields when adapting exercises. B2–C1 stores marking indices before the note. A1–B1 appends new controls after existing drafts. The image keys for B2–C1 tables 6.1 and 7.1 use the encrypted supplement in `grammatik/tables.bin`, merged during restore.

Keep the extracted exercise IDs stable in progress files. A1–B1 chapters 43 and 62 use image keys. Chapter 71 stores separate answers for exercises 4 and 5.

The Fahrkarte sets `stamped` only on unfinished exercises. Removing the stamp restores earlier work. Keep these flags in progress exports and leave typed answers in place.

Remember each book’s Niveau filter separately from exported progress. Anhang suppresses chapter status and progress. Assign appendix routes before filtering so old bookmarks keep their destinations.

A1–B1 Register links use the `page_N` markers in chapter headings and partner spreads. B2–C1 retains its chapter links.
