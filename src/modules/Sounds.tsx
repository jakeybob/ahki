import { useState } from 'react';
import { Ar, Arabizi, Mixed, PlayButtons } from '../components';
import { minimalPairs } from '../data/curriculum';
import type { MinimalPair } from '../data/types';
import { speak } from '../lib/speech';
import { useApp } from '../state';

export default function Sounds() {
  return (
    <>
      <h1>Sounds</h1>
      <p className="lede">
        Each pair differs by a single sound English doesn't distinguish. Listen to both, then test your ear:
        play a mystery word and pick which one it was.
      </p>
      <p className="note">
        Synthetic voices blur some of these contrasts. Native recordings make this module far more useful.
      </p>
      {minimalPairs.map((mp) => <PairDrill key={mp.id} mp={mp} />)}
    </>
  );
}

function PairDrill({ mp }: { mp: MinimalPair }) {
  const { settings } = useApp();
  const [mystery, setMystery] = useState<'a' | 'b' | null>(null);
  const [answer, setAnswer] = useState<'a' | 'b' | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });

  const playMystery = () => {
    const pick = Math.random() < 0.5 ? 'a' : 'b';
    setMystery(pick);
    setAnswer(null);
    speak(mp[pick].arabic, { voice: settings.voice });
  };

  const choose = (c: 'a' | 'b') => {
    if (!mystery || answer) return;
    setAnswer(c);
    setScore((s) => ({ right: s.right + (c === mystery ? 1 : 0), total: s.total + 1 }));
  };

  return (
    <section style={{ padding: '20px 0', borderBottom: '1px solid var(--sand)' }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3 style={{ margin: 0 }}><Ar size="md">{mp.contrast.split(' vs ')[0]}</Ar> or <Ar size="md">{mp.contrast.split(' vs ')[1]}</Ar></h3>
        {score.total > 0 && <span className="progress">{score.right} of {score.total} right</span>}
      </div>
      <p className="note"><Mixed text={mp.tip} /></p>
      <div className="row" style={{ gap: 24, margin: '12px 0' }}>
        {(['a', 'b'] as const).map((k) => (
          <div key={k} className="row">
            <Ar size="lg">{mp[k].arabic}</Ar>
            <Arabizi text={mp[k].arabizi} />
            <span className="lede">{mp[k].english}</span>
            <PlayButtons text={mp[k].arabic} />
          </div>
        ))}
      </div>
      <div className="row">
        <button className="primary" onClick={playMystery}>Play a mystery word</button>
        {mystery && (['a', 'b'] as const).map((k) => (
          <button key={k} onClick={() => choose(k)} disabled={!!answer}
            className={answer && k === mystery ? 'on' : ''}>
            {mp[k].english}
          </button>
        ))}
        {answer && (
          <span className={answer === mystery ? 'hint' : 'warn'}>
            {answer === mystery ? 'Right.' : `It was "${mp[mystery!].english}".`}
          </span>
        )}
      </div>
    </section>
  );
}
