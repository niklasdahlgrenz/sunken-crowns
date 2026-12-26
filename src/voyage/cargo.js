// What the company carries through a voyage: buttons, the pouch, keepsakes and the hand of cards. Every function takes a run
// and returns the next one; what is not possible returns the run it was given.

import { CONSUMABLES } from '../data/runes.js';
import { TRIAD_CARDS } from '../data/triad.js';
import { SMALLEST_HAND } from '../data/voyage/dials.js';

const ACE = 10;
export const MOST_BUTTONS = 999;
export const MOST_COPIES = 9;
export const DUEL_HAND = 5;

const without = (list, value) => {
  const at = list.indexOf(value);
  return at < 0 ? list : [...list.slice(0, at), ...list.slice(at + 1)];
};
const countIn = (list, value) => list.filter((entry) => entry === value).length;

// ---------------------------------------------------------------------------
// Buttons and the pouch
// ---------------------------------------------------------------------------
export function addButtons(run, amount) {
  return { ...run, buttons: Math.min(MOST_BUTTONS, Math.max(0, run.buttons + amount)) };
}

export function addSupply(run, id, amount = 1) {
  const had = run.supplies[id] ?? 0;
  const has = Math.min(CONSUMABLES[id].maxStack, had + amount);
  return has === had ? run : { ...run, supplies: { ...run.supplies, [id]: has } };
}

export function useSupply(run, id) {
  if (!(run.supplies[id] > 0)) return run;
  const { [id]: had, ...others } = run.supplies;
  return { ...run, supplies: had > 1 ? { ...run.supplies, [id]: had - 1 } : others };
}

// ---------------------------------------------------------------------------
// Keepsakes
// ---------------------------------------------------------------------------
/** The ids of all keepsakes that work at the moment, a lent one included. */
export const getKeepsakes = (run) => (run.loan ? [...run.keepsakes, run.loan.id] : run.keepsakes);

export const hasKeepsake = (run, id) => getKeepsakes(run).includes(id);

export function addKeepsake(run, id) {
  return run.keepsakes.includes(id) ? run : showKeepsakes({ ...run, keepsakes: [...run.keepsakes, id] }, [id]);
}

/** The book remembers every keepsake somebody has laid eyes on, and offers prefer those that are new. */
export function showKeepsakes(run, ids) {
  const add = (list) => [...new Set([...list, ...ids])];
  return {
    ...run,
    piles: { ...run.piles, keepsake: add(run.piles.keepsake) },
    seen: { ...run.seen, keepsakes: add(run.seen.keepsakes) },
  };
}

/** How many cards may be laid on the chart before a battle. */
export function getLayLimit(run) {
  return 1 + (hasKeepsake(run, 'two_of_a_kind') ? 1 : 0) + (hasKeepsake(run, 'heavy_crown') ? 1 : 0);
}

// ---------------------------------------------------------------------------
// The hand
// ---------------------------------------------------------------------------
export const countCards = (run) => Object.values(run.hand).reduce((sum, copies) => sum + copies, 0);
export const canLoseCard = (run) => countCards(run) > SMALLEST_HAND;
export const countAwake = (run, id) => (run.hand[id] ?? 0) - countIn(run.asleep, id);

/** The embroidery of a card as points on [top, right, bottom, left]. It belongs to the card id, so all its copies have it. */
export function getThread(run, id) {
  const threads = run.threads[id] ?? 0;
  const sides = run.sideThreads[id] ?? [0, 0, 0, 0];
  return sides.map((points) => points + threads);
}

/** The four numbers of a card with its embroidery, never above A. */
export function getHandRanks(run, id) {
  const thread = getThread(run, id);
  return TRIAD_CARDS[id].ranks.map((rank, side) => Math.min(ACE, rank + thread[side]));
}

const getStrength = (run, id) => getHandRanks(run, id).reduce((sum, rank) => sum + rank, 0);
export const canEmbroider = (run, id) => (run.hand[id] ?? 0) > 0 && getHandRanks(run, id).some((rank) => rank < ACE);

/** The hand from the strongest card to the weakest, as { id, copies, awake, ranks, thread, strength }. */
export function listHand(run) {
  return Object.keys(run.hand)
    .map((id) => ({
      id,
      copies: run.hand[id],
      awake: countAwake(run, id),
      ranks: getHandRanks(run, id),
      thread: getThread(run, id),
      strength: getStrength(run, id),
    }))
    .sort((a, b) => b.strength - a.strength || (a.id < b.id ? -1 : 1));
}

/** The five strongest cards, which a duel suggests. Sleeping cards can still play. */
export function suggestDuelHand(run) {
  return listHand(run).flatMap(({ id, copies }) => Array(copies).fill(id)).slice(0, DUEL_HAND);
}

/** Whether these are five cards the company holds, copies counted. */
export function isDuelHand(run, cardIds) {
  return cardIds.length === DUEL_HAND && cardIds.every((id) => countIn(cardIds, id) <= (run.hand[id] ?? 0));
}

export function addCard(run, id) {
  return { ...run, hand: { ...run.hand, [id]: Math.min(MOST_COPIES, (run.hand[id] ?? 0) + 1) } };
}

/** Gives a card away, a sleeping copy first. The hand never falls below five. */
export function removeCard(run, id) {
  if (!canLoseCard(run) || !(run.hand[id] > 0)) return run;
  const asleep = without(run.asleep, id);
  if (run.hand[id] > 1) return { ...run, hand: { ...run.hand, [id]: run.hand[id] - 1 }, asleep };
  const leave = ({ [id]: gone, ...others }) => others;
  return { ...run, hand: leave(run.hand), asleep, threads: leave(run.threads), sideThreads: leave(run.sideThreads) };
}

/** One golden thread: +1 on all four sides. */
export function embroider(run, id) {
  if (!canEmbroider(run, id)) return run;
  return { ...run, threads: { ...run.threads, [id]: (run.threads[id] ?? 0) + 1 } };
}

/** An Ace up the Sleeve: +1 on the lowest side of the weakest card. */
export function embroiderWeakestSide(run) {
  const id = findWeakestCard(run, canEmbroider);
  if (!id) return run;
  const ranks = getHandRanks(run, id);
  const lowest = ranks.indexOf(Math.min(...ranks));
  const sides = (run.sideThreads[id] ?? [0, 0, 0, 0]).map((points, side) => points + (side === lowest ? 1 : 0));
  return { ...run, sideThreads: { ...run.sideThreads, [id]: sides } };
}

export const findWeakestCard = (run, isMeant = () => true) => listHand(run).findLast(({ id }) => isMeant(run, id))?.id ?? null;
export const findStrongestAwake = (run) => listHand(run).find(({ awake }) => awake > 0)?.id ?? null;

export const putToSleep = (run, id) => (countAwake(run, id) > 0 ? { ...run, asleep: [...run.asleep, id] } : run);
export const wakeCard = (run, id) => ({ ...run, asleep: without(run.asleep, id) });
export const wakeAll = (run) => (run.asleep.length > 0 ? { ...run, asleep: [] } : run);
