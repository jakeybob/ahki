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

// One player is reused for everything. Safari only lets a page make sound from an
// element that was started inside a click, and by the time the voice has downloaded
// the click is over. So speak() starts this element on a silent clip straight away,
// which unlocks it, then swaps in the real audio.
let player: HTMLAudioElement | null = null;
let silence = '';
let clipUrl = '';
/** Counts calls, so a slow download can't talk over a newer request. */
let latest = 0;

/** 50 ms of silence as a WAV (8 kHz, 8-bit mono). */
function silentClip(): string {
  const samples = 400;
  const wav = new DataView(new ArrayBuffer(44 + samples));
  const text = (at: number, s: string) => [...s].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); wav.setUint32(4, 36 + samples, true); text(8, 'WAVEfmt ');
  wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true);
  wav.setUint32(24, 8000, true); wav.setUint32(28, 8000, true); wav.setUint16(32, 1, true); wav.setUint16(34, 8, true);
  text(36, 'data'); wav.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) wav.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([wav.buffer], { type: 'audio/wav' }));
}

export async function speak(text: string, opts: { audio?: string; voice?: Voice; rate?: number } = {}) {
  const call = ++latest;
  const rate = opts.rate ?? 1;
  player ??= new Audio();

  if (opts.audio) return play(player, opts.audio, rate);

  // Must stay ahead of the first await: see the note on `player`.
  player.src = silence ||= silentClip();
  player.play().catch(() => { /* cut short by the real clip, or not started from a click */ });

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice: opts.voice ?? 'male', rate }),
    });
    const blob = res.ok ? await res.blob() : null;
    if (call !== latest) return;
    if (blob) {
      URL.revokeObjectURL(clipUrl);
      clipUrl = URL.createObjectURL(blob);
      return play(player, clipUrl, 1);
    }
  } catch {
    /* server not running — fall through */
  }
  if (call === latest) browserSpeak(text, rate);
}

async function play(el: HTMLAudioElement, src: string, rate: number) {
  el.src = src;
  el.playbackRate = rate;
  try {
    await el.play();
  } catch (e) {
    // AbortError only means a newer clip replaced this one.
    if ((e as Error).name !== 'AbortError') console.warn('Audio did not play:', e);
  }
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
