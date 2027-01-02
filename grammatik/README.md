# Grammatik aktiv and ultraaktiv

Use the arrow beside the ticket to switch editions. [Grammatik ultraaktiv](http://127.0.0.1:8056/grammatik/?ultra) also opens directly. Both editions remember the same unlock.

Open the [workbook](http://127.0.0.1:8056/grammatik/) in the same browser and origin each time. The fourth link on the [homepage](http://127.0.0.1:8056/) opens the same app.

## Run locally

Use Node 22 or later. From the repository root in zsh, enter the current workbook password at the prompt.

```sh
read -rs 'BOOK_PASSWORD?Workbook password '
export BOOK_PASSWORD
node grammatik/prepare.mjs ~/Downloads/_Grammatik*A1*epub
export GRAMMATIK_ARCHIVE_KEY="$(cat secrets/grammatik-archive.key)"
gh release download veil-4c91 --pattern veil-4c91.tar --dir secrets --skip-existing
(cd secrets && shasum -a 256 -c ../grammatik/audio.sha256)
node grammatik/audio.mjs restore secrets/veil-4c91.tar
export ULTRA_ARCHIVE_KEY="$(cat secrets/ultra.key)"
gh release download veil-8f72 --pattern veil-8f72.bin --dir secrets --skip-existing
(cd secrets && shasum -a 256 -c ../grammatik/ultra.sha256)
node grammatik/ultra.mjs restore secrets/veil-8f72.bin site/grammatik/ultra
unset BOOK_PASSWORD GRAMMATIK_ARCHIVE_KEY ULTRA_ARCHIVE_KEY
python3 -m http.server 8056 --bind 127.0.0.1 --directory site
```

The encrypted [audio archive](https://github.com/VinayakKaushikDH/VinayakKaushikDH.github.io/releases/tag/veil-4c91) holds the 84 original chapter MP3s. The A1–B1 restore reads its key from `secrets/grammatik-archive.key`. A fresh checkout needs the key from a trusted backup. GitHub Actions can use its secret but cannot display it for recovery. Keep an independent backup of the key and archive. Once restored, local playback needs only the ignored `site/grammatik/audio/` files.

## B2–C1 material

The [ultraaktiv archive](https://github.com/VinayakKaushikDH/VinayakKaushikDH.github.io/releases/tag/veil-8f72) contains the extracted lessons, 361 illustrations and tracks 002–037. The EPUB stays local. Pages verifies the archive digest and uses `ULTRA_ARCHIVE_KEY` to open it. Each browser asset gets its own encryption under the workbook password. Illustrations and recordings load on demand.

To rebuild from the supplied edition, set `ULTRA_ARCHIVE_KEY` and verify the download as above. Use a fresh private directory for the original recordings and the transcribed controls from image exercises.

```sh
node grammatik/ultra.mjs sources secrets/veil-8f72.bin secrets/rebuild
python3 grammatik/extract.py ~/Downloads/Grammatik*B2*C1*epub secrets/rebuild
node grammatik/ultra.mjs pack secrets/replacement.bin secrets/rebuild
```

Test the replacement with `restore` before updating the release and checksum. Keep the archive and key backed up separately.

## Hosting

The Pages build downloads the encrypted workbook and audio from the `veil-4c91` release and verifies their digests. After unlocking, the browser opens the workbook directly. You no longer need to select the EPUB in each browser.

Pages downloads the versioned release from this repository and verifies its SHA-256 before extraction. It uses `GRAMMATIK_ARCHIVE_KEY` to open each original recording and `GRAMMATIK_PASSWORD` to encrypt it for the browser. The build fails if any track is missing or fails authentication. Only the playback copies go into the Pages artifact. Browser requests stay on this site.

To change the workbook password, update the verifier in `vault.mjs` and the Actions secret `GRAMMATIK_PASSWORD`, rebuild the local book and restore the audio again. The archive key stays unchanged. Anyone can download the encrypted files from a public site. Changing the password cannot revoke previously downloaded copies.

To replace the archive, use `node grammatik/audio.mjs pack PATH` with both environment variables set and verified playback copies in place. Publish a new version, update the workflow and digest together, and test a restore before retiring the previous release.

The browser remembers a non-extractable decryption key in IndexedDB. Anyone using that profile can reopen the book. Progress and JSON exports contain plain text, including drafts. Export before clearing site data or moving to another browser. One export covers both books. After confirmation a combined import replaces both sets of progress. An old single-book import replaces only A1–B1.

## Exercises

The A1–B1 reader interprets the EPUB’s chapter IDs and key links. The 506 numbered exercises include lettered parts. Check answers against the printed forms or compare manually with the key. An alternative sentence can be valid even when it differs from the book. Three speaking or opinion prompts have no fixed answer. Chapter 33 adds location clues for an unkeyed drawing.

Select a numbered prompt and tap the matching reply or replies. Tap a selected reply again to undo it. On a phone the number strip switches questions. A completed chapter requires its numbered exercises. Speaking practice and partner pages keep separate notes and completion marks.

Ultraaktiv includes 499 exercises across 88 chapters. 277 accept automatic checks. See the [survey of both books](../docs/notes/grammatik-exercises.md). Restore uses the same archive key to read the encrypted column assignments in `grammatik/tables.bin` for 6.1 and 7.1. Use the printed key for alternatives, multi-part questions and image solutions. Exercises 43.6 and 68.4 use self-review. The EPUB skips item 12 in the coloring exercise 34.6. Keep the printed numbering.

## Test

With the preview running, use a second terminal with the same environment variable. Set `BOOK_EPUB` to the full file path to exercise the Pages import path as well.

```sh
npm ci --prefix lab
node lab/grammatik-test.mjs
node lab/ultra-test.mjs
node lab/grammatik-interactions.mjs
node lab/grammatik-survey.mjs
```

The test uses Chromium and a temporary browser profile. It visits all chapters and exercises, checks mobile width, plays a recording, reloads a partially completed matching task and restores a JSON export.

## Fahrkarte

Use the starred train ticket beside export to mark an entire chapter complete. Tap the chapter again to restore its previous progress. Reopening a chapter finished entirely by hand keeps the answers as drafts. The same progress file stores both types of completion.
