import type { GrammarPattern, MinimalPair, ResponsePair, Scenario } from './types';
import { phraseById } from './phrases';

const ph = (id: string) => {
  const found = phraseById.get(id);
  if (!found) throw new Error(`Unknown phrase id in curriculum: ${id}`);
  return found;
};

// ── Call-and-response pairs ─────────────────────────────────────────────
export const responsePairs: ResponsePair[] = [
  { id: 'pr_hello', context: 'Any greeting, any time', opener: ph('hello'), reply: ph('hello_reply') },
  { id: 'pr_salaam', context: 'The universal greeting', opener: ph('salaam'), reply: ph('salaam_reply') },
  { id: 'pr_morning', context: 'Until about noon', opener: ph('morning'), reply: ph('morning_reply') },
  { id: 'pr_evening', context: 'Afternoon and evening', opener: ph('evening'), reply: ph('evening_reply') },
  { id: 'pr_how', context: 'After the greeting', opener: ph('how_are_you'), reply: ph('fine') },
  { id: 'pr_welcome', context: 'Arriving anywhere', opener: ph('welcome'), reply: ph('welcome_reply') },
  { id: 'pr_health', context: 'Greeting someone at work', opener: ph('give_health'), reply: ph('give_health_reply') },
  { id: 'pr_tislam', context: 'Being thanked warmly', opener: ph('tislam'), reply: ph('goodbye_reply') },
  { id: 'pr_bye', context: 'Leaving', opener: ph('goodbye'), reply: ph('goodbye_reply') },
  { id: 'pr_food', context: 'Food is served or finished', opener: ph('bon_appetit'), reply: ph('bon_appetit_reply') },
];

// ── Minimal pairs for the sounds module ─────────────────────────────────
export const minimalPairs: MinimalPair[] = [
  { id: 'mp_h', contrast: 'ح vs ه',
    a: { arabic: 'حال', arabizi: '7aal', english: 'state, condition' },
    b: { arabic: 'هال', arabizi: 'haal', english: 'cardamom' },
    tip: 'ح is pushed from a tightened throat; ه is a relaxed English h. Cardamom (haal) is what flavours Bedouin coffee.' },
  { id: 'mp_kh', contrast: 'ح vs خ',
    a: { arabic: 'حال', arabizi: '7aal', english: 'state, condition' },
    b: { arabic: 'خال', arabizi: 'khaal', english: 'maternal uncle' },
    tip: 'خ scrapes at the soft palate (loch); ح is smooth, no scrape.' },
  { id: 'mp_ayn', contrast: 'ع vs ء',
    a: { arabic: 'علم', arabizi: '3alam', english: 'flag' },
    b: { arabic: 'ألم', arabizi: 'alam', english: 'pain' },
    tip: 'ء is a clean stop; ع is a voiced squeeze that colours the vowel after it.' },
  { id: 'mp_s', contrast: 'ص vs س',
    a: { arabic: 'صيف', arabizi: 'seif', english: 'summer' },
    b: { arabic: 'سيف', arabizi: 'seif', english: 'sword' },
    tip: 'Identical in Arabizi, different in the mouth: ص lowers the tongue and darkens the vowel ("sawf"-like).' },
  { id: 'mp_t', contrast: 'ط vs ت',
    a: { arabic: 'طين', arabizi: 'teen', english: 'mud' },
    b: { arabic: 'تين', arabizi: 'teen', english: 'figs' },
    tip: 'Same trick: ط is the "heavy" t.' },
  { id: 'mp_d', contrast: 'ض vs د',
    a: { arabic: 'ضرب', arabizi: 'darab', english: 'he hit' },
    b: { arabic: 'درب', arabizi: 'darb', english: 'path' },
    tip: 'ض is the "heavy" d.' },
  { id: 'mp_q', contrast: 'ق vs ك',
    a: { arabic: 'قلب', arabizi: '2alb', english: 'heart' },
    b: { arabic: 'كلب', arabizi: 'kalb', english: 'dog' },
    tip: 'In Amman, ق is a glottal stop, so "heart" is 2alb, not kalb. Worth getting right.' },
];

