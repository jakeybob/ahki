import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Grade } from 'ts-fsrs';
import { Ar, Arabizi, Mixed, PlayButtons, SayIt, useRendering } from '../components';
import { responsePairs } from '../data/curriculum';
import { letters } from '../data/letters';
import { phraseById } from '../data/phrases';
import type { CardRef } from '../data/types';
import { dueQueue, keyOf, previewIntervals, Rating } from '../lib/srs';
import { speak } from '../lib/speech';
import { useApp } from '../state';

const GRADES: { g: Grade; label: string; key: string }[] = [
  { g: Rating.Again, label: 'Again', key: '1' },
  { g: Rating.Hard, label: 'Hard', key: '2' },
  { g: Rating.Good, label: 'Good', key: '3' },
  { g: Rating.Easy, label: 'Easy', key: '4' },
];

export default function Review() {
  const { deck, grade } = useApp();
  // Snapshot the queue at the start of the session so grading doesn't reshuffle it.
  const [queue] = useState<CardRef[]>(() => dueQueue(deck));
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const current = queue[i];

  const intervals = useMemo(() => (current ? previewIntervals(deck, current) : null), [deck, current]);

  const answer = (g: Grade) => {
    grade(current, g);
    setRevealed(false);
    setI((n) => n + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!current) return;
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); setRevealed(true); }
      const hit = revealed && GRADES.find((x) => x.key === e.key);
      if (hit) answer(hit.g);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!current) {
    return (
      <>
        <h1>Review</h1>
        <div className="stage">
          <p style={{ margin: '0 auto' }}>
            {queue.length ? `Done: ${queue.length} cards reviewed.` : 'Nothing is due.'}{' '}
            Add more from the <Link to="/scenarios">Phrasebook</Link>, <Link to="/pairs">Replies</Link> or <Link to="/script">Script</Link>.
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <h1>Review</h1>
      <p className="progress">{i + 1} of {queue.length}. Space to reveal, 1–4 to grade.</p>
      <div className="stage" key={keyOf(current)}>
        {current.kind === 'phrase' && <PhraseCard id={current.id} revealed={revealed} />}
        {current.kind === 'pair' && <PairCard id={current.id} revealed={revealed} />}
        {current.kind === 'letter' && <LetterCard id={current.id} revealed={revealed} />}

        {!revealed ? (
          <div style={{ marginTop: 24 }}><button className="primary" onClick={() => setRevealed(true)}>Show answer</button></div>
        ) : (
          <div className="grades">
            {GRADES.map(({ g, label }) => (
              <button key={g} onClick={() => answer(g)}>
                <strong>{label}</strong><small>{intervals?.[g]}</small>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function PhraseCard({ id, revealed }: { id: string; revealed: boolean }) {
  const { settings } = useApp();
  const phrase = phraseById.get(id)!;
  const r = useRendering(phrase);
  return (
    <>
      <p className="context">Say it in Jordanian</p>
      <div className="prompt-en">{phrase.english}</div>
      {phrase.addressee && <p className="note">Speaking to a {settings.addressee === 'm' ? 'man' : 'woman'}</p>}
      {!revealed ? <div style={{ marginTop: 16 }}><SayIt target={r.arabic} /></div> : (
        <div className="reveal" style={{ marginTop: 16 }}>
          <Ar size="hero">{r.arabic}</Ar>
          <div><Arabizi text={r.arabizi} /></div>
          {phrase.notes && <p className="note" style={{ margin: "8px auto" }}><Mixed text={phrase.notes} /></p>}
          <div className="row" style={{ justifyContent: 'center' }}><PlayButtons text={r.arabic} audio={phrase.audio} /></div>
        </div>
      )}
    </>
  );
}

function PairCard({ id, revealed }: { id: string; revealed: boolean }) {
  const { settings } = useApp();
  const pair = responsePairs.find((p) => p.id === id)!;
  const opener = useRendering(pair.opener);
  const reply = useRendering(pair.reply);
  // Hearing the opener is the point: play it as the card appears.
  useEffect(() => { speak(opener.arabic, { audio: pair.opener.audio, voice: settings.voice }); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <p className="context">{pair.context}. They say:</p>
      <Ar size="lg">{opener.arabic}</Ar>
      <div><Arabizi text={opener.arabizi} /></div>
      <div className="row" style={{ justifyContent: 'center' }}><PlayButtons text={opener.arabic} audio={pair.opener.audio} /></div>
      {!revealed ? <p className="context" style={{ margin: '16px auto 0' }}>What do you reply?</p> : (
        <div className="reveal" style={{ marginTop: 16 }}>
          <Ar size="hero">{reply.arabic}</Ar>
          <div><Arabizi text={reply.arabizi} /></div>
          <p className="note" style={{ margin: '4px auto' }}>{pair.reply.english}</p>
          <div className="row" style={{ justifyContent: 'center' }}><PlayButtons text={reply.arabic} audio={pair.reply.audio} /></div>
        </div>
      )}
    </>
  );
}

function LetterCard({ id, revealed }: { id: string; revealed: boolean }) {
  const letter = letters.find((l) => l.id === id)!;
  return (
    <>
      <p className="context">Name the letter and its sound</p>
      <Ar size="hero">{letter.char}</Ar>
      {revealed && (
        <div className="reveal">
          <h2>{letter.name}</h2>
          <p style={{ margin: "0 auto 8px" }}><Mixed text={letter.sound} /></p>
          <Arabizi text={letter.arabizi} />
          {letter.example && (
            <p style={{ margin: '12px auto 0' }}>
              <Ar size="md">{letter.example.arabic}</Ar> <Arabizi text={letter.example.arabizi} /> {letter.example.english}
            </p>
          )}
        </div>
      )}
    </>
  );
}
