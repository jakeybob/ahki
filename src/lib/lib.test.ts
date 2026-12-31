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
