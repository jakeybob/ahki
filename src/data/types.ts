// Core content model. Every learnable item is a Card with a stable id so
// review state (FSRS) survives content edits.

export type Gender = 'm' | 'f';

/** A dialect rendering. `rural` is the Bedouin/rural variant (ق → g etc.) when it differs. */
export interface Rendering {
  arabic: string;      // Arabic script, Jordanian spelling
  arabizi: string;     // Learner Arabizi: 2=ء 3=ع 7=ح, kh=خ gh=غ, doubled vowels are long
  rural?: { arabic: string; arabizi: string };
}

export type Reviewed = 'draft' | 'native-checked';

/** Who to credit for a recording. The licence requires showing this. */
export interface AudioCredit {
  speaker: string;
  recorder?: string;   // when someone else made the recording
  city: string;
  page: string;
  licence: string;
  licenceUrl: string;
}
export interface Recording { audio: string; audioCredit: AudioCredit }

export interface Phrase {
  id: string;
  english: string;
  jo: Rendering;
  /** Gendered variants keyed by the addressee's gender, when they differ. */
  addressee?: Partial<Record<Gender, Rendering>>;
  msa?: string;        // MSA equivalent where it differs (shown so the dialect isn't "corrected")
  notes?: string;
  tags: string[];      // scenario / topic tags
  audio?: string;      // URL to a native recording; falls back to TTS
  audioCredit?: AudioCredit;
  source?: string;     // page it was adapted from, for imported phrases
  status: Reviewed;
}

/** Fixed politeness exchanges: you hear the opener, you produce the reply. */
export interface ResponsePair {
  id: string;
  context: string;
  opener: Phrase;
  reply: Phrase;
}

export interface Letter {
  id: string;
  char: string;              // base character; positional forms are derived (see lib/arabic.ts)
  name: string;              // e.g. 'baa2'
  sound: string;             // English-reader description, incl. Jordanian pronunciation shifts
  arabizi: string;
  connectsLeft: boolean;     // false for ا د ذ ر ز و
  group: number;             // teaching order group
  example?: { arabic: string; arabizi: string; english: string };
}

export interface MinimalPair {
  id: string;
  contrast: string;          // e.g. 'ح vs ه'
  a: { arabic: string; arabizi: string; english: string };
  b: { arabic: string; arabizi: string; english: string };
  tip: string;
}

export interface GrammarPattern {
  id: string;
  title: string;
  explanation: string;
  examples: Phrase[];
}

export interface Scenario {
  id: string;
  title: string;
  blurb: string;
  phraseIds: string[];
  /** Persona for the role-play module. */
  persona?: string;
}

export type ReadingLevel = 1 | 2 | 3 | 4 | 5;

/** A sight-reading item. Everything but the marked spelling and meaning is derived (see lib/reading.ts). */
export interface ReadingWord {
  id: string;
  level: ReadingLevel;
  marked: string;            // Arabic with full harakat, marked for Jordanian pronunciation
  english: string;
  phraseId?: string;         // the same word in the phrase bank; tests check they agree
  status: Reviewed;
}

/** Anything that can be reviewed with FSRS. */
export type CardKind = 'phrase' | 'pair' | 'letter';
export interface CardRef { kind: CardKind; id: string }
