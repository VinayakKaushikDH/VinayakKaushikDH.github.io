# Grammatik aktiv

Open the [workbook](http://127.0.0.1:8056/grammatik/) in the same browser and origin each time. The fourth link on the [homepage](http://127.0.0.1:8056/) opens the same app.

## Run locally

Use Node 22 or later. From the repository root in zsh, enter the current workbook password at the prompt.

```sh
read -rs 'BOOK_PASSWORD?Workbook password '
export BOOK_PASSWORD
node grammatik/prepare.mjs ~/Downloads/*Grammatik*epub
node grammatik/audio.mjs
python3 -m http.server 8056 --bind 127.0.0.1 --directory site
```

The first command after export encrypts the personal 2020 A1–B1 EPUB. The next downloads the [speaking tracks](../docs/refs/INDEX.md#grammatik-aktiv) and writes 84 encrypted files for tracks 002–085. Keep the generated files ignored. For a different password, update the verifier in `vault.mjs`, rebuild the book and regenerate all audio in a fresh output directory. The audio script skips existing files.

## Hosting

The Pages checkout contains the reader. On a first visit without a local `book.bin`, select the EPUB after unlocking. The browser encrypts it in IndexedDB. It stays on that device.

To include recordings in a Pages deployment, set the Actions secret `GRAMMATIK_PASSWORD` to the workbook password. The packaging job fetches the recordings and encrypts each one in memory before writing it to the Pages artifact. Without the secret the job skips audio. Playback downloads one encrypted file at a time. Anyone can download the encrypted files from a public site. Use a strong password before publishing. Changing it later cannot revoke copies already downloaded.

The browser remembers a non-extractable decryption key in IndexedDB. Anyone using that profile can reopen the book. Progress and JSON exports contain plain text, including drafts. Export before clearing site data or moving to another browser. Import replaces the current progress after confirmation.

## Exercises

The reader interprets this edition’s chapter IDs and key links. The 506 numbered exercises include lettered parts. Check answers against the printed forms or compare manually with the key. An alternative sentence can be valid even when it differs from the book. Three speaking or opinion prompts have no fixed answer. Chapter 33 adds location clues for an unkeyed drawing.

Select a numbered prompt and tap the matching reply or replies. Tap a selected reply again to undo it. On a phone the number strip switches questions. A completed chapter requires its numbered exercises. Speaking practice and partner pages keep separate notes and completion marks.

## Test

With the preview running, use a second terminal with the same environment variable. Set `BOOK_EPUB` to the full file path to exercise the Pages import path as well.

```sh
npm ci --prefix lab
node lab/grammatik-test.mjs
```

The test uses Chromium and a temporary browser profile. It visits all chapters and exercises, checks mobile width, plays a recording, reloads a partially completed matching task and restores a JSON export.

## Fahrkarte

Use the starred train ticket beside export to mark an entire chapter complete. Tap the chapter again to restore its previous progress. Reopening a chapter finished entirely by hand keeps the answers as drafts. The same progress file stores both types of completion.
