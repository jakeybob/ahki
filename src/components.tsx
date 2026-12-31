import { useState } from 'react';
import type { Phrase, Rendering } from './data/types';
import { similarity } from './lib/arabic';
import { canRecognise, listen, speak } from './lib/speech';
import { useApp } from './state';

/** Arabizi with the consonant digits (2 3 5 7) marked as letters. */
export function Arabizi({ text }: { text: string }) {
  const parts = text.split(/([2357])/);
  return (
    <span className="arabizi" lang="apc-Latn">
      {parts.map((part, i) =>
        /^[2357]$/.test(part) ? <span key={i} className="snd" title={SOUND_NAMES[part]}>{part}</span> : part,
      )}
    </span>
  );
}
const SOUND_NAMES: Record<string, string> = { '2': 'hamza (glottal stop)', '3': 'ayn', '5': 'khaa', '7': '7aa (breathy h)' };

export function Ar({ children, size }: { children: string; size?: 'hero' | 'lg' | 'md' }) {
  return <span className={`ar${size ? ` ar-${size}` : ''}`} lang="ar-JO" dir="rtl">{children}</span>;
}

/** English text with embedded Arabic: isolates each Arabic run so punctuation doesn't flip sides. */
export function Mixed({ text }: { text: string }) {
  const parts = text.split(/([؀-ۿ][؀-ۿ‌‍ ]*[؀-ۿ؟]|[؀-ۿ])/);
  return <>{parts.map((part, i) => (i % 2 ? <Ar key={i}>{part}</Ar> : part))}</>;
}

/** The form to show for the current addressee setting. */
export function useRendering(phrase: Phrase): Rendering {
  const { settings } = useApp();
  return phrase.addressee?.[settings.addressee] ?? phrase.jo;
}

export function PlayButtons({ text, audio }: { text: string; audio?: string }) {
  const { settings } = useApp();
  return (
    <>
      <button className="quiet" onClick={() => speak(text, { audio, voice: settings.voice })} aria-label="Play">▶ Play</button>
      <button className="quiet" onClick={() => speak(text, { audio, voice: settings.voice, rate: 0.7 })} aria-label="Play slowly">Slow</button>
    </>
  );
}

/** Record yourself and compare what the recogniser heard with the target. */
export function SayIt({ target }: { target: string }) {
  const [state, setState] = useState<{ status: 'idle' | 'listening' | 'done' | 'error'; heard?: string; score?: number; error?: string }>({ status: 'idle' });
  if (!canRecognise()) return null;

  const go = async () => {
    setState({ status: 'listening' });
    try {
      const alts = await listen();
      if (!alts.length) return setState({ status: 'error', error: 'Nothing heard. Try again, a little closer to the mic.' });
      const best = alts.map((h) => ({ h, s: similarity(h, target) })).sort((a, b) => b.s - a.s)[0];
      setState({ status: 'done', heard: best.h, score: best.s });
    } catch (e) {
      setState({ status: 'error', error: (e as Error).message });
    }
  };

  return (
    <span className="row">
      <button className="quiet" onClick={go} disabled={state.status === 'listening'}>
        {state.status === 'listening' ? 'Listening…' : '● Say it'}
      </button>
      {state.status === 'done' && (
        <span className={state.score! >= 0.75 ? 'hint' : 'warn'}>
          Heard <Ar>{state.heard!}</Ar> ({Math.round(state.score! * 100)}%)
        </span>
      )}
      {state.status === 'error' && <span className="warn">{state.error}</span>}
    </span>
  );
}

export function PhraseRow({ phrase }: { phrase: Phrase }) {
  const { settings, enrol, isEnrolled } = useApp();
  const r = useRendering(phrase);
  const ref = { kind: 'phrase' as const, id: phrase.id };
  const enrolled = isEnrolled(ref);

  return (
    <div className="phrase">
      <div className="english">{phrase.english}</div>
      <Ar>{r.arabic}</Ar>
      <div><Arabizi text={r.arabizi} /></div>
      {settings.showRural && r.rural && (
        <div className="note" style={{ gridColumn: '1 / -1' }}>
          <span className="badge rural">Rural / Bedouin</span> <Ar>{r.rural.arabic}</Ar> <Arabizi text={r.rural.arabizi} />
        </div>
      )}
      {phrase.msa && <div className="msa" style={{ gridColumn: '1 / -1' }}>MSA, for comparison: <Ar>{phrase.msa}</Ar></div>}
      {phrase.notes && <p className="note"><Mixed text={phrase.notes} /></p>}
      <div className="meta">
        <PlayButtons text={r.arabic} audio={phrase.audio} />
        <SayIt target={r.arabic} />
        <button className={enrolled ? 'quiet on' : 'quiet'} disabled={enrolled} onClick={() => enrol([ref])}>
          {enrolled ? 'In review' : '+ Add to review'}
        </button>
        {phrase.audioCredit && (
          <a className="badge native" href={phrase.audioCredit.page} target="_blank" rel="noreferrer"
            title={`Recorded by ${phrase.audioCredit.speaker}, ${phrase.audioCredit.licence}`}>
            Native audio, {phrase.audioCredit.city}
          </a>
        )}
        {phrase.status === 'draft' && <span className="badge draft" title="Not yet checked by a native speaker">Unchecked</span>}
      </div>
    </div>
  );
}
