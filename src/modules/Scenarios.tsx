import { Link, useParams } from 'react-router-dom';
import { PhraseRow } from '../components';
import { scenarios } from '../data/curriculum';
import { phraseById } from '../data/phrases';
import { useApp } from '../state';

export default function Scenarios() {
  return (
    <>
      <h1>Phrasebook</h1>
      <p className="lede">Phrases grouped by where you'll need them. Add a whole set to review in one go.</p>
      <ul className="section-list">
        {scenarios.map((s) => (
          <li key={s.id}>
            <Link to={`/scenarios/${s.id}`}>
              <strong>{s.title}</strong>
              <span>{s.blurb} {s.phraseIds.length} phrases</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ScenarioView() {
  const { id } = useParams();
  const { enrol, isEnrolled } = useApp();
  const scenario = scenarios.find((s) => s.id === id);
  if (!scenario) return <p>That set doesn't exist. <Link to="/scenarios">Back to the phrasebook</Link></p>;

  const refs = scenario.phraseIds.map((pid) => ({ kind: 'phrase' as const, id: pid }));
  const allIn = refs.every(isEnrolled);

  return (
    <>
      <p><Link to="/scenarios">Phrasebook</Link></p>
      <h1>{scenario.title}</h1>
      <p className="lede">{scenario.blurb}</p>
      <div className="row">
        <button className={allIn ? 'on' : 'primary'} disabled={allIn} onClick={() => enrol(refs)}>
          {allIn ? 'All in review' : 'Add all to review'}
        </button>
        {scenario.persona && <Link className="btn" to={`/roleplay?scenario=${scenario.id}`}>Role-play this</Link>}
      </div>
      {scenario.phraseIds.map((pid) => <PhraseRow key={pid} phrase={phraseById.get(pid)!} />)}
    </>
  );
}
