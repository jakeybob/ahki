import { useEffect, useRef, useState } from 'react';
import { Ar, Arabizi, Mixed, PlayButtons } from '../components';
import { letters } from '../data/letters';
import type { Letter } from '../data/types';
import { positionalForms } from '../lib/arabic';
import { useApp } from '../state';

const GROUP_NAMES: Record<number, string> = {
  1: 'The dotted family: one shape, different dots',
  2: 'The cup letters',
  3: 'Letters that never join forward',
  4: 'The toothed letters',
  5: 'Loop and hook letters',
  6: 'The rest',
  7: 'Endings and the glottal stop',
};

export default function Script() {
  const [selected, setSelected] = useState<Letter>(letters[0]);
  const { enrol, isEnrolled } = useApp();
  const groups = [...new Set(letters.map((l) => l.group))];

  return (
    <>
      <h1>Script</h1>
      <p className="lede">
        Arabic is written right to left, and most letters change shape depending on whether they're joined
        to the letter before, after, or both. Letters are grouped so you learn one skeleton at a time.
      </p>

      <LetterDetail letter={selected} />

      {groups.map((g) => {
        const inGroup = letters.filter((l) => l.group === g);
        const refs = inGroup.map((l) => ({ kind: 'letter' as const, id: l.id }));
        const allIn = refs.every(isEnrolled);
        return (
          <section key={g}>
            <div className="row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
              <h3 style={{ margin: 0 }}>{GROUP_NAMES[g]}</h3>
              <button className={allIn ? 'quiet on' : 'quiet'} disabled={allIn} onClick={() => enrol(refs)}>
                {allIn ? 'In review' : '+ Add group to review'}
              </button>
            </div>
            <div className="letter-grid">
              {inGroup.map((l) => (
                <button key={l.id} onClick={() => setSelected(l)} aria-pressed={selected.id === l.id}
                  className={selected.id === l.id ? 'on' : ''}>
                  <Ar>{l.char}</Ar>
                  <small>{l.name}</small>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

function LetterDetail({ letter }: { letter: Letter }) {
  const forms = positionalForms(letter.char, letter.connectsLeft);
  const endingsOnly = letter.group === 7;

  return (
    <section className="stage" style={{ textAlign: 'left' }} aria-live="polite">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ marginBottom: 4 }}>{letter.name}</h2>
          <p style={{ marginBottom: 4 }}><Mixed text={letter.sound} /></p>
          <p className="lede">Arabizi: <Arabizi text={letter.arabizi} /></p>
        </div>
        <Ar size="hero">{letter.char}</Ar>
      </div>

      {!endingsOnly && (
        <div className="forms">
          {(['isolated', 'initial', 'medial', 'final'] as const).map((f) => (
            <div key={f}><Ar>{forms[f]}</Ar><small>{f}</small></div>
          ))}
        </div>
      )}
      {!letter.connectsLeft && !endingsOnly && (
        <p className="note">This letter never joins to the letter after it, so its initial form is its isolated form.</p>
      )}

      {letter.example && (
        <div className="row" style={{ margin: '12px 0' }}>
          <Ar size="lg">{letter.example.arabic}</Ar>
          <Arabizi text={letter.example.arabizi} />
          <span className="lede">{letter.example.english}</span>
          <PlayButtons text={letter.example.arabic} />
        </div>
      )}

      <TracePad char={letter.char} />
    </section>
  );
}

/** Trace over a faint letter with finger, pen or mouse. */
function TracePad({ char }: { char: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  const reset = () => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    const css = getComputedStyle(document.documentElement);
    c.width = c.clientWidth * devicePixelRatio;
    c.height = c.clientHeight * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = css.getPropertyValue('--sand');
    ctx.font = `${c.clientWidth * 0.6}px ${css.getPropertyValue('--font-arabic')}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillText(char, c.clientWidth / 2, c.clientHeight / 2);
    ctx.strokeStyle = css.getPropertyValue('--rose');
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  // Redraw when the letter changes, and once the Arabic web font has loaded.
  useEffect(() => { reset(); document.fonts?.ready.then(reset); }, [char]); // eslint-disable-line react-hooks/exhaustive-deps

  const pos = (e: React.PointerEvent) => {
    const b = ref.current!.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top] as const;
  };

  return (
    <div style={{ marginTop: 16 }}>
      <canvas
        ref={ref}
        className="trace"
        aria-label={`Tracing area for ${char}`}
        onPointerDown={(e) => {
          drawing.current = true;
          ref.current!.setPointerCapture(e.pointerId);
          const ctx = ref.current!.getContext('2d')!;
          ctx.beginPath();
          ctx.moveTo(...pos(e));
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = ref.current!.getContext('2d')!;
          ctx.lineTo(...pos(e));
          ctx.stroke();
        }}
        onPointerUp={() => (drawing.current = false)}
      />
      <div><button className="quiet" onClick={reset}>Clear</button></div>
    </div>
  );
}
