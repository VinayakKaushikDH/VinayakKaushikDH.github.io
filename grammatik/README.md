# Grammatik aktiv, ultraaktiv and Lesebuch

Use the arrow beside the ticket to switch editions. [Grammatik ultraaktiv](http://127.0.0.1:8056/grammatik/?ultra) also opens directly. Both editions remember the same unlock.

Open the [workbook](http://127.0.0.1:8056/grammatik/) in the same browser and origin each time. The fourth link on the [homepage](http://127.0.0.1:8056/) opens the same app.

## Lesebuch

The question mark opens the [Lesebuch](http://127.0.0.1:8056/grammatik/?lesen). Use the down arrow to return to the workbook you left. The guide also works on its own. Serve `site/` with the command below and open the direct link. No password or archive is needed.

```sh
python3 -m http.server 8056 --bind 127.0.0.1 --directory site
```

Search the English text, German examples and German topic labels. **Buchindex** opens the full index on a phone. Mark sections read or unread from **Inhalt** or at either end of a section. **Weiterlesen** opens the last page you visited, regardless of its mark.

The 122 pages include two introductory texts, 16 unit introductions, 92 numbered sections, eight appendices and four reviews. Unit bars count the introduction and numbered sections in each unit. Reviews remain plain reading material.

### Source and rebuild

Adapted from [A Foundation Course in Reading German](https://wisc.pb.unizin.org/readinggerman/) by Howard Martin, revised by Alan Ng. © 2014 Board of Regents of the University of Wisconsin System. The original and adapted book text, including German topic labels, use [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) except where noted. We changed the layout, added German labels and routed cross-references within the guide.

To refresh the guide, download the [public export](https://wisc.pb.unizin.org/readinggerman/open/download?type=epub) outside the repository. Run the converter with Python 3.9 or later. Commit the generated JSON and any changes to [the German labels](reading-titles.tsv). Preserve the source slugs used by bookmarks and progress.

```sh
python3 grammatik/reading.py /tmp/readinggerman.epub
node lab/reading-test.mjs
```

## Run locally

Use Node 22 or later. A fresh checkout needs the workbook password and both archive keys from a trusted backup. Actions can use its secrets but cannot display them for recovery. Keep the keys in the ignored `secrets/` directory and back them up separately from the archives.

From the repository root in zsh, enter the current workbook password at the prompt.

```sh
read -rs 'BOOK_PASSWORD?Workbook password '
export BOOK_PASSWORD
export GRAMMATIK_ARCHIVE_KEY="$(cat secrets/grammatik-archive.key)"
export ULTRA_ARCHIVE_KEY="$(cat secrets/ultra.key)"
gh release download veil-4c91 --pattern aktiv.bin --pattern veil-4c91.tar --dir secrets --skip-existing
gh release download veil-8f72 --pattern ultra.bin --dir secrets --skip-existing
(cd secrets && shasum -a 256 -c ../grammatik/audio.sha256 ../grammatik/lessons.sha256)
node grammatik/restore.mjs aktiv secrets/aktiv.bin site/grammatik/aktiv
node grammatik/audio.mjs restore secrets/veil-4c91.tar
node grammatik/restore.mjs ultra secrets/ultra.bin site/grammatik/ultra
unset BOOK_PASSWORD GRAMMATIK_ARCHIVE_KEY ULTRA_ARCHIVE_KEY
python3 -m http.server 8056 --bind 127.0.0.1 --directory site
```

## A1–B1 material

The [aktiv release](https://github.com/VinayakKaushikDH/VinayakKaushikDH.github.io/releases/tag/veil-4c91) holds the lessons and 578 illustrations in `aktiv.bin`. The separate audio archive contains tracks 002–085. The 11 appendix entries include the verb lists, ordinal numbers, printed keys and index.

## B2–C1 material

The [ultraaktiv release](https://github.com/VinayakKaushikDH/VinayakKaushikDH.github.io/releases/tag/veil-8f72) holds lessons, 400 images, 16 appendix entries and tracks 002–037 in `ultra.bin`. Keep the transcribed controls in the lesson data. Restore adds the two image-only table keys from `grammatik/tables.bin`.

## Hosting

Use the extracted archives as the source for both editions. Keep their lesson IDs stable. Each contains a structured lesson index and numbered JPEGs. Pages checks the release digests, validates the lesson and image references and encrypts the index, illustrations and recordings separately under the workbook password. The browser requests individual pictures and audio on demand.

To change the workbook password, update the verifier in `vault.mjs` and the Actions secret `GRAMMATIK_PASSWORD`, then repeat all three restores. Anyone can download the encrypted files from a public site. Changing the password cannot revoke previously downloaded copies.

The browser remembers a non-extractable decryption key in IndexedDB. Opening either edition removes the old imported book from that browser and origin. Anyone using that profile can reopen both workbooks. Progress and JSON exports contain plain text, including drafts. Export before clearing site data or moving to another browser. Export from either workbook to save both workbooks, the Lesebuch bookmark and reading marks. Imports without reading data leave the guide alone. An old single-book import replaces only A1–B1.

## Appendix

Choose **Anhang** under **Niveau** to search only the appendix. The reader shows seven entries for aktiv and twelve for ultraaktiv. Select a page number in either **Register** to open its lesson. Solutions remain available inside exercises.

## Exercises

The 506 numbered A1–B1 exercises include lettered parts. Check answers against the printed forms or compare manually with the key. An alternative sentence can be valid even when it differs from the book. Three speaking or opinion prompts have no fixed answer. Chapter 33 adds location clues for an unkeyed drawing.

Select a numbered prompt and tap the matching reply or replies. Tap a selected reply again to undo it. On a phone the number strip switches questions. A completed chapter requires its numbered exercises. Speaking practice and partner pages keep separate notes and completion marks.

Ultraaktiv includes 499 exercises across 88 chapters. 277 accept automatic checks. See the [survey of both books](../docs/notes/grammatik-exercises.md). Use the printed key for alternatives, multi-part questions and image solutions. Exercises 43.6 and 68.4 use self-review. The printed edition skips item 12 in the coloring exercise 34.6. Keep the printed numbering.

## Test

With the preview running, use a second terminal and set `BOOK_PASSWORD` there too.

```sh
npm ci --prefix lab
node lab/grammatik-test.mjs
node lab/ultra-test.mjs
node lab/reading-test.mjs
node lab/grammatik-interactions.mjs
node lab/grammatik-survey.mjs
```

The test uses Chromium and a temporary browser profile. It visits all chapters and exercises, checks mobile width, plays a recording, reloads a partially completed matching task and restores a JSON export.

## Fahrkarte

Use the starred train ticket beside export to mark an entire chapter complete. Tap the chapter again to restore its previous progress. Reopening a chapter finished entirely by hand keeps the answers as drafts. The same progress file stores both types of completion.
