import { describe, expect, it } from 'vitest';
import { letters } from '../data/letters';
import { phraseById } from '../data/phrases';
import { readingLevels, readingWords } from '../data/reading';
import { normaliseArabic } from './arabic';
import { explain, makeOptions, misreadings, read } from './reading';

const say = (marked: string) => read(marked).syllables.map((s, i) => (i === read(marked).stress ? s.toUpperCase() : s)).join('-');

describe('reading marked script', () => {
  it.each([
    ['بَاب', 'baab', 'BAAB'],
    ['جَبَل', 'jabal', 'JA-bal'],
    ['بَيْت', 'beit', 'BAYT'],
    ['هَوْن', 'hoon', 'HOHN'],
    ['قَهْوِة', '2ahwe', '’AH-weh'],
    ['سُكَّر', 'sukkar', 'SUK-kar'],
    ['مَيّ', 'mayy', 'MIE'],
    ['مَرْحَبَا', 'mar7aba', 'MAR-hha-ba'],
    ['كْتِير', 'kteer', 'KTEER'],
    ['دِينَار', 'deenaar', 'dee-NAAR'],
    ['قَدَّيْش', '2addeish', '’ad-DAYSH'],
  ])('%s → %s', (marked, arabizi, syllables) => {
    expect(read(marked).arabizi).toBe(arabizi);
    expect(say(marked)).toBe(syllables);
  });

  it('respells urban ق as hamza for the voice only', () => {
    expect(read('قَلْب').spoken).toBe('أَلْب');
    expect(read('سُوق').spoken).toBe('سُوء');
    expect(read('قَلْب').marked).toBe('قَلْب');
  });
});

describe('reading words', () => {
  it('have unique ids, cover every level, and mark every letter that needs it', () => {
    expect(new Set(readingWords.map((w) => w.id)).size).toBe(readingWords.length);
    for (const l of readingLevels) expect(readingWords.filter((w) => w.level === l.id).length).toBeGreaterThan(5);
    for (const w of readingWords) {
      read(w.marked).sounds.slice(0, -1).forEach((s) => {
        if (s.role === 'consonant') expect(s.marks, `${w.id}: ${s.letter}`).not.toBe('');
      });
    }
  });

  it('agree with the phrase bank and the letter examples', () => {
    for (const w of readingWords) {
      const r = read(w.marked);
      expect(`rd_${r.arabizi}`).toBe(w.id);
      if (w.phraseId) {
        const { jo } = phraseById.get(w.phraseId)!;
        expect(r.arabizi).toBe(jo.arabizi.replace(/[?…]/g, ''));
        expect(normaliseArabic(r.bare)).toBe(normaliseArabic(jo.arabic));
      }
      const ex = letters.find((l) => l.example?.arabic === r.bare)?.example;
      if (ex) expect(ex.arabizi.split(' / ')).toContain(r.arabizi);
    }
  });

  it('always offer four distinct options that the displayed script can tell apart', () => {
    for (const w of readingWords) for (const marks of [true, false]) for (let n = 0; n < 20; n++) {
      const options = makeOptions(w.marked, marks);
      const label = `${w.id} marks=${marks}`;
      expect(options.length, label).toBe(4);
      expect(options.filter((o) => o.correct).length).toBe(1);
      expect(new Set(options.map((o) => o.reading.arabizi)).size, label).toBe(4);
      expect(new Set(options.map((o) => o.reading.syllables.join('-'))).size, label).toBe(4);
      const target = read(w.marked);
      for (const o of options) if (!o.correct) {
        expect(marks ? o.reading.marked : o.reading.bare, label).not.toBe(marks ? target.marked : target.bare);
        expect(o.slip).toBeTruthy();
      }
    }
  });

  it('explain every letter and every mark', () => {
    for (const w of readingWords) {
      const { sounds } = read(w.marked);
      sounds.forEach((s, i) => {
        const e = explain(sounds, i);
        expect(e.letter, `${w.id}: ${s.letter}`).toBeTruthy();
        expect(e.marks.length).toBeGreaterThanOrEqual(s.marks.length);
      });
    }
  });

  it('never offers a slip that reads the same as the word', () => {
    for (const w of readingWords) for (const m of misreadings(w.marked, true)) expect(m.reading.arabizi).not.toBe(read(w.marked).arabizi);
  });
});
