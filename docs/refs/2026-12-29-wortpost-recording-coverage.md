# Human recordings for Wortpost’s 5,432 words

**Sources** · [Thorsten Voice 2021.02](https://zenodo.org/records/5525342), [Thorsten Voice 2022.10](https://zenodo.org/records/7265581), [Tatoeba German export](https://downloads.tatoeba.org/exports/per_language/deu/) and [German Wiktionary dumps](https://dumps.wikimedia.org/dewiktionary/latest/)

**Collected** · 29 December 2026

**Relevance** · Local Wortpost offers a recorded sentence for 4,749 ranks and a word pronunciation alone for another 607. The remaining 76 need a source or a spelling check.

## Coverage

Count each rank once, assigning it to the first matching row. Use the spelling shown in the workshop. The original research used uncorrected spellings and estimated 5,348 matches. These counts come from the loaded app.

| Source in priority order                                 | New ranks | Cumulative |
| -------------------------------------------------------- | --------: | ---------: |
| Echo and the original 11,016 Tatoeba sentences           |     2,271 |      2,271 |
| Additional short Tatoeba sentences allowing Tom and Mary |        66 |      2,337 |
| Two neutral Thorsten Voice releases                      |     2,412 |      4,749 |
| German Wiktionary links to individual pronunciations     |       607 |      5,356 |
| Still to check                                           |        76 |      5,432 |

## How to repeat the count

- In the running local app, read `catalog` and `candidates` from `site/wortpost/catalog.js`. Count a rank if any candidate matches. Count it as word-only if all its matches have `wordOnly`. Keep duplicate ranks when spelling repairs converge.
- Match headwords to lowercase whole letter tokens in Echo and Tatoeba. Rebuild the 13,036 extra sentence entries with `wortpost/sentences.py` from the December 19 snapshot. The 2,020 new entries retain the same attribution and audio license checks.
- Read `metadata_shuf.csv` in the 2021.02 TGZ and all three `metadata_*.csv` splits in the 2022.10 ZIP. The [builder](../../wortpost/thorsten.py) selects 2–11 word clips, favors short sentences and checks that every selected ID has audio. Its 2,398 older and 535 newer recordings match 4,674 ranks before overlap. IDs can repeat across releases, so keep the release with each ID.
- Join the December 1 German Wiktionary `imagelinks` and `linktarget` SQL dumps on target ID. Restrict source pages to namespace 0 and files to namespace 6. Match spelling and case to `De-<word>` with optional numeric suffixes or `LL-Q188 (deu)-<speaker>-<word>`. Include OGG, OGA, WAV and MP3. The [indexer](../../wortpost/commons.py) checks author, file size, restrictions and license via the [Commons API](https://commons.wikimedia.org/w/api.php). It tries another file if the preferred one lacks usable credits. For “own work” files, read the upload history to credit the contributors. The 5,257 distinct pronunciation files cover 5,265 ranks after spelling repairs.

## What to check before minting

Use the [original human recordings](https://thorsten-voice.de/en/about/recordings/) from the two CC0 releases. Some transcripts start mid-sentence or lack capitalization. Check sense and part of speech by ear. A sentence about _den Nutzen_ would match the verb _nutzen_ in this count. The [release repository](https://github.com/thorstenMueller/Thorsten-Voice) and [full collection](https://huggingface.co/datasets/Thorsten-Voice/TV-44kHz-Full) document recording quality.

Keep a spoken word separate from a written example. If a clip only says _Note_, label it as word audio and show the written gap after playback. Confirm speaker, file and license on Commons before export. [Bedingung](https://commons.wikimedia.org/wiki/File:De-Bedingung.ogg), [Note](https://commons.wikimedia.org/wiki/File:De-Note.ogg) and [Zelle](https://commons.wikimedia.org/wiki/File:De-Zelle.ogg) are by Jeuwre under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

The 76 remaining ranks include abbreviations such as _km_ and _bzw_ and forms such as _ander_. Preserve saved rank IDs when adding aliases. [Common Voice](https://common-voice.github.io/common-voice-docs/en/datasets/) is a further source for additional speakers. Its German recordings were outside this count.

_Status: active_
