# Ahki (أحكي): project specification

This document describes a personal web app for learning spoken **Jordanian Arabic** before a trip to Jordan. It is self-contained: an engineer or an LLM with no prior context should be able to understand the goals, the language-specific background, the architecture and the conventions from this file alone, and extend the project without breaking its assumptions.

The name is Jordanian for "(to) speak" (*a7ki*).

---

## 1. Purpose and scope

### 1.1 The problem

Mainstream language apps teach **Modern Standard Arabic (MSA)**, the formal written language. Nobody in Jordan speaks MSA in daily life. A tourist who learns MSA sounds like a newsreader, and much of what they learn (question words, "want", negation, the future tense, common nouns) differs from what people actually say. There are almost no apps for the Jordanian dialect.

### 1.2 The user

- A single adult learner: an English speaker, a beginner in Arabic, and technically capable (they run the app locally with `npm`).
- Preparing for a guided trip to Jordan (Amman, Petra, Wadi Rum) in late March 2027. The departure date is configurable in Settings and defaults to `2027-03-25`.
- The app is used **before** the trip, at home and online. **Offline support is out of scope.** Audio streams on demand, with no service worker and no audio caching beyond an in-memory server cache.

### 1.3 Goals, in priority order

1. Speak and understand everyday tourist interactions in Jordanian dialect.
2. Read Arabic script well enough to read signs and menus and recognise words.
3. Know the fixed politeness exchanges, which carry great social weight.
4. Recognise the rural/Bedouin variants heard around Petra and Wadi Rum.

### 1.4 Non-goals

- Fluency, literary Arabic, or MSA grammar. Case endings and the formal verb system are out of scope.
- Multi-user accounts, sync, or hosting. This is a single-user local app.
- Offline/PWA support (see 1.2).
- Writing Arabic by hand to a graded standard. Tracing practice exists, but nothing is checked.

---

## 2. Linguistic background (required reading)

Changes to the content are only correct if they respect these facts.

### 2.1 Diglossia: read MSA, speak dialect

- **Written** Arabic in Jordan (signs, menus, official text) is mostly MSA.
- **Spoken** Arabic is dialect. Jordanian is a **South Levantine** dialect, closest to Palestinian and further from Syrian and Lebanese.
- Informal written dialect (texting) is often in **Arabizi**: Latin letters with digits for sounds English lacks.

So each item in the app carries three things: Arabic script for reading, Arabizi for pronunciation, and the MSA equivalent where it differs. The MSA form is shown so the learner can recognise it, and so they don't mistake the dialect form for an error.

### 2.2 Urban vs rural speech

The key internal split is the letter **ق (qaaf)**:

| Variety | ق is pronounced | "coffee" قهوة | "heart" قلب |
|---|---|---|---|
| MSA | deep uvular *q* | qahwa | qalb |
| Urban Amman | glottal stop (*2*) | 2ahwe | 2alb |
| Rural / Bedouin (Petra, Wadi Rum) | hard *g* | gahwe | galb |

The **urban form is the default** everywhere in the app. The rural form is stored as an optional variant (`Rendering.rural`) and shown when the `showRural` setting is on.

Other MSA→Jordanian sound shifts, recorded in the letter notes:
- ث (*th* as in "thin") → usually *t* (sometimes *s*): ثلاثة → *tlaate*.
- ذ (*th* as in "this") → usually *d* or *z*: هذا → *hada*.
- ظ → usually emphatic *d* or *z*.
- Final ة (taa marbuta) is often said *-e* rather than *-a*.
- ج is *j* (as in "jam"), never Egyptian *g*.

### 2.3 Gender agreement

Second-person forms change with the **addressee's** gender: *keifak* (to a man) vs *keifik* (to a woman), *tislam* vs *tislami*. Some phrases change with the **speaker's** gender: *aasef* / *aasfe* ("sorry"), *mish faahem* / *mish faahme* ("I don't understand").

- Addressee variants are data (`Phrase.addressee`), selected by the `addressee` setting.
- Speaker variants are **not** modelled as data. The seed content gives the male-speaker form, and the `notes` field gives the female form. (The current learner is male. Modelling speaker gender is a possible future change; see §11.)

