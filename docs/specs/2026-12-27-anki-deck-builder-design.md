# German Anki deck builder

**Requirements · revised 29 December 2026 · Website project 03**

I want to choose a few useful German words, make cards I understand without translating, and import the same growing deck into Anki every day. If I stop halfway through, I want to pick up at the exact word I left.

## What we have decided

- Offer all 5,432 frequency-ranked headwords at once. Treat B2 coverage as a separate question.
- Make it easy to see what is left, what I ignored and what I added.
- Let me search and choose today's words first. Then help me make cards one word at a time.
- Generate our own pictures for the exact meaning being learned. Keep the deck entirely in German.
- Include a picture, existing human audio, IPA, sentence usage and relevant grammar on every card. Find recordings and review them. Never synthesize speech.
- Make the whole workflow usable from the keyboard, including image direction, corrections, recovery and export.
- Keep one growing deck. Anki handles study, scheduling and review history.

The [local builder guide](../../wortpost/README.md) records current behavior. Additional review and editing features below are design goals.

## What makes a good card?

**Give me one thing to recall and a fair way to check it.** First teach me the meaning in the builder. Show me the picture, the German expression and a short, natural example together. Then hide the answer and let me try the actual card before I approve it.

### One meaning, two ways to recall it

Create one Anki note per meaning. By default it produces two sibling cards, **Sprechen** and **Verstehen**. Approve the material once. Each direction has its own review history. Five new meanings create ten cards. Practice either direction independently through the Text and Audio subdecks.

| Card          | Before reveal                                                                                            | What earns a pass                                                                          |
| ------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **Sprechen**  | Show a picture of a single key. Ask _Was ist das? Mit Artikel._ Keep the audio, spelling and IPA hidden. | Say _der Schlüssel_ aloud. A wrong article needs another try.                              |
| **Verstehen** | Play the sentence at 0.8×. When it ends show _Hier ist mein ____._ Hide the clue on replay.              | Picture the right object or point to it before the reveal. No translation or article test. |

Both answers show the same material. Put the expression and picture first, with pronunciation and usage beneath. Let me replay each available recording separately.

> **der Schlüssel** · [ˈʃlʏsl̩]
>
> **Plural** · die Schlüssel
>
> Hier ist mein **Schlüssel**.

