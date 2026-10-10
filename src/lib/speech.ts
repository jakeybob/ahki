// Audio out (TTS) and audio in (speech recognition).
//
// Priority for playback:
//   1. A native recording on the phrase (`audio` URL) — always best.
//   2. Azure neural voice for Arabic (Jordan), via the local server, so the
//      key never reaches the browser.
//   3. The browser's own Arabic voice, if any.
// Caveat: TTS voices read text in an MSA-leaning way even with a Jordanian
// accent. Treat them as a stopgap until you have native recordings.

export type Voice = 'male' | 'female';

let current: HTMLAudioElement | null = null;

export async function speak(text: string, opts: { audio?: string; voice?: Voice; rate?: number } = {}) {
  current?.pause();
  const rate = opts.rate ?? 1;

  if (opts.audio) return play(opts.audio, rate);

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice: opts.voice ?? 'male', rate }),
    });
    if (res.ok) return play(URL.createObjectURL(await res.blob()), 1);
  } catch {
    /* server not running — fall through */
  }
  browserSpeak(text, rate);
}

function play(src: string, rate: number) {
  current = new Audio(src);
  current.playbackRate = rate;
  return current.play();
}

function browserSpeak(text: string, rate: number) {
  const u = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  u.voice = voices.find((v) => v.lang === 'ar-JO') ?? voices.find((v) => v.lang.startsWith('ar')) ?? null;
  u.lang = u.voice?.lang ?? 'ar-JO';
  u.rate = rate;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

// ── Speech recognition (Chrome/Edge/Safari Web Speech API) ───────────────
type Recogniser = {
  lang: string; interimResults: boolean; maxAlternatives: number;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (e: { error: string }) => void; onend: () => void; start: () => void;
};

export const canRecognise = () =>
  typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

/** Listen once in Jordanian Arabic and resolve with the candidate transcripts. */
export function listen(lang = 'ar-JO'): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const w = window as unknown as Record<string, new () => Recogniser>;
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return reject(new Error('Speech recognition is not supported in this browser'));
    const rec = new Ctor();
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 5;
    let got: string[] = [];
    rec.onresult = (e) => { got = Array.from(e.results[0]).map((a) => a.transcript); };
    rec.onerror = (e) => reject(new Error(e.error));
    rec.onend = () => resolve(got);
    rec.start();
  });
}
