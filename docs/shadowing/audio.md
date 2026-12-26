# Listening with two waveforms

Research reviewed 2026-12-25. The [progress log](progress.md) records browser tests and remaining hardware checks.

**Use the waveforms to find moments worth hearing again.** A gap, a longer phrase ending or a change in pace is easier to locate than to describe. The same word can look quite different across speakers, microphones and recording levels. A similar outline cannot establish that someone heard _Höhle_ instead of _Hölle_.

## Try it in Audacity

1. Import a clean, single-speaker recording. Select one thought group. Drag across the timeline to [loop it](https://manual.audacityteam.org/man/playback.html). Listen once for meaning and once for the strongest beat.
2. Use headphones. Turn on “Hear other tracks while recording” and leave audible input monitoring off. Disable looping, place the cursor just before the phrase, then press **Shift+R** under [Audacity’s default settings](https://manual.audacityteam.org/man/tutorial_multi_track_overdubbing.html). Follow the voice slightly behind. Stop after your own ending.
3. [Select across both tracks](https://manual.audacityteam.org/man/audacity_selection.html), leaving room for your delay. Solo the original, then your take. Zoom into one difference and replay it in context. Mute the last take before recording another.
4. Repeat once without the original playing. This separates speaking from the demands of listening and keeping up.

For the trainer, keep the reference above the current take, with one time scale, one playhead and a linked selection. The learner chose simultaneous playback for Compare and separate solo shortcuts. Capture one reference-length window. Flag sound near the cutoff and keep the original timing available when comparing aligned starts.

## Three different kinds of delay

| What happened                                      | What to show                                                                                                                                                 |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The audio system introduced latency.               | With consent, open the next Shadow capture window later by the measured round trip. Save one unmodified reference-length block. Leave previous takes intact. |
| The speaker followed the model with a natural lag. | In **Shadow**, preserve this delay. Offer **Align starts** to compare rhythm by shifting the whole take once. Preserve internal pauses and drift.            |
| The speaker waited until the model finished.       | In **Listen and repeat**, compare from each first speech onset. Exclude the wait between turns.                                                              |

[Audacity's calibration exercise](https://github.com/audacity/audacity-support/blob/main/troubleshooting/solving-recording-problems/latency-compensation.md) records a known click from an earpiece near the microphone. For a browser experiment, schedule several spaced clicks at comfortable volume through the actual playback route. Measure the recorded minus scheduled times. Subtract their median once and verify against a fresh sequence. For example, 420 ms between matching onsets with 120 ms of device delay leaves about 300 ms of following lag. Never infer device delay from the learner's speech.

Recheck after changing devices, rates or processing. If the clicks disappear, vary widely or [drift over time](https://manual.audacityteam.org/man/faq_recording_troubleshooting.html), withhold absolute lag. Browser [output latency](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/outputLatency) estimates only part of the path. Manual alignment and listening still work.

Echo uses four 24 ms sweeps, each 650 ms apart. A normalized correlation search at 8 kHz locates each return within 550 ms. A second search at the original rate refines the frame offset. Take the median of the first three offsets and reject the measurement if any return is missing or differs by more than 8 ms. Echo cancellation can remove the test signal. A stable measurement estimates one audio route and can change between sessions.

## What a localhost browser can measure

- **Capture.** [Microphone access](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) requires permission. Keep listening available if denied. For headphones, request mono capture with echo cancellation, automatic gain and noise reduction disabled as preferences. Inspect [actual track settings](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/getSettings). Check for playback leakage by staying silent during a trial. If the model is audible in the take, switch to turn-taking. Release the microphone after use.
- **Timing.** A single Web Audio context can [schedule a decoded clip](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/start) while an AudioWorklet collects microphone samples. Start capture early. Record each block’s [first frame](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletGlobalScope/currentFrame) and length. Divide frame differences by the context sample rate to get seconds. Flag gaps. Keep the microphone out of the audible output. Draw each pixel from the minimum and maximum samples in its time span. [MediaRecorder chunk arrivals](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder/dataavailable_event) are too irregular to locate onsets.
- **Slow listening.** An [HTML media element](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/preservesPitch) can preserve pitch. Changing [Web Audio buffer speed](https://www.w3.org/TR/webaudio/#dom-audiobuffersourcenode-playbackrate) alone also changes pitch. Compare at normal speed first. If a practice take uses slower playback, retain the speed and the actual stretched time axis.

## Which feedback deserves a place?

**Pauses.** [Praat](https://praat.org/manual/Sound__To_TextGrid__silences____.html) uses relative intensity and minimum interval durations. Label candidates as quiet stretches and let the listener confirm. A stop closure can look silent. A breath can fill a pause. The [French–German IFCASL corpus](https://www.coli.uni-saarland.de/moebius/documents/trouvain_etal_lrec2016.pdf) documents audible breaths during fluent pauses and distinguishes expected phones from actual realizations.

**Melody.** [Fischer et al. (2026)](https://doi.org/10.1016/j.specom.2026.103391) compared visual representations in three studies. Simplified contours with sparse emphasis marks worked well. An [earlier study of 18 Danish learners of German](https://doi.org/10.1075/ijlcr.3.2.07nie) also favored stylized shapes. These studies concern reading prosodic cues. They do not establish that matching two waveforms improves spontaneous speech.

Try an optional rise or fall over one prominent syllable. For instance, listen for which word answers _Wann kommst du?_ in _Ich komme morgen._ Use [Praat filtered autocorrelation](https://praat.org/manual/pitch_analysis_by_filtered_autocorrelation.html) for intonation. Compare voiced regions in semitones relative to each speaker's median voiced pitch, `12 × log₂(F0 / median F0)`. Leave unvoiced regions blank. Hide unreliable contours with too few voiced samples or suspicious octave jumps. Pitch alone cannot locate stress reliably.

**Words.** [whisper.cpp](https://github.com/ggml-org/whisper.cpp) can run locally after a model download. Its multilingual `small` model is listed at 466 MiB on disk and about 852 MB in memory. Use German transcription on a separate mono 16 kHz PCM16 WAV copy. Keep the original unchanged. Correct the draft by ear. Browser [SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) may send audio to a server by default.

[Wesolek et al. (2025), poster abstract, pp. 123–124](https://home.uni-leipzig.de/pundp2025/pdf/P%26P_2025_book-of-abstracts.pdf#page=124) tested 19 readers. Whisper-large-v3 averaged 11.7% word error on German read by English speakers versus 4.0% for native German speakers. The difference persisted after excluding language mismatches. This small experiment cannot predict our own error rate. A transcript disagreement warrants replay.

**Word boundaries.** The [German Montreal Forced Aligner model](https://mfa-models.readthedocs.io/en/latest/acoustic/German/German%20MFA%20acoustic%20model%20v3_0_0.html) and matching dictionary can locate a checked transcript. The model learned from quiet read speech. Align each recording to what was actually said. Forcing the reference text onto a take that skipped a word can put plausible-looking boundaries on neighboring speech. Use manual marks when uncertain. Never treat a dictionary phone label as evidence of its production.

**Replay.** Pick one passage and one thing to listen for. For example, “Listen from _komme_ through _morgen_. Can you keep them together this time?” [Dong et al. (2026)](https://www.isca-archive.org/interspeech_2026/dong26c_interspeech.pdf) found only modest speaker-level agreement on comprehensibility (Spearman ρ = .321, 31 test speakers) between a speech model and humans despite detecting group progress. They studied Qwen3-Omni and Indonesian learners of English. The results say little about how a German listener would understand a particular take.

## Checks worth running

- Compare synthetic clicks with known offsets, then try real headphones. Check that a constant shift preserves a deliberately inserted pause. Report the residual error after calibration.
- Try silence, clipped speech, microphone bleed, a restart, a missing word and a valid regional variant. Count false corrections and missed events separately against human annotations. Withhold recommendations when recording quality or alignment fails.
- Compare audio alone, stacked waveforms and a simplified melody cue on unfamiliar phrases. Record which view helps locate one difference faster. Check a fresh unprompted sentence later for transfer.
