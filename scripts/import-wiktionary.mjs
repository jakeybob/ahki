// Grows the phrase bank from Wiktionary's South Levantine Arabic entries.
//
//   npm run import -- fetch   download entries to .cache/
//   npm run import -- list    write candidates to import/wiktionary.csv
//   npm run import -- build   turn the rows marked "keep" into src/data/imported.ts
//
// Wiktionary text and the recordings are CC BY-SA 4.0. The app credits them in Settings.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { runnerImport } from 'vite';
import { formatCsv, parseCsv } from './csv.mjs';
import { CACHE, fetchEntries, fetchRecordings, politeFetch } from './wiktionary-fetch.mjs';
import { phrasesIn, recordingsIn } from './wiktionary-parse.mjs';

const CSV = 'import/wiktionary.csv';
const OUT = 'src/data/imported.ts';
const AUDIO = 'public/audio';
// `suggest` is a first pass by Claude over the list, to save reading every row. Only `keep` counts.
const COLUMNS = ['keep', 'suggest', 'id', 'topic', 'english', 'arabic', 'arabizi', 'notes', 'audio', 'speaker_city', 'flags', 'url'];
const EXISTING = 'Recordings for existing phrases';

const load = async (path) => (await runnerImport(path)).module;
const { normaliseArabic, stripDiacritics } = await load('./src/lib/arabic.ts');
const { checkDialect } = await load('./src/lib/dialectCheck.ts');
const { toArabizi } = await load('./src/lib/transliterate.ts');
const { ownPhrases } = await load('./src/data/phrases.ts');

const bare = (s) => stripDiacritics(s).replace(/[؟…!،.]/g, '').trim();

