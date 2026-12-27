# German shadowing and pronunciation trainer

[Open Echo on GitHub Pages](https://vinayakkaushikdh.github.io/echo/) and allow microphone access when you want to record. The public app downloads each reference as needed. Takes and practice settings are saved in this browser on this device. The browser handles waveform, timing and pitch comparisons.

For offline practice or optional Word check, run this from the repository root with Node 22 and open [127.0.0.1:8048](http://127.0.0.1:8048).

```sh
npm --prefix shadowing run dev
```

## Keyboard practice

Hold **?** to see bindings directly on the controls. Release it to hide them. On a touchscreen, hold the **?** button. Tab and Enter also work.

| Action                                              | Keys                                     |
| --------------------------------------------------- | ---------------------------------------- |
| Library, save, translate, change phrase             | L, B, T, ← or →                          |
| Shadow, repeat after listening                      | S, D                                     |
| Listen, record or stop, play your take, compare     | R, Space, Y, C                           |
| Isolate a word or clear the selection               | 1–8, Esc                                 |
| Move the start or end by 50 ms                      | J/K for the start, U/I for the end       |
| Loop, split stereo, show pitch, align starts        | O, X, M, A                               |
| Change voice or guide volume                        | ↑/↓ for voice, Shift + ↑/↓ for guide     |
| Monitor, local Word check, replay feedback, discard | H, W, F, Backspace                       |
| Measure or reset device delay                       | V, then Enter to test or Delete to reset |

In the library, type a search and press Enter to practice the first result. Use ↓ and ↑ to move through results, B to save and Enter to choose. Keys 1–4 focus the filters. Use / to return to search, Page Up and Page Down to turn pages, F2 to pick a random phrase, F4 to reset and Esc to close.

## Choose a practice set

The [A1 library](library.md) has 3,421 German recordings with English translations and estimated word timings. The repository includes all reference clips for noncommercial practice.

Press **L** and choose **First conversations** under topics. Pick a sentence to practice just those 37. The arrows move through the filtered results. Press **B** to save a phrase. To review favorites across topics, open the library, reset the filters and choose **★ Saved**. This browser remembers your place, filters and saved IDs.

For letter names, choose **German alphabet**. It has separate reference clips for A–Z, Ä, Ö, Ü and ß, with each Commons source linked below the practice controls.

## Try the trainer

1. Put on headphones. **R** plays the reference. Click a German word to isolate it. **T** reveals the translation. Use **Esc** to clear the selection.
2. Choose **Shadow** to speak along, or **Repeat** to listen before speaking. Press **Space** to start without a countdown; the reference begins as soon as the microphone is ready. Recording stops at exactly the reference length in both modes. Space during capture cancels the attempt and keeps your previous take.
3. **C** plays both voices together. **Y** plays yours alone. Use the small slider beside each waveform to balance them. **Split L/R** places the guide on the left and you on the right during comparison. In Shadow the guide gets quieter automatically. **Hear myself** optionally feeds the live mic to headphones. Keep the volume low and turn monitoring off if you hear a distracting delay.
4. Drag across the waveforms and press **C**. Use **Loop** to repeat the section. **Align starts** delays the earlier voice for comparison within the same window. The end may move out of view. Switch back for the full recording.
5. Turn on **Melody**. Each bright line shows pitch relative to that voice’s median. A faint line shows the other voice. Listen to the rise on _hören_. Use **Hear it** to replay the suggested focus. A blank stretch means the pitch estimate was unavailable.
6. Delete the latest take with the trash button. Echo saves one take per phrase in local browser storage, along with your saved phrases, library filters, playback settings, calibration and current selection. Refreshing the page keeps your progress.

Select a word to highlight its estimated interval. The reference plays exactly that interval. Your take uses the same window unless Word check found a match. In that case the two highlights and playheads follow their own recordings. Both start playing together. Use **Esc** to clear the selection.

### Check a delay

Turn off **Hear myself** if you hear a delayed copy of your voice. To measure the recording delay, press **V** or choose **Delay**. Keep the same microphone and output. Hold one earpiece near the microphone or use speakers. Choose **Test delay** and stay quiet for four short sounds. The test stays in the tab and leaves the current take intact.

Accept a stable result to compensate future **Shadow** takes. The header shows the measured delay. Record again with **Align starts** off to check the timing. The first sound estimate includes background noise and any natural lag. It cannot measure hardware latency by itself. Retest after changing devices. Open the delay control again to reset it.

### Microphone access on Android

Tap **Record**. If Chrome blocks access without asking, open **Settings → Site settings → Microphone**. Allow `vinayakkaushikdh.github.io` if it appears under blocked sites. In Android, check **Settings → Apps → Chrome → Permissions → Microphone** and the device microphone switch. Return to Echo and tap **Try again**. See [Chrome’s site controls](https://support.google.com/chrome/answer/2693767?co=GENIE.Platform%3DAndroid&hl=en) and [Android app permissions](https://support.google.com/android/answer/9431959?hl=en).

## Word check

**Word check** is available only through the local server. Enable it for the current tab. The browser sends the current take and subsequent takes as mono 16 kHz PCM to the loopback server. A [German Vosk model](https://alphacephei.com/vosk/models) returns a transcript and approximate word boundaries. Echo saves takes and results in local browser storage. Toggle the check off to stop future requests.

The local player shows reference durations in amber before you record. Word check adds ivory bars for your estimated durations. A missing ivory bar means there is no confident match. A recognition miss alone says little about pronunciation.

For a fresh checkout, use `sh shadowing/setup-words.sh` from the repository root with `uv`, curl, shasum and unzip installed. This installs Vosk into `shadowing/.venv` and downloads the small German model into `shadowing/.cache`. Both directories are ignored. The model was set up locally during development.

The tracks use independent vertical scales. Acoustic measurements are approximate. There is no phoneme scoring. A late start can cut off the end of the phrase. See [progress and test notes](progress.md).

## Run the checks

From `shadowing/`, run `npm test` for the catalog, measurement and server checks. Run `npm ci`, `npx playwright install chromium` if needed, then `npm run test:browser` and `npm run test:library`. The tests use a simulated microphone. The demo test stubs recognition. Set `PORT` to change the dev server port.

Run `node latency-browser-test.js` to isolate the waveform check. It feeds scheduled German speech back through the capture worklet, checks the recorded samples and measures the drawn envelope. Set `ECHO_URL` to check a static build.

To check the static app, [preview the site](../../README.md) and run `ECHO_URL=http://127.0.0.1:8046/echo/ npm run test:library` from `shadowing/`. The test blocks requests other than GETs under the supplied URL and checks recording, comparison and library navigation.

## A follow-up exercise for new recordings

The two bundled clips are questions. For a future lesson, say _Ich fahre morgen nach Köln_ twice. First correct the day. Then correct the destination. Can someone listening tell which detail changed? A transcript can be perfect both times. This makes [the travel exercise](german.md) a useful test of what the trainer adds.

1. **Listen** to one short recording. Decide which word carries the correction. Reveal the text if needed.
2. **Repeat** after the recording stops. Then **shadow** it through headphones, speaking slightly behind the voice while it continues. Keep these takes separate.
3. **Compare** the reference above the take. Select a phrase across both waveforms. Play both voices together. Keep the real delay visible, with an option to line up the starts.
4. **Retry one thing.** Replay the ending. Can you make _Köln_ stand out enough to correct someone who heard _Bonn_? Listen to the current take before recording again.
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

The [reference index](../refs/INDEX.md#german-shadowing) collects the sources. The research supports trying shadowing for rhythm and flow. Individual sound corrections and claims about conversation need separate evidence. A useful test of progress is whether a listener understands the next unfamiliar sentence.
