# Ahki (أحكي): Jordanian Arabic

A personal web app for learning spoken Jordanian (Ammani Levantine) Arabic before a trip: script,
sounds, core grammar, call-and-response greetings, a scenario phrasebook, spaced-repetition review,
and an LLM role-play partner that is kept in dialect.

## Run it

```bash
npm install
cp .env.example .env     # optional: add Azure Speech and/or Anthropic keys
npm run dev              # app on http://localhost:5173, API on :8787
```

Both keys are optional. Without Azure, audio uses your browser's own Arabic voice. Without
Anthropic, everything except role-play works.

- **Azure Speech** (free F0 tier is ample): create a Speech resource at portal.azure.com, put the
  key and region in `.env`. Uses the Arabic (Jordan) voices Taim and Sana.
- **Anthropic**: `ANTHROPIC_API_KEY`. Model defaults to `claude-sonnet-5-5`.

Other scripts: `npm test`, `npm run typecheck`, `npm run build`.

### Role-play and the thinking setting

The `/api/roleplay` call in `server/index.mjs` sends `thinking: { type: 'between_tools' }` with
`max_tokens: 1000`. On `claude-sonnet-5-5` that is how thinking is turned off; the model rejects
`{ type: 'disabled' }` with a 400 that names the value to send instead.

Thinking is off because its tokens count against `max_tokens`. With thinking on and the original
limit of 400, the budget could run out before any JSON was written, and role-play failed with
"Unexpected end of JSON input". A one-line reply doesn't need it, and replies come back faster
(about 2 seconds).

If you change `ANTHROPIC_MODEL`:

- The accepted `thinking` values differ between models. If role-play shows a `Claude 400` error
  mentioning `thinking`, use the value the error message suggests, or remove the field.
- If you remove the field or turn thinking on, raise `max_tokens` well above 1000 to leave room
  for the reply. "Claude returned no usable reply (stop_reason: max_tokens)" means the limit is
  too low.

## Deploy to a Synology NAS

Every push to `main` runs the checks, then publishes `ghcr.io/jakeybob/ahki` for Intel and ARM
(`.github/workflows/image.yml`). The NAS runs that image, and Tailscale provides HTTPS, which
browsers require for the microphone features.

### One-time setup

Needs DSM 7.2+, with Container Manager and Tailscale installed.

1. Create `/volume1/docker/ahki` containing `compose.yaml` and a `.env` with your keys. Don't put
   quotes around the values.
2. In Container Manager, choose Project → Create, name it `ahki` and pick that folder. Leave the
   Web Station (web portal) option off, because Tailscale does that job.
3. In the Tailscale admin console, turn on MagicDNS and HTTPS certificates. The NAS's `ts.net` name
   will appear in public certificate logs, but the NAS stays private.
4. Over SSH on the NAS, run `sudo tailscale serve status` to see what is already in use, then
   `sudo tailscale serve --bg 8787`. This passes HTTPS requests from your tailnet to the app, and
   resumes after a reboot. If port 443 is taken, add `--https=8443` before `8787`.

Then open `https://<nas>.<tailnet>.ts.net` (plus `:8443` if you used it).

The app has no login and uses your API credit, so don't expose it with `tailscale funnel` or change
the `127.0.0.1` in `compose.yaml`. The image is public and needs no login to pull. If you make the
package private, run `sudo docker login ghcr.io` on the NAS with a classic token that has only
`read:packages`.

### Updates

The NAS doesn't fetch new images by itself. To automate it, go to DSM Control Panel → Task Scheduler →
Create → Scheduled Task → User-defined script, set the user to `root`, pick a schedule, and use:

```bash
cd /volume1/docker/ahki || exit 1
/usr/local/bin/docker compose pull -q && /usr/local/bin/docker compose up -d
```

The app only restarts when there is a new image. To update straight away, wait for the GitHub Action
to finish, then run the task by hand and reload the page. With this in place, anything pushed to
`main` that passes the checks goes live, so use a branch for work in progress.

- **"Name already in use" error:** the Container Manager project isn't called `ahki`. Add
  `-p <project-name>` after `compose` in both commands.
- **See when the running image was built:**
  `sudo docker inspect -f '{{.Created}}' $(sudo docker inspect -f '{{.Image}}' ahki)`
- **Roll back:** in the NAS copy of `compose.yaml`, replace `latest` with the full commit ID of an
  earlier build, then run the task.
- **Changes to `compose.yaml` or `.env`:** these aren't part of the image. Copy them to the NAS
  yourself, then run the task.

