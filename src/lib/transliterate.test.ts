import { describe, expect, it } from 'vitest';
import { toArabizi } from './transliterate';

const convert = (tr: string, arabic: string) => toArabizi(tr, arabic)?.arabizi;

describe('Wiktionary transliteration to Arabizi', () => {
  it.each([
    // Spellings the hand-written phrases already use
    ['ʔahwe', 'قهوة', '2ahwe'],
    ['marḥaba', 'مرحبا', 'mar7aba'],
    ['hallaʔ', 'هلأ', 'halla2'],
    ['ʔaddēš?', 'قديش؟', '2addeish?'],
    ['bukra', 'بكرة', 'bukra'],
    ['māši', 'ماشي', 'maashi'],
    ['šū', 'شو', 'shu'],
    ['ḵamse', 'خمسة', 'khamse'],
    ['hōn', 'هون', 'hoon'],
    ['ʔāsef', 'آسف', 'aasef'],
  ])('%s → %s', (tr, arabic, arabizi) => expect(convert(tr, arabic)).toBe(arabizi));

  it('writes an opening ʔ only for ق, even after an article', () => {
    expect(convert('il-ʔahwe', 'القهوة')).toBe('il-2ahwe');
    expect(convert('il-ʔarwāḥ', 'الأرواح')).toBe('il-arwaa7');
    expect(convert('ʔija l-bāṣ', 'إجى الباص')).toBe('ija l-baas');
  });

  it('says when it could not line the words up and ق is in play', () => {
    expect(toArabizi('ʔana l-ḥamdi-llā', 'أنا الحمد لله')).toEqual({ arabizi: 'ana l-7amdi-lla', aligned: true });
    expect(toArabizi('ʔult il-ḥaʔʔ', 'قلت ال حق')?.aligned).toBe(false);
  });

  it('keeps s + h apart from ش', () => {
    expect(convert('shūle', 'سهولة')).toBe("s'hoole");
    expect(convert('šahr', 'شهر')).toBe('shahr');
    expect(convert('mish mumkin', 'مش ممكن')).toBe('mish mumkin');
  });

  it('rejects anything it does not know', () => {
    expect(toArabizi('bɑrra', 'برا')).toBeNull();
    expect(toArabizi('ṣiḥtak/ek', 'صحتك')).toBeNull();
  });
});