### 2.4 Key Jordanian grammar that MSA apps don't teach

| Pattern | Jordanian | MSA equivalent |
|---|---|---|
| Present / habitual | **b-** prefix: *ba7ki* "I speak" | bare imperfect: *a7kī* |
| Want | **bidd-** + possessive suffix: *biddi* "I want" | *urīdu* |
| Negation | **ma** (verbs, bidd-), **mish** (adjectives, nouns, participles) | *lā*, *laysa*, *lam* |
| Future | **ra7** + verb: *ra7 aroo7* "I'll go" | *sawfa* / *sa-* |
| There is | **fi** / **ma fi** | *yūjad* / *lā yūjad* |
| What / where / why / how much / now | *shu / wein / leish / 2addeish / halla2* | *mādhā / ayna / limādhā / kam / al-ān* |
| This | *hada* (m), *hadi* (f), *hadol* (pl) | *hādhā, hādhihi, hā'ulā'* |

### 2.5 Politeness formulas

Levantine social life runs on **fixed call-and-response pairs**: someone says one line, and there is one conventional reply. Answering correctly and quickly matters socially more than vocabulary size. This is a first-class content type (`ResponsePair`), with its own module and review card. Examples:

- *mar7aba* → *mar7abtein*
- *saba7 il-kheir* → *saba7 in-noor*
- *ya3teek il-3aafye* (said to anyone working) → *allah y3aafeek*
- *sa7tein* (enjoy your food) → *3ala 2albak*

---

## 3. Conventions

### 3.1 Arabizi (romanisation) convention

The app uses one consistent learner-friendly Arabizi. **All new content must follow it.**

| Symbol | Arabic | Sound |
|---|---|---|
| `2` | ء, and urban ق | glottal stop |
| `3` | ع | ayn (voiced pharyngeal) |
| `7` | ح | breathy pharyngeal h |
| `kh` | خ | as in Scottish "loch" (`5` is accepted in letter notes only) |
| `gh` | غ | gargled r |
| `sh` | ش | sh |
| `g` | rural ق | hard g |
| doubled vowel (`aa`, `ee`, `oo`) | long vowel | |
| doubled consonant | shadda (geminate) | |
| `ei` | diphthong / long e | *keif*, *wein*, *kheir* |

- Emphatic consonants (ص ض ط ظ) are **not** distinguished in Arabizi; they appear as plain `s d t d/z`. The Sounds module teaches that contrast by ear.
- The `<Arabizi>` component highlights the digits `2 3 5 7` as distinct "letters" (olive tint, with a tooltip naming the sound). It's the app's signature visual detail, so keep it.
- The `ḥ`-style academic transliteration is **not** used.

### 3.2 Arabic script

- Jordanian spelling of dialect words: هادا (not هذا), هلأ, قديش, منيح.
- Diacritics (harakat) are generally omitted, as in real-world text. The Reading module is the exception: its words are fully marked.
- Arabic is always rendered through the `<Ar>` component, which sets `lang="ar-JO"`, `dir="rtl"` and `unicode-bidi: isolate` and uses the Noto Naskh Arabic font.
- English prose that contains Arabic must be rendered through `<Mixed text=…>`, which wraps each Arabic run in `<Ar>`. Without it, bidi reordering moves neighbouring punctuation to the wrong side.

### 3.3 Content status

Every `Phrase` has `status: 'draft' | 'native-checked'`. **All seed content is `'draft'`**: Claude wrote it, and no native speaker has verified it. The UI shows an "Unchecked" badge on drafts. Only a human who has checked an item with a native Jordanian speaker should flip it to `'native-checked'`. An LLM editing content must never mark items as checked.

### 3.4 Stable IDs

Review history (FSRS state) is keyed by `"<kind>:<id>"`, e.g. `phrase:how_much`. **Never rename or reuse an existing id.** Content can otherwise be edited freely. To retire an item, remove it from scenarios and leave the id unused.

---

## 4. Tech stack

