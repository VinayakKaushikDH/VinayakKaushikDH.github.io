# System Patterns

## Story navigation

- `site/looper/index.html` maps ten scroll positions to seven movements. Use the zero-based scene index for navigation and the `movement` array for the displayed number.
- Keep manual scroll restoration in the document head. Consume `?practice` and `?ending` once via `history.replaceState` so refreshing returns to the opening drop.

## Rendering and interaction

- `unfolding` drives both directions of the drop transition. Preserve its current progress when reversing, including during rapid navigation.
- Clip the color wash to the sphere and restore the canvas context before drawing thread strokes. Clipping both cuts the thick thread at the rim.
- `practice()` and `soak()` store local blooms and lasting residue by position along the moving thread. Screen coordinates would leave stains behind or transfer them across unrelated strands at crossings.
- `practiceFocus` changes stroke weight and opacity independently of `colorLife`. Keep that separation so the palette survives the transition into practice.
