import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Grade } from 'ts-fsrs';
import type { CardRef, Gender } from './data/types';
import * as srs from './lib/srs';
import type { Voice } from './lib/speech';

export interface Settings {
  /** Who you're talking to, for gendered forms like keifak / keifik. */
  addressee: Gender;
  voice: Voice;
  /** Show the rural/Bedouin variant alongside the urban one. */
  showRural: boolean;
  /** Show short-vowel marks (harakat) on the word in the Reading drill. */
  showMarks: boolean;
  /** ISO date of departure, for the countdown on the Today page. */
  tripDate: string;
}

const SETTINGS_KEY = 'jo-arabic.settings.v1';
const defaults: Settings = { addressee: 'm', voice: 'male', showRural: true, showMarks: true, tripDate: '2027-03-25' };

function loadSettings(): Settings {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') }; }
  catch { return defaults; }
}

interface AppState {
  settings: Settings;
  setSettings: (s: Partial<Settings>) => void;
  deck: ReturnType<typeof srs.load>;
  enrol: (refs: CardRef[]) => void;
  grade: (ref: CardRef, g: Grade) => void;
  isEnrolled: (ref: CardRef) => boolean;
  /** Empties the review deck. Returns a function that puts it back. */
  resetDeck: () => () => void;
  dueCount: number;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettingsState] = useState(loadSettings);
  const [deck, setDeck] = useState(() => srs.load());

  const setSettings = useCallback((s: Partial<Settings>) => {
    setSettingsState((prev) => {
      const next = { ...prev, ...s };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const update = useCallback((fn: (d: typeof deck) => typeof deck) => {
    setDeck((prev) => { const next = fn(prev); srs.save(next); return next; });
  }, []);

  const value = useMemo<AppState>(() => ({
    settings,
    setSettings,
    deck,
    enrol: (refs) => update((d) => srs.enrol(d, refs)),
    grade: (ref, g) => update((d) => srs.grade(d, ref, g)),
    resetDeck: () => {
      update(() => ({}));
      // Anything added since the reset is kept.
      return () => update((d) => ({ ...deck, ...d }));
    },
    isEnrolled: (ref) => srs.isEnrolled(deck, ref),
    dueCount: srs.dueQueue(deck).length,
  }), [settings, setSettings, deck, update]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside AppProvider');
  return v;
}
