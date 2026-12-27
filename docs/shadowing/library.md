# A1 German sentence library

The [catalog](../../site/echo/a1.tsv) contains 3,421 distinct German sentences, including 842 questions. Six speakers provide just under 89 minutes of audio. Each row has an English translation and an estimated interval for every German word. The clips last 1.02–3.02 seconds. Echo also has a separate **German alphabet** topic with A–Z, Ä, Ö, Ü and ß.

## Practice

Open [Echo](https://vinayakkaushikdh.github.io/echo/), press **L** and choose a topic. **First conversations** has 37 handpicked phrases, from _Guten Tag!_ to _Auf Wiedersehen!_ Try _Was kostet das?_ followed by _Wo ist die Kasse?_ and _Ich möchte zahlen._ Select one result and use the arrow keys to stay in that set.

Search in either language. Searching for `fuss` finds _Fuß_. Combine topic, voice, questions and word count. There are 1,088 short phrases of two or three words, 2,012 of four or five and 321 of six to eight. Use **Random phrase** to pick from the current results. A star saves the sentence ID. Reloading keeps saved phrases, filters and takes in local browser storage.

## German alphabet topic

Press **L**, choose **German alphabet**, and select a letter. The 30 entries cover A–Z, Ä, Ö, Ü and ß (Eszett). Echo uses each clip’s decoded duration for playback and reference-length recording. The sounds are letter names, not the sounds those letters make inside words. Each item links to its [Wikimedia Commons file page](https://commons.wikimedia.org/wiki/Category:German_pronunciation_of_single_letters-letter_combinations), which lists the recording’s creator and reuse license.

## Reference audio and verification

GitHub Pages and the local server share `site/echo/audio/`. It contains only the 3,421 licensed MP3s listed in the catalog, about 39 MB. The browser requests one reference at a time, mixes multichannel guides down to mono and adjusts the level for comparison. The stored files are unchanged. The two earlier [demo recordings](sample-check.md) sit beside the app.

Run `npm --prefix shadowing run library:verify` from the repository root to verify the catalog digests. Use `npm --prefix shadowing run library:install` to repair missing or damaged references. The [installer](../../shadowing/library/install.js) checks the SHA-256 digest before replacing any file. If the source changes, review the recording and redo its word timings before changing the catalog.

After [browser setup](README.md#run-the-checks), run `DECODE_ALL=1 npm --prefix shadowing run test:library` to decode every installed track in Chromium. Run `library:verify` first to check collection completeness.

## Selection and synchronization

The [source comparison](../refs/INDEX.md#a1-sentence-selection) included Anki vocabulary decks and Book2 lessons. Tatoeba offered a direct way to join a recorded sentence, a translation, the contributors and the recording license. The snapshot uses the December 19, 2026 German and English exports.

1. Join German sentences to a single credited recording and a directly linked English translation. Require both text contributors and an explicit audio license. Exclude flagged text, repeated German wording, stock Tom and Mary examples and complex clauses. Match written forms against the Goethe A1 materials and common inflections. Allow at most one distinct additional form from the online A1 vocabulary guide.
2. Screen 5,082 candidate recordings. Decode each MP3 as mono 16 kHz signed 16-bit PCM with miniaudio 1.73. Transcribe with Vosk small German 0.15 without supplying the expected sentence. Require an exact word sequence after removing punctuation and case. Require a minimum confidence of 0.70 per word and a mean of at least 0.91.
3. Keep two to eight words and at most 3.9 words per second. Reject weak signals, excessive clipping, long margins, words shorter than 55 ms and gaps over 250 ms. Check that the 90th percentile of 20 ms RMS levels is at least six times the 10th percentile. Reject duplicate audio digests.
4. Save the first onset, the midpoint between adjacent word boundaries and the last offset in milliseconds. Echo uses these estimates for highlighting and word replay. The actual decoded frame count determines when recording ends.

The 20 topic groups include the handpicked start set. The other groups use keywords, so a sentence may fit another topic too. A1 is a vocabulary-based estimate. The collection has no formal CEFR rating. A transcript match cannot establish naturalness, translation accuracy or exact word boundaries. The full collection still needs listening review.

## Credits and reuse

German and English text comes from [Tatoeba](https://tatoeba.org/en/downloads) under [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/). The catalog preserves both authors and sentence IDs. Open the **DE** and **EN** links in the practice footer to see the originals. The catalog adds topic labels and timing data.

The recordings come from driini (1,332), gretelen (1,113), MisterTrouser (567), Yeti (338), moskytoo (60) and peschiber (11). The catalog records each speaker, audio ID, license and digest. Of these recordings, 905 use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and 2,516 use [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Keep the complete audio collection for noncommercial use. See [Tatoeba’s terms](https://tatoeba.org/en/terms_of_use) and the [attribution FAQ](https://en.wiki.tatoeba.org/articles/show/faq).
