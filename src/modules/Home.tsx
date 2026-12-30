import { Link, useNavigate } from 'react-router-dom';
import { Ar, Arabizi, PlayButtons, useRendering } from '../components';
import { phrases } from '../data/phrases';
import { useApp } from '../state';

const PATH = [
  { to: '/script', title: 'Script', what: 'Letters, grouped by shape, with their joined forms.' },
  { to: '/sounds', title: 'Sounds', what: 'The throat letters and heavy consonants, by ear.' },
  { to: '/reading', title: 'Reading', what: 'See a word, sound it out, and check it letter by letter.' },
  { to: '/grammar', title: 'Grammar', what: 'Nine patterns that carry most tourist speech.' },
  { to: '/pairs', title: 'Replies', what: 'Greetings come in fixed pairs. Learn the comeback.' },
  { to: '/scenarios', title: 'Phrasebook', what: 'Taxi, souq, food, Petra, Wadi Rum.' },
  { to: '/roleplay', title: 'Role-play', what: 'Talk it through with a driver, a shopkeeper, a host.' },
];

export default function Home() {
  const { dueCount, settings, deck } = useApp();
  const navigate = useNavigate();

  const dayIndex = Math.floor(Date.now() / 86_400_000);
  const today = phrases[dayIndex % phrases.length];
  const r = useRendering(today);

  const daysLeft = Math.ceil((+new Date(settings.tripDate) - Date.now()) / 86_400_000);
  const inDeck = Object.keys(deck).length;

  return (
    <>
      <section className="stage" aria-label="Phrase of the day">
        <Ar size="hero">{r.arabic}</Ar>
        <div><Arabizi text={r.arabizi} /></div>
        <p className="context" style={{ margin: '8px auto 12px' }}>{today.english}</p>
        <div className="row" style={{ justifyContent: 'center' }}><PlayButtons text={r.arabic} audio={today.audio} /></div>
      </section>

      <div className="row" style={{ justifyContent: 'space-between', margin: '24px 0' }}>
        <p style={{ margin: 0 }}>
          {daysLeft > 0 ? <><strong>{daysLeft} days</strong> until Jordan. </> : null}
          {inDeck === 0
            ? 'Your review deck is empty. Add phrases from the Phrasebook or letters from Script.'
            : dueCount > 0 ? <><strong>{dueCount}</strong> cards due for review.</> : 'Nothing due right now.'}
        </p>
        <button className="primary" disabled={dueCount === 0} onClick={() => navigate('/review')}>Start review</button>
      </div>

      <h2>Suggested path</h2>
      <ol className="section-list">
        {PATH.map((step) => (
          <li key={step.to}>
            <Link to={step.to}><strong>{step.title}</strong><span>{step.what}</span></Link>
          </li>
        ))}
      </ol>
    </>
  );
}
