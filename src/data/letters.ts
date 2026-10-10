import type { Letter } from './types';

// Teaching order groups letters by shared shape, so one new skeleton at a time:
//  1: ا ب ت ث ن ي   2: ج ح خ   3: د ذ ر ز و   4: س ش ص ض
//  5: ط ظ ع غ       6: ف ق ك ل م ه   7: ة ء (extras)
// `sound` notes how Jordanians actually say the letter, which often differs from MSA.

export const letters: Letter[] = [
  { id: 'alif', char: 'ا', name: 'alif', sound: 'Long "aa" (or a seat for hamza)', arabizi: 'a / aa', connectsLeft: false, group: 1,
    example: { arabic: 'باب', arabizi: 'baab', english: 'door' } },
  { id: 'baa', char: 'ب', name: 'baa2', sound: '"b"', arabizi: 'b', connectsLeft: true, group: 1,
    example: { arabic: 'بيت', arabizi: 'beit', english: 'house' } },
  { id: 'taa', char: 'ت', name: 'taa2', sound: '"t"', arabizi: 't', connectsLeft: true, group: 1,
    example: { arabic: 'تين', arabizi: 'teen', english: 'figs' } },
  { id: 'thaa', char: 'ث', name: 'thaa2', sound: 'MSA "th" (thin). In Jordanian speech usually "t" (or "s" in some loanwords): تلاتة tlaate', arabizi: 'th / t', connectsLeft: true, group: 1,
    example: { arabic: 'ثلاثة', arabizi: 'tlaate', english: 'three' } },
  { id: 'nuun', char: 'ن', name: 'noon', sound: '"n"', arabizi: 'n', connectsLeft: true, group: 1,
    example: { arabic: 'نص', arabizi: 'nuss', english: 'half' } },
  { id: 'yaa', char: 'ي', name: 'yaa2', sound: '"y", or long "ee"', arabizi: 'y / ee', connectsLeft: true, group: 1,
    example: { arabic: 'يمين', arabizi: 'yameen', english: 'right' } },

  { id: 'jiim', char: 'ج', name: 'jeem', sound: '"j" as in jam (Egyptians say "g"; Jordanians don\'t)', arabizi: 'j', connectsLeft: true, group: 2,
    example: { arabic: 'جبل', arabizi: 'jabal', english: 'mountain' } },
  { id: 'haa7', char: 'ح', name: '7aa2', sound: 'Breathy "h" from deep in the throat, like fogging a mirror with force', arabizi: '7', connectsLeft: true, group: 2,
    example: { arabic: 'حمام', arabizi: '7ammaam', english: 'bathroom' } },
  { id: 'khaa', char: 'خ', name: 'khaa2', sound: '"ch" as in Scottish loch', arabizi: 'kh / 5', connectsLeft: true, group: 2,
    example: { arabic: 'خبز', arabizi: 'khubz', english: 'bread' } },

  { id: 'daal', char: 'د', name: 'daal', sound: '"d"', arabizi: 'd', connectsLeft: false, group: 3,
    example: { arabic: 'دغري', arabizi: 'dughri', english: 'straight ahead' } },
  { id: 'dhaal', char: 'ذ', name: 'dhaal', sound: 'MSA "th" (this). In Jordanian speech usually "d" or "z"', arabizi: 'dh / d / z', connectsLeft: false, group: 3,
    example: { arabic: 'هذا', arabizi: 'hada', english: 'this (m)' } },
  { id: 'raa', char: 'ر', name: 'raa2', sound: 'Tapped or rolled "r"', arabizi: 'r', connectsLeft: false, group: 3,
    example: { arabic: 'رز', arabizi: 'ruzz', english: 'rice' } },
  { id: 'zaay', char: 'ز', name: 'zein', sound: '"z"', arabizi: 'z', connectsLeft: false, group: 3,
    example: { arabic: 'زاكي', arabizi: 'zaaki', english: 'delicious (very Jordanian)' } },
  { id: 'waaw', char: 'و', name: 'waaw', sound: '"w", or long "oo"', arabizi: 'w / oo', connectsLeft: false, group: 3,
    example: { arabic: 'وين', arabizi: 'ween', english: 'where' } },

  { id: 'siin', char: 'س', name: 'seen', sound: '"s"', arabizi: 's', connectsLeft: true, group: 4,
    example: { arabic: 'سوق', arabizi: 'soo2', english: 'market' } },
  { id: 'shiin', char: 'ش', name: 'sheen', sound: '"sh"', arabizi: 'sh', connectsLeft: true, group: 4,
    example: { arabic: 'شاي', arabizi: 'shaay', english: 'tea' } },
  { id: 'saad', char: 'ص', name: 'saad', sound: 'Emphatic "s": tongue low, back of mouth wide, darkens the vowels', arabizi: 's (9)', connectsLeft: true, group: 4,
    example: { arabic: 'صيف', arabizi: 'seif', english: 'summer' } },
  { id: 'daad', char: 'ض', name: 'daad', sound: 'Emphatic "d"', arabizi: 'd', connectsLeft: true, group: 4,
    example: { arabic: 'ضيف', arabizi: 'deif', english: 'guest' } },

  { id: 'taa_e', char: 'ط', name: 'taa2 (emphatic)', sound: 'Emphatic "t"', arabizi: 't (6)', connectsLeft: true, group: 5,
    example: { arabic: 'طين', arabizi: 'teen', english: 'mud' } },
  { id: 'dhaa_e', char: 'ظ', name: 'DHaa2', sound: 'Emphatic "th". In Jordanian speech usually emphatic "d" or "z"', arabizi: 'dh / z', connectsLeft: true, group: 5,
    example: { arabic: 'ظهر', arabizi: 'duhr', english: 'noon' } },
  { id: 'ayn', char: 'ع', name: '3ein', sound: 'Squeezed throat sound, no English equivalent. Tighten as if about to gag, then voice', arabizi: '3', connectsLeft: true, group: 5,
    example: { arabic: 'عربي', arabizi: '3arabi', english: 'Arabic' } },
  { id: 'ghayn', char: 'غ', name: 'ghein', sound: 'Gargled "r", like French "r"', arabizi: 'gh / 3\'', connectsLeft: true, group: 5,
    example: { arabic: 'غالي', arabizi: 'ghaali', english: 'expensive' } },

  { id: 'faa', char: 'ف', name: 'faa2', sound: '"f"', arabizi: 'f', connectsLeft: true, group: 6,
    example: { arabic: 'فندق', arabizi: 'fundu2', english: 'hotel' } },
  { id: 'qaaf', char: 'ق', name: 'qaaf', sound: 'MSA deep "q". Urban Amman: glottal stop (like the gap in "uh-oh"). Rural/Bedouin: hard "g"', arabizi: '2 (urban) / g (rural)', connectsLeft: true, group: 6,
    example: { arabic: 'قهوة', arabizi: '2ahwe / gahwe', english: 'coffee' } },
  { id: 'kaaf', char: 'ك', name: 'kaaf', sound: '"k"', arabizi: 'k', connectsLeft: true, group: 6,
    example: { arabic: 'كتير', arabizi: 'kteer', english: 'a lot / very' } },
  { id: 'laam', char: 'ل', name: 'laam', sound: '"l". With alif it forms the ligature لا', arabizi: 'l', connectsLeft: true, group: 6,
    example: { arabic: 'لا', arabizi: 'la2', english: 'no' } },
  { id: 'miim', char: 'م', name: 'meem', sound: '"m"', arabizi: 'm', connectsLeft: true, group: 6,
    example: { arabic: 'مي', arabizi: 'mayy', english: 'water' } },
  { id: 'haa', char: 'ه', name: 'haa2', sound: 'Light English "h", pronounced even at the end of a word', arabizi: 'h', connectsLeft: true, group: 6,
    example: { arabic: 'هون', arabizi: 'hoon', english: 'here' } },

  { id: 'taa_marbuta', char: 'ة', name: 'taa2 marbooTa', sound: 'Feminine ending. Said "-a" or "-e" (Jordanians often lean to "-e")', arabizi: 'a / e', connectsLeft: false, group: 7,
    example: { arabic: 'خزنة', arabizi: 'khazne', english: 'treasury (Petra\'s Treasury)' } },
  { id: 'hamza', char: 'ء', name: 'hamze', sound: 'Glottal stop. Often sits on a seat: أ إ ؤ ئ', arabizi: '2', connectsLeft: false, group: 7,
    example: { arabic: 'أهلا', arabizi: 'ahlan', english: 'welcome' } },
];
