import { Ar, Arabizi, Mixed, PlayButtons } from '../components';
import { grammar } from '../data/curriculum';

export default function Grammar() {
  return (
    <>
      <h1>Grammar</h1>
      <p className="lede">
        The handful of patterns that make Jordanian sound like Jordanian. Most of them have no direct MSA
        equivalent, which is why MSA apps never teach them.
      </p>
      {grammar.map((g) => (
        <section key={g.id} style={{ padding: '20px 0', borderBottom: '1px solid var(--sand)' }}>
          <h3>{g.title}</h3>
          <p><Mixed text={g.explanation} /></p>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <tbody>
              {g.examples.map((e) => (
                <tr key={e.id} style={{ borderTop: '1px solid var(--sand)' }}>
                  <td style={{ padding: '6px 0', width: '35%' }}>{e.english}</td>
                  <td><Arabizi text={e.jo.arabizi} /></td>
                  <td style={{ textAlign: 'right' }}><Ar size="md">{e.jo.arabic}</Ar></td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}><PlayButtons text={e.jo.arabic} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </>
  );
}
