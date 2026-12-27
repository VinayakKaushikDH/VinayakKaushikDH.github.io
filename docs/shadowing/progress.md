# Shadowing progress

Keep the latest entry first. For each working session, record what changed, how it was checked, what is unresolved and the next useful test. Keep learner recordings, personal results and private paths outside this public repository.

## 2026-12-27 · Immediate capture and local progress

Removed the 850 ms practice lead-in. Echo preloads the capture worklet and schedules the model about 25 ms ahead, leaving the longer lead-in for the deliberate device-delay test.

Echo now saves one take per phrase in IndexedDB, including samples, alignment, word results and replay focus. It restores a take when that phrase is selected. Local storage preserves the current phrase, library filters and saved IDs, playback mode and levels, monitor, calibration and view selection. Word check remains opt-in for each tab. Format and duration metadata were inspected; browser refresh and recording checks remain to be run.

## 2026-12-27 · German alphabet library topic

Added **German alphabet** as its own topic with 30 references: A–Z, Ä, Ö, Ü and ß. Each item links to its Wikimedia Commons file page for creator and reuse terms. The local server serves only the listed letter audio paths. Echo sets a letter’s timing from the decoded reference, so capture ends at that clip’s actual length.

Checked all 30 assets with FFprobe. They decode at 44.1 kHz; the set includes Vorbis and one Commons MP3 transcode. Reference durations range from 0.39 to 1.85 seconds. Browser playback and record/compare have not been checked yet. The recordings come from several contributors, so listen across the set for voice and level differences during that check.

## 2026-12-26 · Recording delay and waveform verification

Added **Delay** (**V**) to measure the round trip from speaker to microphone. Accepting a result shifts the capture window for future Shadow takes. The saved length, existing takes and Repeat mode stay unchanged. **Align starts** remains a separate playback option.

In Chromium, the [loopback test](../../shadowing/latency-browser-test.js) fed _Ich wohne hier_ through the capture worklet. With zero delay, a simulated 150 ms delay, and the same delay compensated, all 58,213 samples matched the expected signal. Adding 40 ms after calibration preserved that 40 ms. The waveform envelope differed by at most 0.75 pixel in this run. Unit tests cover noisy, inverted, absent and unstable returns.

The same loopback test passed on GitHub Pages with uploads blocked. It substitutes a signal for the hardware path. Next, measure with the actual earpiece and microphone, repeat the test to check stability, then shadow the same sentence with live monitoring off.

## 2026-12-26 · Mobile upgrade and microphone permission

Reproduced the vertical sentence by loading new markup with the previous stylesheet. The wrapper landed in a 34 px arrow column. The heading now spans the grid directly. Pages adds a release ID to script, stylesheet, worklet and font requests. Tested _Wie alt bist du?_ at 405 × 698 with the old asset URLs serving stale files.

Android now requests the default microphone directly on tap. When Chrome blocks access, Echo shows the relevant settings and a retry button. Full Chromium with a simulated microphone recorded after a denied permission changed to granted. A physical phone is still needed to verify the Android prompt.

## 2026-12-25 · Stable practice view, microphone retries and word selection

Switched to Source Sans 3. The sentence fits above the tracks or beside them in phone landscape. The local timing strip starts with reference durations. Recording, translation and delayed Word check results leave the graphs and controls in place.

Removed 60 ms of lead-in and 70 ms of trailing audio from word replay. Matched takes now have separate highlights and playheads. Checked all six words in _Ich komme mir sehr krank vor._ at four viewport sizes. Both highlights matched playback within 0.1 CSS pixel. Chromium decoded all 3,421 clips within the library checks. The browser test also checks each waveform peak against the source buffer. Recognition boundaries remain estimates.

Recording now starts the permission request on tap, retries device failures with browser defaults and distinguishes permission errors from recorder setup errors. Chromium tests cover permission denial, a failed module load, successful retry and eight screen sizes from 320 × 568 to 1360 × 900. Next, try the Pages build in Chrome on a physical Android phone. The simulated microphone cannot reproduce the device’s permissions or audio routing.

## 2026-12-25 · Sentence and waveform display

