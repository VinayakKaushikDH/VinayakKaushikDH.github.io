# German shadowing and pronunciation trainer

**Echo** is a local proof of concept. Run it from the repository root with Node 22 and open [127.0.0.1:8048](http://127.0.0.1:8048). The app has no runtime package dependencies.

```sh
npm --prefix shadowing run dev
```

## Try the prototype

1. Put on headphones. Press **R** to hear the reference. **T** reveals the translation. The arrows switch between two [Thorsten-Voice Mini](sample-check.md) questions.
2. Choose **Shadow** to speak along, or **Repeat** to wait for the reference to finish. Press **Space** to start, allow microphone access and press **Space** again to stop. A take ends after 12 seconds or when the tab goes into the background.
3. Press **Y** for your take and **C** for the reference followed by your take. Drag across the waveforms to select a section. **Loop** repeats playback. **Align starts** pads the earlier voice with silence so the estimated starts coincide. Toggle it off to see the original timing.
4. Choose **Ask Codex** to preview a timing comparison. **Send to Codex** invokes the installed, signed-in CLI. The trainer supplies a fixed sentence, the practice mode, both activity spans and both longest internal quiet gaps. The CLI may use a hosted provider and add its own context. Audio stays in the tab.
5. The latest take replaces the previous one for that phrase. Delete it with the trash button or refresh to clear both takes.

The prototype estimates activity from volume. The waveforms scale vertically independently. A large peak on one track need not be louder than a peak on the other. The trainer has no device calibration, transcription or phoneme scoring yet. See [progress and test notes](progress.md).

## Run the checks

From `shadowing/`, run `npm test` for the measurement and server checks. For the browser test, run `npm ci`, `npx playwright install chromium` if needed, then `npm run test:browser`. It uses a simulated microphone and a stub coach. Set `PORT` to change the dev server port.

## A follow-up exercise for new recordings

The two bundled clips are questions. For a future lesson, say _Ich fahre morgen nach Köln_ twice. First correct the day. Then correct the destination. Can someone listening tell which detail changed? A transcript can be perfect both times. This makes [the travel exercise](german.md) a useful test of what the trainer adds.

1. **Listen** to one short recording. Decide which word carries the correction. Reveal the text if needed.
2. **Repeat** after the recording stops. Then **shadow** it through headphones, speaking slightly behind the voice while it continues. Keep these takes separate.
3. **Compare** the reference above the take. Select a phrase across both waveforms. Play the original and the take in turn. Keep the real delay visible, with an option to line up the starts.
4. **Retry one thing.** Ask Codex for one suggestion grounded in that take. A good prompt for the second reading is “Can you make _Köln_ stand out enough to correct someone who heard _Bonn_?” Keep the earlier take for comparison.
5. **Speak without a model.** Change the trip and correct a different detail. Try again on another day. Check what a listener understood and how hard it was to follow.

If one sound keeps getting in the way, step out of the sentence briefly. Check whether you can hear the difference between two recordings, try an articulation cue, then return to the whole phrase.

## Research map

| Question                              | Findings                                                                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| What does shadowing improve?          | [Learning evidence](learning-evidence.md) covers reviews, German experiments, retention and transfer.                          |
| What made the reference tools useful? | [Practice tools](practice.md) examines the supplied screenshot, Speaking Monkey and Fluent Forever.                            |
| What should I practice in German?     | [German exercises](german.md) covers vowel contrasts, consonants, stress, regional variation and recording sources.            |
| Can I try the two tracks today?       | [Audio comparison](audio.md) starts with Audacity instructions and explains browser capture, calibration, pitch and alignment. |
| Is suitable audio available?          | [Two measured examples](sample-check.md) show how quiet margins affect timing.                                                 |
| Can my CLI do the analysis?           | [Codex capabilities](codex.md) separates local acoustic measurements from interpretation and explains provider choices.        |

The [reference index](../refs/INDEX.md#german-shadowing) collects the sources. The research supports trying shadowing for rhythm and flow. Individual sound corrections and claims about conversation need separate evidence. A useful test of progress is whether a listener understands the next unfamiliar sentence.
