# Inside a dot

Run `npm ci` in lab, then `npm run dev` and open http://127.0.0.1:4173. Only the local machine can access the server. No build step is required. Refresh after editing lab.js.

Sea of desires opens with a 5.8-second zoom, then repeats a 36-second cycle. The older studies last eight seconds. Scrub or pause to compare designs at the same instant. Trace level highlights a contour wherever it exists. It can split, vanish and return. Save frame & note writes a PNG and JSON with a replay link under captures/feedback. These files stay local and are ignored by version control. Ask Codex to review the saved notes and images when ready. The replay link uses the current code and viewport, so keep the PNG for comparisons across revisions.

Run `npx playwright install chromium` once if needed, then `npm test` to capture desktop and phone layouts in captures/check and verify playback and local feedback. Tests start their own server on a temporary port.

Sea of desires uses marching squares in currents() to follow a rotating scalar field. For the other studies, add equations in geometry() and corresponding names in studies. Each loop has a center, two radii, a rotation in radians and a color band. Overlapping strokes add light. Crossings are visual and do not yet transmit motion between loops.

## Living forms

The default is Being. Use ?mode=4 for Roots, 5 for Water, 6 for Vines, 7 for Cells and 8 for Being. Add &time=12000 to pause at twelve seconds. Switch studies without resetting the clock or use Earlier studies for the original four. The new studies share the 36-second cycle. Density counts paths, including contour levels in Being.

All five render with Canvas 2D. Roots recursively splits paths and rejoins their parents. Water deforms closed curves through local rotations. Vines projects 3D torus knots and approximates occlusion by sorting short segments. Cells cuts a disk into chambers and smooths each perimeter. Being combines Roots and Water with contours sampled through the inverse flow. The motion is procedural, not a physical fluid simulation.

## Reading experience

Open [/journey](http://127.0.0.1:4173/journey) after starting the server. Use the port printed by the server if running on a different port. The default is warm paper. Try ?paper=white or ?paper=mist and add &still=0 to compare a frozen moment. Scroll, use arrow keys or choose a strand. The page respects reduced motion. Run `node journey-test.js` for screenshots and navigation checks.

Use ?form=weave for the earlier network of 72 small loops formed from shared arcs. Selecting one highlights the two larger circles that contain its sides. All junctions move together. Use ?form=flowing for the earlier flowing version of Iris. Eight strands in each outer current periodically pinch into two closed loops, drift apart and rejoin. The inner folds retain their sevenfold rhythm. Use ?form=iris for the original Iris, seven folding currents repeated at three scales. Counter-rotation and a rolling curl at each tip change the pattern as it turns. Use ?form=water to compare with the earlier free-flowing shape. The lab studies are unchanged.

## Four drawing studies

Switch between Ribbons, Graphite, Threads and Orbits in the header without losing your place in the chapter or animation. Use ?form=ribbons, ?form=graphite, ?form=threads or ?form=orbits for direct links. Each study draws original paths with procedural paper grain. Ribbons uses colored patches in place of photographic collage. Graphite shades the joints dynamically where strokes meet. Threads projects curves across a dark globe. Orbits moves red marks along uneven circles.

## Threads

Threads is the default journey study. Choose one of seven paths by clicking it or its swatch. Thickness is stored separately for each path. Color spread and Area follow the selected path. Color travels along neighboring threads from their crossings. Area controls the width and opacity of the surrounding wash. Watch takeover stages all three changes over 14 seconds. Reset restores the initial weights and clears the wash and color spread. Monochrome isolates the effect of thickness and area.

Scroll or use the side arrows, arrow keys, Page Up, Page Down, Home or End. While a slider has focus, its native keyboard controls take precedence.

## Storyboard

Start the lab with `npm run dev` and open `/story` on the printed server. The [seven-movement storyboard](STORYBOARD.md) describes the sequence. Use the moon or sun icon to switch between ink on paper and night mode. Press P to pause or resume motion and Home to return to the opening. Scroll or use the side arrows and keyboard to navigate. Choose a line in the second movement. In the fifth movement tap the heavy thread, or press Space when a button does not have focus. Pausing motion makes each return change the thread in discrete steps. The practice is optional. Move over the sphere during the final two movements to turn it. Use `/story?practice` for the ink interaction and `/story?ending` for the final exchange of colors. Each touch deposits a local wash. Its visible bloom recedes, leaving a faint residue in the moving thread.

Run `node story-test.js` for screenshots and interaction checks. Captures stay under captures/check.