| Concern | Choice |
|---|---|
| Frontend | React 19 + TypeScript (strict, `verbatimModuleSyntax`, `erasableSyntaxOnly`), Vite 8 |
| Routing | `react-router-dom` v7, **HashRouter** (no server routing needed) |
| Spaced repetition | `ts-fsrs` (FSRS algorithm), retention target 0.9, fuzz on |
| Persistence | `localStorage` only |
| Backend | One dependency-free Node ≥20 ESM file (`server/index.mjs`) using `node:http` and global `fetch` |
| Text-to-speech | Azure Speech neural voices `ar-JO-TaimNeural` (male) and `ar-JO-SanaNeural` (female) |
| Speech recognition | Browser Web Speech API, `lang = 'ar-JO'` (Chrome/Edge/Safari) |
| LLM | Anthropic Messages API, default model `claude-sonnet-5-5` |
| Tests | Vitest |
| Lint | oxlint |
| Dev orchestration | `concurrently` runs the API and Vite together |

Fonts (Google Fonts, loaded in `index.html`): **Atkinson Hyperlegible** for Latin text and **Noto Naskh Arabic** for Arabic.

---

## 5. Repository layout

```
.
├── index.html               Fonts, title, favicon, #root
├── vite.config.ts           React plugin; proxies /api → http://localhost:8787
├── package.json             Scripts: dev, web, api, build, test, typecheck, lint, preview
├── Dockerfile               Production image: server/ + dist/ only
├── compose.yaml             Runs the image on the NAS
├── .github/workflows/       Checks, then builds and publishes the image
├── .env.example             AZURE_SPEECH_KEY, AZURE_SPEECH_REGION, ANTHROPIC_API_KEY, ANTHROPIC_MODEL
├── README.md                Quick start
├── spec.md                  This file
├── public/favicon.svg       ع on Petra rose
├── server/
│   └── index.mjs            API server: /api/tts, /api/roleplay, /api/health; serves dist/ in production
└── src/
    ├── main.tsx             React root
    ├── App.tsx              Shell: nav + routes
    ├── state.tsx            AppProvider context: settings + FSRS deck
    ├── components.tsx       Shared UI: Ar, Arabizi, Mixed, PlayButtons, SayIt, PhraseRow, useRendering
    ├── index.css            Design tokens and all styles (no CSS framework)
    ├── data/
    │   ├── types.ts         The content model (§6)
    │   ├── phrases.ts       Phrase bank (80 phrases) + phraseById map
    │   ├── curriculum.ts    Response pairs, minimal pairs, grammar patterns, scenarios
    │   └── letters.ts       30 letters (28 + ة + ء) in teaching order
    ├── lib/
    │   ├── arabic.ts        Positional forms, normalisation, similarity
    │   ├── dialectCheck.ts  MSA/Egyptian drift detector
    │   ├── speech.ts        speak() and listen()
    │   ├── srs.ts           FSRS deck: load/save/enrol/grade/dueQueue/previewIntervals
    │   └── lib.test.ts      Unit + content-integrity tests
    └── modules/             One component per route (§8)
        ├── Home.tsx  Script.tsx  Sounds.tsx  Grammar.tsx  Pairs.tsx
        ├── Scenarios.tsx  Review.tsx  Roleplay.tsx  Settings.tsx
```

---

## 6. Content model (`src/data/types.ts`)

All content is static TypeScript data compiled into the bundle. There is no database.

