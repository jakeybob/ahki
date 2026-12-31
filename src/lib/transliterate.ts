// Converts Wiktionary's South Levantine transliteration (ʔahwe, ṣāḥeb il-bēt)
// to the app's Arabizi (2ahwe, saa7eb il-beit). See spec §3.1.

import { stripDiacritics } from './arabic';

const LETTERS: Record<string, string> = {
  ʔ: '2', ʾ: '2', ʕ: '3', ʿ: '3', ḥ: '7', ḵ: 'kh', ḡ: 'gh', ġ: 'gh', š: 'sh', ṯ: 'th', ḏ: 'dh',
  // Emphatics aren't marked in the app's Arabizi.
  ṣ: 's', ḍ: 'd', ṭ: 't', ẓ: 'z', ḷ: 'l', ḅ: 'b', ṃ: 'm', ṛ: 'r',
  ā: 'aa', ī: 'ee', ū: 'oo', ē: 'ei', ō: 'oo',
  // A helping vowel so faint that the app leaves it out.
  ᵉ: '',
};
// The app writes long vowels short at the end of a word: maashi, shu.
const FINAL: Record<string, string> = { ā: 'a', ī: 'i', ū: 'u' };
const PLAIN = /[a-z?!,. '-]/;

export interface Transliteration {
  arabizi: string;
  /** False when words couldn't be lined up with the Arabic, so an opening "2" needs checking. */
  aligned: boolean;
}

const words = (s: string) => s.split(/\s+/).filter(Boolean);

/** Null if the text has any character the table doesn't cover: better to skip a phrase than guess. */
export function toArabizi(transliteration: string, arabic: string): Transliteration | null {
  const tr = words(transliteration.normalize('NFC').toLowerCase().replace(/[’‘]/g, "'"));
  const ar = words(stripDiacritics(arabic));
  const aligned = tr.length === ar.length;
  const startsWithQaaf = (word: string) => /^[وفبلكعه]*(ال|ل)?ق/.test(word);
  const anyQaaf = ar.some(startsWithQaaf);
  const out: string[] = [];

  for (const [w, word] of tr.entries()) {
    // Urban ق and hamza are both ʔ. An opening hamza isn't written in Arabizi (ahlan), but ق is (2ahwe).
    const qaaf = aligned ? startsWithQaaf(ar[w]) : anyQaaf;
    const hasShiin = (aligned ? ar[w] : arabic).includes('ش');
    const parts = word.split('-').map((part) => {
      let text = '';
      const chars = [...part];
      for (const [i, c] of chars.entries()) {
        if (c === 'ʔ' && i === 0 && !qaaf) continue;
        const final = !chars.slice(i + 1).some((d) => /\p{L}/u.test(d));
        const next = (final ? FINAL[c] : undefined) ?? LETTERS[c] ?? (PLAIN.test(c) ? c : null);
        if (next === null) return null;
        // s + h is two sounds, unlike "sh" for ش. Some entries do type a plain "sh" for ش, though.
        if (c === 'h' && /[skg]$/.test(text) && !(text.endsWith('s') && hasShiin)) text += "'";
        text += next;
      }
      return text;
    });
    if (parts.includes(null)) return null;
    out.push(parts.join('-'));
  }
  return { arabizi: out.join(' '), aligned: aligned || !anyQaaf };
}
