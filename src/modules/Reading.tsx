import { useEffect, useRef, useState } from 'react';
import { Ar, Arabizi, Mixed, PlayButtons } from '../components';
import { readingLevels, readingWords } from '../data/reading';
import type { ReadingLevel, ReadingWord } from '../data/types';
import { explain, makeOptions, read, shuffle, type Option, type Reading as WordReading } from '../lib/reading';
import { useApp } from '../state';

interface Question { word: ReadingWord; marks: boolean; options: Option[] }

const ask = (word: ReadingWord, marks: boolean): Question => ({ word, marks, options: makeOptions(word.marked, marks) });
const deal = (level: ReadingLevel) => shuffle(readingWords.filter((w) => w.level === level));

export default function Reading() {
  const { settings, setSettings } = useApp();
  const [level, setLevel] = useState<ReadingLevel>(1);
  // The first word in the queue is the one on screen.
  const [queue, setQueue] = useState(() => deal(1));
  const [question, setQuestion] = useState(() => ask(queue[0], settings.showMarks));
  /** Index of the chosen option, or 'shown' if the learner asked for the answer. */
  const [answer, setAnswer] = useState<number | 'shown' | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const nextButton = useRef<HTMLButtonElement>(null);

  const { word, options } = question;
  const target = read(word.marked);
  const answered = answer !== null;
  const right = typeof answer === 'number' && options[answer].correct;
  const missed = typeof answer === 'number' && !right ? options[answer] : null;

  const choose = (a: number | 'shown') => {
    if (answered) return;
    const correct = a !== 'shown' && options[a].correct;
    setAnswer(a);
    setScore((s) => ({ right: s.right + (correct ? 1 : 0), total: s.total + 1 }));
  };

  const next = () => {
    const rest = queue.slice(1);
    // A missed word comes back after three others.
    if (!right) rest.splice(3, 0, word);
    // Start the level again when it runs out, without repeating the last word straight away.
    const upcoming = rest.length ? rest : deal(level).sort((a, b) => Number(a === word) - Number(b === word));
    setQueue(upcoming);
    setQuestion(ask(upcoming[0], settings.showMarks));
    setAnswer(null);
  };

  const changeLevel = (l: ReadingLevel) => {
    const words = deal(l);
    setLevel(l);
    setQueue(words);
    setQuestion(ask(words[0], settings.showMarks));
    setAnswer(null);
    setScore({ right: 0, total: 0 });
  };

  const changeMarks = (showMarks: boolean) => {
    if (showMarks === settings.showMarks) return;
    setSettings({ showMarks });
    // Which wrong answers are fair depends on whether the marks are visible.
    if (!answered) setQuestion(ask(word, showMarks));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const i = Number(e.key) - 1;
      if (options[i]) choose(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Enter moves on once the answer is showing.
  useEffect(() => { if (answered) nextButton.current?.focus({ preventScroll: true }); }, [answered]);

  return (
    <>
      <h1>Reading</h1>
      <p className="lede">
        Sound the word out from right to left, then pick the reading that matches. The wrong answers are
        the slips learners really make: a misplaced dot, a missed mark, a vowel held too long.
      </p>

      <div className="row levels" role="group" aria-label="Level">
        {readingLevels.map((l) => (
          <button key={l.id} aria-pressed={level === l.id} className={level === l.id ? 'on' : ''} onClick={() => changeLevel(l.id)}>
            {l.title}
          </button>
        ))}
      </div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <p className="note" style={{ margin: 0 }}><Mixed text={readingLevels.find((l) => l.id === level)!.blurb} /></p>
        <div className="toggle-group" role="group" aria-label="Vowel marks">
          <button aria-pressed={settings.showMarks} onClick={() => changeMarks(true)}>Marks on</button>
          <button aria-pressed={!settings.showMarks} onClick={() => changeMarks(false)}>Marks off</button>
        </div>
      </div>
      {!settings.showMarks && (
        <p className="note">This is how signs and menus look. You supply the short vowels; the letters alone rule out every wrong answer.</p>
      )}

      <section className="stage" aria-label="Word to read">
        <Ar size="hero">{answered || question.marks ? target.marked : target.bare}</Ar>
        {answered && (
          <div className="reveal">
            <p className="prompt-en" style={{ margin: '0 auto 4px' }}>{word.english}</p>
            {word.status === 'draft' && <span className="badge draft" title="Not yet checked by a native speaker">Unchecked</span>}
          </div>
        )}
      </section>

      <ol className="options" aria-label="Possible readings">
        {options.map((o, i) => {
          const picked = answer === i;
          const state = !answered ? '' : o.correct ? ' on' : picked ? ' missed' : '';
          return (
            <li key={o.reading.marked}>
              <button className={`pick${state}`} disabled={answered} onClick={() => choose(i)}>
                <span className="key">{i + 1}</span>
                <Arabizi text={o.reading.arabizi} />
                <Syllables reading={o.reading} />
                {answered && o.correct && <span className="verdict">Correct reading</span>}
                {picked && !o.correct && <span className="verdict warn">Your answer</span>}
              </button>
              <span role="group" aria-label={`Listen to ${o.reading.arabizi}`}><PlayButtons text={o.reading.spoken} /></span>
            </li>
          );
        })}
      </ol>

      <div className="row" style={{ justifyContent: 'space-between', margin: '16px 0' }}>
        <span className="row">
          {answered
            ? <button ref={nextButton} className="primary" onClick={next}>Next word</button>
            : <button onClick={() => choose('shown')}>Show answer</button>}
          <span aria-live="polite">
            {right && <span className="hint">Right.</span>}
            {missed && (
              <span className="slip">
                <Mixed text={missed.slip!} /> <Arabizi text={missed.reading.arabizi} /> is written <Ar size="md">{missed.reading.marked}</Ar>
              </span>
            )}
          </span>
        </span>
        {score.total > 0 && <span className="progress">{score.right} of {score.total} right</span>}
      </div>

      {answered && <Breakdown reading={target} />}

      <p className="note">
        In the syllables, bold is the stressed beat, <strong>hh</strong> is the breathy <Ar>ح</Ar>, <strong>‘</strong> is
        the throat squeeze of <Ar>ع</Ar>, and <strong>’</strong> is a catch in the voice. <strong>u</strong> is as in "put".
        The voices are synthetic and lean formal, so they may not match the Jordanian reading exactly.
      </p>
    </>
  );
}

function Syllables({ reading }: { reading: WordReading }) {
  return (
    <span className="syllables">
      {reading.syllables.map((s, i) => (
        <span key={i}>{i > 0 && '-'}{i === reading.stress && reading.syllables.length > 1 ? <strong>{s}</strong> : s}</span>
      ))}
    </span>
  );
}

/** Each letter as it's shaped in the word, with what it and its marks contribute. */
function Breakdown({ reading }: { reading: WordReading }) {
  return (
    <section className="reveal" aria-label="Letter by letter">
      <h2>Letter by letter</h2>
      <p className="lede">In reading order, starting from the right-hand end of the word.</p>
      <ol className="breakdown">
        {reading.sounds.map((s, i) => {
          const e = explain(reading.sounds, i);
          const arabizi = s.phonemes.map((p) => p.arabizi).join('');
          return (
            <li key={i}>
              <span className="glyph"><Ar>{s.shape}</Ar></span>
              <div>
                <div className="row">
                  <strong>{e.name}</strong>
                  {arabizi ? <Arabizi text={arabizi} /> : <span className="lede">silent</span>}
                </div>
                <p><Mixed text={e.letter} /></p>
                {e.marks.map((m) => (
                  <p key={m.name} className="mark">{m.symbol && <Ar>{m.symbol}</Ar>}<strong>{m.name}</strong>: <Mixed text={m.text} /></p>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