The IPA describes the headword. The answer shows the article even when the [recording](https://commons.wikimedia.org/wiki/File:De-Schl%C3%BCssel.ogg) contains only _Schlüssel_. Use the [dictionary entry](https://de.wiktionary.org/wiki/Schl%C3%BCssel) to check pronunciation and forms. The plural and example support learning. Neither is an extra test.

For verbs, show the infinitive, useful forms and any required pronoun or preposition. For adjectives, show a common contrast when helpful. For fixed expressions, show the whole phrase. Keep extra grammar below the example. For ambiguous audio such as _Bank_, use a recorded sentence that establishes the intended sense. Skip that direction if the only available cue gives away the answer or leaves the meaning unclear.

Make **Sprechen** the first template. Recommend [Anki's sibling burying options](https://docs.ankiweb.net/manual/deck-options#burying) for new, review and interday learning cards so one answer is less likely to prime the other. The learner controls these settings in Anki. Avoid a fixed promise about which card will appear tomorrow.

[Yanagisawa's small experiment](https://www.jstage.jst.go.jp/article/katejournal/30/0/30_11/_article/-char/en) found a production advantage from practicing production with invented words. It did not establish the best number of cards for a German beginner. Try the second direction because it tests understanding speech without spelling cues.

### What changes with the word type?

The [six card designs](2026-12-27-german-cards-design.md) pair each speaking prompt with an existing human recording for listening. The examples include image briefs, IPA, relevant forms and a rule for grading each direction.

| Type          | Speaking target                           | Listening task                   |
| ------------- | ----------------------------------------- | -------------------------------- |
| Nomen         | _der Schlüssel_ with its article          | Identify the object.             |
| Verben        | _Ich stehe früh auf_ with both verb parts | Picture the action.              |
| Adjektive     | _kalt_ in contrast to _warm_              | Choose clothing for the weather. |
| Adverbien     | _gestern_ relative to _heute_             | Locate the day.                  |
| Präpositionen | _auf dem Tisch_ in answer to _Wo?_        | Show the spatial relationship.   |
| Redemittel    | _Guten Abend!_ when arriving              | Identify the social situation.   |

Reject a prompt like _Ich trinke ___._ Water, coffee and tea all fit. Even a picture of a glass may suggest _das Glas_ instead of _das Wasser_. Ask _Was trinkt sie?_ and show someone pouring from a tap and drinking. If two ordinary answers still fit, accept both explicitly or change the cue.

- Use familiar words around the new one. Offer **Einfacher** to simplify a sentence and **Verstehe ich nicht** to try another example or picture. A word in the deck may still be unfamiliar.
- For a difficult idea, try a short exchange or contrast. If a beginner cannot understand it yet, defer it. Avoid translating or replacing one unfamiliar word with a harder definition.
- Show a verb in a useful phrase, including its preposition or reflexive pronoun where needed. Check gender, plural, inflection and word order against a reliable lexical source. Flag uncertain forms for verification before approval.
- Keep both sides, hints, image text, alternative text, field names, tags and deck name in German. Never export generation instructions, draft comments or translations. Use simple German for the builder controls too.
- Prefer active recall. [Karpicke and Roediger](https://pubmed.ncbi.nlm.nih.gov/18276894/) found a delayed recall benefit from repeated retrieval of foreign vocabulary. The particular templates above are design proposals to test with the learner.

## The daily session

### 1. Wörter auswählen

Start a new deck or restore a Wortpost package when this browser has no history. Otherwise resume the saved session. Show the full catalog as a flowing wall of individual words. Color each word by state. Support hover details, zoom, scrolling, rank jumps and a replay of stamps earned over time. Offer a compact list with the same search and filters.

Search across ranks and states. Accept _Schluessel_ and _Schlüssel_. Keep selection across searches. Each word has two actions. Select adds it to **Heute**. Ignore removes it from the queue and moves it to the end of the results. Both actions are reversible.

Open **Heute** to draft selected words only. Keep the queue across the top and open the active draft on return.

### 2. Karten erstellen

Keep the current expression, sense and position visible, for example **3 von 7 · die Bank · im Park**. Resolve ambiguous meanings before drafting. Put the proposed card in the center. Keep the editing controls and remaining words secondary.

1. Find recordings for the chosen sense. Propose a recorded example where possible. Check the IPA and relevant forms. Let me edit each field and choose the directions to practice.
2. Generate an original picture from the agreed scene or attach one we generated separately. Show the result in the card at review size. Let me change the scene, compare versions, choose one or return to an earlier version. Keep my text edits intact.
3. Preview each chosen direction as it will appear and sound in Anki. Hide editor clues and reveal the back on demand. Let me revise, approve the pair, defer or ignore. Show the number of cards that approval adds.
4. Save approval and move to the next word. When I finish, show what I added, deferred and left unfinished, with a direct route back to any draft.

### Finding real recordings

1. **Search in two groups.** For **Wort**, look up the German Wiktionary pronunciation and its Wikimedia Commons file, then search [Lingua Libre](https://commons.wikimedia.org/wiki/Category:Lingua_Libre_pronunciation-deu) for alternatives. For **Satz**, search the German side of [Echo's A1 catalog](../shadowing/library.md) first, then [Tatoeba's recorded sentences](https://tatoeba.org/en/downloads). Also allow a local human recording with source details.
2. **Choose the example before making the picture.** Rank the right sense and spoken form first, then short natural sentences with familiar vocabulary. Prefer a full recording over a word cut from running speech. Never splice in a missing article. If there is no useful recorded sentence, write a simple example and keep the word audio.
3. **Listen before accepting.** Show the exact transcript, speaker, regional variety if known, source and license for each candidate. Compare clips, replay and reject unclear, synthetic, clipped or mismatched speech. Check that the IPA matches the pronunciation heard. A database hit alone never approves a recording.
4. **Preserve credits.** Check permission to package each file. Store the source link, ID, creator, license link and changes separately for text and sound. Keep attribution in **Quellen** and in the exported note metadata. Leave the card faces and previews free of credits. Flag restrictions such as noncommercial use. Exclude candidates with unclear reuse terms.
5. **Handle gaps.** Aim for both recordings. Require at least one approved human clip per card. A sentence alone works if the target is audible and clear in context. Label it **Satz**. Never imply that it is an isolated headword. If neither clip works, keep the draft under **Ton fehlt**, continue with the queue and retry later. Never export a silent card.
6. **Keep matches current.** Editing a recorded sentence invalidates its audio match. Changing the headword or sense reopens pronunciation and recording review. Keep the last approved version available for export until the revision passes.

For _Schlüssel_, compare [Jeuwre's word recording](https://commons.wikimedia.org/wiki/File:De-Schl%C3%BCssel.ogg) (CC BY-SA 4.0) with the sentence [Hier ist mein Schlüssel.](../../site/echo/audio/479879.mp3) (Tatoeba text 479879 by Espi, audio 36010 by gretelen, CC BY-NC 4.0 for the recording). These are candidates awaiting listening review.

### Directing the picture

Describe the subject, action, setting and the detail that distinguishes this meaning. For _die Bank_ in a park, show the bench clearly, with its seat and backrest visible. Keep the park in the background. For the financial institution, use a different scene and a separate card.

- Generate for the selected sense. Avoid stock search, written labels, logos, watermarks and distracting objects. Make the key detail readable at phone size.
- Default to the front for an object or visible action. Use the back if the picture would give away the task. For a grammar prompt, illustrate the example on the back. Keep the card in draft until the picture is ready.
- Keep the chosen image until I approve a replacement. A change of meaning requires a fresh check of the text and picture. Revising the sentence alone must not trigger another image charge.
- Show progress, allow cancellation and retry, and let me work on another word while waiting. A late result belongs to the originating draft and must never overwrite a newer choice. Disclose remote processing and any cost before generation. Keep provider secrets off the public site.

### 3. Stapel exportieren

Export one cumulative **Wortpost.apkg**. Each stamp adds a speaking card in **Text** and a listening card in **Audio**. A single **Fortschritt** card shows totals and dated decisions. It carries a restorable snapshot of the queue, drafts, ignored words, minted stamps and media. Keep Anki study history separate.

## Keyboard behavior

Follow the [keyboard guide](../../wortpost/README.md#keyboard). Keep focus visible, separate from selection and reachable by Tab. Hold **?** for shortcuts. Avoid moving focus on asynchronous completion.

## Building the word list

Use ranks 1–5,432 of the 2026 Shiberu list. Audit everyday A1 situations such as shopping, transport and appointments.

| Question                   | Proposed evidence                                                                                               | How to use it                                                                                                                                                                              |
| -------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| How frequent is this word? | [Shiberu German frequency list](https://shiberu.app/german-frequency-list)                                      | Preserve spelling, rank, attribution and the CC BY-SA 4.0 license.                                                                                                                         |
| When might I meet it?      | [DAFlex](https://cental.uclouvain.be/cefrlex/daflex/)                                                           | Compare frequencies in learner reading material by level. Its [download page](https://cental.uclouvain.be/cefrlex/download/) omits German. Verify access and reuse before depending on it. |
| What did we miss?          | [Goethe Start Deutsch 1](https://www.goethe.de/pro/relaunch/prf/de/A1_SD1_Wortliste_02.pdf)                     | Audit the first release against the roughly 650 words and everyday themes. Document gaps and exclusions. Write our own examples.                                                           |
| What does B2 mean here?    | [CEFR vocabulary range](https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4#page=131) | Check coverage of general topics, useful combinations and the learner's own interests. A rank cutoff cannot establish proficiency.                                                         |

Keep frequency and suggested level separate. Assign levels by reviewing usage and situations, flag estimates and leave unknowns visible. Include useful expressions such as _Wie viel kostet das?_ and _auf den Bus warten_. Keep function words available in context even if they rank higher than every concrete noun.

Before releasing a level, record source versions, reuse terms, inclusion rules, counts by topic and part of speech, gaps and reviewed examples. Audit duplicates, proper names, spelling variants and bad dictionary forms. Publish coverage against named benchmarks. Avoid claiming all B2 vocabulary is complete.

## What the builder remembers

Store choices, drafts, the active word and map position locally. Store media in IndexedDB. A fresh deck starts with every word open. Keep ignored words visible at the end. **Zurücklegen** removes a word from today and keeps its draft. Midnight never discards work.

Warn about storage failures. Validate backups and confirm replacement of existing progress. Keep personal decks out of the public repository.

## One deck across imports

An Anki note holds the data from which Anki creates cards. Keep stable deck, note type, field, template and note identities across edits, catalog updates, browser restores and exports. Give a genuinely new exercise its own identity. Keep modification times unchanged for unchanged content.

- Bundle approved pictures and audio once per file so both directions work offline. Give changed media a new filename and update the existing note. Reference unfinished media on the progress note and exclude unused alternatives. Report missing media by word before export.
- Export without review history or scheduling. Target Anki Desktop first. Document the tested version and import settings. [Anki's package importer](https://docs.ankiweb.net/manual/importing/packaged-decks) considers note age, note type and user settings when updating. Keep the template stable and explain that editing the same content in Anki can cause conflicts.
- Distinguish approved, included in a successful export and manually confirmed as imported. The builder cannot observe an external import or later deletion. A failed export must leave all changes pending.
- Leave two-way sync, deletion from Anki, automatic grading, shared accounts and separate daily decks outside the first release.

## Acceptance checks

1. **Keyboard alone.** Find _Schlüssel_ via _Schluessel_, select it, filter for verbs, add _aufstehen_, ignore another entry and undo. Reorder, edit a scene, compare two images, preview, approve, defer and export without a pointer. Typing _Was ist das?_ triggers no shortcut.
2. **Interruption.** Close the tab halfway through the second word. Resume tomorrow with the same draft, picture, queue order and focused item. Restore a backup into a clean browser and check the same state.
3. **Meaning.** Approve the park bench and leave the financial sense open. Check that the counts agree and the second meaning still appears under **Offen**. Searching _ging_ finds _gehen_ without adding a duplicate.
4. **Picture failure.** Retry a failed generation, move to another word and return. Confirm that the right draft gets the result, earlier choices survive and unapproved artwork stays out of the package.
5. **Beginner review.** Try the six pairs at phone size with no editor visible. Say what each asks for and check the answer without English. Revise any confusing cue. Inspect all exported fields and pictures for English and answer leaks.
6. **Recordings.** Test word only, sentence only, both and neither. Check that missing audio keeps the draft pending. Edit a sentence and verify that the old clip cannot play against the new text. Confirm no speech plays before revealing a production answer. Listen to both directions offline and check credits.
7. **Real Anki import.** In a test profile, import three paired notes, study one card and record its due date, interval and review history. Import the same file twice. Then add two notes, replace one picture and correct one sentence. Import again. Expect one parent deck, five study notes, ten learning cards, one progress card, the revised content, working offline pictures and recordings and unchanged study progress. Repeat after restoring the builder backup.

## Decisions for the first trial

- Try the six sample meanings in both directions. Does listening reveal any words I can say but fail to recognize? Does the extra practice justify the review time?
- Compare a bare word with a short sentence as a listening cue. Record how often we find usable human audio for each.
- Which picture style makes the meaning clearest at small sizes? Compare a plain illustration and a realistic everyday scene using the same words.
- Try local Codex drafting and original illustrations. Check the listening cue on the learner’s Anki client.
