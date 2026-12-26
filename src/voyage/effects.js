// What an answer in an event does. `applyEffects` is the only place that knows the effects:
//
// { buttons: n }                                gain or pay
// { heal: share }, { hurt: share }              everybody in the crew; nobody falls below 1 health
// { healWho: who, share }, { hurtWho: who, share }   one hero: 'weakest' or 'captain'
// { card: id }, { cardOfLevel: n }, { offerCards: n, level }   one card, a random one, or a choice
// { loseCard: 'choice' | 'weakest' }            not possible with five cards
// { thread: 'choice' | 'weakest' }              a golden thread
// { sleep: 'strongest' }, { wake: true }        a card falls asleep, or all wake up
// { keepsake: rarity }, { keepsake: id, orRarity }   one keepsake; `orRarity` if the company has that one already
// { offerKeepsakes: n, rarity }                 a choice of keepsakes
// { loan: 'great' }                             a keepsake until the next boss is beaten
// { supply: id, n }                             things for the pouch
// { bond: 'choice' }                            two heroes become inseparable
// { next: { twist, weather, foeLevel, valor, opening } }   changes the next battle; `opening` as in data/voyage/laidCards.js
// { duel: { stars, stake } }                    a duel follows at once
// { skipTo: 'campfire' }                        the ship goes straight to the fire of this region
// { flag: name }                                remembered until the end of the voyage
// { puzzle: door }                              compares the answer with the riddle and goes on with `right` or `wrong` of the event
// { oneOf: [[weight, text, effects], …] }       chance

import { VOYAGE_EVENTS } from '../data/voyage/events.js';
import { DEEDS } from '../data/voyage/feats.js';
import { KEEPSAKES } from '../data/voyage/keepsakes.js';
import { RARITIES } from '../data/voyage/dials.js';
import { ask, askCard, askKeepsake } from './asks.js';
import {
  addButtons, addCard, addKeepsake, addSupply, canEmbroider, canLoseCard, embroider, findStrongestAwake, findWeakestCard,
  hasKeepsake, putToSleep, removeCard, showKeepsakes, wakeAll,
} from './cargo.js';
import { findWeakestHero, getCaptain, healAll, healOne } from './crew.js';
import { drawCards, drawKeepsakes } from './offers.js';
import { openStream, pickWeighted } from './random.js';
import { drawRiddle } from './riddle.js';
import { getStopNumber } from './route.js';

export const getEvent = (id) => VOYAGE_EVENTS.find((event) => event.id === id) ?? null;

/** The riddle of the event under way. It is made from the seed, so it is the same whenever somebody looks. */
export const getRiddle = (run) => drawRiddle(openStream(run.seed, 'event', getStopNumber(run), 'riddle'));

const sum = (a = 0, b = 0) => a + b;
const ADDED_UP = ['foeLevel', 'valor'];

/** Two promises for the same battle: numbers add up, of words the later one holds. */
export function mergePromises(first, second) {
  const merged = { ...first, ...second };
  for (const key of ADDED_UP) if (first?.[key] || second[key]) merged[key] = sum(first?.[key], second[key]);
  if (first?.opening || second.opening) {
    merged.opening = { ...first?.opening, ...second.opening };
    for (const [key, value] of Object.entries(second.opening ?? {})) {
      if (typeof value === 'number') merged.opening[key] = sum(first?.opening?.[key], value);
    }
  }
  return merged;
}

/** Which keepsake `{ keepsake, orRarity }` means for this company. `{lastKeepsake}` is the one of the letter in the bottle. */
function findMeantKeepsake(run, { keepsake, orRarity }, random) {
  const id = keepsake === '{lastKeepsake}' ? run.letter?.lastKeepsake : keepsake;
  if (KEEPSAKES[id] && !hasKeepsake(run, id)) return id;
  return drawKeepsakes(run, 1, RARITIES.includes(keepsake) ? keepsake : orRarity, random)[0] ?? null;
}

const gain = (state, run, gained) => ({ ...state, run, gains: [...state.gains, gained] });
const change = (state, run) => ({ ...state, run });

