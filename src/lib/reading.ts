// Sight-reading engine: turns fully marked Arabic script into sounds.
//
// A word is authored once, with its harakat (سُكَّر). Its Arabizi, its English
// syllables, the letter-by-letter explanation and the wrong answers are all
// derived from that spelling, so they can't disagree with each other.

import { letters } from '../data/letters';
import { stripDiacritics } from './arabic';

const FATHA = '\u064E', DAMMA = '\u064F', KASRA = '\u0650', SHADDA = '\u0651', SUKUN = '\u0652';
const VOWELS = [FATHA, DAMMA, KASRA];
const ZWJ = '\u200D';

/** One written letter plus the marks sitting on it. */
export interface Cluster { letter: string; marks: string }

interface Phoneme { arabizi: string; say: string; vowel?: 'short' | 'long' }

export interface Sound extends Cluster {
  /** consonant; long vowel (ا و ي); glide (بَيْت، هَوْن); ة ending */
  role: 'consonant' | 'long' | 'glide' | 'ending';
  /** This letter's vowel mark is sounded together with the next letter. */
  joinsNext: boolean;
  /** The glyph shaped as it appears inside this word. */
  shape: string;
  phonemes: Phoneme[];
}

export interface Reading {
  marked: string;
  bare: string;
  arabizi: string;
  syllables: string[];
  /** Index of the stressed syllable. */
  stress: number;
  sounds: Sound[];
  /** What to send to the voice: urban ق respelled as hamza, which is how it's said in Amman. */
  spoken: string;
}

// [Arabizi, English respelling]
const CONSONANTS: Record<string, [string, string]> = {
  ب: ['b', 'b'], ت: ['t', 't'], ث: ['th', 'th'], ن: ['n', 'n'], ي: ['y', 'y'],
  ج: ['j', 'j'], ح: ['7', 'hh'], خ: ['kh', 'kh'], د: ['d', 'd'], ذ: ['d', 'd'],
  ر: ['r', 'r'], ز: ['z', 'z'], و: ['w', 'w'], س: ['s', 's'], ش: ['sh', 'sh'],
  ص: ['s', 's'], ض: ['d', 'd'], ط: ['t', 't'], ظ: ['z', 'z'], ع: ['3', '‘'],
  غ: ['gh', 'gh'], ف: ['f', 'f'], ق: ['2', '’'], ك: ['k', 'k'], ل: ['l', 'l'],
  م: ['m', 'm'], ه: ['h', 'h'],
};
const HAMZA = 'ءأإؤئ';
const SHORT: Record<string, string> = { [FATHA]: 'a', [DAMMA]: 'u', [KASRA]: 'i' };
const NON_CONNECTORS = 'اأإآدذرزوؤةىء';

export function split(marked: string): Cluster[] {
  return [...marked.matchAll(/([\u0621-\u064A])([\u064B-\u0652]*)/g)].map(([, letter, marks]) => ({ letter, marks }));
}
const join = (cs: Cluster[]) => cs.map((c) => c.letter + c.marks).join('');
const vowelOf = (c?: Cluster) => VOWELS.find((v) => c?.marks.includes(v));

function roleOf(cs: Cluster[], i: number): Sound['role'] {
  const { letter, marks } = cs[i];
  const before = vowelOf(cs[i - 1]);
  if (letter === 'ة') return 'ending';
  if (letter === 'ا') return 'long';
  if (!marks && ((letter === 'ي' && before === KASRA) || (letter === 'و' && before === DAMMA))) return 'long';
  if (marks === SUKUN && 'يو'.includes(letter) && before === FATHA) return 'glide';
  return 'consonant';
}

/** The seat a hamza takes at position i. */
function hamzaSeat(cs: Cluster[], i: number): string {
  const own = vowelOf(cs[i]), before = vowelOf(cs[i - 1]);
  if (i === 0) return own === KASRA ? 'إ' : 'أ';
  if (i === cs.length - 1) return before === FATHA ? 'أ' : before === KASRA ? 'ئ' : before === DAMMA ? 'ؤ' : 'ء';
  if (own === KASRA || before === KASRA) return 'ئ';
  return own === DAMMA || before === DAMMA ? 'ؤ' : 'أ';
}

function shapeOf(cs: Cluster[], i: number): string {
  const { letter, marks } = cs[i];
  const joinsBack = i > 0 && !NON_CONNECTORS.includes(cs[i - 1].letter) && letter !== 'ء';
  const joinsOn = i < cs.length - 1 && !NON_CONNECTORS.includes(letter) && cs[i + 1].letter !== 'ء';
  return (joinsBack ? ZWJ : '') + letter + marks + (joinsOn ? ZWJ : '');
}