```ts
type Gender = 'm' | 'f';

interface Rendering {
  arabic: string;                                // Arabic script, Jordanian spelling
  arabizi: string;                               // per §3.1
  rural?: { arabic: string; arabizi: string };   // only when it differs (usually ق → g)
}

interface Phrase {
  id: string;                                    // stable, snake_case
  english: string;
  jo: Rendering;                                 // default form (masculine addressee where relevant)
  addressee?: Partial<Record<Gender, Rendering>>;// override when addressing m / f
  msa?: string;                                  // MSA equivalent, only where it differs
  notes?: string;                                // usage tips; may contain Arabic (render via <Mixed>)
  tags: string[];                                // topic tags: core, greetings, numbers, taxi, souq, ...
  audio?: string;                                // URL to a native recording, e.g. /audio/how_much.mp3
  status: 'draft' | 'native-checked';
}

interface ResponsePair { id; context: string; opener: Phrase; reply: Phrase }

interface Letter {
  id; char: string; name: string;                // name in Arabizi, e.g. '3ein'
  sound: string;                                 // English description incl. Jordanian shifts
  arabizi: string;
  connectsLeft: boolean;                         // false for ا د ذ ر ز و (and ة ء)
  group: number;                                 // teaching group 1–7
  example?: { arabic; arabizi; english };
}

interface MinimalPair {
  id; contrast: string;                          // format exactly 'X vs Y' (split on ' vs ')
  a: { arabic; arabizi; english }; b: { ... };
  tip: string;
}

interface GrammarPattern { id; title; explanation: string; examples: Phrase[] }

interface Scenario {
  id; title; blurb: string;
  phraseIds: string[];                           // must exist in phrases.ts (tested)
  persona?: string;                              // present ⇒ playable in Role-play
}

type CardKind = 'phrase' | 'pair' | 'letter';
interface CardRef { kind: CardKind; id: string }
```

**Resolving the displayed form:** `useRendering(phrase)` returns `phrase.addressee?.[settings.addressee] ?? phrase.jo`. Every display of a phrase goes through it.

### 6.0 Imported phrases

`src/data/imported.ts` is generated by `scripts/import-wiktionary.mjs` from the rows marked `keep` in `import/wiktionary.csv`; never edit it by hand. It exports `importedPhrases` (ids `wk_*`, always `draft`, with a `source`), `importedTopics` (scenarios without a persona, listed under "More phrases") and `recordings` (native audio for hand-written phrases). `phrases` is `ownPhrases` plus these. `toArabizi` in `src/lib/transliterate.ts` converts Wiktionary's transliteration to §3.1 and rejects characters it doesn't know. CC BY-SA requires the Credits section in Settings and the "Native audio" badge links. See the README for the workflow.

### 6.1 Seed content inventory

- **Letters (30):** 7 shape-family groups. (1) ا ب ت ث ن ي, (2) ج ح خ, (3) non-connectors د ذ ر ز و, (4) س ش ص ض, (5) ط ظ ع غ, (6) ف ق ك ل م ه, (7) ة ء.
- **Phrases (80):** tags `core`, `greetings`, `numbers` (1–10, 20, 50, 100, dinar, half), `taxi`, `souq`, `restaurant`, `petra`, `wadi-rum`, `time`.
- **Response pairs (10):** hello, salaam, morning, evening, how-are-you, welcome, ya3teek il-3aafye, tislam, goodbye, sa7tein.
- **Minimal pairs (7):** ح/ه, ح/خ, ع/ء, ص/س, ط/ت, ض/د, ق/ك.
- **Grammar patterns (9):** pronouns, b- prefix, bidd-, ma vs mish, fi, possessive suffixes, demonstratives, question words, ra7 future. Their examples are inline `Phrase` objects tagged `grammar` (ids `g_*`) and are **not** in the phrase bank or the review deck.
- **Scenarios (8):** `sc_core`, `sc_numbers`, `sc_time` (no persona); `sc_taxi`, `sc_souq`, `sc_restaurant`, `sc_petra`, `sc_rum` (with role-play personas; the Petra and Wadi Rum personas use the rural *g*).

---

## 7. Core libraries

### 7.1 `lib/arabic.ts`

- `positionalForms(char, connectsLeft)` returns the isolated, initial, medial and final forms. They're built with the **zero-width joiner** (U+200D) rather than Unicode presentation-form code points, so the font shapes them the way it would in running text. For non-connectors, initial = isolated and medial = ZWJ + char.
- `stripDiacritics(s)` removes U+064B–065F, U+0670 and tatweel U+0640.
- `normaliseArabic(s)` strips diacritics, folds أ إ آ → ا, ى → ي and ة → ه, removes punctuation and collapses whitespace.
- `similarity(a, b)` returns 0–1: 1 − Levenshtein distance / max length, after normalisation. Used to score speech recognition.
- `normaliseArabizi(s)` lowercases and strips hyphens, apostrophes and punctuation. It's currently unused and reserved for typed-answer drills.

