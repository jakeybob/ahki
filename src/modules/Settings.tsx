import { useRef, useState } from 'react';
import { responsePairs } from '../data/curriculum';
import { letters } from '../data/letters';
import { phraseById, phrases } from '../data/phrases';
import { mergeBackup, parseBackup, refOf, type Store } from '../lib/srs';
import { useApp } from '../state';

const fromWiktionary = phrases.filter((p) => p.source);
const recorded = phrases.filter((p) => p.audioCredit);
const BY_SA = 'https://creativecommons.org/licenses/by-sa/4.0/';

const cards = (n: number) => `${n} ${n === 1 ? 'card' : 'cards'}`;

export default function Settings() {
  const { settings, setSettings } = useApp();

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
      <Progress />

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

type Done = { message: string; undo: () => void };

function Progress() {
  const { deck } = useApp();
  const [done, setDone] = useState<Done | null>(null);

  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(deck)], { type: 'application/json' }));
    a.download = 'ahki-progress.json';
    a.click();
  };

  return (
    <>
      <p className="lede">{cards(Object.keys(deck).length)} in review, stored in this browser.</p>
      {done ? (
        <div className="row" role="status">
          <span>{done.message}</span>
          <button autoFocus onClick={() => { done.undo(); setDone(null); }}>Undo</button>
          <button className="quiet" onClick={() => setDone(null)}>Dismiss</button>
          <span className="lede">You can undo until you leave this page.</span>
        </div>
      ) : (
        <>
          <div className="row">
            <button onClick={download}>Download a backup</button>
            <RestoreProgress onDone={setDone} />
          </div>
          <ResetProgress onDone={setDone} />
        </>
      )}
    </>
  );
}

/** False for cards from a newer version of the app, which this one couldn't show. */
function isKnown(key: string) {
  const { kind, id } = refOf(key);
  if (kind === 'phrase') return phraseById.has(id);
  return (kind === 'pair' ? responsePairs : letters).some((x) => x.id === id);
}

/** Pick a backup, see what it would change, then confirm. */
function RestoreProgress({ onDone }: { onDone: (d: Done) => void }) {
  const { deck, replaceDeck } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [found, setFound] = useState<{ backup: Store; unknown: number } | null>(null);

  const choose = async (file?: File) => {
    setError('');
    setFound(null);
    if (!file) return;
    try {
      const all = Object.entries(parseBackup(await file.text()));
      const known = all.filter(([key]) => isKnown(key));
      setFound({ backup: Object.fromEntries(known), unknown: all.length - known.length });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const merged = found && mergeBackup(deck, found.backup);
  const changes = merged ? merged.added + merged.updated : 0;

  return (
    <>
      <button onClick={() => input.current?.click()}>Restore from a backup…</button>
      <input ref={input} type="file" accept=".json,application/json" hidden aria-label="Backup file"
        onChange={(e) => {
          choose(e.target.files?.[0]);
          e.target.value = ''; // so the same file can be picked again
        }} />
      {error && <span className="warn" role="alert">{error}</span>}
      {found && merged && (
        <div className="confirm-panel" role="group" aria-labelledby="restore-title">
          <h3 id="restore-title">Restore this backup?</h3>
          {changes === 0 ? <p>Nothing to restore: this browser is already up to date with it.</p> : (
            <>
              <ul>
                {merged.added > 0 && <li>{cards(merged.added)} will be added.</li>}
                {merged.updated > 0 && <li>{cards(merged.updated)} will be updated, because you reviewed {merged.updated === 1 ? 'it' : 'them'} more recently in the backup.</li>}
              </ul>
              <p>Everything else in this browser stays as it is.</p>
            </>
          )}
          {found.unknown > 0 && (
            <p className="warn">{cards(found.unknown)} will be skipped, because this version of the app doesn't have {found.unknown === 1 ? 'it' : 'them'}.</p>
          )}
          <div className="row">
            {changes > 0 && (
              <button className="primary" autoFocus onClick={() => {
                onDone({ message: `Backup restored (${cards(changes)}).`, undo: replaceDeck(merged.next) });
              }}>Restore</button>
            )}
            <button onClick={() => setFound(null)}>{changes > 0 ? 'Cancel' : 'Close'}</button>
          </div>
        </div>
      )}
    </>
  );
}

/** Deleting review history takes a typed word, and can be undone until you leave the page. */
function ResetProgress({ onDone }: { onDone: (d: Done) => void }) {
  const { deck, replaceDeck } = useApp();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const count = Object.keys(deck).length;
  const confirmed = typed.trim().toLowerCase() === 'reset';

  const close = () => { setOpen(false); setTyped(''); };

  if (!open) {
    return <button className="quiet danger" style={{ marginTop: 8 }} disabled={count === 0} onClick={() => setOpen(true)}>Reset review history…</button>;
  }
  return (
    <form className="danger-zone" aria-labelledby="reset-title" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!confirmed) return;
        onDone({ message: `Review history deleted (${cards(count)}).`, undo: replaceDeck({}) });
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
