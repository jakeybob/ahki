import { describe, expect, it } from 'vitest';
import { normaliseArabic, positionalForms, similarity } from './arabic';
import { checkDialect } from './dialectCheck';
import * as srs from './srs';
import { importedPhrases, importedTopics } from '../data/imported';
import { phrases } from '../data/phrases';
import { responsePairs, scenarios } from '../data/curriculum';
import { letters } from '../data/letters';

describe('arabic helpers', () => {
  it('derives joined forms with ZWJ, and non-connectors never join forward', () => {
    expect(positionalForms('ب', true).medial).toBe('‍ب‍');
    expect(positionalForms('د', false).initial).toBe('د');
    expect(positionalForms('د', false).medial).toBe('‍د');
  });
  it('normalises alef and taa marbuta variants', () => {
    expect(normaliseArabic('أهلاً')).toBe(normaliseArabic('اهلا'));
    expect(similarity('قهوة', 'قهوه')).toBe(1);
    expect(similarity('كلب', 'قلب')).toBeLessThan(1);
  });
});

describe('dialect check', () => {
  it('passes Jordanian and flags MSA and Egyptian', () => {
    expect(checkDialect('شو بدك؟ هلأ رح نروح')).toEqual([]);
    expect(checkDialect('ماذا تريد؟').map((h) => h.word)).toContain('ماذا');
    expect(checkDialect('سوف أذهب الآن').map((h) => h.kind)).toEqual(['msa', 'msa']);
    expect(checkDialect('انت عايز ايه').map((h) => h.kind)).toEqual(['egyptian']);
  });
});

describe('srs', () => {
  it('enrols, schedules and round-trips through storage', () => {
    const ref = { kind: 'phrase' as const, id: 'how_much' };
    let deck = srs.enrol({}, [ref]);
    expect(srs.dueQueue(deck)).toEqual([ref]);
    deck = srs.grade(deck, ref, srs.Rating.Good);
    expect(+deck['phrase:how_much'].due).toBeGreaterThan(Date.now());

    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    srs.save(deck, storage);
    expect(srs.load(storage)['phrase:how_much'].due).toBeInstanceOf(Date);
  });
});

describe('backups', () => {
  const ref = { kind: 'phrase' as const, id: 'how_much' };
  const other = { kind: 'letter' as const, id: 'baa' };
  const day = (n: number) => new Date(Date.UTC(2027, 0, n));

  it('survive a round trip exactly', () => {
    const deck = srs.grade(srs.enrol({}, [ref, other], day(1)), ref, srs.Rating.Good, day(2));
    expect(JSON.stringify(srs.parseBackup(JSON.stringify(deck)))).toBe(JSON.stringify(deck));
    expect(srs.mergeBackup({}, srs.parseBackup(JSON.stringify(deck))).next).toEqual(deck);
  });

  it('merge by most recent review, whichever side it is on', () => {
    const start = srs.enrol({}, [ref], day(1));
    const older = srs.grade(start, ref, srs.Rating.Good, day(2));
    const newer = srs.grade(older, ref, srs.Rating.Good, day(5));
    expect(srs.mergeBackup(older, newer)).toEqual({ next: newer, added: 0, updated: 1 });
    expect(srs.mergeBackup(newer, older)).toEqual({ next: newer, added: 0, updated: 0 });
    expect(srs.mergeBackup(older, srs.enrol({}, [other], day(3)))).toMatchObject({ added: 1, updated: 0 });
  });

  it('reject anything that is not a sound backup', () => {
    const good = JSON.parse(JSON.stringify(srs.enrol({}, [ref])));
    const broken = (change: object) => JSON.stringify({ ...good, 'phrase:tea': { ...good['phrase:how_much'], ...change } });
    for (const text of ['', 'hello', '[]', 'null', '{}', '{"a":1}', '{"phrase:tea":null}',
      broken({ due: 'soon' }), broken({ stability: null }), broken({ state: 9 }), broken({ last_review: 'x' })]) {
      expect(() => srs.parseBackup(text), text).toThrow(/backup/);
    }
  });
});

describe('content integrity', () => {
  it('has unique ids and every scenario phrase exists', () => {
    const ids = phrases.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of [...scenarios, ...importedTopics]) for (const id of s.phraseIds) expect(ids, `${s.id} → ${id}`).toContain(id);
    expect(new Set(letters.map((l) => l.id)).size).toBe(letters.length);
    expect(responsePairs.length).toBeGreaterThan(0);
  });
  it('seed phrases themselves pass the dialect check', () => {
    for (const p of phrases) expect(checkDialect(p.jo.arabic), p.id).toEqual([]);
  });
});

describe('imported content', () => {
  it('is unchecked, credited and in the app\'s Arabizi', () => {
    for (const p of importedPhrases) {
      expect(p.id).toMatch(/^wk_[a-z0-9_]+$/);
      expect(p.status, p.id).toBe('draft');
      expect(p.source, p.id).toMatch(/^https:\/\/en\.wiktionary\.org\/wiki\//);
      expect(p.jo.arabizi, p.id).toMatch(/^[a-z0-9?!,.' -]+$/i);
    }
    const listed = importedTopics.flatMap((t) => t.phraseIds);
    expect(listed.sort()).toEqual(importedPhrases.map((p) => p.id).sort());
  });
});