function soundAt(cs: Cluster[], i: number): Sound {
  const { letter, marks } = cs[i];
  const role = roleOf(cs, i);
  const last = i === cs.length - 1;
  const joinsNext = !!vowelOf(cs[i]) && !last && roleOf(cs, i + 1) !== 'consonant';
  const phonemes: Phoneme[] = [];

  if (role === 'long') {
    // Long vowels are shortened at the end of a word: mar7aba, maashi, 7ilu.
    const [long, short, say] = { ا: ['aa', 'a', 'a'], ي: ['ee', 'i', 'ee'], و: ['oo', 'u', 'oo'] }[letter]!;
    phonemes.push(last ? { arabizi: short, say, vowel: 'short' } : { arabizi: long, say: long, vowel: 'long' });
  } else if (role === 'glide') {
    phonemes.push(letter === 'ي' ? { arabizi: 'ei', say: 'ay', vowel: 'long' } : { arabizi: 'oo', say: 'oh', vowel: 'long' });
  } else if (role === 'ending') {
    phonemes.push(vowelOf(cs[i - 1]) === KASRA ? { arabizi: 'e', say: 'eh', vowel: 'short' } : { arabizi: 'a', say: 'a', vowel: 'short' });
  } else {
    // A hamza that opens the word only carries its vowel, so it isn't written in Arabizi.
    const pair = HAMZA.includes(letter) ? (i === 0 ? null : (['2', '’'] as const)) : CONSONANTS[letter];
    if (pair) {
      const c = { arabizi: pair[0], say: pair[1] };
      phonemes.push(c, ...(marks.includes(SHADDA) ? [c] : []));
    }
    const v = vowelOf(cs[i]);
    if (v && !joinsNext) phonemes.push({ arabizi: SHORT[v], say: SHORT[v], vowel: 'short' });
  }
  return { letter, marks, role, joinsNext, shape: shapeOf(cs, i), phonemes };
}

/** Break into syllables: each starts with one consonant, apart from word-initial clusters (kteer). */
function syllabify(ps: Phoneme[]): { syllables: string[]; stress: number } {
  const groups: Phoneme[][] = [[]];
  ps.forEach((p, i) => {
    const hasVowel = groups.at(-1)!.some((q) => q.vowel);
    if (hasVowel && !p.vowel && ps[i + 1]?.vowel) groups.push([]);
    groups.at(-1)!.push(p);
  });
  const weight = (g: Phoneme[]) => {
    const v = g.findIndex((p) => p.vowel);
    return (g[v]?.vowel === 'long' ? 2 : 1) + (g.length - 1 - v);
  };
  const n = groups.length;
  const stress = n === 1 || weight(groups[n - 1]) >= 3 ? n - 1 : weight(groups[n - 2]) >= 2 ? n - 2 : Math.max(0, n - 3);
  // "ay" is reserved for the vowel of "day", so a + y (mayy, shaay) is spelled as in "pie".
  const syllables = groups.map((g) => {
    const v = g.findIndex((p) => p.vowel);
    const pie = g[v]?.arabizi[0] === 'a' && g[v + 1]?.arabizi === 'y';
    return pie
      ? [...g.slice(0, v).map((p) => p.say), 'ie', ...g.slice(v + 1).filter((p) => p.arabizi !== 'y').map((p) => p.say)].join('')
      : g.map((p) => p.say).join('');
  });
  return { syllables, stress };
}

export function read(marked: string): Reading {
  const cs = split(marked);
  const sounds = cs.map((_, i) => soundAt(cs, i));
  const phonemes = sounds.flatMap((s) => s.phonemes);
  return {
    marked,
    bare: stripDiacritics(marked),
    arabizi: phonemes.map((p) => p.arabizi).join(''),
    ...syllabify(phonemes),
    sounds,
    spoken: join(cs.map((c, i) => (c.letter === 'ق' ? { ...c, letter: hamzaSeat(cs, i) } : c))),
  };
}

// ── Wrong answers ─────────────────────────────────────────────────────────