// ── Grammar core ────────────────────────────────────────────────────────
// Examples are built inline (not in the phrase bank) because they illustrate
// a pattern rather than being phrases to drill on their own.
const ex = (id: string, english: string, arabic: string, arabizi: string) =>
  ({ id, english, jo: { arabic, arabizi }, tags: ['grammar'], status: 'draft' as const });

export const grammar: GrammarPattern[] = [
  { id: 'g_pronouns', title: 'Personal pronouns',
    explanation: 'Jordanian pronouns. Note separate "you" for a man and a woman, and huwwe/hiyye rather than MSA huwa/hiya.',
    examples: [
      ex('g_p1', 'I', 'أنا', 'ana'), ex('g_p2', 'you (m)', 'إنت', 'inta'), ex('g_p3', 'you (f)', 'إنتي', 'inti'),
      ex('g_p4', 'he', 'هو', 'huwwe'), ex('g_p5', 'she', 'هي', 'hiyye'), ex('g_p6', 'we', 'إحنا', 'i7na'),
      ex('g_p7', 'you (pl)', 'إنتو', 'intu'), ex('g_p8', 'they', 'هم', 'humme'),
    ] },
  { id: 'g_b_prefix', title: 'b- = present / habitual',
    explanation: 'Put b- on the front of the verb for "I speak / I do". It replaces nothing in MSA, so it\'s a dead giveaway of dialect.',
    examples: [
      ex('g_b1', 'I speak', 'بحكي', 'ba7ki'), ex('g_b2', 'you speak (m)', 'بتحكي', 'bti7ki'),
      ex('g_b3', 'he speaks', 'بيحكي', 'bi7ki'), ex('g_b4', 'we speak', 'بنحكي', 'bni7ki'),
    ] },
  { id: 'g_bidd', title: 'bidd- = want',
    explanation: 'Not a verb: bidd + a possessive ending. Negate with ma.',
    examples: [
      ex('g_w1', 'I want', 'بدي', 'biddi'), ex('g_w2', 'you want (m)', 'بدك', 'biddak'),
      ex('g_w3', 'you want (f)', 'بدك', 'biddik'), ex('g_w4', 'we want', 'بدنا', 'biddna'),
      ex('g_w5', "I don't want", 'ما بدي', 'ma biddi'),
    ] },
  { id: 'g_neg', title: 'Negation: ma vs mish',
    explanation: 'ma before verbs (and bidd-). mish before adjectives, nouns, participles, and the future.',
    examples: [
      ex('g_n1', "I don't speak", 'ما بحكي', 'ma ba7ki'), ex('g_n2', 'not expensive', 'مش غالي', 'mish ghaali'),
      ex('g_n3', "I don't understand", 'مش فاهم', 'mish faahem'),
    ] },
  { id: 'g_fi', title: 'fi = there is',
    explanation: 'fi = there is / is there? ma fi = there isn\'t. Enormously useful for asking if something is available.',
    examples: [
      ex('g_f1', 'Is there water?', 'في مي؟', 'fi mayy?'), ex('g_f2', "There isn't", 'ما في', 'ma fi'),
      ex('g_f3', 'No problem', 'ما في مشكلة', 'ma fi mushkile'),
    ] },
  { id: 'g_poss', title: 'Possessive endings',
    explanation: 'Attach to nouns (and bidd-, and prepositions). -ak/-ik switches with the gender of "you".',
    examples: [
      ex('g_o1', 'my house', 'بيتي', 'beiti'), ex('g_o2', 'your house (m)', 'بيتك', 'beitak'),
      ex('g_o3', 'your house (f)', 'بيتك', 'beitik'), ex('g_o4', 'his house', 'بيته', 'beito'),
      ex('g_o5', 'her house', 'بيتها', 'beitha'), ex('g_o6', 'our house', 'بيتنا', 'beitna'),
    ] },
  { id: 'g_demo', title: 'This / these',
    explanation: 'hada (m), hadi (f), hadol (pl). Also heik = "like this / so".',
    examples: [
      ex('g_d1', 'this (m)', 'هادا', 'hada'), ex('g_d2', 'this (f)', 'هادي', 'hadi'),
      ex('g_d3', 'these', 'هدول', 'hadol'), ex('g_d4', 'like this', 'هيك', 'heik'),
    ] },
  { id: 'g_questions', title: 'Question words',
    explanation: 'Jordanian question words differ almost entirely from MSA.',
    examples: [
      ex('g_q1', 'what?', 'شو؟', 'shu?'), ex('g_q2', 'where?', 'وين؟', 'wein?'),
      ex('g_q3', 'how?', 'كيف؟', 'keif?'), ex('g_q4', 'when?', 'إمتى؟', 'emta?'),
      ex('g_q5', 'why?', 'ليش؟', 'leish?'), ex('g_q6', 'how much?', 'قديش؟', '2addeish?'),
      ex('g_q7', 'who?', 'مين؟', 'meen?'),
    ] },
  { id: 'g_future', title: 'ra7 = will',
    explanation: 'Put ra7 before the verb (without the b- prefix) for the future.',
    examples: [
      ex('g_r1', 'I will go', 'رح أروح', 'ra7 aroo7'), ex('g_r2', 'we will eat', 'رح ناكل', 'ra7 naakul'),
    ] },
];

