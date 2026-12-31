import { phrases } from '../data/phrases';
import { useApp } from '../state';

const fromWiktionary = phrases.filter((p) => p.source);
const recorded = phrases.filter((p) => p.audioCredit);
const BY_SA = 'https://creativecommons.org/licenses/by-sa/4.0/';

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
      <p className="lede">{Object.keys(deck).length} cards in review, stored in this browser.</p>
      <button onClick={() => {
        const blob = new Blob([localStorage.getItem('jo-arabic.srs.v1') ?? '{}'], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'ahki-progress.json';
        a.click();
      }}>Download a backup</button>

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