// Letters learners mix up, by shape (dots) or by ear (ح/ه, ق/ك, ع/ء).
const CONFUSABLE: Record<string, string> = {
  ب: 'تن', ت: 'بن', ن: 'بت', ي: 'بت', ج: 'حخ', ح: 'جخه', خ: 'جح', د: 'ر', ر: 'زد', ز: 'ر',
  س: 'ش', ش: 'س', ص: 'ض', ض: 'ص', ط: 'ظ', ع: 'غء', غ: 'ع', ف: 'ق', ق: 'فك', ك: 'ل', ل: 'ك', ه: 'ح', م: 'ه',
};
const MARK_NAMES: Record<string, string> = { [FATHA]: 'fatha (a)', [DAMMA]: 'damma (u)', [KASRA]: 'kasra (i)' };
const LONG_FOR: Record<string, string> = { [FATHA]: 'ا', [DAMMA]: 'و', [KASRA]: 'ي' };

export interface Misreading { kind: 'letter' | 'vowel' | 'length' | 'double'; reading: Reading; slip: string }

// Made-up readings sometimes land on a rude word, in Arabic or in English.
const RUDE_ARABIC = /^(زب|زبر|كس|طيز|تيز|نيك|نيج|خرا|خرى|قحبة|شرموط|عرص|بز|زق|مني|لوطي)$/;
const RUDE_LATIN = /boob|shit|fuk|fook|kunt|kok|poo|teez|neek|kuss|zibb/;

/** Every plausible slip for a word. With marks hidden, only slips you could rule out from the bare letters. */
export function misreadings(marked: string, marksShown: boolean): Misreading[] {
  const cs = split(marked);
  const target = read(marked);
  const out: Misreading[] = [];
  const add = (kind: Misreading['kind'], next: Cluster[], slip: string) => {
    // Changing a vowel can move a neighbouring hamza to a different seat.
    const reading = read(join(next.map((c, i) => (HAMZA.includes(c.letter) ? { ...c, letter: hamzaSeat(next, i) } : c))));
    const say = reading.syllables.join('-');
    const seen = [target, ...out.map((o) => o.reading)];
    if (!marksShown && reading.bare === target.bare) return;
    if (seen.some((r) => r.arabizi === reading.arabizi || r.syllables.join('-') === say)) return;
    if (RUDE_ARABIC.test(reading.bare) || RUDE_LATIN.test(reading.arabizi)) return;
    out.push({ kind, reading, slip });
  };
  const replace = (i: number, ...c: Cluster[]) => [...cs.slice(0, i), ...c, ...cs.slice(i + 1)];

  cs.forEach((c, i) => {
    const { role, joinsNext } = target.sounds[i];
    const v = vowelOf(c);

    if (role === 'consonant') {
      for (const alt of CONFUSABLE[c.letter] ?? '') {
        const swapped = replace(i, { ...c, letter: alt });
        if (alt === 'ء') swapped[i].letter = hamzaSeat(swapped, i);
        add('letter', swapped, `That reading needs ${swapped[i].letter} where this word has ${c.letter}.`);
      }
      if (c.marks.includes(SHADDA)) {
        add('double', replace(i, { ...c, marks: c.marks.replace(SHADDA, '') }), `That misses the shadda, which doubles the ${c.letter}.`);
      } else if (v && i > 0 && target.sounds[i - 1].role === 'consonant' && vowelOf(cs[i - 1])) {
        add('double', replace(i, { ...c, marks: SHADDA + c.marks }), `That doubles the ${c.letter}, but there is no shadda on it.`);
      }
      if (v && !joinsNext) {
        for (const alt of VOWELS) if (alt !== v) {
          add('vowel', replace(i, { ...c, marks: c.marks.replace(v, alt) }), `That reading needs a ${MARK_NAMES[alt]} on the ${c.letter}, but it has a ${MARK_NAMES[v]}.`);
        }
        if (i < cs.length - 1 && !HAMZA.includes(c.letter)) {
          add('length', replace(i, c, { letter: LONG_FOR[v], marks: '' }), `That stretches the vowel, but there is no ${LONG_FOR[v]} after the ${c.letter}.`);
        }
      }
    } else if (role === 'long') {
      const prev = cs[i - 1];
      if (i < cs.length - 1 && vowelOf(cs[i + 1]) === undefined) {
        add('length', replace(i), `That vowel is too short: the ${c.letter} stretches it.`);
      }
      for (const alt of VOWELS) if (LONG_FOR[alt] !== c.letter) {
        const next = replace(i, { letter: LONG_FOR[alt], marks: '' });
        next[i - 1] = { ...prev, marks: prev.marks.replace(vowelOf(prev)!, alt) };
        add('length', next, `That reading needs ${LONG_FOR[alt]} where this word has ${c.letter}.`);
      }
    } else if (role === 'glide') {
      const prev = cs[i - 1];
      const alt = c.letter === 'ي' ? KASRA : DAMMA;
      const next = replace(i, { ...c, marks: '' });
      next[i - 1] = { ...prev, marks: prev.marks.replace(FATHA, alt) };
      add('vowel', next, `That reading needs a ${MARK_NAMES[alt]} on the ${prev.letter}, but it has a ${MARK_NAMES[FATHA]}.`);
      const swap = c.letter === 'ي' ? 'و' : 'ي';
      add('length', replace(i, { ...c, letter: swap }), `That reading needs ${swap} where this word has ${c.letter}.`);
    }
  });
  return out;
}

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface Option { reading: Reading; correct: boolean; slip?: string }

