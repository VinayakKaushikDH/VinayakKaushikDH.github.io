# Shadowing progress

Keep the latest entry first. For each working session, record what changed, how it was checked, what is unresolved and the next useful test. Keep recordings, personal results and private paths outside this public repository.

## 2026-12-25 · Echo proof of concept

**Built.** The [local trainer](../../shadowing/server.js) serves two CC0 speech clips from [Thorsten-Voice Mini](sample-check.md), IDs 38 and 35. The [practice screen](../../shadowing/public/app.js) supports listening, recording during or after the model, linked waveform selection, A/B replay, looping and optional start alignment. The CLI gives one timing cue after a preview and confirmation. See [run instructions](README.md).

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