// ── Scenarios ───────────────────────────────────────────────────────────
export const scenarios: Scenario[] = [
  { id: 'sc_core', title: 'Survival core', blurb: 'The twenty phrases you\'ll use every day.',
    phraseIds: ['yes', 'no', 'please', 'thanks', 'tislam', 'sorry', 'no_understand', 'speak_english', 'little_arabic', 'again_slowly', 'ok', 'enough', 'yalla', 'inshallah'] },
  { id: 'sc_numbers', title: 'Numbers & money', blurb: 'Prices, taxis, tickets.',
    phraseIds: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10', 'n20', 'n50', 'n100', 'dinar', 'half'] },
  { id: 'sc_taxi', title: 'Taxi in Amman', blurb: 'Directions, the meter, getting out where you want.',
    phraseIds: ['take_me', 'meter', 'right', 'left', 'straight', 'stop_here', 'here', 'there'],
    persona: 'A friendly, talkative Amman taxi driver in his fifties, driving from the Downtown (il-balad) to Rainbow Street. He asks where the passenger is from and chats about football and the weather.' },
  { id: 'sc_souq', title: 'Souq & shopping', blurb: 'Asking prices, haggling politely, walking away.',
    phraseIds: ['how_much', 'expensive', 'last_price', 'just_looking', 'no_thanks', 'want', 'dont_want', 'what_is_this'],
    persona: 'A shopkeeper selling scarves and souvenirs near the Roman Theatre in Amman. Opens high, haggles good-naturedly, offers tea.' },
  { id: 'sc_restaurant', title: 'Eating out', blurb: 'Ordering, compliments to the cook, the bill.',
    phraseIds: ['water', 'coffee', 'tea', 'no_sugar', 'delicious', 'bill', 'bon_appetit', 'bon_appetit_reply', 'want'],
    persona: 'A waiter at a busy falafel and hummus restaurant in downtown Amman.' },
  { id: 'sc_petra', title: 'Petra', blurb: 'Finding your way, photos, compliments.',
    phraseIds: ['where', 'where_toilet', 'where_treasury', 'how_far', 'beautiful', 'photo'],
    persona: 'A Bdoul Bedouin guide offering donkey rides near the Monastery steps in Petra. Uses the rural "g" for ق.' },
  { id: 'sc_rum', title: 'Wadi Rum camp', blurb: 'Bedouin hospitality: coffee, tea, compliments.',
    phraseIds: ['coffee', 'tea', 'no_sugar', 'little_sugar', 'beautiful', 'photo', 'give_health', 'give_health_reply'],
    persona: 'A Zalabia Bedouin host at a desert camp in Wadi Rum, serving cardamom coffee and sweet tea around the fire. Uses the rural "g" for ق (gahwe, galb).' },
  { id: 'sc_time', title: 'Time words', blurb: 'Now, later, tomorrow.',
    phraseIds: ['now', 'later', 'tomorrow', 'yesterday'] },
];
