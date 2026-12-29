# Wortpost

Run the local builder from the repository root with `make dev`. To choose another port, use `make dev WORTPOST_PORT=8056`.

Open [Wortpost](http://127.0.0.1:8055/wortpost/). Use the same browser profile, host and port to resume. The browser keeps decisions and drafts in localStorage and your media in IndexedDB. Export before clearing either store or switching devices.

## Make a stamp

1. Start fresh or open a Wortpost `.apkg`. **Karte** shows all 5,432 words. Coral letters mark minted words, yellow marks today's selection and crossed-out words keep their rank. Only **Liste** sorts ignored words last. Nouns use larger type, verbs use italics and function words use compact sans serif. The English hint stays on the map. Hover for details, click to hold a word, or jump by rank. Replay the timeline to see when words entered the collection.
2. Use **Liste** or **Karte** to choose words. Try **Startserie** for 15 ready-made entries. **Heute** keeps the selection across searches and days.
3. Choose **✷ Vorbereiten** to finalize the selection. Sol drafts up to eight words per request. A fresh Sol session checks each group. As each group finishes review, Luna illustrates missing pictures in parallel. Up to five local jobs can run at once. The stamps show progress and errors. Opening **Heute** directly lets you edit without starting jobs. Use **Fehlendes vorbereiten** to resume after closing the page.
4. Check the word, article, form, IPA and prompt. Read the sentence with the answer in the gap. If a different word fits better, edit the prompt or use **Neuer Vorschlag**. The first map meaning guides both models. Each illustration gets only the headword, its meaning, one visual idea and shared print instructions. The hint under **Bildidee** shows the default idea. Type your own to override it. Use **Bild gestalten** to redraw or supply your own image.
5. Choose a recording under **Satz & Ton**. Each group names the source. **Andere Aufnahme** cycles through the matches. Check the sense and pronunciation at 0.6× to 1×. For a spoken sentence, **Nur Satz neu schreiben** adds a second, silent example. For a single pronunciation, **Nur Wort** keeps a separate written sentence. Edit it freely or press **S** to replace it. Mark the words to hide in the gap after playback.
6. Preview both directions and choose **Marke prägen**. **Sammlung** holds the finished stamps. **Zurücklegen** keeps an unfinished draft. Hold an album stamp until it turns red or focus it and press Delete. Confirm to remove its draft and both cards from future exports. Delete the note separately in Anki if already imported.

## Illustration styles

Each word gets its own creature from the same whimsical world. The creature uses an unusual feature to act out the meaning. The text passes keep fantasy details in the motif so the question and examples stay useful in everyday German. **Bild gestalten** can recast an older scene with human actors while preserving the card text.

**Bildstil** starts on **Zufällig**. The workshop shuffles the 13 references and uses each once per cycle. For a fixed style, open **Heute**, choose a word, press **G**, select its style and use **Bild gestalten**. Choosing a style leaves the current picture intact. The selection and the style used for the last generated picture travel with the draft. A retired selection resets to **Zufällig** while the existing artwork stays intact.

Both Luna and the direct Image API receive one uncaptioned reference and the matching print instructions. The renderer sees the target and motif, never a sheet of unrelated words. Rebuild the [active panels](../site/wortpost/styles/) with `node wortpost/styles.cjs /path/to/Gemini_Generated_Image_476c9b84e85d81f7.jpeg` using the original 2,048 × 2,048 sheet and Playwright installed in `shadowing/`. The sprite importer expects the exact layout of that sheet.

## Generation access

The key icon or **K** opens generation settings. An outline indicates local Codex. Gold means direct API access is selected. Red indicates missing access or a rejected key. The local server probes `codex login status` without generating a card. It uses Sol for two text passes and Luna to call image generation. Both paths use [shared instructions](../site/wortpost/prompts.json).

An entered key takes precedence. The browser sends the relevant draft fields directly to OpenAI using GPT-5.4 mini for text and GPT-Image-2.6 Flare for artwork. A failed request never silently switches providers. The app keeps the key in memory until you forget it or reload. Generation can incur charges. Only enter your own restricted key in a trusted tab. Browser scripts and extensions can access browser credentials. [OpenAI recommends backend key storage](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety) for deployed services. Never embed a shared key in this site.

Check each suggestion. The static site still needs the local server for the additional recordings and the modern Anki decoder.

## Keyboard

Hold **?** for shortcuts. Use **1 / 2 / 3** for words, today's work and the album. Press **/** to search and **↓** to enter results. **M** switches views. On the map use arrows, **+ / −**, **Home / End** and **Page Up / Down**. **Space** selects, **I** ignores or restores, **Z** undoes and **Enter** starts preparation.

In the workshop **← / →** changes word, **N** drafts text, **S** suggests a sentence, **G** opens the style menu, **B** generates an image, **T** changes recordings, **W** selects the Wiktionary pronunciation when available and **R** replays. Use **V** to preview, **Space** to reveal, **Esc** to close and **A** to mint. **X** downloads the whole deck.

## Export and restore

Each export contains **Wortpost::Text** for speaking, **Wortpost::Audio** for listening and one **Fortschritt** backup card in the parent deck. Card colors follow Anki’s night mode. The listening front plays at 0.8× by default. When playback finishes, a sentence with a gap appears and stays visible on replay. Both backs play the recording. The speaking back retains the question. Use the player controls if the client blocks autoplay.

The progress card carries a dated activity log and the builder backup, including unfinished drafts and their media. Keep it private. Anki can reset the suspension at import. Find `tag:Fortschritt` in Browse and suspend the card once. If an older import has a **Fortschritt** subdeck, move its card to **Wortpost** before removing the empty subdeck. Export the entire parent deck with media when making a backup from Anki. Anki owns scheduling and review history. Wortpost restores builder decisions only.

Direct generation requests the smallest supported Flare square at 816 × 816 with low quality. Luna receives the same size as a prompt hint. The workshop keeps WebP files up to 816 pixels and 48 KiB intact. It scales other pictures to at most 488 pixels and encodes them within 48 KiB. Export makes a smaller copy of older oversized illustrations and updates the backup references. Anki may retain the original media until you check for unused files.

Use **Stapel & Verlauf** for a backup even before minting the first word. Opening a backup replaces the local collection after confirmation. The importer accepts Wortpost packages up to 512 MB. Old 16-word packages recover only the included stamps. The earlier bonus phrase _Guten Abend!_ stays outside the 5,432 ranks.

Anki keeps cards already studied in their original deck. After upgrading, use **Browse → Change Deck** once for `deck:Wortpost card:Sprechen` and choose **Wortpost::Text**. Repeat for `deck:Wortpost card:Verstehen` and **Wortpost::Audio**. This preserves the existing cards.

## Sources

- [Shiberu German Word Frequency List 2026](https://shiberu.app/german-frequency-list) by Shiberu. [Original TSV](https://shiberu.app/data/frequency/de-frequency-2026.tsv) and the derived first 5,432 headwords in `site/wortpost/frequency.txt` share [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Run `python3 wortpost/frequency.py path/to/de-frequency-2026.tsv` only with that edition. Rank determines saved identity.
- [Echo and Tatoeba](../docs/shadowing/library.md#credits-and-reuse) supply human speech for noncommercial practice. We match exact words ignoring case. Short Echo clips near five words come first, with a penalty for fast speech. Starter choices take priority. The local server indexes another 13,036 recorded sentences, including examples with Tom and Mary.
- [Thorsten Voice 2021.02](https://zenodo.org/records/5525342) and [2022.10](https://zenodo.org/records/7265581) supply 2,933 CC0 sentence recordings by Thorsten Müller. The local bundle contains the original speech encoded as mono MP3. Check capitalization and punctuation before minting. Changing spoken words detaches the recording.
- German Wiktionary links to individual pronunciations on Wikimedia Commons. A spelling must match exactly, including case. **Nur Wort** plays only the headword. The example on the back has its own **Ohne Ton** label.
- To use your own human recording, enter the transcript first, then load MP3, WAV, M4A or OGG. Use **Quelle der Datei** to record any applicable credits. Editing the transcript detaches the recording. Wortpost never synthesizes speech.

The server downloads Tatoeba and Commons audio on first use and caches it in `wortpost/.cache/audio`. Thorsten Voice and Echo work offline with the local server. **Quellen** lists sources for the collection and today's drafts. The Anki package carries each chosen file and its credits. The study faces omit credits.

### Rebuild the local recording indexes

The checked-in indexes are ready to use. To refresh them, follow the [coverage audit](../docs/refs/2026-12-29-wortpost-recording-coverage.md). Run from the repository root with the December 19 Tatoeba snapshot, the two verified Zenodo archives, LAME and the December 1 German Wiktionary SQL dumps. The Commons builder requests batches of file credits and can resume from its cache. Restart `make dev` after rebuilding.

```sh
python3 wortpost/sentences.py shadowing/.cache/a1
python3 wortpost/thorsten.py thorsten-neutral_v03.tgz ThorstenVoice-Dataset_2022.10.zip
python3 wortpost/commons.py dewiktionary-20261201-imagelinks.sql.gz dewiktionary-20261201-linktarget.sql.gz
```

## Vocabulary audit

Run `python3 wortpost/audit.py` to check the rank keys and glossary. The 5,432 ranks match Shiberu’s 2026 TSV. Sol supplied a short English hint and a primary part of speech for each original spelling. These hints are approximate. The optional fourth column of `glossary.tsv` supplies the display and generation form, including spelling repairs and an example decade for _er-Jahr_. The glossary follows the list’s CC BY-SA 4.0 terms. Eight corrected forms coincide with other ranks. Stored IDs stay distinct so earlier decks retain their history.

Pass `--source de-frequency-2026.tsv`, `--ding de-en.txt.gz` and `--goethe goethe.txt` to repeat the comparisons. The [DING 1.9 dictionary](https://ftp.tu-chemnitz.de/pub/Local/urz/ding/de-en/de-en.txt.gz) contains 5,295 original and 5,312 corrected ranks as German tokens. Token matches include inflections and phrases. They cannot verify a translation.

For the beginner check, use `pdftotext -layout` on [Goethe’s Start Deutsch 1 list](https://www.goethe.de/pro/relaunch/prf/de/A1_SD1_Wortliste_02.pdf). The list covers 267 of the 318 simple noun headwords extracted. _Fahrkarte_, _Brötchen_ and _Briefmarke_ are among the gaps. Treat frequency as a discovery aid. A rank cannot certify a CEFR level. See the [82 suggested A1 additions](../docs/refs/2026-12-29-wortpost-a1-gaps.md).

## Checks and rebuilds

With the server running and Playwright installed in `shadowing/`, run these commands from the root.

```sh
output=$(mktemp -d)
WORTPOST_OUTPUT="$output" node wortpost/check.cjs
uv run --no-project --python 3.12 --with anki==26.11 python wortpost/import_test.py "$output"
```

Set `WORTPOST_NETWORK=1` for a real Commons and Tatoeba download and a separate pronunciation package. The browser tests mock model requests. They check batch ordering, independent edits, retries, deletion, five widths, keyboard navigation, word colors, persistence, the listening cue and package recovery. Set `WORTPOST_LEGACY` to an old 16-word package to include migration. The Python check imports each package twice, verifies the subdecks, progress note, media and saved due date, then writes `reexport.apkg`.

Run `uv run --no-project --python 3.12 --with genanki==0.13.1 python wortpost/template.py` after editing the template or its shared `site/wortpost/card.css` styles. Keep model IDs, field order and template order aligned with `site/wortpost/export.js`. Run `sh wortpost/vendor.sh` to rebuild bundled SQLite, ZIP code and licenses.
