# Wortpost

Run the local builder from the repository root.

```sh
uv run --no-project --python 3.12 --with anki==26.11 --with zstandard python wortpost/server.py
```

Open [Wortpost](http://127.0.0.1:8055/wortpost/). Use the same browser profile, host and port to resume. The browser keeps decisions and drafts in localStorage and your media in IndexedDB. Export before clearing either store or switching devices.

## Make a stamp

1. Start fresh or open a Wortpost `.apkg`. **Karte** shows all 5,432 words. Coral letters mark minted words, yellow marks today's selection and crossed-out words sort last. Hover for details, click to hold a word, or jump by rank. Replay the timeline to see when words entered the collection.
2. Use **Liste** or **Karte** to choose words. Try **Startserie** for 15 ready-made entries. **Heute** keeps the selection across searches and days.
3. In **Heute**, choose a word from the top strip. Check its meaning, article, form, IPA and prompt. Edit by hand or use **Neuer Vorschlag**. Describe the scene and choose **Bild gestalten** or supply your own image.
4. Choose a recorded sentence and mark the words to hide. **Andere Aufnahme** cycles through matches. Play it and check the sense and pronunciation. Adjust the speed from 0.6× to 1×. **Nur Satz neu schreiben** keeps an existing recording intact and adds a written example. If there is no recording it suggests a sentence to record.
5. Preview both directions and choose **Marke prägen**. **Sammlung** holds the finished stamps. **Zurücklegen** keeps an unfinished draft.

The ✷ actions send the current word and draft fields through the locally signed-in Codex CLI. Model usage can incur charges. Check every suggestion. The static preview lacks these actions, the extra sentence index and the modern Anki decoder.

## Keyboard

Hold **?** for shortcuts. Use **1 / 2 / 3** for words, today's work and the album. Press **/** to search and **↓** to enter results. **M** switches views. On the map use arrows, **+ / −**, **Home / End** and **Page Up / Down**. **Space** selects, **I** ignores or restores, **Z** undoes and **Enter** opens today's work.

In the workshop **← / →** changes word, **N** drafts text, **S** suggests a sentence, **B** generates an image, **T** changes recordings and **R** replays. Use **V** to preview, **Space** to reveal, **Esc** to close and **A** to mint. **X** downloads the whole deck.

## Export and restore

Each export contains **Wortpost::Text** for speaking, **Wortpost::Audio** for listening and one **Wortpost::Fortschritt** card. The listening front plays at 0.8× by default. When playback finishes, a sentence with a gap appears. Use the player controls if the client blocks autoplay.

The progress card carries a dated activity log and the builder backup, including unfinished drafts and their media. Keep it private. Suspend the card if Anki schedules it. Export the entire parent deck with media when making a backup from Anki. Anki owns scheduling and review history. Wortpost restores builder decisions only.

Use **Stapel & Verlauf** for a backup even before minting the first word. Opening a backup replaces the local collection after confirmation. The importer accepts Wortpost packages up to 512 MB. Old 16-word packages recover only the included stamps. The earlier bonus phrase _Guten Abend!_ stays outside the 5,432 ranks.

Anki keeps cards already studied in their original deck. After upgrading, use **Browse → Change Deck** once for `deck:Wortpost card:Sprechen` and choose **Wortpost::Text**. Repeat for `deck:Wortpost card:Verstehen` and **Wortpost::Audio**. This preserves the existing cards.

## Sources

- [Shiberu German Word Frequency List 2026](https://shiberu.app/german-frequency-list) by Shiberu. [Original TSV](https://shiberu.app/data/frequency/de-frequency-2026.tsv) and the derived first 5,432 headwords in `site/wortpost/frequency.txt` share [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Run `python3 wortpost/frequency.py path/to/de-frequency-2026.tsv` only with that edition. Rank determines saved identity.
- [Echo and Tatoeba](../docs/shadowing/library.md#credits-and-reuse) supply human speech for noncommercial practice. We match exact words ignoring case. Short Echo clips near five words come first, with a penalty for fast speech. Starter choices take priority. The local server indexes another 11,016 recorded sentences. A down arrow marks a clip fetched on demand. The footer’s **Quellen** lists recording credits for the collection and today’s drafts. Anki stores the sources in note metadata and omits them from both card faces. Rebuild with `python3 wortpost/sentences.py shadowing/.cache/a1` using the December 19 snapshot.
- To use your own human recording, enter the transcript first, then load MP3, WAV, M4A or OGG. Use **Quelle der Datei** to record any applicable credits. Editing the transcript detaches the recording. Wortpost never synthesizes speech.

## Checks and rebuilds

With the server running and Playwright installed in `shadowing/`, run these commands from the root.

```sh
output=$(mktemp -d)
WORTPOST_OUTPUT="$output" node wortpost/check.cjs
uv run --no-project --python 3.12 --with anki==26.11 python wortpost/import_test.py "$output"
```

The browser checks five widths, keyboard navigation, word colors, persistence, the listening cue and package recovery. Set `WORTPOST_LEGACY` to an old 16-word package to include migration. The Python check imports each package twice, verifies the subdecks, progress note, media and saved due date, then writes `reexport.apkg`.

Run `uv run --no-project --python 3.12 --with genanki==0.13.1 python wortpost/template.py` after template edits. Keep model IDs, field order and template order aligned with `site/wortpost/export.js`. Run `sh wortpost/vendor.sh` to rebuild bundled SQLite, ZIP code and licenses.
