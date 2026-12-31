import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { recordings } from '../src/data/imported';
import { ownPhrases, phrases } from '../src/data/phrases';
import { formatCsv, parseCsv } from './csv.mjs';
import { phrasesIn, plain, recordingsIn } from './wiktionary-parse.mjs';

// Real entries, shortened.
const ENTRY = `===Noun===
{{head|ajp|noun|g=m|tr=bēt}}
* {{audio|ajp|LL-Q55633582 (ajp)-AmmanM (AdrianAbdulBaha)-بيت.wav|a=Amman}}
# [[house]]
#: {{ux|ajp|[[صاحب]] [[بيت|البيت]]|tr=ṣāḥeb il-bēt|t=the [[landlord]]|lit=the owner of the house}}
#: {{ux|ajp|[[بدّ]][[ك]] [[قهوة]]؟|tr='''biddak''' ʔahwe?|t='''Do you want''' some coffee?}}
#: {{ux|ajp|[[على]] [[طاولة]]|tr=ʕala ṭāwle|for a table}}
#: {{ux|ajp|[[ورقة|أوراق]] [[أخضر|خضرا]]|t=green leaves}}
#: {{ux|ajp|[[طوى|طويها]]|tr=ṭwīha|t=Fold it up|footer={{m|ajp|x|tr=y}}}}
#: {{ux|apc|[[بيت]] [[كبير]]|tr=bēt kbīr|t=a big house}}`;

const PHRASEBOOK = `{{phrasebook|ajp}}
===Phrase===
{{head|ajp|phrase|head=[[كيف]] [[حال]][[ك]]؟|g=m|tr=kīf ḥālak?}}

# [[how are you]]? {{q|to a male}}`;

describe('reading Wiktionary entries', () => {
  it('takes complete South Levantine examples and drops the markup', () => {
    expect(phrasesIn(ENTRY).map((p) => [p.arabic, p.tr, p.english])).toEqual([
      ['صاحب البيت', 'ṣāḥeb il-bēt', 'the landlord'],
      ['بدّك قهوة؟', 'biddak ʔahwe?', 'Do you want some coffee?'],
      ['على طاولة', 'ʕala ṭāwle', 'for a table'],
      ['طويها', 'ṭwīha', 'Fold it up'],
    ]);
    expect(phrasesIn(ENTRY)[0].literally).toBe('the owner of the house');
  });
  it('reads phrasebook entries', () => {
    expect(phrasesIn(PHRASEBOOK)).toMatchObject([{ arabic: 'كيف حالك؟', tr: 'kīf ḥālak?', english: 'how are you? (to a male)', phrasebook: true }]);
  });
  it('refuses markup it does not understand', () => expect(plain('see {{m|ajp|بيت}}')).toBeNull());
  it('reads recordings', () => {
    expect(recordingsIn(ENTRY)).toEqual([{ file: 'LL-Q55633582 (ajp)-AmmanM (AdrianAbdulBaha)-بيت.wav', says: 'بيت', city: 'Amman' }]);
  });
});

describe('csv', () => {
  it('round-trips quotes, commas and Arabic, and accepts semicolons', () => {
    const rows = [{ a: 'say "hi", now', b: 'بيت؟' }, { a: '', b: 'x' }];
    expect(parseCsv(formatCsv(['a', 'b'], rows))).toEqual(rows);
    expect(parseCsv('a;b\r\n1;"2;3"\r\n')).toEqual([{ a: '1', b: '2;3' }]);
  });
});

describe('imported recordings', () => {
  it('has a file and a credit for every recording, and no stray files', () => {
    const recorded = phrases.filter((p) => p.audio);
    for (const p of recorded) {
      expect(existsSync(`public${p.audio}`), p.id).toBe(true);
      expect(p.audioCredit?.speaker && p.audioCredit.licence, p.id).toBeTruthy();
    }
    const files = existsSync('public/audio') ? readdirSync('public/audio').filter((f) => f.endsWith('.mp3')) : [];
    expect(files.map((f) => `/audio/${f}`).sort()).toEqual(recorded.map((p) => p.audio).sort());
    for (const id of Object.keys(recordings)) expect(ownPhrases.map((p) => p.id)).toContain(id);
  });
});
