import { importedPhrases, recordings } from './imported';
import type { Phrase, Rendering } from './types';

// SEED CONTENT. Everything here is status 'draft' until a native Jordanian
// speaker has checked it; flip to 'native-checked' as you go. The app shows a
// badge on drafts so you know what you're trusting.
//
// Speaker gender: forms like "I'm sorry" / "I don't understand" change with
// the SPEAKER's gender. These are given in the male-speaker form.

const r = (arabic: string, arabizi: string, rural?: Rendering['rural']): Rendering =>
  ({ arabic, arabizi, ...(rural ? { rural } : {}) });

const p = (
  id: string,
  english: string,
  jo: Rendering,
  tags: string[],
  extra: Partial<Phrase> = {},
): Phrase => ({ id, english, jo, tags, status: 'draft', ...extra });

/** The hand-written phrases, without anything imported. */
export const ownPhrases: Phrase[] = [
  // ── Core ────────────────────────────────────────────────────────────────
  p('yes', 'Yes', r('آه', 'aah'), ['core'], { msa: 'نعم', notes: 'نعم (na3am) is understood but formal.' }),
  p('no', 'No', r('لا', 'la2'), ['core']),
  p('please', 'Please / excuse me (to get attention)', r('لو سمحت', 'law sama7t'), ['core'],
    { addressee: { f: r('لو سمحتي', 'law sama7ti') } }),
  p('thanks', 'Thank you', r('شكرا', 'shukran'), ['core']),
  p('tislam', 'Thanks (warmer, very common)', r('تسلم', 'tislam'), ['core'],
    { addressee: { f: r('تسلمي', 'tislami') }, notes: 'Literally "may you be safe". Reply: الله يسلمك allah ysallmak.' }),
  p('sorry', 'Sorry', r('آسف', 'aasef'), ['core'], { notes: 'Male speaker. A woman says آسفة aasfe.' }),
  p('no_understand', "I don't understand", r('مش فاهم', 'mish faahem'), ['core'],
    { notes: 'Male speaker. A woman says مش فاهمة mish faahme.' }),
  p('speak_english', 'Do you speak English?', r('بتحكي إنجليزي؟', 'bti7ki ingleezi?'), ['core']),
  p('little_arabic', 'I speak a little Arabic', r('بحكي عربي شوي', 'ba7ki 3arabi shwayy'), ['core']),
  p('again_slowly', 'Again, slowly please', r('كمان مرة، شوي شوي', 'kamaan marra, shwayy shwayy'), ['core']),
  p('ok', 'OK / fine', r('ماشي', 'maashi'), ['core'], { notes: 'Also طيب Tayyib.' }),
  p('enough', "That's enough / done / stop", r('خلص', 'khalas'), ['core']),
  p('yalla', "Let's go / come on", r('يلا', 'yalla'), ['core']),
  p('inshallah', 'God willing (= hopefully / maybe)', r('إن شاء الله', 'inshalla'), ['core']),

  // ── Greetings (used by the response pairs) ─────────────────────────────
  p('hello', 'Hello', r('مرحبا', 'mar7aba'), ['greetings']),
  p('hello_reply', 'Hello (reply: "two hellos")', r('مرحبتين', 'mar7abtein'), ['greetings']),
  p('salaam', 'Peace be upon you', r('السلام عليكم', 'is-salaamu 3aleikum'), ['greetings']),
  p('salaam_reply', 'And upon you peace', r('وعليكم السلام', 'wa 3aleikum is-salaam'), ['greetings']),
  p('morning', 'Good morning', r('صباح الخير', 'saba7 il-kheir'), ['greetings']),
  p('morning_reply', 'Good morning (reply: "morning of light")', r('صباح النور', 'saba7 in-noor'), ['greetings']),
  p('evening', 'Good evening', r('مسا الخير', 'masa il-kheir'), ['greetings']),
  p('evening_reply', 'Good evening (reply)', r('مسا النور', 'masa in-noor'), ['greetings']),
  p('how_are_you', 'How are you?', r('كيفك؟', 'keifak?'), ['greetings'],
    { addressee: { f: r('كيفك؟', 'keifik?') } }),
  p('fine', 'Fine, thank God', r('الحمد لله، منيح', 'il-7amdilla, mnee7'), ['greetings'],
    { notes: 'Male speaker. A woman says منيحة mnee7a.' }),
  p('welcome', 'Welcome', r('أهلا وسهلا', 'ahlan wa sahlan'), ['greetings']),
  p('welcome_reply', 'Welcome (reply)', r('أهلا فيك', 'ahlan feek'), ['greetings'],
    { addressee: { f: r('أهلا فيكي', 'ahlan feeki') } }),
  p('give_health', 'May God give you health (to anyone working)', r('يعطيك العافية', 'ya3teek il-3aafye'), ['greetings'],
    { addressee: { f: r('يعطيكي العافية', 'ya3teeki il-3aafye') }, notes: 'Say it to shopkeepers, drivers, guides. Instantly marks you as someone who knows the culture.' }),
  p('give_health_reply', 'God give you health (reply)', r('الله يعافيك', 'allah y3aafeek'), ['greetings'],
    { addressee: { f: r('الله يعافيكي', 'allah y3aafeeki') } }),
  p('goodbye', 'Goodbye (said by the one leaving)', r('مع السلامة', 'ma3 is-salaame'), ['greetings']),
  p('goodbye_reply', 'Goodbye (reply: "God keep you safe")', r('الله يسلمك', 'allah ysallmak'), ['greetings'],
    { addressee: { f: r('الله يسلمك', 'allah ysallmik') } }),

  // ── Numbers & money ─────────────────────────────────────────────────────
  p('n1', 'One', r('واحد', 'waa7ad'), ['numbers']),
  p('n2', 'Two', r('تنين', 'tnein'), ['numbers'], { msa: 'اثنان' }),
  p('n3', 'Three', r('تلاتة', 'tlaate'), ['numbers'], { msa: 'ثلاثة' }),
  p('n4', 'Four', r('أربعة', 'arba3a'), ['numbers']),
  p('n5', 'Five', r('خمسة', 'khamse'), ['numbers']),
  p('n6', 'Six', r('ستة', 'sitte'), ['numbers']),
  p('n7', 'Seven', r('سبعة', 'sab3a'), ['numbers']),
  p('n8', 'Eight', r('تمانية', 'tamanye'), ['numbers'], { msa: 'ثمانية' }),
  p('n9', 'Nine', r('تسعة', 'tis3a'), ['numbers']),
  p('n10', 'Ten', r('عشرة', '3ashara'), ['numbers']),
  p('n20', 'Twenty', r('عشرين', '3ishreen'), ['numbers']),
  p('n50', 'Fifty', r('خمسين', 'khamseen'), ['numbers']),
  p('n100', 'A hundred', r('مية', 'miyye'), ['numbers']),
  p('dinar', 'Dinar (JD)', r('دينار', 'deenaar'), ['numbers']),
  p('half', 'Half (e.g. half a dinar)', r('نص', 'nuss'), ['numbers']),

  // ── Taxi ────────────────────────────────────────────────────────────────
  p('take_me', 'Take me to…', r('وديني على…', 'waddeeni 3ala…'), ['taxi']),
  p('meter', 'Turn on the meter, please', r('شغل العداد لو سمحت', 'shaghghil il-3addaad law sama7t'), ['taxi']),
  p('right', 'Right', r('يمين', 'yameen'), ['taxi']),
  p('left', 'Left', r('شمال', 'shmaal'), ['taxi'], { msa: 'يسار', notes: 'شمال also means "north".' }),
  p('straight', 'Straight ahead', r('دغري', 'dughri'), ['taxi']),
  p('stop_here', 'Stop here', r('وقف هون', 'wa22if hoon'), ['taxi']),
  p('here', 'Here', r('هون', 'hoon'), ['taxi'], { msa: 'هنا' }),
  p('there', 'There', r('هناك', 'hnaak'), ['taxi']),

  // ── Souq ────────────────────────────────────────────────────────────────
  p('how_much', 'How much?', r('قديش؟', '2addeish?', { arabic: 'قديش؟', arabizi: 'gaddeish?' }), ['souq'],
    { msa: 'كم السعر؟', notes: 'Also بكم؟ bikam?' }),
  p('expensive', "That's very expensive", r('غالي كتير', 'ghaali kteer'), ['souq']),
  p('last_price', 'Your last price?', r('آخر سعر؟', 'aakhir si3r?'), ['souq']),
  p('just_looking', "I'm just looking", r('بس بتفرج', 'bass batfarraj'), ['souq']),
  p('no_thanks', 'No thanks', r('لا شكرا', 'la2 shukran'), ['souq']),
  p('want', 'I want…', r('بدي…', 'biddi…'), ['souq', 'restaurant']),
  p('dont_want', "I don't want…", r('ما بدي…', 'ma biddi…'), ['souq']),
  p('what_is_this', "What's this?", r('شو هادا؟', 'shu hada?'), ['souq'], { msa: 'ما هذا؟' }),

  // ── Restaurant ─────────────────────────────────────────────────────────
  p('water', 'Water', r('مي', 'mayy'), ['restaurant'], { msa: 'ماء' }),
  p('coffee', 'Coffee', r('قهوة', '2ahwe', { arabic: 'قهوة', arabizi: 'gahwe' }), ['restaurant', 'wadi-rum'],
    { notes: 'A perfect example of the urban/rural ق split. In Wadi Rum you\'ll hear "gahwe".' }),
  p('tea', 'Tea', r('شاي', 'shaay'), ['restaurant', 'wadi-rum']),
  p('no_sugar', 'Without sugar', r('بلا سكر', 'bala sukkar'), ['restaurant', 'wadi-rum']),
  p('little_sugar', 'A little sugar', r('سكر شوي', 'sukkar shwayy'), ['restaurant', 'wadi-rum']),
  p('delicious', 'Delicious', r('زاكي', 'zaaki'), ['restaurant'], { notes: 'Distinctly Jordanian/Palestinian. Hosts love hearing it.' }),
  p('bill', 'The bill, please', r('الحساب لو سمحت', 'il-7saab law sama7t'), ['restaurant']),
  p('bon_appetit', 'Enjoy your meal ("two healths")', r('صحتين', 'sa7tein'), ['restaurant']),
  p('bon_appetit_reply', 'Reply to sa7tein ("on your heart")', r('على قلبك', '3ala 2albak', { arabic: 'على قلبك', arabizi: '3ala galbak' }), ['restaurant'],
    { addressee: { f: r('على قلبك', '3ala 2albik') } }),

  // ── Petra / sightseeing ────────────────────────────────────────────────
  p('where', 'Where is…?', r('وين…؟', 'wein…?'), ['petra'], { msa: 'أين' }),
  p('where_toilet', 'Where is the toilet?', r('وين الحمام؟', 'wein il-7ammaam?'), ['petra']),
  p('where_treasury', 'Where is the Treasury?', r('وين الخزنة؟', 'wein il-khazne?'), ['petra']),
  p('how_far', 'Is it far?', r('بعيد؟', 'ba3eed?'), ['petra']),
  p('beautiful', 'Beautiful!', r('حلو كتير!', '7ilu kteer!'), ['petra', 'wadi-rum']),
  p('photo', 'Can I take a photo?', r('بقدر أصور؟', 'ba2dar asawwir?', { arabic: 'بقدر أصور؟', arabizi: 'bagdar asawwir?' }), ['petra', 'wadi-rum'],
    { notes: 'Always ask before photographing people.' }),

  // ── Time ────────────────────────────────────────────────────────────────
  p('now', 'Now', r('هلأ', 'halla2'), ['time'], { msa: 'الآن' }),
  p('later', 'Later', r('بعدين', 'ba3dein'), ['time']),
  p('tomorrow', 'Tomorrow', r('بكرة', 'bukra'), ['time']),
  p('yesterday', 'Yesterday', r('مبارح', 'mbaari7'), ['time']),
];

export const phrases: Phrase[] = [...ownPhrases.map((ph) => ({ ...ph, ...recordings[ph.id] })), ...importedPhrases];

export const phraseById = new Map(phrases.map((ph) => [ph.id, ph]));
