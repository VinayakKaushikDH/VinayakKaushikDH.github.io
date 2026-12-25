# German shadowing and pronunciation trainer

A second, local app for practicing spoken German in this repository. The learner wants Speaking Monkey’s sentence practice, Audacity’s two stacked waveforms and coaching through the installed Codex CLI. The project is in research. [Progress and open questions](progress.md) live here.

## The exercise worth trying first

Say _Ich fahre morgen nach Köln_ twice. First correct the day. Then correct the destination. Can someone listening tell which detail changed? A transcript can be perfect both times. This makes [the travel exercise](german.md) a useful test of what the trainer adds.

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
