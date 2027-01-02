# References Index

<!-- Agent-maintained. Read this before reading any reference file. Never scan the folder directly.

Every external source used or encountered in this project belongs here. This is an academic pursuit —
cite everything. A link dropped is a source lost. The question is never "should I capture this?" but
"which tier does this warrant?"

TWO TIERS — decide based on richness, not importance:

  Quick reference: a link and one line tracked here in the index. No separate file. Use this for
  sources that have a single clear point — a doc page, a relevant issue, a spec, a thread with
  one key takeaway.

  Full note: a YYYY-MM-DD-<slug>.md file, linked from here, for sources rich enough to deserve
  extraction — a long thread with non-obvious conclusions, a document with multiple implications,
  a reference I'll need to read in parts over time.

Before deciding tier, ask:
  - Does this source have more to say than one line can hold?
  - Will I need to quote or re-read specific sections of this later?

Before touching this index, answer the gardener questions from AGENTS.md.
The organisation below is mine to change. If a grouping has grown wrong, I fix it here.
-->

## German Anki deck builder

See the [draft requirements](../specs/2026-12-27-anki-deck-builder-design.md) for the daily workflow and example cards.

### Vocabulary selection and recall

- [Shiberu German frequency list](https://shiberu.app/german-frequency-list) — Wortpost uses the first 5,432 headwords from the [2026 TSV](https://shiberu.app/data/frequency/de-frequency-2026.tsv). The [source notes](https://shiberu.app/data/frequency/de-frequency-2026-README.txt) describe the corpus and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) terms.
- [Goethe A1 gaps](2026-12-29-wortpost-a1-gaps.md) — 82 suggested additions plus practice for missing forms, expressions and number patterns.
- [DING German–English 1.9](https://ftp.tu-chemnitz.de/pub/Local/urz/ding/de-en/de-en.txt.gz) — Frank Richter’s 2020 dictionary supports the [Wortpost headword audit](../../wortpost/README.md#vocabulary-audit). Only the overlap counts are used.
- [DAFlex](https://cental.uclouvain.be/cefrlex/daflex/) — German reading frequencies by CEFR level. The [CEFRLex downloads](https://cental.uclouvain.be/cefrlex/download/) omit German.
- [CEFR Companion Volume, vocabulary range](https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4#page=131) — B2 includes topic range and collocations. See also the [A1 vocabulary benchmarks](#a1-sentence-selection).
- [Karpicke and Roediger, 2008](https://pubmed.ncbi.nlm.nih.gov/18276894/) — Repeated retrieval improved delayed recall of foreign vocabulary in their study.
- [Yanagisawa on productive and receptive retrieval](https://www.jstage.jst.go.jp/article/katejournal/30/0/30_11/_article/-char/en) — In a small picture and pseudoword experiment, productive practice helped most on the production test.

### Card pronunciation and recorded examples

- [Human recordings for Wortpost’s 5,432 words](2026-12-29-wortpost-recording-coverage.md) — Measured overlap across Thorsten Voice, Tatoeba and Commons, with separate counts for sentences and word pronunciations.
- [Schlüssel in German Wiktionary](https://de.wiktionary.org/wiki/Schl%C3%BCssel) — Check IPA, inflection and the link to the [word recording by Jeuwre](https://commons.wikimedia.org/wiki/File:De-Schl%C3%BCssel.ogg) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [aufstehen](https://de.wiktionary.org/wiki/aufstehen), [kalt](https://de.wiktionary.org/wiki/kalt), [gestern](https://de.wiktionary.org/wiki/gestern), [auf](https://de.wiktionary.org/wiki/auf) and [guten Abend](https://de.wiktionary.org/wiki/guten_Abend) — German Wiktionary gives the dictionary pronunciations used in the [six card designs](../specs/2026-12-27-german-cards-design.md).
- [German Lingua Libre recordings](https://commons.wikimedia.org/wiki/Category:Lingua_Libre_pronunciation-deu) — Search for other speakers and check each file's credits before reuse.
- [Echo's catalog](../shadowing/library.md#credits-and-reuse) — Start with the local recordings before expanding to [Tatoeba](#speech-recordings-and-usage-rights).

### Wortpost generation

- [OpenAI API key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety) — Keep shared credentials off the client. A personal browser key remains accessible to scripts in its tab.
- [Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs/) and [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) — The Responses endpoint uses the same card fields as the local CLI.
- [Image API](https://developers.openai.com/api/docs/guides/image-generation/) and [Flare](https://developers.openai.com/api/docs/models/gpt-image-2.6-flare) — Flare requires multiples of 16 and at least 655,360 pixels. Use the [edits endpoint](https://developers.openai.com/api/reference/resources/images/methods/edit) with one reference and an 816 × 816 WebP output.
- [Anki card styling](https://docs.ankiweb.net/templates/styling.html) — Scope the dark palette to night mode.
- Two learner screenshots supplied on 29 December 2026 at 16.56 and 16.57 — A rain scene for _weil_ and a key for _einfach_ exposed unrelated visual examples in shared prompts.

### Wortpost artwork

- Five workshop screenshots supplied on 29 December 2026 at 21.25 — _Tag_, _vielleicht_, _Sache_, _gerne_ and _Möglichkeit_ exposed human casts and repeated reference props. Keep the illustrated world consistent while inventing new creatures for each meaning.

- Learner’s 17-style stamp sheet, `Gemini_Generated_Image_476c9b84e85d81f7.jpeg`, supplied on 29 December 2026 — The [style catalog](../../site/wortpost/styles.json) uses the printed IDs. [Individual panels](../../site/wortpost/styles/) omit captions and title cards.

- Four workshop screenshots supplied on 29 December 2026 at 12.35 — _Möglichkeit_, _nutzen_, _sogar_ and _beziehungsweise_ exposed generic prompts, misleading answer targets and sentence-dependent illustrations. Keep the screenshots private.

- [OpenAI image generation tool](https://developers.openai.com/api/docs/guides/tools-image-generation) — Distinguishes the model that calls the tool from the model that renders a picture.
- Three stamp sheets supplied by the learner on 27 December 2026 at 22.00.41, 22.00.53 and 22.01.14 — Cream perforations on green, blue engraved waves and a mixed album of illustrative and typographic stamps inspired the [collection](../../site/wortpost/index.html). The source screenshots were temporary and remain private.

### Anki interoperability

- [Anki deck options](https://docs.ankiweb.net/manual/deck-options#burying) — Sibling burying can separate listening and speaking reviews. Audio settings control autoplay and replay.
- [Importing packaged decks](https://docs.ankiweb.net/manual/importing/packaged-decks) — Note updates depend on modification times, note type compatibility and import options.
- [Anki export formats](https://docs.ankiweb.net/manual/exporting) — A deck package can carry pictures and templates without replacing the collection.
- [Anki media](https://docs.ankiweb.net/manual/media) — Use Anki's media checks to find missing pictures after import.

- [genanki](https://github.com/kerrickstaley/genanki) — Writes the empty two-template deck used by the browser.
- [sql.js](https://github.com/sql-js/sql.js) and [fflate](https://github.com/101arrowz/fflate) — SQLite and ZIP support for client-side Anki downloads. [esbuild](https://esbuild.github.io/) and [Terser](https://terser.org/) package the browser library.
- [Anki Python library](https://pypi.org/project/anki/) — Import validation in a disposable collection.

## German shadowing

Collected 25 December 2026. Start with the [research map](../shadowing/README.md). The learner supplied a Speaking Monkey screenshot of a German attempt. [Practice tools](../shadowing/practice.md) records the relevant interactions without publishing the image or personal scores.

### Sentence practice and scoring

- [Speaking Monkey](https://speakingmonkey.com/) — Read a sentence and explore word feedback.
- [Speaking Monkey scoring](https://speakingmonkey.com/about) — A native reading calibrates the service’s interpretation of Azure results.
- [Speaking Monkey terms](https://speakingmonkey.com/terms) — Practice materials and recordings have reuse restrictions.
- [Azure pronunciation assessment](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment) — Syllable and prosody support depend on locale.
- [Speaking Monkey practice guides](https://speakingmonkey.com/practice) — Language-specific listening and exercise guides.
- [Speaking Monkey roadmap](https://speakingmonkey.com/roadmap) — Distinguishes shipped features from scoring experiments.

### Fluent Forever lessons and techniques

- [Fluent Forever channel](https://www.youtube.com/@FluentForeverApp/videos) — The learner’s starting point for pronunciation advice.
- [German lesson index](https://blog.fluent-forever.com/german-resources/) — Three lessons connect sounds and spelling.
- [German consonants and IPA](https://www.youtube.com/watch?v=mzrLZi6fipA) — First video in the German series.
- [German vowels and IPA](https://www.youtube.com/watch?v=kEHfUKJ_yms) — Second video in the series.
- [German spelling](https://www.youtube.com/watch?v=Pg2NMEONKxk) — Third video connects sounds to writing.
- [German course](https://fluent-forever.com/learn-german/) — Practice hearing contrasts early.
- [Pronunciation cards](https://help.fluent-forever.com/hc/en-us/articles/44813800002075-What-types-of-cards-can-I-create-in-the-app) — Minimal pairs use an audio choice and feedback.
- [German word challenges](https://blog.fluent-forever.com/hard-german-words/) — An informal English-speaker survey suggests possible contrasts.
- [Shadowing advice](https://blog.fluent-forever.com/hitting-the-right-notes-how-and-why-to-learn-an-accent/) — Compare practice with and without a transcript.
- [Back-chaining](https://blog.fluent-forever.com/hard-to-pronounce-words/) — Start with an ending and work back toward the whole word.
- [Trainer overview](https://www.youtube.com/watch?v=CmmYr0l6hbA) — Background on the older Anki trainers.
- [Ear training flashcards](https://blog.fluent-forever.com/ear-training-flashcards/) — Explains the listening and answer format.

### Shadowing and transfer

- [Source note on the 44-study review](2026-12-25-shadowing-review.md) — Why delayed repetition and simultaneous shadowing need separate labels.
- [Whitworth and Rose, 2025](https://doi.org/10.1080/29984475.2025.2546827) — Review of 44 studies finds more support for prosody than individual sounds.
- [Foote and McDonough, 2017](https://doi.org/10.1075/jslp.3.1.02foo) — Eight weeks of dialogue practice with separate imitation and unrehearsed speech ratings.
- [Alfaifi and Rahman, 2026](https://doi.org/10.3389/fnhum.2026.2018778) — Synthetic models improved immediate acoustic imitation of the same items.
- [Uchihara et al., 2025](https://doi.org/10.1017/S0272263125100879) — Meta-analysis of varied listening practice and transfer across voices and contexts.
- [Uchihara et al., 2024](https://doi.org/10.1017/S0142716424000195) — Production gains after listening practice are less certain for unfamiliar items.
- [Saito and Chen, 2026](https://doi.org/10.1017/S0272263125101447) — Spaced listening practice helped learners retain a vowel contrast.

### German pronunciation experiments

- [Sippel et al., 2026](https://doi.org/10.1075/jslp.26036.sip) ([abstract](https://benjamins.com/catalog/jslp.26036.sip)) — Initial accuracy mattered for learning to hear two German vowel contrasts.
- [Stratton on fricatives, 2025](https://doi.org/10.1075/jslp.24020.str) — Explicit German consonant instruction improved acoustic and accent outcomes.
- [Stratton on perception, 2025](https://doi.org/10.1016/j.wocn.2024.101370) ([article](https://www.sciencedirect.com/science/article/pii/S0095447024000767)) — Articulation practice helped learners hear German sound contrasts.
- [Prosody and sound training, 2023](https://www.mdpi.com/2226-471X/8/1/74) — German prosody and consonant training showed uneven transfer across skills.
- [Niebuhr et al., 2017](https://doi.org/10.1075/ijlcr.3.2.07nie) — Simple pitch diagrams helped Danish learners produce German intonation.
- [De Paolis, Lorenzen and Baumann (2026)](https://www.isca-archive.org/speechprosody_2026/paolis26_speechprosody.pdf) — German and Italian speakers differed in how they marked corrections.
- [Sonsaat-Hegelheimer, Levis and Yildirim (2026)](https://benjamins.com/catalog/jslp.25038.son) — Spelling sometimes interfered with German final devoicing.

### German teaching and variation

- [Goethe’s Laute(r) bitte!](https://www.goethe.de/resources/files/pdf354/gi_lauter_bitte-v2.pdf) — Chapter 3 explains vowel length, articulation, stress and teaching cues.
- [Goethe’s online trainer](https://www.goethe.de/de/spr/ueb/ast.html) — The trainer moves from listening to speaking and then to unfamiliar words.
- [Goethe pronunciation tutorials](https://www.goethe.de/prj/dlp/de/unterrichtsmaterial/aussprachetutorials) — The topic list covers rhythm, melody, consonants and vowels.
- [Halle pronunciation dictionary](https://pressemitteilungen.pr.uni-halle.de/index.php?modus=pmanzeige&pm_id=5443) — Halle’s DAD provides phonetic forms and word stress.
- [DAD introduction](https://dad.sprechwiss.uni-halle.de/dokuwiki/lib/exe/fetch.php/about/dad_0_einf%C3%BChrung.pdf) — DAD documents Standard German in Germany.
- [Atlas zur deutschen Alltagssprache](https://www.atlas-alltagssprache.de/runde-1/f14a-c/) — Everyday pronunciation of final -ig varies by region.
- [The Council of Europe](https://www.coe.int/en/web/common-european-framework-reference-languages/phonological-competence) — CEFR separates articulation and prosody and prioritizes intelligibility.

### A1 sentence selection

- [Start Deutsch 1 word list](https://www.goethe.de/pro/relaunch/prf/de/A1_SD1_Wortliste_02.pdf) and [Deutsch Online A1](https://lernen.goethe.de/deutschonline/A1/PDF/EN/A1_deutschonline_course_vocabulary_1-18_alphabetical.pdf) — Vocabulary guides for the [A1 collection](../shadowing/library.md).
- [Goethe A1 Anki deck source](https://github.com/patsytau/anki_german_a1_vocab) and [Anki vocabulary cards](https://ankiweb.net/shared/info/207285542) — Candidate vocabulary resources. The first uses synthesized speech.
- [Book2 German lessons](https://www.goethe-verlag.com/learn-german-online.html) and [terms](https://www.goethe-verlag.com/agb.php) — An alternative organized by situation.
- [Tatoeba German export](https://downloads.tatoeba.org/exports/per_language/deu/) and [English export](https://downloads.tatoeba.org/exports/per_language/eng/) — Sentence authors, translation links, tags and recording metadata for the December 19 snapshot.
- [Tatoeba FAQ](https://en.wiki.tatoeba.org/articles/show/faq) — Download etiquette and credit requirements for [CC BY 2.0 FR text](https://creativecommons.org/licenses/by/2.0/fr/). The selected recordings use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) or [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
- [Python miniaudio](https://pypi.org/project/miniaudio/) — Decoded German MP3s to mono 16 kHz PCM for local recognition.

### German alphabet recordings

- [Wikimedia Commons: German letter pronunciation recordings](https://commons.wikimedia.org/wiki/Category:German_pronunciation_of_single_letters-letter_combinations) — Echo links each recording to its file page for creator and license details.

### Speech recordings and usage rights

- [Thorsten-Voice 2025.12 Mini](https://huggingface.co/datasets/Thorsten-Voice/TV-24kHz-2025.12-Neutral-FT-Mini) — Sixty short CC0 German clips and transcripts offer a small starter corpus.
- [Thorsten-Voice collection](https://www.thorsten-voice.de/en/about/recordings/) — The catalog distinguishes neutral, emotional and Hessian recordings.
- [Thorsten-Voice 2022.10 release](https://zenodo.org/records/7265581) — The larger neutral CC0 set contains over 12,000 German phrases.
- [Tatoeba downloads](https://tatoeba.org/en/downloads) — The audio index gives recording IDs, licenses and attribution URLs.
- [Tatoeba terms §6](https://tatoeba.org/en/terms_of_use) — Text and audio can have different license conditions.
- [IDS Database for Spoken German](https://dgd.ids-mannheim.de/DGD2Web/jsp/Welcome.jsp) — Registered users can investigate conversations and regional varieties.
- [IDS archive access](https://agd.ids-mannheim.de/datenbanken.shtml) — IDS documents the registration process for spoken German data.
- [Preview rows for clips 35–38](https://datasets-server.huggingface.co/rows?dataset=Thorsten-Voice%2FTV-24kHz-2025.12-Neutral-FT-Mini&config=default&split=train&offset=34&length=4) — WAV previews and transcripts for the sample check.
- [FFmpeg filters](https://ffmpeg.org/ffmpeg-filters.html) — Silence thresholds and volume measurements.

### Feedback and assessment

- [Olson and Offerman, 2020](https://doi.org/10.1075/jslp.20005.ols) — Visual training targeted one specific timing property of Spanish consonants.
- [Ngo et al., 2024](https://doi.org/10.1017/S0958344023000113) — Meta-analysis of automatic speech recognition for English pronunciation practice.
- [McCrocklin and Levis, 2025](https://doi.org/10.1017/S0261444825100852) — Recognition provides indirect evidence of intelligibility and limited diagnosis.
- [Fischer et al. (2026), visualizing intonation](https://doi.org/10.1016/j.specom.2026.103391) — Three studies favor stylized contours with sparse emphasis.
- [Wesolek et al. (2025), P&P poster](https://home.uni-leipzig.de/pundp2025/pdf/P%26P_2025_book-of-abstracts.pdf#page=124) — Whisper made more word errors on L2 German in a small read-speech sample.
- [Dong et al. (2026), speech model ratings](https://www.isca-archive.org/interspeech_2026/dong26c_interspeech.pdf) — Human agreement differed between sentence and speaker averages in L2 English.

### Audacity

- [Audacity playback](https://manual.audacityteam.org/man/playback.html) — Loop selections and isolate individual tracks.
- [Audacity overdubbing](https://manual.audacityteam.org/man/tutorial_multi_track_overdubbing.html) — Record on a fresh track while hearing the original.
- [Selecting Audacity audio](https://manual.audacityteam.org/man/audacity_selection.html) — Audition the same interval across multiple tracks.
- [Audacity latency compensation](https://github.com/audacity/audacity-support/blob/main/troubleshooting/solving-recording-problems/latency-compensation.md) — Measure and verify round-trip delay with recorded clicks.
- [Audacity’s calibration exercise](https://support.audacityteam.org/troubleshooting/solving-recording-problems/latency-compensation) — The user guide describes an acoustic loopback with an earpiece near the microphone.
- [Audacity recording troubleshooting](https://manual.audacityteam.org/man/faq_recording_troubleshooting.html) — Distinguish a fixed offset from progressive drift.

### Hosting and interface assets

- [Source Sans 3](https://fontsource.org/fonts/source-sans-3) — Echo bundles the Latin variable font with Adobe’s [SIL Open Font License](https://github.com/google/fonts/blob/main/ofl/sourcesans3/OFL.txt).
- [Space Grotesk](https://fontsource.org/fonts/space-grotesk) — The first radio design used the variable Latin font under the [SIL Open Font License](https://github.com/google/fonts/blob/main/ofl/spacegrotesk/OFL.txt).
- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) — Check published size and bandwidth before expanding the reference audio library.

### Browser capture and playback

- [Chrome microphone access](https://support.google.com/chrome/answer/2693767?co=GENIE.Platform%3DAndroid&hl=en) — Check the Pages origin in Chrome’s blocked sites.
- [Android app permissions](https://support.google.com/android/answer/9431959?hl=en) — Chrome needs microphone access at the app and device levels.

- [MDN AudioContext.outputLatency](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/outputLatency) — The browser estimates output delay alone.
- [MDN getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) — Localhost supports microphone capture with permission.
- [MDN MediaStreamTrack.getSettings](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/getSettings) — Check active capture settings after requesting constraints.
- [MDN AudioBufferSourceNode.start](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/start) — Schedule reference playback in context time.
- [MDN AudioWorklet currentFrame](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletGlobalScope/currentFrame) — Locate captured blocks in the audio render timeline.
- [MDN AudioWorkletProcessor.process](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletProcessor/process) — Read the actual render block length when clipping to the capture window.
- [MDN MediaRecorder dataavailable](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder/dataavailable_event) — Chunk intervals can vary and mislead timing estimates.
- [MDN HTMLMediaElement.preservesPitch](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/preservesPitch) — Slow listening can retain pitch.
- [Web Audio buffer playback](https://www.w3.org/TR/webaudio/#dom-audiobuffersourcenode-playbackrate) — Buffer playback rate affects pitch and duration.
- [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) — Some implementations transmit speech for recognition by default.

### Local speech analysis

- [Vosk models](https://alphacephei.com/vosk/models) — The 45 MB German model [vosk-model-small-de-0.15](https://alphacephei.com/vosk/models/vosk-model-small-de-0.15.zip) powers Echo’s optional offline word timings.

- [Praat silence detection](https://praat.org/manual/Sound__To_TextGrid__silences____.html) — Intensity and minimum interval settings affect pause labels.
- [Trouvain et al. (2016), IFCASL](https://www.coli.uni-saarland.de/moebius/documents/trouvain_etal_lrec2016.pdf) — German and French learner speech exposes alignment errors and audible pauses.
- [Praat filtered autocorrelation](https://praat.org/manual/pitch_analysis_by_filtered_autocorrelation.html) — Pitch tracking depends on voicing decisions, range and octave costs.
- [whisper.cpp](https://github.com/ggml-org/whisper.cpp) — Run multilingual transcription locally and check model resource needs.
- [German MFA acoustic model v3](https://mfa-models.readthedocs.io/en/latest/acoustic/German/German%20MFA%20acoustic%20model%20v3_0_0.html) — Align checked transcripts with the matching dictionary and inspect mismatches.

### German assessment candidates

- [German Phoneme Validator](https://github.com/SergejKurtasch/german-phoneme-validator) — Candidate pairs and caller-supplied timestamps.
- [German phoneme models](https://huggingface.co/SergejKurt/german-phoneme-models) — The model repository did not document validation results.
- [Marburg Pronunciation Matters](https://www.uni-marburg.de/de/fb09/igs/arbeitsgruppen/dafz/forschung/forschungsprojekte/pronunciation-matters) — German learner corpus project to follow for evaluation.

## Codex and the local servers

- [Codex CLI reference](https://developers.openai.com/codex/cli/reference) — Attach a reference via `--image`. Neither the CLI nor its [configuration reference](https://developers.openai.com/codex/config-reference/) specifies a render-size control.
- [The Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) — Model requests include instructions and tool context.
- [Non-interactive Codex](https://developers.openai.com/codex/noninteractive) — Standard input, JSON Schema and ephemeral runs.
- [Codex approvals and sandboxing](https://developers.openai.com/codex/agent-approvals-security) — Read and network scope depend on policy.
- [OWASP request forgery prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) — Origin validation and per-session tokens.
- [Node child processes](https://nodejs.org/api/child_process.html) — Run a fixed executable without shell interpolation.
- [Codex authentication](https://developers.openai.com/codex/auth) — The CLI manages credentials.

## Grammatik

### Reading reference

- [A Foundation Course in Reading German](2027-01-02-reading-german.md) — The Wisconsin edition supplies the Lesebuch text, chapter links and unit order.

### Workbooks and recordings

- Friederike Jin and Ute Voß, _Grammatik aktiv A1–B1_, Cornelsen, 2020. The learner supplied the EPUB on 30 December 2026. Its contents, 80 chapter files, speaking appendix and answer links drive the [workbook](../../grammatik/README.md).
- [A1–B1 recordings](https://github.com/SpringNuance/Deutsch-Goethe-Zertifikat-Materials/tree/main/Grammatik%20Aktiv/A1-B1%20Grammatik%20Aktiv) — The learner supplied the original three directories. Pages restores our [encrypted archive](https://github.com/VinayakKaushikDH/VinayakKaushikDH.github.io/releases/tag/veil-4c91). The workbook uses chapter recordings 002–085 and omits the introduction on track 001 at the learner’s request.
- Learner screenshots supplied on 30 December 2026 at 23.41 and 23.43 inspired the engraved blue landscape and editorial typography. The 23.59 screenshot of chapter 10, exercise 3 showed why matching prompts need their responses beside them.
- Friederike Jin and Ute Voß, _Grammatik aktiv B2–C1_, Cornelsen, 2019. The learner supplied the EPUB on 1 January 2027. Its numbered tasks, image prompts and solution links drive [ultraaktiv](../../grammatik/README.md#b2c1-material).
- [B2–C1 recordings](https://github.com/SpringNuance/Deutsch-Goethe-Zertifikat-Materials/tree/main/Grammatik%20Aktiv/B2-C1%20Grammatik%20Aktiv/B2-C1) — The 36 spoken chapter tracks and extracted learning material share an [encrypted release](https://github.com/VinayakKaushikDH/VinayakKaushikDH.github.io/releases/tag/veil-8f72).
- Learner screenshot of B2–C1 chapter 37, exercise 4, supplied on 1 January 2027 at 23.57. A three-line heading pushed the writing area down the page.
- Learner screenshots supplied on 2 January 2027 at 00.02, 00.10 and 00.14 show B2–C1 phrase selection, feedback colors and the missing categories in the position table.