### 7.2 `lib/dialectCheck.ts`

`checkDialect(text): DialectHit[]` flags words that indicate drift out of Jordanian:
- **MSA markers:** سوف, ليس, لست, ماذا, لماذا, أين, هذا, هذه, الآن, أريد, كيف حالك, نعم, جدا, يوجد, لا يوجد.
- **Egyptian markers:** إزيك/ازيك, عايز/عاوز, دلوقتي, كده, فين, ده.
- Matching is on whole words after diacritics are stripped, with optional و/ف proclitics.
- إيه is deliberately **excluded**: it's Egyptian "what" but Levantine "yes", so it would cause false positives.
- Each hit carries `{ word, why, kind: 'msa' | 'egyptian' }`.
- A test asserts that **every seed phrase passes the check**. Adding a marker that matches legitimate Jordanian (e.g. a bare لا) would break that test, which is intended.

### 7.3 `lib/srs.ts`

- The deck is `Record<string, Card>` keyed `"kind:id"` and stored in `localStorage['jo-arabic.srs.v1']`. Date fields are revived on load.
- `enrol(deck, refs)` adds new empty cards and never overwrites existing ones.
- `dueQueue(deck, now, maxNew = 10)` returns due review cards (oldest due first), then up to 10 new cards.
- `grade(deck, ref, Rating)` returns a new deck. It's immutable.
- `previewIntervals(deck, ref)` returns labels like `1m`, `6m`, `10m`, `7d` for the four grade buttons.
- `load` and `save` accept an injectable `Storage`, for tests.

### 7.4 `lib/speech.ts`

`speak(text, { audio?, voice?, rate? })` tries three sources in order:
1. `audio` URL, a native recording on the phrase. Always preferred.
2. `POST /api/tts`, Azure. On any failure it falls through.
3. Browser `speechSynthesis`, preferring an `ar-JO` voice, then any `ar*` voice.

Calling `speak` again stops any audio that is still playing. "Slow" playback uses `rate: 0.7`, sent as SSML prosody for Azure or as `playbackRate` for recordings.

`listen(lang = 'ar-JO')` makes one Web Speech recognition pass and resolves with up to 5 alternative transcripts. `canRecognise()` gates every recording UI.

**Known limitation:** TTS voices, even Jordanian-locale ones, tend to read text with MSA-leaning pronunciation and may blur the contrasts the Sounds module teaches. Native recordings are the intended long-term source for core items.

### 7.5 `reading.ts` (sight reading)

`ReadingWord.marked` is the single source: fully marked script, following Jordanian speech (ـِة for *-e*, an opening sukoon for clusters).

- `read(marked)` derives the Arabizi (§3.1), syllables with stress, one `Sound` per letter, and `spoken`, the text sent to TTS, where urban ق is respelled as hamza.
- `misreadings(marked, marksShown)` generates plausible slips (confusable letter, wrong short vowel, wrong length, shadda). It drops any that sound the same as the word or another option, or that land on a rude word.
- `makeOptions()` picks the right answer plus three slips. `explain()` describes a letter in context, e.g. ي as consonant, long vowel or blend.

Tests check that derived Arabizi matches the phrase bank and letter examples, and that every word yields four distinct options with marks on or off.

---

## 8. Application modules (routes)

The shell (`App.tsx`) has a 220px left sidebar nav on desktop. Below 760px it becomes a horizontally scrolling bottom bar. The Review link shows a due-count badge.

