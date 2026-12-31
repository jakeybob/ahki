// Spaced repetition with FSRS, persisted in localStorage.
//
// Cards are keyed "<kind>:<id>" (e.g. "phrase:how_much") so content can be
// edited freely without losing review history, as long as ids are stable.

import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from 'ts-fsrs';
import type { CardRef } from '../data/types';

const STORAGE_KEY = 'jo-arabic.srs.v1';
const scheduler = fsrs(generatorParameters({ enable_fuzz: true, request_retention: 0.9 }));

export type Store = Record<string, Card>;

export const keyOf = (ref: CardRef) => `${ref.kind}:${ref.id}`;
export const refOf = (key: string): CardRef => {
  const [kind, ...rest] = key.split(':');
  return { kind: kind as CardRef['kind'], id: rest.join(':') };
};

function revive(raw: Record<string, unknown>): Card {
  const c = raw as unknown as Card;
  return { ...c, due: new Date(c.due), last_review: c.last_review ? new Date(c.last_review) : undefined };
}

export function load(storage: Pick<Storage, 'getItem'> = localStorage): Store {
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as Record<string, Record<string, unknown>>;
    return Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, revive(v)]));
  } catch {
    return {};
  }
}

export function save(store: Store, storage: Pick<Storage, 'setItem'> = localStorage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(store));
}

const isDate = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v));

/** Reads a downloaded backup. Throws a message fit to show if the file isn't one. */
export function parseBackup(text: string): Store {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error("That file isn't an Ahki backup."); }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error("That file isn't an Ahki backup.");
  const entries = Object.entries(raw as Record<string, Record<string, unknown> | null>);
  if (!entries.length) throw new Error('That backup is empty.');

  const blank = createEmptyCard();
  const numbers = (Object.keys(blank) as (keyof Card)[]).filter((k) => typeof blank[k] === 'number');
  return Object.fromEntries(entries.map(([key, card]) => {
    const valid = /^(phrase|pair|letter):./.test(key) && card && typeof card === 'object' && isDate(card.due)
      && (card.last_review == null || isDate(card.last_review))
      && numbers.every((k) => Number.isFinite(card[k])) && (card.state as number) in State;
    // One bad card means the file is damaged, so don't trust the rest of it.
    if (!valid) throw new Error("That file isn't an Ahki backup, or it's damaged. Nothing was changed.");
    const fields = Object.fromEntries(numbers.map((k) => [k, card[k]]));
    return [key, revive({ due: card.due, ...fields, last_review: card.last_review })];
  }));
}

/** Combines a backup with the deck. Where both have a card, the more recently reviewed one wins. */
export function mergeBackup(store: Store, backup: Store) {
  const next = { ...store };
  let added = 0, updated = 0;
  for (const [key, card] of Object.entries(backup)) {
    const here = store[key];
    if (here && +(card.last_review ?? 0) <= +(here.last_review ?? 0)) continue;
    next[key] = card;
    if (here) updated++; else added++;
  }
  return { next, added, updated };
}

/** Add cards to the deck (no-op for ones already there). */
export function enrol(store: Store, refs: CardRef[], now = new Date()): Store {
  const next = { ...store };
  for (const ref of refs) next[keyOf(ref)] ??= createEmptyCard(now);
  return next;
}

export function isEnrolled(store: Store, ref: CardRef) {
  return keyOf(ref) in store;
}

/** Due cards, oldest-due first. New cards are capped per session. */
export function dueQueue(store: Store, now = new Date(), maxNew = 10): CardRef[] {
  const entries = Object.entries(store).filter(([, c]) => c.due <= now);
  const reviews = entries.filter(([, c]) => c.state !== State.New).sort(([, a], [, b]) => +a.due - +b.due);
  const fresh = entries.filter(([, c]) => c.state === State.New).slice(0, maxNew);
  return [...reviews, ...fresh].map(([k]) => refOf(k));
}

export function grade(store: Store, ref: CardRef, rating: Grade, now = new Date()): Store {
  const card = store[keyOf(ref)] ?? createEmptyCard(now);
  const { card: updated } = scheduler.next(card, now, rating);
  return { ...store, [keyOf(ref)]: updated };
}

/** Human-readable next intervals for each button, e.g. { Again: '1m', Good: '10m' }. */
export function previewIntervals(store: Store, ref: CardRef, now = new Date()) {
  const card = store[keyOf(ref)] ?? createEmptyCard(now);
  const log = scheduler.repeat(card, now);
  const fmt = (d: Date) => {
    const mins = Math.max(1, Math.round((+d - +now) / 60000));
    if (mins < 60) return `${mins}m`;
    if (mins < 60 * 24) return `${Math.round(mins / 60)}h`;
    return `${Math.round(mins / 1440)}d`;
  };
  return {
    [Rating.Again]: fmt(log[Rating.Again].card.due),
    [Rating.Hard]: fmt(log[Rating.Hard].card.due),
    [Rating.Good]: fmt(log[Rating.Good].card.due),
    [Rating.Easy]: fmt(log[Rating.Easy].card.due),
  } as Record<Grade, string>;
}

export { Rating };
