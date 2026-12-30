import type { ReadingLevel, ReadingWord } from './types';

// Words for the Reading drill. Only the marked spelling is authored: Arabizi,
// syllables, explanations and wrong answers are derived in lib/reading.ts.
//
// Marking follows Jordanian speech, not MSA: ـِة for the "-e" ending, and an
// opening sukoon for clusters (كْتِير). Every letter except the last needs a
// mark, unless it is itself a long vowel. SEED CONTENT: all 'draft'.
//
// `phraseId` links a word to the phrase bank; tests check the two agree.

export const readingLevels: { id: ReadingLevel; title: string; blurb: string }[] = [
  { id: 1, title: 'Long vowels', blurb: 'ا و ي written out as full letters: aa, oo, ee.' },
  { id: 2, title: 'Short vowels', blurb: 'Small marks above and below: a, u, i, or no vowel at all.' },
  { id: 3, title: 'Blends and endings', blurb: 'The vowels of beit and hoon, and words ending in ة.' },
  { id: 4, title: 'Doubled letters', blurb: 'The shadda ـّ means hold the letter for two beats.' },
  { id: 5, title: 'Longer words', blurb: 'Everything together, including words you will see on signs.' },
];

const w = (id: string, level: ReadingLevel, marked: string, english: string, phraseId?: string): ReadingWord =>
  ({ id, level, marked, english, status: 'draft', ...(phraseId ? { phraseId } : {}) });

export const readingWords: ReadingWord[] = [
  w('rd_baab', 1, 'بَاب', 'door'),
  w('rd_shaay', 1, 'شَاي', 'tea', 'tea'),
  w('rd_noor', 1, 'نُور', 'light'),
  w('rd_teen', 1, 'تِين', 'figs'),
  w('rd_fool', 1, 'فُول', 'fava beans (a breakfast staple)'),
  w('rd_soo2', 1, 'سُوق', 'market'),
  w('rd_meen', 1, 'مِين', 'who'),
  w('rd_7aal', 1, 'حَال', 'state, condition'),

  w('rd_jabal', 2, 'جَبَل', 'mountain'),
  w('rd_walad', 2, 'وَلَد', 'boy'),
  w('rd_samak', 2, 'سَمَك', 'fish'),
  w('rd_bint', 2, 'بِنْت', 'girl'),
  w('rd_shams', 2, 'شَمْس', 'sun'),
  w('rd_khubz', 2, 'خُبْز', 'bread'),
  w('rd_2alb', 2, 'قَلْب', 'heart'),
  w('rd_kalb', 2, 'كَلْب', 'dog'),

  w('rd_beit', 3, 'بَيْت', 'house'),
  w('rd_deif', 3, 'ضَيْف', 'guest'),
  w('rd_seif', 3, 'صَيْف', 'summer'),
  w('rd_hoon', 3, 'هَوْن', 'here', 'here'),
  w('rd_yoom', 3, 'يَوْم', 'day'),
  w('rd_2ahwe', 3, 'قَهْوِة', 'coffee', 'coffee'),
  w('rd_khamse', 3, 'خَمْسِة', 'five', 'n5'),
  w('rd_khazne', 3, 'خَزْنِة', "treasury (Petra's Treasury)"),
  w('rd_sab3a', 3, 'سَبْعَة', 'seven', 'n7'),

  w('rd_bass', 4, 'بَسّ', 'only, enough'),
  w('rd_ruzz', 4, 'رُزّ', 'rice'),
  w('rd_nuss', 4, 'نُصّ', 'half', 'half'),
  w('rd_mayy', 4, 'مَيّ', 'water', 'water'),
  w('rd_sukkar', 4, 'سُكَّر', 'sugar'),
  w('rd_7ammaam', 4, 'حَمَّام', 'bathroom'),
  w('rd_yalla', 4, 'يَلَّا', "let's go", 'yalla'),
  w('rd_halla2', 4, 'هَلَّأ', 'now', 'now'),
  w('rd_sitte', 4, 'سِتِّة', 'six', 'n6'),

  w('rd_mar7aba', 5, 'مَرْحَبَا', 'hello', 'hello'),
  w('rd_yameen', 5, 'يَمِين', 'right (direction)', 'right'),
  w('rd_shmaal', 5, 'شْمَال', 'left (direction)', 'left'),
  w('rd_kteer', 5, 'كْتِير', 'a lot, very'),
  w('rd_deenaar', 5, 'دِينَار', 'dinar', 'dinar'),
  w('rd_ghaali', 5, 'غَالِي', 'expensive'),
  w('rd_zaaki', 5, 'زَاكِي', 'delicious', 'delicious'),
  w('rd_3arabi', 5, 'عَرَبِي', 'Arabic'),
  w('rd_arba3a', 5, 'أَرْبَعَة', 'four', 'n4'),
  w('rd_mnee7', 5, 'مْنِيح', 'good, fine'),
  w('rd_2addeish', 5, 'قَدَّيْش', 'how much?', 'how_much'),
  w('rd_fundu2', 5, 'فُنْدُق', 'hotel'),
  w('rd_mataar', 5, 'مَطَار', 'airport'),
  w('rd_mat3am', 5, 'مَطْعَم', 'restaurant'),
  w('rd_shaari3', 5, 'شَارِع', 'street'),
];