/** Each takes { run, gains, outcome, followUp }, the effect and the dice, and returns the next state. */
const EFFECTS = {
  buttons: (state, { buttons: n }) => gain(state, addButtons(state.run, n), { kind: 'buttons', n }),
  heal: (state, { heal: share }) => gain(state, healAll(state.run, share), { kind: 'health', share }),
  hurt: (state, { hurt: share }) => gain(state, healAll(state.run, -share), { kind: 'health', share: -share }),
  healWho: (state, { healWho, share }) => changeHealthOf(state, healWho, share),
  hurtWho: (state, { hurtWho, share }) => changeHealthOf(state, hurtWho, -share),
  card: (state, { card: id }) => gain(state, addCard(state.run, id), { kind: 'card', id }),
  cardOfLevel: (state, { cardOfLevel: level }, random) => {
    const [id] = drawCards(state.run, 1, [level], random);
    return id ? gain(state, addCard(state.run, id), { kind: 'card', id }) : state;
  },
  offerCards: (state, { offerCards: n, level }, random) => change(state, askCard(state.run, drawCards(state.run, n, [level], random))),
  loseCard: (state, { loseCard: which }) => {
    if (!canLoseCard(state.run)) return state;
    if (which === 'choice') return change(state, ask(state.run, { kind: 'lose' }));
    const id = findWeakestCard(state.run);
    return gain(state, removeCard(state.run, id), { kind: 'lostCard', id });
  },
  thread: (state, { thread: which }) => {
    const id = findWeakestCard(state.run, canEmbroider);
    if (!id) return state;
    if (which === 'choice') return change(state, ask(state.run, { kind: 'thread' }));
    return gain(state, embroider(state.run, id), { kind: 'thread', id });
  },
  sleep: (state) => {
    const id = findStrongestAwake(state.run);
    return id ? gain(state, putToSleep(state.run, id), { kind: 'asleep', id }) : state;
  },
  wake: (state) => gain(state, wakeAll(state.run), { kind: 'awake' }),
  keepsake: (state, effect, random) => {
    const id = findMeantKeepsake(state.run, effect, random);
    return id ? gain(state, addKeepsake(state.run, id), { kind: 'keepsake', id }) : state;
  },
  offerKeepsakes: (state, { offerKeepsakes: n, rarity }, random) =>
    change(state, askKeepsake(state.run, drawKeepsakes(state.run, n, rarity, random))),
  loan: (state, { loan: rarity }, random) => {
    const [id] = drawKeepsakes(state.run, 1, rarity, random);
    if (!id || state.run.loan) return state;
    return gain(state, { ...showKeepsakes(state.run, [id]), loan: { id, region: state.run.region } }, { kind: 'loan', id });
  },
  supply: (state, { supply: id, n }) => gain(state, addSupply(state.run, id, n), { kind: 'supply', id, n }),
  bond: (state) => change(state, ask(state.run, { kind: 'bond' })),
  next: (state, { next }) => change(state, { ...state.run, next: mergePromises(state.run.next, next) }),
  duel: (state, { duel }) => ({ ...state, followUp: { duel } }),
  skipTo: (state, { skipTo }) => ({ ...state, followUp: { skipTo } }),
  flag: (state, { flag }) => change(state, noteDeed({ ...state.run, flags: [...new Set([...state.run.flags, flag])] }, flag)),
  puzzle: (state, { puzzle: door }, random) => {
    const outcome = getRiddle(state.run).door === door ? 'right' : 'wrong';
    return applyAll({ ...state, outcome }, getEvent(state.run.stop.event)[outcome].effects, random);
  },
  oneOf: (state, { oneOf }, random) => {
    const outcome = pickWeighted(oneOf.map(([weight], i) => [weight, i]), random);
    return applyAll({ ...state, outcome }, oneOf[outcome][2], random);
  },
};
export const EFFECT_NAMES = Object.keys(EFFECTS);

function changeHealthOf(state, who, share) {
  const heroId = who === 'captain' ? getCaptain(state.run) : findWeakestHero(state.run);
  return gain(state, healOne(state.run, heroId, share), { kind: 'health', share, heroId });
}

const applyAll = (state, effects, random) =>
  effects.reduce((next, effect) => {
    const name = EFFECT_NAMES.find((key) => key in effect);
    return EFFECTS[name](next, effect, random);
  }, state);

/**
 * Applies a list of effects. Returns { run, gains, outcome, followUp }: `gains` tells what was gained or lost at once, `outcome` how
 * chance or the riddle went (an index of `oneOf`, 'right' or 'wrong'), `followUp` is { duel } or { skipTo } if something comes next.
 * What the player has to decide stands in `run.asks`.
 */
export const applyEffects = (run, effects, random) => applyAll({ run, gains: [], outcome: null, followUp: null }, effects, random);

/** Something a feat asks for has happened. */
export function noteDeed(run, deed) {
  return DEEDS[deed] && !run.deeds.includes(deed) ? { ...run, deeds: [...run.deeds, deed] } : run;
}

/** Why an answer cannot be chosen: 'buttons', 'cards' or 'enough' (asked for too often), or null if it can. */
export function getAnswerBar(run, event, answer) {
  if (run.buttons < (answer.price ?? 0)) return 'buttons';
  if (answer.effects.some((effect) => effect.loseCard) && !canLoseCard(run)) return 'cards';
  if (answer.stays && run.stop?.stays >= event.repeats) return 'enough';
  return null;
}
