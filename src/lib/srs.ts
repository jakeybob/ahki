// Spaced repetition with FSRS, persisted in localStorage.
//
// Cards are keyed "<kind>:<id>" (e.g. "phrase:how_much") so content can be
// edited freely without losing review history, as long as ids are stable.

import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from 'ts-fsrs';
import type { CardRef } from '../data/types';

const STORAGE_KEY = 'jo-arabic.srs.v1';
const scheduler = fsrs(generatorParameters({ enable_fuzz: true, request_retention: 0.9 }));

type Store = Record<string, Card>;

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