Review progress is stored per browser and per address, so updates don't affect it, but it doesn't
carry over from `localhost`. To move it, use Settings → Download a backup in the old browser, then
Restore from a backup in the new one. Restoring merges the two, keeping whichever version of each card
you reviewed more recently.

### Try the production build without Docker

Run `npm run build && npm start`, then open http://localhost:8787.

## Layout

```
server/index.mjs          API proxy (keys stay server-side): /api/tts, /api/roleplay, /api/health. Also serves dist/
src/data/types.ts         Content model: Phrase, ResponsePair, Letter, MinimalPair, GrammarPattern, Scenario
src/data/phrases.ts       Phrase bank (80 phrases), urban + rural variants, gendered forms, MSA comparisons
src/data/curriculum.ts    Response pairs, minimal pairs, grammar patterns, scenarios + role-play personas
src/data/reading.ts       Reading drill words, authored once in fully marked script
src/data/imported.ts      Phrases and recordings from Wiktionary (generated, see below)
src/data/letters.ts       Alphabet in shape-family teaching order, with Jordanian pronunciation notes
src/lib/srs.ts            FSRS scheduling (ts-fsrs), persisted to localStorage
src/lib/speech.ts         Playback (native audio → Azure → browser voice) and speech recognition (ar-JO)
src/lib/dialectCheck.ts   Flags MSA/Egyptian words; role-play regenerates a reply that drifts
src/lib/arabic.ts         Positional letter forms, normalisation, similarity scoring for "Say it"
src/lib/reading.ts        Marked script → Arabizi, syllables, letter explanations, wrong answers
src/modules/*.tsx         One file per section of the app
```

## Content status

All seed content is marked `status: 'draft'` and shows an "Unchecked" badge. Before relying on it,
have a native Jordanian speaker review it (an hour with an italki/Preply tutor from Amman), then
flip reviewed items to `'native-checked'`.

Native recordings beat TTS by a wide margin, especially for the Sounds module. To use one, drop
an mp3 in `public/audio/` and set `audio: '/audio/how_much.mp3'` on the phrase.

Keep ids stable: review history is keyed by them.

## Adding content

- New phrase: add to `phrases.ts`, reference its id from a scenario in `curriculum.ts`.
- New scenario: add to `scenarios` in `curriculum.ts`; give it a `persona` to make it playable.
- New reading word: add to `readingWords` in `reading.ts` with every short vowel, shadda and sukoon
  marked for Jordanian pronunciation. The id is `rd_` plus its Arabizi; everything else is derived.
- The test suite checks ids are unique, scenarios reference real phrases, and that seed phrases
  pass the dialect checker.

## Importing phrases from Wiktionary

Wiktionary's South Levantine Arabic entries have example sentences with English, pronunciation and
some native recordings. The importer turns the ones you choose into phrases:

```bash
npm run import -- fetch   # download the entries to .cache/ (a minute or so)
npm run import -- list    # write the candidates to import/wiktionary.csv
npm run import -- build   # add the rows marked "keep" to the app
```

Between `list` and `build`, open `import/wiktionary.csv` in a spreadsheet and put `y` in `keep` for each
phrase you want. You can also correct the topic, English, Arabic, Arabizi and notes, but don't change
the `id`. Save it as CSV. Running `list` again keeps your choices and edits.

- `suggest` marks phrases Claude picked as useful for a trip. It has no effect by itself.
- Rows under "Recordings for existing phrases" add a native recording to a phrase the app already has.
  Listen first, and check it matches the Arabizi.
- `flags` lists things to check, such as whether a phrase is said to a man or a woman.
- "South Levantine" covers Palestinian and Jordanian speech, so some words may differ in Amman. Imported
  phrases show as "Unchecked" like the rest.
- Once a phrase is on `main` it has to stay, because review history is keyed by its id.

Licence: `import/wiktionary.csv`, `src/data/imported.ts` and the imported recordings in `public/audio/`
are CC BY-SA 4.0, from Wiktionary and Wikimedia Commons contributors. Settings → Credits lists the sources.

The MADAR corpus (Amman and Salt sentences) was considered first. Its licence allows only internal
research, without redistribution or changes, and the public download has no English.

## Ideas not yet built

- Stroke-order checking on the tracing pad (currently free tracing over a guide).
- Listening drills for numbers and prices at natural speed.
- Arabic → English review direction (currently English → Arabic, which trains speaking).
