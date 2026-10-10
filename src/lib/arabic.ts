// Arabic script helpers.
//
// Positional forms are produced with the zero-width joiner rather than the
// legacy presentation-form code points, so the user's own font shapes them
// exactly as it would in running text.

const ZWJ = '‍';

export function positionalForms(char: string, connectsLeft: boolean) {
  return {
    isolated: char,
    // A non-connector (ا د ذ ر ز و) never joins the following letter, so its
    // initial form is its isolated form and its medial form is its final form.
    initial: connectsLeft ? char + ZWJ : char,
    medial: connectsLeft ? ZWJ + char + ZWJ : ZWJ + char,
    final: ZWJ + char,
  };
}

/** Strip harakat (short-vowel diacritics) for comparing typed answers. */
export function stripDiacritics(s: string): string {
  return s.replace(/[ً-ٰٟـ]/g, '');
}

/** Normalise the alef/yaa/taa-marbuta variants learners commonly mix up. */
export function normaliseArabic(s: string): string {
  return stripDiacritics(s)
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[؟?.,!،]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 0–1 similarity between two Arabic strings after normalisation (Levenshtein ratio). */
export function similarity(a: string, b: string): number {
  const s = normaliseArabic(a), t = normaliseArabic(b);
  if (!s.length && !t.length) return 1;
  const prev = Array.from({ length: t.length + 1 }, (_, j) => j);
  for (let i = 1; i <= s.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= t.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (s[i - 1] === t[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return 1 - prev[t.length] / Math.max(s.length, t.length);
}

/** Loose Arabizi comparison: case-, hyphen- and punctuation-insensitive. */
export function normaliseArabizi(s: string): string {
  return s.toLowerCase().replace(/[-'’`?.,!]/g, '').replace(/\s+/g, ' ').trim();
}
