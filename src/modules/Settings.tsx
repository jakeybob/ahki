import { useState } from 'react';
import { phrases } from '../data/phrases';
import { useApp } from '../state';

const fromWiktionary = phrases.filter((p) => p.source);
const recorded = phrases.filter((p) => p.audioCredit);
const BY_SA = 'https://creativecommons.org/licenses/by-sa/4.0/';

const cards = (n: number) => `${n} ${n === 1 ? 'card' : 'cards'}`;

export default function Settings() {
  const { settings, setSettings, deck } = useApp();

  return (
    <>
      <h1>Settings</h1>

      <h3>Who are you talking to?</h3>
      <p className="lede">Many phrases change with the listener's gender, like keifak to a man and keifik to a woman.</p>
      <div className="toggle-group" role="group" aria-label="Addressee">
        <button aria-pressed={settings.addressee === 'm'} onClick={() => setSettings({ addressee: 'm' })}>A man</button>
        <button aria-pressed={settings.addressee === 'f'} onClick={() => setSettings({ addressee: 'f' })}>A woman</button>
      </div>

      <h3 style={{ marginTop: 24 }}>Voice</h3>
      <div className="toggle-group" role="group" aria-label="Voice">
        <button aria-pressed={settings.voice === 'male'} onClick={() => setSettings({ voice: 'male' })}>Taim (male)</button>
        <button aria-pressed={settings.voice === 'female'} onClick={() => setSettings({ voice: 'female' })}>Sana (female)</button>
      </div>

      <h3 style={{ marginTop: 24 }}>Rural and Bedouin forms</h3>
      <p className="lede">Show the variants you'll hear around Petra and Wadi Rum, where ق is a hard g.</p>
      <div className="toggle-group" role="group" aria-label="Rural forms">
        <button aria-pressed={settings.showRural} onClick={() => setSettings({ showRural: true })}>Show</button>
        <button aria-pressed={!settings.showRural} onClick={() => setSettings({ showRural: false })}>Hide</button>
      </div>

      <h3 style={{ marginTop: 24 }}>Departure date</h3>
      <input type="date" value={settings.tripDate} onChange={(e) => setSettings({ tripDate: e.target.value })}
        style={{ font: 'inherit', padding: 6 }} aria-label="Departure date" />

      <h3 style={{ marginTop: 24 }}>Your progress</h3>
      <p className="lede">{cards(Object.keys(deck).length)} in review, stored in this browser.</p>
      <button onClick={() => {
        const blob = new Blob([localStorage.getItem('jo-arabic.srs.v1') ?? '{}'], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'ahki-progress.json';
        a.click();
      }}>Download a backup</button>
      <ResetProgress />

      {(fromWiktionary.length > 0 || recorded.length > 0) && (
        <>
          <h3 style={{ marginTop: 24 }}>Credits</h3>
          <p className="lede">
            The phrases under "More phrases" are adapted from <a href="https://en.wiktionary.org/wiki/Category:South_Levantine_Arabic_language">Wiktionary</a> and
            its contributors: the pronunciation is respelled in Arabizi, and some wording is edited. The native
            recordings come from Wikimedia Commons, converted to MP3. The adapted phrases are shared
            under <a href={BY_SA}>CC BY-SA 4.0</a>.
          </p>
          {fromWiktionary.length > 0 && (
            <details>
              <summary>{fromWiktionary.length} phrases</summary>
              <ul className="credits">
                {fromWiktionary.map((p) => <li key={p.id}><a href={p.source}>{p.english}</a></li>)}
              </ul>
            </details>
          )}
          {recorded.length > 0 && (
            <details>
              <summary>{recorded.length} recordings</summary>
              <ul className="credits">
                {recorded.map(({ id, english, audioCredit: c }) => (
                  <li key={id}>
                    <a href={c!.page}>{english}</a>: {c!.speaker}, {c!.city}{c!.recorder && `, recorded by ${c!.recorder}`} (<a href={c!.licenceUrl}>{c!.licence}</a>)
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </>
  );
}

/** Deleting review history takes a typed word, and can be undone until you leave the page. */
function ResetProgress() {
  const { deck, resetDeck } = useApp();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [undo, setUndo] = useState<{ count: number; restore: () => void } | null>(null);
  const count = Object.keys(deck).length;
  const confirmed = typed.trim().toLowerCase() === 'reset';

  const close = () => { setOpen(false); setTyped(''); };

  if (undo) {
    return (
      <div className="row" role="status" style={{ marginTop: 12 }}>
        <span>Review history deleted ({cards(undo.count)}).</span>
        <button autoFocus onClick={() => { undo.restore(); setUndo(null); }}>Undo</button>
        <span className="lede">You can undo until you leave this page.</span>
      </div>
    );
  }
  if (!open) {
    return <button className="quiet danger" disabled={count === 0} onClick={() => setOpen(true)}>Reset review history…</button>;
  }
  return (
    <form className="danger-zone" aria-labelledby="reset-title" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!confirmed) return;
        setUndo({ count, restore: resetDeck() });
        close();
      }}>
      <h3 id="reset-title">Reset review history?</h3>
      <p>
        This removes {count === 1 ? 'the 1 card' : `all ${count} cards`} from review, along with when each is due and how well you know it.
        Your settings and the phrases themselves stay. Other browsers and devices aren't affected.
      </p>
      <label htmlFor="reset-word">Type <strong>reset</strong> to confirm</label>
      <div className="row">
        <input id="reset-word" type="text" autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false}
          value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button type="submit" className="danger-solid" disabled={!confirmed}>Delete review history</button>
        <button type="button" onClick={close}>Cancel</button>
      </div>
    </form>
  );
}
