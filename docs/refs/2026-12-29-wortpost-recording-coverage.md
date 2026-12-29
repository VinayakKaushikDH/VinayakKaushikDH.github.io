# Human recordings for Wortpost’s 5,432 words

**Sources** · [Thorsten Voice 2021.02](https://zenodo.org/records/5525342), [Thorsten Voice 2022.10](https://zenodo.org/records/7265581), [Tatoeba German export](https://downloads.tatoeba.org/exports/per_language/deu/) and [German Wiktionary dumps](https://dumps.wikimedia.org/dewiktionary/latest/)

**Collected** · 29 December 2026

**Relevance** · The local builder has at least one recording candidate for 2,265 words. The remaining 3,167 need a source or a spelling check.

## Coverage

Count each rank once, assigning it to the first matching row. The additional sources are research results. They have not been added to the app.

| Source in priority order                                 | New ranks | Cumulative |
| -------------------------------------------------------- | --------: | ---------: |
| Echo and Wortpost’s current Tatoeba index                |     2,265 |      2,265 |
| Two neutral Thorsten Voice releases                      |     2,469 |      4,734 |
| Additional short Tatoeba sentences allowing Tom and Mary |         6 |      4,740 |
| German Wiktionary links to individual pronunciations     |       608 |      5,348 |
| Still to check                                           |        84 |      5,432 |

## How to repeat the count

- Start from `site/wortpost/frequency.txt`. Match lowercase headwords to whole letter tokens in `site/echo/a1.tsv` and `wortpost/sentences.gz`. Count separate ranks even when case folding merges spellings.
- Read `metadata_shuf.csv` in the 2021.02 TGZ and all three `metadata_*.csv` splits in the 2022.10 ZIP. Ignore macOS resource forks. Use the first text column and keep 2–11 whitespace-separated words. Check WAV names against the ZIP directory. The older TGZ count uses transcript IDs only. The releases cover 2,024 and 1,921 missing ranks separately. IDs can repeat across releases, so keep the release with each ID.
- Repeat `wortpost/sentences.py` against the December 19 snapshot without the Tom and Mary exclusion. Keep the existing attribution and license filters. This matches 66 missing ranks, 60 of which already match Thorsten.
- Join the December 1 German Wiktionary `imagelinks` and `linktarget` SQL dumps on target ID. Restrict source pages to namespace 0 and files to namespace 6. Match spelling and case to `De-<word>` with optional numeric suffixes or `LL-Q188 (deu)-<speaker>-<word>`. Include OGG, OGA, WAV and MP3. These filename matches cover 3,031 of the original 3,167 gaps before overlap.

## What to check before minting

Use the [original human recordings](https://thorsten-voice.de/en/about/recordings/) from the two CC0 releases. Some transcripts start mid-sentence or lack capitalization. Check sense and part of speech by ear. A sentence about _den Nutzen_ would match the verb _nutzen_ in this count. The [release repository](https://github.com/thorstenMueller/Thorsten-Voice) and [full collection](https://huggingface.co/datasets/Thorsten-Voice/TV-44kHz-Full) document recording quality.

Keep a spoken word separate from a written example. If a clip only says _Note_, label it as word audio and show the written gap after playback. Confirm speaker, file and license on Commons before export. [Bedingung](https://commons.wikimedia.org/wiki/File:De-Bedingung.ogg), [Note](https://commons.wikimedia.org/wiki/File:De-Note.ogg) and [Zelle](https://commons.wikimedia.org/wiki/File:De-Zelle.ogg) are by Jeuwre under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

The 84 remaining ranks include abbreviations and misspellings such as _Voraußetzung_ and _Düsselsdorf_. Use reviewed search aliases to preserve the saved rank IDs. [Common Voice](https://common-voice.github.io/common-voice-docs/en/datasets/) is a further source for additional speakers. Its German recordings were outside this count.

_Status: active_
