# German shadowing and pronunciation trainer

**Echo** is a local proof of concept. Run it from the repository root with Node 22 and open [127.0.0.1:8048](http://127.0.0.1:8048). Basic practice needs only Node and a browser. Word check and Codex are optional.

```sh
npm --prefix shadowing run dev
```

## Choose a practice set

The [A1 library](library.md) has 3,421 German recordings with English translations and estimated word timings. The recordings are installed in this workspace. On a fresh checkout, run `npm --prefix shadowing run library:install` once before starting Echo. The full collection is for noncommercial practice. Two demo questions work without a download.

Press **L** and choose **First conversations** under topics. Pick a sentence to practice just those 37. The arrows move through the filtered results. Press **B** to save a phrase. To review favorites across topics, open the library, reset the filters and choose **★ Saved**. This browser remembers your place, filters and saved IDs.

## Try the trainer

1. Put on headphones. **R** plays the reference. Click a German word to isolate it. **T** reveals the translation. Use **Esc** to clear the selection.
2. Choose **Shadow** to speak along, or **Repeat** to wait for the reference to finish. Press **Space** and allow microphone access. Watch the countdown. Recording stops at exactly the reference length in both modes. Space during capture cancels the attempt and keeps your previous take.
3. **C** plays both voices together. **Y** plays yours alone. Use the sliders to balance them. **Split L/R** places the guide on the left and you on the right during comparison. In Shadow the guide gets quieter automatically. **Hear myself** optionally feeds the live mic to headphones. Keep the volume low and turn monitoring off if you hear a distracting delay.
4. Drag across the waveforms and press **C**. Use **Loop** to repeat the section. **Align starts** delays the earlier voice for comparison within the same window. The end may move out of view. Switch back for the full recording.
5. Turn on **Melody**. Each bright line shows pitch relative to that voice’s median. A faint line shows the other voice. Listen to the rise on _hören_. Use **Hear it** to replay the suggested focus. A blank stretch means the pitch estimate was unavailable.
6. Delete the latest take with the trash button or refresh to clear all takes. The trainer keeps one take per phrase in memory.

## Word check and Codex

**Word check** is an opt-in for this tab. The browser sends the current take and subsequent takes as mono 16 kHz PCM to the loopback server. A [German Vosk model](https://alphacephei.com/vosk/models) returns a transcript and approximate word boundaries. Echo keeps audio in memory. Toggle the check off to stop future requests.

Click a matched word to hear both versions start together. Cyan bars show reference durations and coral bars show estimated durations in your take. A dash means no confident match. Those buttons use the same timeline section on both tracks. A recognition miss alone says little about pronunciation.

For a fresh checkout, use `sh shadowing/setup-words.sh` from the repository root with `uv`, curl, shasum and unzip installed. This installs Vosk into `shadowing/.venv` and downloads the small German model into `shadowing/.cache`. Both directories are ignored. The model was set up locally during development.

**Codex drill** previews the practice sentence, mode, estimated activity spans, gaps, final pitch changes, cutoff indicator and word lengths. Confirm to request a short exercise with the installed CLI. The app excludes microphone audio and the free transcript from this request. The CLI may use a hosted provider and add its own context.

The tracks use independent vertical scales. Acoustic measurements are approximate. There is no device calibration or phoneme scoring. A late start can cut off the end of the phrase. See [progress and test notes](progress.md).

## Run the checks

From `shadowing/`, run `npm test` for the catalog, measurement and server checks. Run `npm ci`, `npx playwright install chromium` if needed, then `npm run test:browser` and `npm run test:library`. The tests use a simulated microphone. The demo test stubs recognition and coaching. Set `PORT` to change the dev server port.

## A follow-up exercise for new recordings

The two bundled clips are questions. For a future lesson, say _Ich fahre morgen nach Köln_ twice. First correct the day. Then correct the destination. Can someone listening tell which detail changed? A transcript can be perfect both times. This makes [the travel exercise](german.md) a useful test of what the trainer adds.

1. **Listen** to one short recording. Decide which word carries the correction. Reveal the text if needed.
2. **Repeat** after the recording stops. Then **shadow** it through headphones, speaking slightly behind the voice while it continues. Keep these takes separate.
3. **Compare** the reference above the take. Select a phrase across both waveforms. Play both voices together. Keep the real delay visible, with an option to line up the starts.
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
