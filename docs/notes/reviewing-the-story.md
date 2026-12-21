# Reviewing the Looped experience

Use this alongside [creative direction](creative-direction.md), [system patterns](../systemPatterns.md) and [the lab commands](../techContext.md). The story and the experimental studies have separate renderers. Review the change in `/story` itself.

## Decisions and tuning

| Preserve this experience                                                          | Current implementation, open to tuning                                                                                                                           |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The reader controls the pace. The story opens on a drop, including after refresh. | Ten scroll positions form seven movements. The counter shows the movement and the dots show the position.                                                        |
| The drop and the full form are continuous in both directions.                     | The current transition takes 4.2 seconds. Strands leave at staggered times and follow the same progress backward.                                                |
| Several recognizable colors and strengths suggest a whole person.                 | Seven paths carry 58 marks from a fixed drawing score. The number was a creative prompt. No numerology or color legend is needed.                                |
| A reader can track one pattern through the whole experience.                      | Selection starts with a default thread. Choosing another changes the pigment that takes over. The same choice reaches practice.                                  |
| Practice responds immediately but substantial change takes patience.              | Local blooms, fading, accumulated residue and a slower oscillation work together. The prompt can change with effort. Its threshold is never a completion target. |
| The final image holds unresolved movement.                                        | The reader can turn the paths by hand, watch colors exchange, then draw back to a small mark.                                                                    |

## Look at three independent effects

The controls at `/journey?form=threads` are useful for isolating what a reader should feel. Keep the controls themselves in the lab.

- **Weight** tells the eye which pattern has become strong. Strands should differ before the takeover starts.
- **Color spread** shows how one interpretation tints other experiences. Follow the selected color from a crossing along the neighboring path. An instantaneous global tint loses that relationship.
- **Area** is how much room the pattern occupies in awareness. The wash can fill the sphere. The later camera move takes the reader inside it. The two effects should read separately.

## Check the ink at three timescales

Open `/story?practice` for a quick check, then enter it from the undertow. The direct link alone cannot reveal an abrupt palette change or a lost selection.

1. **One touch.** Choose a bend away from a crossing. Look for an immediate soft bloom there, with the far side still carrying weight. Watch the bloom diffuse unevenly. Much of the original pigment should return. The reader needs to know the touch landed before feeling it slip away.
2. **A handful of returns.** Try the same place, then another stretch. The earlier effort should be faintly present when the next one begins. Compare spaced touches with a burst of clicks. Fast tapping should offer little advantage. The frustration comes from the ink returning, never from missed input.
3. **Sustained practice.** Stop touching and wait beyond the last visible bloom. Look for translucent stretches beside darker ones. The thread should continue to ebb and deepen in places. Resting must preserve progress. The reader may leave at any point, including without touching the loop.

Keep the chosen hue and the surrounding colors visible. A pale wash on paper and a darker wash in Night should feel like pigment entering water. Avoid particles shooting from the pointer, electrical fronts, uniform opacity changes, a score, a success flash or a permanently cleared strand.

## Walk through the whole piece

- Start from a fresh page. Reverse direction halfway through the opening, then try the closing in reverse. Watch for a blank frame, a jump in scale, an early text change or a camera that outruns the threads.
- Select a less prominent thread. Follow it through the morning promise, the returning urge, takeover, practice and release. A non-default choice exposes assumptions about which color should dominate.
- Check the undertow both while the text is present and after it changes. The sphere may exceed the viewport here. A flat cut through the selected stroke at the sphere’s own rim is a defect.
- Let the page stand still for a breath. Can the reader notice a feeling changing without being instructed to overcome it? Move a finger or pointer in the last movements. Release it and watch what persists.
- Check both themes on desktop and a short phone screen. Read the actual line breaks. Watch for copy colliding with the sphere, side controls or centered stepper, especially when the practice prompt changes.
- Use scrolling, side arrows, arrow keys, Page Up and Page Down, Home and End. Check Space in practice and P for pause. Under reduced motion, deliberate input must still reveal each state.
- Reload from the fifth movement and from each preview link. The ordinary entry point should always return to the opening drop.

`lab/story-test.js` covers layout, navigation, palette, timing and local ink response. Its screenshots are useful for review. They cannot establish whether the pause feels earned, the motion feels organic or the reader can recognize their own experience in the words.