/** The right reading and three wrong ones, mixing kinds of mistake where possible. */
export function makeOptions(marked: string, marksShown: boolean, random = Math.random): Option[] {
  const pool = shuffle(misreadings(marked, marksShown), random);
  const picked: Misreading[] = [];
  while (picked.length < 3 && pool.length) {
    const fresh = pool.findIndex((m) => !picked.some((p) => p.kind === m.kind));
    picked.push(...pool.splice(Math.max(0, fresh), 1));
  }
  return shuffle([{ reading: read(marked), correct: true }, ...picked.map(({ reading, slip }) => ({ reading, slip, correct: false }))], random);
}

// ── Explanations ──────────────────────────────────────────────────────────

const letterByChar = new Map(letters.map((l) => [l.char, l]));

export interface Explanation { name: string; letter: string; marks: { name: string; symbol?: string; text: string }[] }

export function explain(sounds: Sound[], i: number): Explanation {
  const s = sounds[i];
  const last = i === sounds.length - 1;
  const before = sounds[i - 1];
  const base = letterByChar.get(HAMZA.includes(s.letter) ? 'ء' : s.letter)!;

  let name = base.name;
  // Plain letters are described by just the quoted sound, e.g. '"b"'.
  let letter = /^"\w+"$/.test(base.sound) ? `Sounds like English ${base.sound}.` : base.sound;
  if (s.role === 'long') {
    const long = { ا: 'aa', ي: 'ee', و: 'oo' }[s.letter]!;
    letter = last
      ? `A vowel here, not a consonant. At the end of a word the long "${long}" is said short.`
      : `A vowel here, not a consonant. It stretches the vowel before it into a long "${long}".`;
  } else if (s.role === 'glide') {
    letter = s.letter === 'ي'
      ? 'After a fatha, it makes the "ay" of "day", written ei in Arabizi.'
      : 'After a fatha, it makes a long "oh" as in "home", written oo in Arabizi.';
  } else if (s.role === 'ending') {
    letter = before.marks.includes(KASRA)
      ? 'The feminine ending. Here it is said "-e", as Jordanians usually do.'
      : 'The feminine ending. Here it is said "-a".';
  } else if (s.letter === 'ي') letter = 'A consonant here: "y" as in "yes".';
  else if (s.letter === 'و') letter = 'A consonant here: "w" as in "well".';
  else if (HAMZA.includes(s.letter)) {
    if (s.letter !== 'ء') name = `${base.name} on its seat`;
    letter = i === 0
      ? 'Glottal stop. At the start of a word you only hear the vowel it carries.'
      : 'Glottal stop: the catch in the middle of "uh-oh".';
  }

  const marks: Explanation['marks'] = [];
  if (s.marks.includes(SHADDA)) marks.push({ name: 'shadda', symbol: 'ـّ', text: 'Doubles the letter. Hold it for two beats.' });
  const v = vowelOf(s);
  if (v) {
    const [mark, sound] = {
      [FATHA]: ['fatha', 'short "a"'],
      [DAMMA]: ['damma', 'short "u" as in "put"'],
      [KASRA]: ['kasra', 'short "i" as in "sit"'],
    }[v]!;
    marks.push({ name: mark, symbol: `ـ${v}`, text: s.joinsNext ? `Normally a ${sound}. Here it blends with the ${sounds[i + 1].letter} that follows.` : `Adds a ${sound} after the letter.` });
  }
  if (s.marks.includes(SUKUN)) {
    marks.push({ name: 'sukoon', symbol: 'ـْ', text: s.role === 'glide' ? 'No vowel of its own, so it blends with the fatha before it.' : 'No vowel: go straight to the next letter.' });
  }
  if (!s.marks && s.role === 'consonant' && last) marks.push({ name: 'No mark', text: 'It ends the word, so no vowel follows.' });
  return { name, letter, marks };
}