| Route | Module | Behaviour |
|---|---|---|
| `#/` | **Home** ("Today") | Phrase of the day, chosen deterministically as `phrases[dayIndex % n]`, in large script with Arabizi, English and playback. A countdown to the trip date, the due count, a **Start review** button, and the suggested learning path in order: Script → Sounds → Reading → Grammar → Replies → Phrasebook → Role-play. |
| `#/review` | **Review** | The FSRS session. The queue is snapshotted on mount. Three card renderers: **phrase** (English → produce Arabic, with optional *Say it* before revealing), **pair** (the opener auto-plays → produce the reply), **letter** (glyph → name and sound). Space or Enter reveals; keys 1–4 grade Again, Hard, Good, Easy. Grade buttons show the next interval. |
| `#/script` | **Script** | A detail panel for the selected letter: name, Jordanian pronunciation, Arabizi, the 4 positional forms (shown RTL), an example word with audio, and a **trace pad** (canvas, pointer events, faint guide glyph redrawn once fonts load, Clear button). Below it, a letter grid per group with "Add group to review". |
| `#/sounds` | **Sounds** | One section per minimal pair: a tip, both words with audio, and a **"Play a mystery word"** ear test (random pick, the learner chooses which word, running score per pair). Not enrolled in FSRS. |
| `#/reading` | **Reading** | Sight-reading drill in 5 levels. Shows a word in script; the learner picks from 4 readings, each with Arabizi, English syllables and audio (keys 1–4, Enter for next). The reveal gives the meaning, why the chosen answer was wrong, and each letter with its marks. A "Marks off" mode hides the harakat and offers only wrong answers the bare letters rule out. Missed words return after three others. Not enrolled in FSRS. See §7.5. |
| `#/grammar` | **Grammar** | Read-only: each pattern's explanation and an example table (English, Arabizi, Arabic, play). |
| `#/pairs` | **Replies** | Lists every response pair (context, "They say…", "You reply…") with "Add all replies to review". |
| `#/scenarios` | **Phrasebook** index | Lists the scenarios with blurb and phrase count. |
| `#/scenarios/:id` | **Scenario view** | "Add all to review", "Role-play this" (if there's a persona), and a `PhraseRow` per phrase. |
| `#/roleplay?scenario=<id>` | **Role-play** | A persona picker (toggle group), the persona text, and a chat. See §9.2. |
| `#/settings` | **Settings** | Addressee (a man / a woman), voice (Taim / Sana), rural forms (show / hide), departure date, deck size, "Download a backup" (exports the SRS JSON), "Restore from a backup…" (validates the file, previews the changes, then merges it: where both have a card, the more recently reviewed one wins; cards this version doesn't have are skipped), and "Reset review history…", which empties the deck after the learner types "reset" and keeps settings. Restore and reset both offer Undo until the learner leaves the page. |

### 8.1 `PhraseRow` (the main phrase display)

It shows the English (bold), Arabic (large, rose, right-aligned), Arabizi, an optional rural variant with a "Rural / Bedouin" badge, the optional MSA ("MSA, for comparison: …"), and optional notes. Actions: **Play**, **Slow**, **Say it**, **+ Add to review** (shown as "In review" once enrolled), plus an **Unchecked** badge for drafts.

### 8.2 `SayIt`

It records once and picks the alternative transcript with the highest `similarity()` to the target. At 75% or above it shows the result in olive (success); below that, in red. It renders nothing when recognition is unsupported.

---

## 9. Server API (`server/index.mjs`)

A dependency-free Node HTTP server on `API_PORT` (default **8787**). Vite proxies `/api/*` to it in development. It exists so that **API keys never reach the browser**. A minimal built-in `.env` loader reads `KEY=value` lines and doesn't override variables already set in the environment.

In production the same server serves the built app from `dist/`: hashed `/assets/*` are cached for a year, everything else is `no-cache`, and range requests are supported because Safari needs them for audio files. There is no authentication, so it must only be reachable privately (see "Deploy to a Synology NAS" in the README).

| Env var | Purpose | Default |
|---|---|---|
| `AZURE_SPEECH_KEY` | enables `/api/tts` | unset → 501 |
| `AZURE_SPEECH_REGION` | Azure region | `uksouth` |
| `ANTHROPIC_API_KEY` | enables `/api/roleplay` | unset → 501 |
| `ANTHROPIC_MODEL` | model id | `claude-sonnet-5-5` |
| `API_PORT` | port | `8787` |

Both keys are optional, and the app degrades gracefully without them (§7.4, §9.2).

### 9.1 `POST /api/tts`

- Request: `{ text: string, voice?: 'male' | 'female', rate?: number }`
- Builds SSML (`xml:lang="ar-JO"`, XML-escaped text, `<prosody rate="±N%">`) and posts it to `https://{region}.tts.speech.microsoft.com/cognitiveservices/v1` with output format `audio-24khz-48kbitrate-mono-mp3`.
- Response: `audio/mpeg` bytes, cached in memory keyed by `voice|rate|text`.

### 9.2 `POST /api/roleplay`

- Request: `{ persona: string, vocab: string[], history: {role: 'user'|'assistant', content: string}[], retryNote?: string }`
- The server always **prepends** a synthetic user turn, "(The learner approaches you. Start the conversation.)", so the character speaks first and the message list starts with a user turn. An empty history therefore produces the opening line.
- `retryNote` is appended to the content of the **last** message as a bracketed note to the model. This avoids two consecutive user turns.
- **System prompt rules:** speak only colloquial Jordanian (with an explicit list of MSA → Jordanian substitutions); one or two short sentences; prefer words from `vocab` and introduce at most one new word per turn; stay in character; reply in Arabic even if the learner writes English.
- The model must return **only JSON**: `{ reply, arabizi, english, hint }`. The server extracts the substring from the first `{` to the last `}` and parses it.
- Response: that JSON object.

**Client flow (`Roleplay.tsx`):**
1. On mount, `GET /api/health` → `{ tts, roleplay, model }`. If role-play isn't available, the start button is disabled and setup instructions are shown.
2. `vocab` holds the Arabic forms of every **phrase** card currently in the FSRS deck.
3. After each response, `checkDialect(reply)` runs. If anything is flagged, the client makes **one** retry, with a `retryNote` naming the offending words. If the retry still drifts, the reply is shown with a red "Not Jordanian: …" warning listing each word and the reason.
4. Character replies auto-play through `speak()`.
5. The learner can type Arabic or Arabizi (`dir="auto"`) or dictate with the **Speak** button, which fills the input via `listen()`. A hint shows only under the latest character turn. "Start over" clears the chat. Changing scenario resets the chat.

### 9.3 `GET /api/health`

Returns `{ tts: boolean, roleplay: boolean, model: string }`. Any other route returns 404. Errors return `{ error }` with status 501 (missing key), 502 (upstream failure) or 500.

---

## 10. State and persistence (`state.tsx`)

`AppProvider` exposes `useApp()`:

```ts
{
  settings: { addressee: 'm'|'f', voice: 'male'|'female', showRural: boolean, tripDate: 'YYYY-MM-DD' },
  setSettings(partial),        // merges and persists to localStorage['jo-arabic.settings.v1']
  deck,                        // FSRS deck
  enrol(refs), grade(ref, g),  // update and persist to localStorage['jo-arabic.srs.v1']
  isEnrolled(ref), dueCount,
}
```

The defaults are `{ addressee: 'm', voice: 'male', showRural: true, tripDate: '2027-03-25' }`. Settings merge over the defaults on load, so adding a new setting key is backward compatible.

---

## 11. Design system (`index.css`)

The palette is drawn from Jordan, defined as CSS custom properties, with a dark variant under `prefers-color-scheme: dark` (unless `data-theme="light"`).

| Token | Light | Meaning |
|---|---|---|
| `--limestone` | `#EEF0EC` | page background (Amman's pale building stone) |
| `--surface` | `#F8F9F6` | raised panels |
| `--night` | `#1F2A44` | ink (Wadi Rum night sky) |
| `--muted` | `#5D6474` | secondary text |
| `--rose` | `#A8475C` | Arabic script and primary actions (Petra sandstone) |
| `--olive` | `#56622F` | Arabizi sound digits, success, focus ring |
| `--sand` | `#D6D2C4` | hairlines and borders |
| `--danger` | `#9B2C2C` | warnings, drift flags |

Principles:
- **Arabic script is the hero.** It's always the largest and most coloured element (rose). English is secondary.
- The Arabizi digit highlight (§3.1) is the single signature flourish. Everything else stays quiet: hairline-separated lists rather than card grids, one panel style (`.stage`) for study surfaces, no decorative gradients.
- Sentence case everywhere, with no all-caps labels.
- Accessibility: visible `:focus-visible` outline (olive), keyboard grading in Review, `aria-pressed` on toggles, `aria-live` on the letter detail and the chat, and `prefers-reduced-motion` respected (the only animation is a short reveal).
- Responsive down to phone width. Below 760px the nav moves to a bottom bar.

---

## 12. Testing (`npm test`)

`src/lib/lib.test.ts` covers:
- Positional forms with ZWJ, including the non-connector rules.
- Normalisation (alef and taa-marbuta folding) and the ق/ك similarity check.
- Dialect check: clean Jordanian passes; MSA and Egyptian are flagged with the correct `kind`.
- SRS: enrol → due → grade pushes the due date into the future → save/load round trip revives `Date` objects.
- **Content integrity:** unique phrase and letter ids, every `Scenario.phraseIds` entry exists, response pairs are non-empty, and every seed phrase passes `checkDialect`.

`npm run typecheck` (`tsc -b`) and `npm run build` must both pass. Any content addition must keep the integrity tests green.

---

## 13. Running

```bash
npm install
cp .env.example .env    # optional keys
npm run dev             # Vite on :5173 + API on :8787
```

Production: `npm run build && npm start` serves everything on :8787. Deployment is covered in the README.

Other scripts: `npm run web` (Vite only), `npm run api` (server only), `npm test`, `npm run typecheck`, `npm run build`, `npm run preview`, `npm run lint`.

---

## 14. How to extend

- **Add a phrase:** append `p('<id>', '<English>', r('<arabic>', '<arabizi>'[, rural]), ['<tag>'], { addressee?, msa?, notes?, audio? })` to `phrases.ts` with `status: 'draft'` (the default). Then reference the id from a scenario.
- **Add a scenario:** add to `scenarios` in `curriculum.ts`. Give it a `persona` (one or two sentences: who, where, manner, and urban vs rural speech) to make it playable.
- **Add native audio:** put an mp3 in `public/audio/` and set `audio: '/audio/<id>.mp3'` on the phrase.
- **Add a response pair:** both lines must exist as phrases first (tag `greetings` or similar), then reference them with `ph('<id>')`.
- **Add a dialect marker:** append to `MSA` or `EGYPTIAN` in `dialectCheck.ts` with a `why` naming the Jordanian alternative. Run the tests to confirm no seed phrase now false-positives.
- **New module:** add a component in `src/modules/`, a route and a `NavLink` in `App.tsx`, and reuse `<Ar>`, `<Arabizi>`, `<Mixed>`, `PlayButtons`, `SayIt` and `PhraseRow`.

### Rules for an LLM working on this project

1. Jordanian (urban Ammani) dialect is the target. Never "correct" dialect forms to MSA. If unsure of a dialect form, say so rather than guessing, and leave the item as `'draft'`.
2. Follow the Arabizi convention in §3.1 exactly.
3. Never change existing ids. Never set `status: 'native-checked'`.
4. Render Arabic only through `<Ar>`, and mixed prose only through `<Mixed>`.
5. Keep API keys server-side. The browser only talks to `/api/*`.
6. Keep tests, typecheck and build green.

---

## 15. Known limitations and roadmap

**Limitations**
- All Arabic content is unverified (`draft`). One or two sessions with an Amman-based tutor, to check the content and record the ~200 core items, is the highest-value next step.
- TTS pronunciation leans towards MSA (§7.4).
- Speech-recognition scoring is a string-similarity proxy, not a pronunciation assessment. It cannot judge ع/ح/ق quality directly.
- Speaker gender is handled only through notes (§2.3).
- The trace pad doesn't check stroke order or shape.
- Progress lives in one browser's `localStorage`. It doesn't sync: moving it to another browser means downloading a backup and restoring it there.

**Roadmap ideas**
- Numbers and prices listening drill at natural speed (taxi fares, souq haggling).
- Arabic → English review direction, for listening and reading, alongside the current English → Arabic, which trains production.
- A typed-answer mode using `normaliseArabizi` / `normaliseArabic`.
- A "read the sign" drill using photos of real Jordanian signage and menus.
- Speaker-gender setting with data-level variants.
- Stroke-order checking on the trace pad.
- Pronunciation feedback via forced alignment against native recordings.
