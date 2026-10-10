import { Ar, Arabizi, PlayButtons, useRendering } from '../components';
import { responsePairs } from '../data/curriculum';
import type { ResponsePair } from '../data/types';
import { useApp } from '../state';

export default function Pairs() {
  const { enrol, isEnrolled } = useApp();
  const refs = responsePairs.map((p) => ({ kind: 'pair' as const, id: p.id }));
  const allIn = refs.every(isEnrolled);

  return (
    <>
      <h1>Replies</h1>
      <p className="lede">
        Levantine politeness runs on fixed exchanges: someone says the first line, and there's one right
        answer back. Getting the reply right, fast, does more for you than any amount of vocabulary.
      </p>
      <button className={allIn ? 'on' : 'primary'} disabled={allIn} onClick={() => enrol(refs)}>
        {allIn ? 'All replies are in review' : 'Add all replies to review'}
      </button>
      <ul className="section-list" style={{ marginTop: 16 }}>
        {responsePairs.map((p) => <PairRow key={p.id} pair={p} />)}
      </ul>
    </>
  );
}

function PairRow({ pair }: { pair: ResponsePair }) {
  const opener = useRendering(pair.opener);
  const reply = useRendering(pair.reply);
  return (
    <li style={{ padding: '14px 0' }}>
      <p className="note" style={{ margin: 0 }}>{pair.context}</p>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span>They say <Arabizi text={opener.arabizi} /></span>
        <span className="row"><Ar size="md">{opener.arabic}</Ar><PlayButtons text={opener.arabic} /></span>
      </div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span>You reply <Arabizi text={reply.arabizi} /></span>
        <span className="row"><Ar size="md">{reply.arabic}</Ar><PlayButtons text={reply.arabic} /></span>
      </div>
    </li>
  );
}
