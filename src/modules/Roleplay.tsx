import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Ar, Arabizi, PlayButtons } from '../components';
import { scenarios } from '../data/curriculum';
import { phraseById } from '../data/phrases';
import { checkDialect, type DialectHit } from '../lib/dialectCheck';
import { canRecognise, listen, speak } from '../lib/speech';
import { refOf } from '../lib/srs';
import { useApp } from '../state';

interface Turn {
  who: 'them' | 'me';
  arabic: string;
  arabizi?: string;
  english?: string;
  hint?: string;
  drift?: DialectHit[];
}

const playable = scenarios.filter((s) => s.persona);

export default function Roleplay() {
  const { deck, settings } = useApp();
  const [params, setParams] = useSearchParams();
  const scenario = playable.find((s) => s.id === params.get('scenario')) ?? playable[0];

  const [available, setAvailable] = useState<boolean | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/health').then((r) => r.json()).then((h) => setAvailable(!!h.roleplay)).catch(() => setAvailable(false));
  }, []);
  useEffect(() => { setTurns([]); setError(null); }, [scenario.id]);

  // Words the learner has met, so the character sticks to them.
  const vocab = Object.keys(deck).map(refOf).filter((r) => r.kind === 'phrase')
    .map((r) => phraseById.get(r.id)?.jo.arabic).filter(Boolean) as string[];

  const ask = async (history: Turn[]) => {
    setBusy(true);
    setError(null);
    const messages = history.map((t) => ({ role: t.who === 'me' ? 'user' : 'assistant', content: t.arabic }));
    const call = async (retryNote?: string) => {
      const res = await fetch('/api/roleplay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ persona: scenario.persona, vocab, history: messages, retryNote }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
      return data as { reply: string; arabizi: string; english: string; hint: string };
    };
    try {
      let out = await call();
      let drift = checkDialect(out.reply);
      if (drift.length) {
        // One retry with the specific words named; if it still drifts, show it flagged.
        out = await call(`Your last reply used non-Jordanian words (${drift.map((d) => d.word).join(', ')}). Rewrite it in Jordanian dialect.`);
        drift = checkDialect(out.reply);
      }
      setTurns([...history, { who: 'them', arabic: out.reply, arabizi: out.arabizi, english: out.english, hint: out.hint, drift }]);
      speak(out.reply, { voice: settings.voice });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const send = () => {
    if (!draft.trim()) return;
    const next = [...turns, { who: 'me' as const, arabic: draft.trim() }];
    setTurns(next);
    setDraft('');
    ask(next);
  };

  const dictate = async () => {
    try {
      const [best] = await listen();
      if (best) setDraft(best);
    } catch (e) { setError((e as Error).message); }
  };

  return (
    <>
      <h1>Role-play</h1>
      <p className="lede">
        Talk to a character in Jordanian Arabic. Reply in Arabic script, Arabizi, or by voice. The character
        sticks to words you've added to review, and replies are checked for drift into MSA or Egyptian.
      </p>

      <div className="toggle-group" role="group" aria-label="Scenario">
        {playable.map((s) => (
          <button key={s.id} aria-pressed={s.id === scenario.id} onClick={() => setParams({ scenario: s.id })}>{s.title}</button>
        ))}
      </div>
      <p className="note" style={{ marginTop: 8 }}>{scenario.persona}</p>

      {available === false && (
        <p className="warn">
          Role-play needs the API server running with ANTHROPIC_API_KEY set in .env. Start everything with <code>npm run dev</code>.
        </p>
      )}

      <div className="chat" aria-live="polite">
        {turns.map((t, i) => (
          <div key={i} className={`turn ${t.who}`}>
            <Ar size="md">{t.arabic}</Ar>
            {t.arabizi && <div><Arabizi text={t.arabizi} /></div>}
            {t.english && <div className="en">{t.english}</div>}
            {t.who === 'them' && <div className="row"><PlayButtons text={t.arabic} /></div>}
            {t.drift && t.drift.length > 0 && (
              <div className="warn">Not Jordanian: {t.drift.map((d) => `${d.word} (${d.why})`).join('; ')}</div>
            )}
            {t.hint && i === turns.length - 1 && <div className="hint">Hint: {t.hint}</div>}
          </div>
        ))}
        {busy && <div className="turn them"><span className="lede">…</span></div>}
      </div>
      {error && <p className="warn">{error}</p>}

      {turns.length === 0 ? (
        <button className="primary" disabled={!available || busy} onClick={() => ask([])}>Start the conversation</button>
      ) : (
        <form className="row" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} dir="auto"
              aria-label="Your reply" placeholder="Your reply, in Arabic or Arabizi" />
          </div>
          {canRecognise() && <button type="button" onClick={dictate} disabled={busy}>● Speak</button>}
          <button className="primary" type="submit" disabled={busy || !draft.trim()}>Send</button>
          <button type="button" className="quiet" onClick={() => setTurns([])}>Start over</button>
        </form>
      )}
    </>
  );
}
