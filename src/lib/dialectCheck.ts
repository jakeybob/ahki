// Flags text that has drifted out of Jordanian dialect, into MSA or into
// Egyptian. LLMs drift constantly; the role-play module regenerates a reply
// when this returns any hits.
//
// Matching is on whole words after diacritics are stripped. Extend the lists
// as you notice new drift.

import { stripDiacritics } from './arabic';

interface Marker { word: string; why: string }

const MSA: Marker[] = [
  { word: 'سوف', why: 'MSA future; Jordanian uses رح' },
  { word: 'ليس', why: 'MSA negation; Jordanian uses مش' },
  { word: 'لست', why: 'MSA negation; Jordanian uses مش' },
  { word: 'ماذا', why: 'MSA "what"; Jordanian uses شو' },
  { word: 'لماذا', why: 'MSA "why"; Jordanian uses ليش' },
  { word: 'أين', why: 'MSA "where"; Jordanian uses وين' },
  { word: 'هذا', why: 'MSA spelling of "this"; Jordanian هادا' },
  { word: 'هذه', why: 'MSA "this (f)"; Jordanian هادي' },
  { word: 'الآن', why: 'MSA "now"; Jordanian هلأ' },
  { word: 'أريد', why: 'MSA "I want"; Jordanian بدي' },
  { word: 'كيف حالك', why: 'MSA greeting; Jordanian كيفك' },
  { word: 'نعم', why: 'Formal "yes"; Jordanian آه' },
  { word: 'جدا', why: 'MSA "very"; Jordanian كتير' },
  { word: 'يوجد', why: 'MSA "there is"; Jordanian في' },
  { word: 'لا يوجد', why: 'MSA "there isn\'t"; Jordanian ما في' },
];

const EGYPTIAN: Marker[] = [
  { word: 'إزيك', why: 'Egyptian greeting' },
  { word: 'ازيك', why: 'Egyptian greeting' },
  { word: 'عايز', why: 'Egyptian "want"; Jordanian بدي' },
  { word: 'عاوز', why: 'Egyptian "want"; Jordanian بدي' },
  // Not إيه: it's Egyptian "what" but also Levantine "yes", so it would false-positive.
  { word: 'دلوقتي', why: 'Egyptian "now"; Jordanian هلأ' },
  { word: 'كده', why: 'Egyptian "like this"; Jordanian هيك' },
  { word: 'فين', why: 'Egyptian "where"; Jordanian وين' },
  { word: 'ده', why: 'Egyptian "this"; Jordanian هادا' },
];

const norm = (s: string) => stripDiacritics(s).replace(/[؟?!.,،]/g, ' ').replace(/\s+/g, ' ').trim();

export interface DialectHit { word: string; why: string; kind: 'msa' | 'egyptian' }

export function checkDialect(text: string): DialectHit[] {
  const padded = ` ${norm(text)} `;
  const hits: DialectHit[] = [];
  for (const [kind, list] of [['msa', MSA], ['egyptian', EGYPTIAN]] as const) {
    for (const m of list) {
      // Allow common proclitics (و wa-, ف fa-) before the marker.
      const re = new RegExp(`[\\s](?:و|ف)?${m.word}[\\s]`);
      if (re.test(padded)) hits.push({ ...m, kind });
    }
  }
  return hits;
}