Replaced the illustrated stage with a quiet background and a graphite case. The two handheld radio references informed the amber display and orange record key. German text and both waveforms take priority. Compact playback controls sit below the display. Each track has a volume slider. Hold **?** for the same keyboard controls. The app serves Space Grotesk locally with its license.

A phone preview split _Sehenswürdigkeiten_ across lines. Moving the navigation arrows below the sentence freed the full display width on narrow screens. Added a browser check for wrapping and horizontal overflow at 320, 390, 768 and 1,280 pixels. Test with a real microphone and check the contrast of both pitch traces during a longer practice session.

## 2026-12-25 · Paper theater and keyboard controls

Replaced the studio skin with a painted theater, winged lettermark, brass radio controls and a green waveform display. The backdrop and lettering are original generated illustrations. The supplied Victorian scene guided the art direction. Both versions use the same art and controls.

Hold **?** for [shortcuts](README.md#keyboard-practice) on the controls. Releasing it or leaving the tab clears the labels. The help dialog is gone. Monitor and local recognition still ask before enabling. The two dials support dragging and keyboard input. Number keys isolate words. J/K and U/I move the selection boundaries.

Checked the static layout at widths from 320 to 1,350 pixels. Chromium exercised both key release orders, loss of focus, pointer hold, keyboard library navigation, word and interval selection, recording, playback, volume and deletion. Check the mix with headphones and real speech next.

## 2026-12-25 · GitHub Pages

Added [Echo](https://vinayakkaushikdh.github.io/echo/) to the homepage beside Looper. The existing Pages workflow publishes the shared browser client and 3,421 licensed MP3s under `site/echo/`. Each reference loads on demand. The public app keeps microphone audio in the tab. Vosk Word check stays on the loopback server.

Verified all reference digests. The Node suite, both local browser suites and pre-commit hooks passed. [GitHub Pages deployed cd74768b](https://github.com/VinayakKaushikDH/VinayakKaushikDH.github.io/actions/runs/51792090131). Confirmed the live homepage link. Tested the static preview and public HTTPS site in Chromium with a simulated microphone and uploads blocked. Both passed recording cutoff, simultaneous comparison, library navigation, saved filters and mobile layout checks. See [test commands](README.md#run-the-checks). A real microphone and headphone check remains open.

## 2026-12-25 · Simpler local practice

Removed the Codex CLI integration, drill button, preview dialog and coaching endpoint. Echo estimates timing and pitch in the browser. **Hear it** replays the suggested passage. Optional [Word check](README.md#word-check) uses Vosk on the same machine. The [CLI research](codex.md) is historical.

Eight Node tests, both Chromium suites and ESLint passed. Checked mobile review controls with a simulated microphone. The restarted server returned 404 for the removed endpoint and recognized all six words in demo 38 through Vosk. The next listening test remains the 37 starter phrases with real headphones and learner speech.

## 2026-12-25 · A1 library installed

**Changed.** Added [3,421 sentences](library.md) from six Tatoeba speakers, with English translations, source credits and word timings. Selected 37 starters. **L** opens bilingual search. Choose a result to practice the filtered set. **B** saves the phrase locally. The app remembers your place and keeps recordings in memory. The two demo questions still work without downloads.

**Checked.** All 3,421 MP3s passed digest checks and decoded in Chromium with the expected duration, usable signal and final timing in range. Mixed stereo guides down to mono for consistent playback and analysis. Tested a fresh empty cache and a three-file install. Seven Node tests, both browser suites and ESLint passed. Browser checks included a simulated microphone, simultaneous comparison, filtered navigation, saved phrases, reloading and a mobile viewport.

**Open.** Check the starter set through headphones. Listen for clipped sounds when selecting a word, uneven guide levels and unnatural translations. Record the sentence ID with any issue. Vocabulary screening and automatic timing leave room for errors.

## 2026-12-25 · First prototype accepted

The learner approved Echo as a first proof of concept. Preserve the two demo questions and the tested recording and comparison controls. The next priority is a large A1 German sentence library with clear recordings, matching text and usable synchronization. Evaluate Anki decks alongside other sources. Keep a record of where each sentence and recording came from.

## 2026-12-25 · Simultaneous comparison and word practice

**Changed.** Compare now mixes the voices together, including loops and word selections. The guide gets quieter in Shadow. Added independent levels, automatic gain on the take, headphone monitoring, stereo separation and a countdown. The worklet ends at the exact decoded reference frame count. An early cancel preserves the previous take.

**Analysis.** [The audio comparison](../../site/echo/analysis.js) estimates relative pitch, highlights an ending, a timing difference or a quiet stretch and links it to replay. Vosk supplied the reference word boundaries. Optional local Word check matches recognized words in order. The Codex request includes estimated timing and melody and asks for a German drill. See [setup and data flow](README.md#word-check).

**Verified.** Six Node tests and Chromium checks passed. Browser checks used simulated microphone input, intercepted Web Audio scheduling and checked frame counts, joint starts, looped regions, matched words, stereo placement, cancellation and permission handling. Inspected desktop and mobile layouts. The live loopback recognizer recovered all 13 words across both unmodified reference files. The installed Codex CLI used synthetic timing differences to suggest a _dabei_ drill. ESLint passed.

**Still open.** Test the balance, microphone latency and cutoff with actual headphones and learner speech. Reference self-recognition gives no estimate of accuracy on a learner. Check a new speaker’s word boundaries by ear and watch for pitch jumps before drawing conclusions.

## 2026-12-25 · Echo proof of concept

**Built.** The [local trainer](../../shadowing/server.js) serves two CC0 speech clips from [Thorsten-Voice Mini](sample-check.md), IDs 38 and 35. The [practice screen](../../site/echo/app.js) supports listening, recording during or after the model, linked waveform selection, A/B replay, looping and optional start alignment. The CLI gives one timing cue after a preview and confirmation. See [run instructions](README.md).

**Checked.** Node tests covered silence, gaps, input filtering and request checks. Playwright used Chromium with a WAV microphone and a stub coach. It exercised both modes, alignment, selection, looped comparison, consent, deletion, microphone denial and a mobile viewport. Reviewed desktop and mobile screenshots. ESLint passed. A separate call to the installed Codex CLI returned a coaching cue for a public sentence with synthetic timings.

**Limits and next test.** No physical microphone or human speaking trial yet. Try both modes through headphones. Check for reference leakage, missing endings and whether the same section is easier to compare after alignment. The prototype uses an energy threshold. A quiet stretch could be a consonant or a breath. Compare the advice with what you actually hear before adding more analysis.

## 2026-12-25 · Initial research

**Status.** Research complete for the first discussion. No app, dependencies, public page or deployment changes. Start with the [research map](README.md).

- Reviewed the project and the supplied German results screenshot. Compared the [practice tools](practice.md) with the [learning evidence](learning-evidence.md). Consulted Fluent Forever's written guidance and German lesson descriptions. Full video content was unavailable. Some studies were accessible only as abstracts.
- Collected [German exercises and sources](german.md). Verified the formats, levels and quiet margins of [two CC0 speech previews](sample-check.md) with FFmpeg and a separate calculation on decoded samples. The clips still need a listening check.
- Investigated [stacked waveforms](audio.md) and [Codex CLI capabilities](codex.md). Inspected installed CLI flags. No model invocation, microphone recording, device calibration, browser prototype or learner evaluation took place.
- Checked the publishing boundary. The [Pages workflow](../../.github/workflows/pages.yml) publishes only `site/`. The [existing lab](../../lab/README.md) already uses local Node and browser tests. A sibling app outside `site/` could keep its server and dependencies independent. This remains a recommendation.

**Open decisions.** Which German variety and everyday situations matter most? Which sounds or phrases already feel difficult? Is hosted Codex analysis of selected text and timing acceptable, or must inference also stay on the Mac? Does a visible numeric score help more than a replay cue? No learner profile, model provider or grading rule has been chosen.

**Next useful test.** Listen to clips 35 and 38. Try the [Audacity routine](audio.md#try-it-in-audacity) on one of them with headphones. Compare a solo take and a shadowed take. Identify one change by ear, then see whether the linked waveforms make it quicker to find. Save personal results privately. Record only the workflow findings here.
