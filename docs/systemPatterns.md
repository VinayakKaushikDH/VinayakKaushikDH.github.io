# System Patterns

## Echo recording and playback

In `site/echo/app.js`, start `getUserMedia()` directly from both **Record** and **Try again**, before awaiting audio startup or loading the capture worklet. Report a worklet failure separately so a learner who already granted access knows to retry the recorder.

Keep word selection and playback on the same timeline in `site/echo/app.js`. A matched take has its own bounds. Freeze them for the current playback and apply each track’s alignment delay only when converting between display time and buffer time.

Apply a verified device offset once at the start of Shadow capture. Keep it separate from speech onset alignment so the waveform, playback, word timings and pitch use the same recorded samples.

Keep non-sentence practice items in a separate catalog from `a1.tsv`. Their audio and source metadata may not follow the Tatoeba schema. Add each source clip to the explicit local-server allowlist, and set its exact display and capture duration from the decoded reference before practice starts.

Start practice capture immediately after microphone and worklet setup. Schedule the reference about 25 ms ahead to reach the next audio render quantum; reserve the longer lead-in for the delay probe. Save small preferences in local storage and take samples plus analysis in IndexedDB, keyed by the catalog item ID. Restore takes only when their phrase is selected so a large practice history does not load all audio into memory. Keep local Word check opt-in session-only even though completed results persist with their take.

## Story navigation

- `site/looper/index.html` maps ten scroll positions to seven movements. Use the zero-based scene index for navigation and the `movement` array for the displayed number.
- Keep manual scroll restoration in the document head. Consume `?practice` and `?ending` once via `history.replaceState` so refreshing returns to the opening drop.

## Rendering and interaction

- `unfolding` drives both directions of the drop transition. Preserve its current progress when reversing, including during rapid navigation.
- Clip the color wash to the sphere and restore the canvas context before drawing thread strokes. Clipping both cuts the thick thread at the rim.
- `practice()` and `soak()` store local blooms and lasting residue by position along the moving thread. Screen coordinates would leave stains behind or transfer them across unrelated strands at crossings.
- `practiceFocus` changes stroke weight and opacity independently of `colorLife`. Keep that separation so the palette survives the transition into practice.

## Wortpost

In `site/wortpost/words.js`, array positions identify artwork, saved decisions and exported notes. Append entries and sort a copy for display. Reordering the source would attach existing progress to different words. Keep the two Anki template positions stable as well.
