// Downloads the Wiktionary entries the importer reads, into .cache/ (not committed).
// Wikimedia limits how fast scripts may read, so requests run one at a time with pauses.

import { mkdirSync, writeFileSync } from 'node:fs';

export const CACHE = '.cache/wiktionary';
const WIKTIONARY = 'https://en.wiktionary.org/w/api.php';
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const HEADERS = { 'User-Agent': 'ahki-phrase-import/1.0 (personal language-learning app)' };
const CATEGORIES = ['South Levantine Arabic terms with usage examples', 'South Levantine Arabic phrasebook'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** GET that waits between requests and backs off for as long as the server asks. */
export async function politeFetch(url) {
  for (let attempt = 0; attempt < 5; attempt++) {
    await sleep(1500);
    let res;
    try {
      res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(30_000) });
    } catch (e) {
      console.log(`  ${e.message}, trying again`); // connection dropped
      await sleep(3000);
      continue;
    }
    if (res.ok) return res;
    if (res.status !== 429 && res.status !== 503) throw new Error(`${res.status} from ${url}`);
    const wait = Number(res.headers.get('retry-after')) || 5 * 2 ** attempt;
    console.log(`  asked to wait ${wait}s`);
    if (wait > 120) throw new Error(`Rate limited for ${wait}s. Try again later.`);
    await sleep((wait + 1) * 1000);
  }
  throw new Error(`Gave up after 5 tries: ${url}`);
}

const api = async (base, params) =>
  (await politeFetch(`${base}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`)).json();

const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n));

/** Entries in the categories, plus any with exactly these titles (to find recordings of existing phrases). */
export async function fetchEntries(extraTitles) {
  const titles = new Set(extraTitles);
  for (const c of CATEGORIES) {
    const r = await api(WIKTIONARY, { action: 'query', list: 'categorymembers', cmtitle: `Category:${c}`, cmlimit: '500', cmtype: 'page' });
    if (r.continue) throw new Error(`${c} no longer fits in one page of results`);
    for (const m of r.query.categorymembers) titles.add(m.title);
  }
  const entries = {};
  const groups = chunks([...titles], 50);
  for (const [i, group] of groups.entries()) {
    console.log(`entries ${i + 1}/${groups.length}`);
    const r = await api(WIKTIONARY, { action: 'query', prop: 'revisions', rvprop: 'content|ids', rvslots: 'main', titles: group.join('|') });
    for (const p of r.query.pages) {
      const rev = p.revisions?.[0];
      const section = rev && /(?:^|\n)==South Levantine Arabic==\n([\s\S]*?)(?=\n==[^=]|$)/.exec(rev.slots.main.content)?.[1];
      if (section) entries[p.title] = { revision: rev.revid, text: section };
    }
  }
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(`${CACHE}/entries.json`, JSON.stringify(entries, null, 1));
  return entries;
}

const plain = (html = '') => html.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim();

/** Speaker, licence and MP3 address for Commons recordings, keyed by file name. */
export async function fetchRecordings(files) {
  const out = {};
  for (const group of chunks(files, 40)) {
    const r = await api(COMMONS, {
      action: 'query', prop: 'videoinfo', viprop: 'extmetadata|url|derivatives', titles: group.map((f) => `File:${f}`).join('|'),
    });
    for (const p of r.query.pages) {
      const info = p.videoinfo?.[0];
      if (!info) continue;
      const meta = info.extmetadata;
      out[p.title.replace(/^File:/, '')] = {
        page: info.descriptionurl,
        mp3: info.derivatives?.find((d) => d.transcodekey === 'mp3')?.src ?? null,
        artist: plain(meta.Artist?.value),
        licence: plain(meta.LicenseShortName?.value),
        licenceUrl: meta.LicenseUrl?.value ?? '',
      };
    }
  }
  return out;
}