// First match wins, so the most useful topics for a trip come first.
const TOPICS = [
  ['Greetings and politeness', /\b(hello|hi|welcome|good (morning|evening|night)|good ?bye|bye|thank|please|sorry|excuse me|god|bless|congratulations|happy|nice to meet|how are you|how's it)\b/i],
  ['Getting around', /\b(taxi|bus|car|drive|driv\w+|road|street|airport|hotel|station|far|near|left|right|straight|where|map|ticket|travel\w*|trip|arriv\w+|go to|get off|stop|petra|amman|aqaba|jerash|jordan)\b/i],
  ['Food and drink', /\b(eat|ate|food|drink|coffee|tea|water|bread|restaurant|hungry|thirsty|breakfast|lunch|dinner|sugar|salt|meat|chicken|delicious|tast\w+|cook\w*|tomato|potato|fruit|juice|cup|bottle|plate|spoon|menu|bill)\b/i],
  ['Shopping and money', /\b(buy|bought|sell|price|cost|cheap|expensive|money|pay|paid|dinars?|shop|store|market|how much|change|discount|size|wear|shirt|shoes?)\b/i],
  ['Help and health', /\b(help|doctor|sick|ill|hospital|medicine|pharmacy|hurts?|pain|police|lost|problem|emergency|careful|tired|bathroom|toilet)\b/i],
  ['Time and weather', /\b(today|tomorrow|yesterday|now|later|hour|minutes?|o'clock|week|month|year|morning|evening|night|always|never|wait|weather|hot|cold|rain\w*|snow\w*|sun)\b/i],
  ['Small talk', /\b(you|your|name|from|live|work|family|mother|father|brother|sister|son|daughter|friends?|married|children|kids|speak|language|arabic|english|understand|know|think|want|like|love)\b/i],
];
const SENSITIVE = /\b(kill\w*|murder\w*|dead|died?|dying|death|war|army|soldiers?|occupation|israel\w*|zionis\w*|settlers?|prison\w*|martyr\w*|gun|shot|bomb\w*|sex\w*|naked|prostitut\w*|whore|slut|bitch|fuck\w*|shit\w*|ass|damn|hell|curse\w*|cuss\w*|idiot|stupid|donkey|drunk|drugs?|rape\w*|hate|jews?)\b/i;
const CITY_ORDER = ['Amman', 'Jerusalem', 'Bethlehem', 'Ramallah', 'Birzeit', 'al-Lidd', 'Lod/al-Lidd'];
const cityRank = (c) => (CITY_ORDER.indexOf(c) + 1 || 99);

const filePage = (file) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`;
const fileOf = (page) => decodeURIComponent(page.split('/wiki/File:')[1]).replace(/_/g, ' ');
const entryPage = (title) => `https://en.wiktionary.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}#South_Levantine_Arabic`;

const tidy = (s) => s.replace(/\s*\.$/, '').trim();
const readRows = () => (existsSync(CSV) ? parseCsv(readFileSync(CSV, 'utf8')) : []);
const isKept = (row) => /^(y|yes|x|1|true|✓)$/i.test(row.keep);

function readEntries() {
  if (!existsSync(`${CACHE}/entries.json`)) throw new Error('Nothing downloaded yet. Run: npm run import -- fetch');
  return JSON.parse(readFileSync(`${CACHE}/entries.json`, 'utf8'));
}

function flagsFor({ english, arabic, arabizi, aligned }) {
  const flags = [];
  if (/\byou(r|rs|rself)?\b/i.test(english)) {
    const ends = (arabicEnd, latinEnd) => {
      const latin = arabizi.replace(/[?!,.]/g, '').split(' ');
      return bare(arabic).split(/\s+/).some((w, i, all) => arabicEnd.test(w) && all.length === latin.length && latinEnd.test(latin[i]));
    };
    // After a long vowel the ending is just -k, and that is the masculine form (3aleik; a woman: 3aleiki).
    if (ends(/ك$/, /(a|ei|ee|oo)k$/)) flags.push('said to a man');
    else if (ends(/(ك|كي)$/, /([^e][ei]k|ki)$/)) flags.push('said to a woman');
    else flags.push('check who it is said to');
  }
  if (SENSITIVE.test(english)) flags.push('sensitive?');
  if (!aligned && /(^|[ -])2/.test(arabizi)) flags.push('check opening 2');
  if (/^[a-z]/.test(english) && !/[?!]$/.test(english)) flags.push('not a full sentence');
  return flags;
}

function list() {
  const entries = readEntries();
  const skipped = {};
  const skip = (why) => { skipped[why] = (skipped[why] ?? 0) + 1; };

  // Best recording for each recorded text, Amman first.
  const recordings = new Map();
  for (const [title, { text }] of Object.entries(entries)) {
    for (const r of recordingsIn(text)) {
      // Numbers are recorded under their digits: the entry title is what is said.
      const key = normaliseArabic(/^\d+$/.test(r.says) ? title : r.says);
      const best = recordings.get(key);
      if (!best || cityRank(r.city) < cityRank(best.city)) recordings.set(key, r);
    }
  }
  const audioFor = (arabic) => {
    const r = recordings.get(normaliseArabic(arabic));
    return { audio: r ? filePage(r.file) : '', speaker_city: r?.city ?? '' };
  };

  const known = new Set(ownPhrases.flatMap((p) => [p.jo, ...Object.values(p.addressee ?? {})]).map((r) => normaliseArabic(bare(r.arabic))));
  const ids = new Set();
  const rows = new Map();
  for (const [title, { text }] of Object.entries(entries)) {
    for (const p of phrasesIn(text)) {
      const arabic = tidy(stripDiacritics(p.arabic));
      const english = tidy(p.english);
      const key = normaliseArabic(bare(arabic));
      const count = key.split(' ').length;
      if (/[^\u0621-\u064A ؟!،]/.test(arabic)) { skip('other characters in the Arabic'); continue; }
      if (count > 7 || (count < 2 && !p.phrasebook)) { skip('too short or long'); continue; }
      if (checkDialect(arabic).length) { skip('fails the dialect check'); continue; }
      if (known.has(key)) { skip('already in the phrase bank'); continue; }
      const latin = toArabizi(p.tr, bare(arabic));
      if (!latin) { skip('unknown characters in the pronunciation'); continue; }
      const arabizi = tidy(latin.arabizi);
      // One spelling can have two readings (kifak, kifik), so both count as phrases.
      const same = `${key}|${arabizi.toLowerCase()}`;
      if (rows.has(same)) { skip('repeated'); continue; }

      const slug = `wk_${arabizi.replace(/['?!,.]/g, '').replace(/[^a-z0-9]+/g, '_').slice(0, 48)}`;
      let id = slug;
      for (let n = 2; ids.has(id); n++) id = `${slug}_${n}`;
      ids.add(id);
      const flags = flagsFor({ english, arabic, arabizi, aligned: latin.aligned });
      rows.set(same, {
        keep: '', suggest: '', id, topic: TOPICS.find(([, re]) => re.test(english))?.[0] ?? 'Everyday', english, arabic, arabizi,
        notes: p.literally ? `Literally "${tidy(p.literally)}".` : '', ...audioFor(bare(arabic)), flags: flags.join('; '), url: entryPage(title),
      });
    }
  }

  // Phrases with a separate form for women are left out: one recording can't serve both.
  const existing = ownPhrases.filter((p) => !p.addressee && !p.audio).map((p) => ({
    keep: '', suggest: '', id: p.id, topic: EXISTING, english: p.english, arabic: p.jo.arabic, arabizi: p.jo.arabizi, notes: '',
    ...audioFor(bare(p.jo.arabic)), flags: 'listen: does it match the Arabizi?', url: '',
  })).filter((r) => r.audio);

  // Keep the reviewer's ticks and edits, and any kept row Wiktionary has since dropped.
  const fresh = [...existing, ...rows.values()];
  const before = new Map(readRows().map((r) => [r.id, r]));
  const merged = fresh.map((r) => {
    const old = before.get(r.id);
    before.delete(r.id);
    return old ? { ...r, ...Object.fromEntries(['keep', 'suggest', 'topic', 'english', 'arabic', 'arabizi', 'notes'].map((c) => [c, old[c]])) } : r;
  });
  merged.push(...[...before.values()].filter(isKept));

  const topicRank = (t) => [EXISTING, ...TOPICS.map(([name]) => name)].indexOf(t) + 1 || 99;
  const weight = (r) => (r.suggest ? 0 : 8) + (r.flags.includes('sensitive') ? 4 : 0) + (r.flags.includes('not a full') ? 2 : 0) + (r.audio ? 0 : 1);
  merged.sort((a, b) => topicRank(a.topic) - topicRank(b.topic) || weight(a) - weight(b) || a.id.localeCompare(b.id));

  mkdirSync('import', { recursive: true });
  writeFileSync(CSV, formatCsv(COLUMNS, merged));
  const tally = {};
  for (const r of merged) tally[r.topic] = (tally[r.topic] ?? 0) + 1;
  console.log(`${merged.length} candidates in ${CSV}, ${merged.filter((r) => r.audio).length} with a recording, ${merged.filter(isKept).length} marked keep`);
  console.log(tally, 'skipped:', skipped);
}

/** Ids that have shipped. Review history is keyed by id, so these must not disappear. */
function shippedIds() {
  try {
    const text = execFileSync('git', ['show', `origin/main:${OUT}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return [...text.matchAll(/"id": "(wk_[^"]+)"/g)].map((m) => m[1]);
  } catch {
    return []; // not on main yet
  }
}

async function build() {
  const kept = readRows().filter(isKept);
  const problems = [];
  const own = new Set(ownPhrases.map((p) => p.id));
  const seen = new Set();
  for (const r of kept) {
    if (seen.has(r.id)) problems.push(`${r.id}: listed twice`);
    seen.add(r.id);
    if (!own.has(r.id) && !/^wk_[a-z0-9_]+$/.test(r.id)) problems.push(`${r.id}: ids must not be changed`);
    if (own.has(r.id)) continue; // only the recording is used, not the text
    if (!r.english || !r.arabic || !r.arabizi) problems.push(`${r.id}: English, Arabic and Arabizi are all needed`);
    if (/[^a-z0-9?!,.' -]/i.test(r.arabizi)) problems.push(`${r.id}: unexpected character in the Arabizi "${r.arabizi}"`);
    for (const hit of checkDialect(r.arabic)) problems.push(`${r.id}: ${hit.word}: ${hit.why}`);
  }
  for (const id of shippedIds()) if (!seen.has(id)) problems.push(`${id}: already in the app, so it has to stay marked keep`);
  if (problems.length) throw new Error(`Fix these in ${CSV} first:\n  ${problems.join('\n  ')}`);

  const withAudio = kept.filter((r) => r.audio);
  const info = await fetchRecordings([...new Set(withAudio.map((r) => fileOf(r.audio)))]);
  mkdirSync(AUDIO, { recursive: true });
  const builtBefore = existsSync(OUT) ? [...readFileSync(OUT, 'utf8').matchAll(/"audio": "\/audio\/([^"]+)"/g)].map((m) => m[1]) : [];
  const audio = {};
  for (const r of withAudio) {
    const rec = info[fileOf(r.audio)];
    if (!rec?.mp3 || !/^(CC BY(-SA)? |CC0|Public domain)/.test(rec.licence)) {
      console.log(`  ${r.id}: skipping the recording (${rec ? rec.licence || 'no MP3' : 'not found'})`);
      continue;
    }
    const path = `${AUDIO}/${r.id}.mp3`;
    if (!existsSync(path)) writeFileSync(path, Buffer.from(await (await politeFetch(rec.mp3)).arrayBuffer()));
    const speaker = /Speaker:\s*(.+)/.exec(rec.artist)?.[1].trim() ?? rec.artist.split('\n')[0];
    const recorder = /Recorder:\s*(.+)/.exec(rec.artist)?.[1].trim();
    audio[r.id] = {
      audio: `/audio/${r.id}.mp3`,
      audioCredit: {
        speaker, ...(recorder && recorder !== speaker ? { recorder } : {}), city: r.speaker_city,
        page: rec.page, licence: rec.licence, licenceUrl: rec.licenceUrl,
      },
    };
  }

  // Remove files an earlier build made for rows that are no longer kept. Any others aren't ours.
  for (const file of builtBefore) if (!audio[file.replace(/\.mp3$/, '')]) rmSync(`${AUDIO}/${file}`, { force: true });

  const added = kept.filter((r) => !own.has(r.id));
  const phrases = added.map((r) => ({
    id: r.id, english: r.english, jo: { arabic: r.arabic, arabizi: r.arabizi },
    ...(noteFor(r) ? { notes: noteFor(r) } : {}), tags: [slugOf(r.topic)], ...audio[r.id], source: r.url, status: 'draft',
  }));
  const topics = [...new Set(added.map((r) => r.topic))].map((t) => ({
    id: `sc_wk_${slugOf(t)}`, title: t, blurb: '', phraseIds: added.filter((r) => r.topic === t).map((r) => r.id),
  }));
  const recordings = Object.fromEntries(kept.filter((r) => own.has(r.id) && audio[r.id]).map((r) => [r.id, audio[r.id]]));

  const json = (v) => JSON.stringify(v, null, 2);
  writeFileSync(OUT, `// GENERATED by scripts/import-wiktionary.mjs from ${CSV}. Edit that file, not this one.
//
// Adapted from Wiktionary contributors (each phrase's \`source\`), and recordings from
// Wikimedia Commons (each \`audioCredit\`). This file is licensed CC BY-SA 4.0:
// https://creativecommons.org/licenses/by-sa/4.0/

import type { Phrase, Recording, Scenario } from './types';

export const importedPhrases: Phrase[] = ${json(phrases)};

export const importedTopics: Scenario[] = ${json(topics)};

/** Native recordings for hand-written phrases, by phrase id. */
export const recordings: Record<string, Recording> = ${json(recordings)};
`);
  console.log(`${phrases.length} phrases in ${topics.length} topics, ${Object.keys(audio).length} recordings (${Object.keys(recordings).length} for existing phrases)`);
}

const slugOf = (topic) => topic.toLowerCase().replace(/[^a-z0-9]+/g, '_');
const noteFor = (r) => [r.notes, /said to a (man|woman)/.test(r.flags) ? `S${/said to a (?:man|woman)/.exec(r.flags)[0].slice(1)}.` : ''].filter(Boolean).join(' ');

const commands = {
  fetch: async () => console.log(`${Object.keys(await fetchEntries(ownPhrases.map((p) => bare(p.jo.arabic)))).length} entries saved`),
  list,
  build,
};
const command = commands[process.argv[2]];
if (!command) {
  console.error('Usage: npm run import -- fetch | list | build');
  process.exit(1);
}
try { await command(); } catch (e) { console.error(e.message); process.exit(1); }
