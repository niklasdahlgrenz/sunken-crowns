// A voyage of The Endless Sky from the first keepsake to the last page. Everything here is pure: a function takes a run and returns
// the next one. What is not possible at the moment returns the very run it was given, so `next === run` means “nothing happened”.
// Nothing is saved here; whoever calls puts the run into `campaign.world.voyage` and saves.
//
// WHERE A RUN IS stands in `run.step`, and what waits there in `run.stop` (see stops.js):
//   gift       three keepsakes on the cloth     choose(run, id)                               then chart
//   chart      between two stops                sailTo(run, lane)                             then the step of that stop
//   prepare    before a battle                  beginBattle(run, { party, laid, weather })    then battle
//   battle     in it                            settleBattle(run, report)                     then reward, prepare again, or ended
//   reward     after a battle or a duel         choose(run, …), or leaveStop(run) if nothing is asked    then chart
//   event                                       answerEvent(run, index), choose(run, …), leaveStop(run)
//   duel       before a game of cards           sitDown(run, hand)                            then match
//   match      in it                            settleDuel(run, { outcome, hand })            then reward
//   merchant                                    buy(run, kind, id), sellCard(run, id), leaveStop(run)
//   treasure                                    choose(run, id)                               then chart
//   fire                                        restAtFire(run, …), choose(run, …), leaveStop(run)
//   ended      the tale is told, see results.js
// Questions to the player stand in `run.asks`, see asks.js. While one is open nobody sails on.

import { BATTLE_WEATHERS } from '../data/battleWeather.js';
import { CONSUMABLES } from '../data/runes.js';
import { TRIAD_CARDS } from '../data/triad.js';
import {
  CREW_SIZE, NO_CARD_PAY, PARTY_SIZE, PAY, SMALL_REST, START_SUPPLIES, TEA_PRICE,
} from '../data/voyage/dials.js';
import { PARCEL_THANKS } from '../data/voyage/events.js';
import { KEEPSAKES } from '../data/voyage/keepsakes.js';
import { LAID_CARDS } from '../data/voyage/laidCards.js';
import { CARD_BUYBACK, PRICES, SOUP_HEAL } from '../data/voyage/merchants.js';
import { answerFirstAsk, ask, askCard, askKeepsake } from './asks.js';
import {
  addButtons, addCard, addKeepsake, addSupply, canEmbroider, canLoseCard, countAwake, embroider, embroiderWeakestSide, getLayLimit,
  hasKeepsake, isDuelHand, putToSleep, removeCard, wakeAll, wakeCard,
} from './cargo.js';
import { addBond, canBond, getFullVitals, healAll, makeWhole, recoverAfterBattle, refillMp } from './crew.js';
import { applyEffects, getAnswerBar, getEvent, noteDeed } from './effects.js';
import { drawBattleCards, drawBossCards, drawBossKeepsakes, drawEliteKeepsakes, drawGift, getStartHand, isUsefulCard } from './offers.js';
import { openStream } from './random.js';
import {
  BOSS_COLUMN, FIRE_COLUMN, FIRST_COLUMN, MIDDLE_LANE, REGION_COUNT, drawRegion, getStopLetter, getStopNumber, listNextStops,
} from './route.js';
import { createPiles, drawStop, setMirrorTable } from './stops.js';
import { getDailySeed, getWhim, getWhimById, getWindRules } from './winds.js';

export const RUN_VERSION = 1;

const openOffer = (run) => openStream(run.seed, 'offer', getStopNumber(run));

// ---------------------------------------------------------------------------
// Setting out
// ---------------------------------------------------------------------------
/** A tale that begins. The first of the crew is the captain; `lastTelling` comes from the records, for the letter in the bottle. */
export function startRun({ seed, wind = 0, crew, lastTelling = null }) {
  return layOutGifts(setOut({ kind: 'tale', seed, wind, crew, letter: lastTelling }));
}

export function layOutGifts(run) {
  const keepsakes = drawGift(run, openOffer(run));
  return askKeepsake({ ...run, step: 'gift', stop: { kind: 'gift', keepsakes }, asks: [] }, keepsakes);
}

/** Tonight's tale is the same for everybody, so it knows no letter and gives no choice of the first keepsake. */
export function startDaily({ dateKey, crew }) {
  const whim = getWhim(dateKey);
  const run = setOut({ kind: 'daily', dateKey, whim: whim.id, seed: getDailySeed(dateKey), wind: 0, crew, letter: null });
  return addKeepsake(run, whim.keepsake);
}

function setOut({ kind, dateKey = null, whim = null, seed, wind, crew, letter }) {
  if (crew.length !== CREW_SIZE || new Set(crew).size !== CREW_SIZE) throw new Error(`A crew has five heroes, not: ${crew}`);
  const rules = getWindRules(wind);
  return enterRegion({
    version: RUN_VERSION,
    kind, // 'tale' or 'daily'
    dateKey, // 'YYYY-MM-DD' of a daily tale
    whim, // an id of WHIMS
    seed: seed >>> 0,
    wind,
    crew: [...crew], // the first is the captain
    vitals: getFullVitals(crew), // heroId -> { hp, mp } as shares of the maximum
    regions: [], // as many as have been drawn
    region: 0,
    column: FIRST_COLUMN,
    lane: MIDDLE_LANE,
    step: 'chart',
    stop: null, // what waits here
    asks: [], // what the player has to decide
    trail: '', // letters of the stops met so far, see STOP_KINDS
    hand: Object.fromEntries(getStartHand({ whim }).map((id) => [id, 1])), // cardId -> copies
    asleep: [], // one entry per sleeping copy
    threads: {}, // cardId -> golden threads, each +1 on all sides
    sideThreads: {}, // cardId -> [top, right, bottom, left]
    keepsakes: [], // in the order found
    loan: null, // { id, region } of a lent keepsake
    buttons: getWhimById(whim)?.buttons ?? rules.startButtons,
    supplies: { ...START_SUPPLIES },
    bonds: {}, // 'astrid+tala' -> 'A'
    next: null, // what an event promised for the next battle
    flags: [],
    piles: createPiles(), // what has been drawn already, see stops.js
    valor: 0, // kept by The Loud Toast
    compassUsed: Array(REGION_COUNT).fill(false),
    retellings: rules.retellings, // lost battles that can still be taken back
    attempt: 0, // at this battle
    interruptions: 0,
    tally: { stops: 0, battles: 0, bosses: 0, standing: 0, turns: 0 },
    letter, // how the last tale ended: { isWon, boss, lastKeepsake } or null
    seen: { keepsakes: [], events: {} }, // for the book: keepsakes laid eyes on, events with the answers tried
    deeds: [], // for the feats, see data/voyage/feats.js
    choices: null, // { party, laid, weather } of the battle at this stop, or { hand } of its game of cards
    before: null, // the run as it stood before the battle under way
    ending: null, // { isWon } once the tale is told
  }, 0);
}

function enterRegion(run, region) {
  const drawn = drawRegion(region, openStream(run.seed, 'region', region));
  return {
    ...run, region, regions: [...run.regions, drawn], column: FIRST_COLUMN, lane: MIDDLE_LANE, step: 'chart', stop: null, asks: [],
    choices: null,
  };
}

// ---------------------------------------------------------------------------
// Sailing
// ---------------------------------------------------------------------------
const FIGHTS = ['battle', 'elite', 'boss'];
/** The step of a stop. All kinds but battles are called like their step. */
export const getStepOf = ({ kind }) => (FIGHTS.includes(kind) ? 'prepare' : kind);

/** Sails to a stop of the next column, one of `listNextStops`. */
export function sailTo(run, lane) {
  if (run.step !== 'chart') return run;
  const target = listNextStops(run).find((stop) => stop.lane === lane);
  if (!target) return run;
  const compassUsed = run.compassUsed.map((isUsed, region) => isUsed || (target.byCompass && region === run.region));
  return arriveAt({ ...run, compassUsed }, target.column, lane);
}

function arriveAt(run, column, lane) {
  const letter = getStopLetter(run.regions[run.region], column, lane);
  return meetStop({ ...run, column, lane, attempt: 0, trail: run.trail + letter });
}

/** Draws what waits where the ship is, and what is asked there at once. */
export function meetStop(run) {
  const { run: next, stop } = drawStop(run);
  const arrived = { ...next, stop, step: getStepOf(stop), asks: [] };
  if (stop.kind === 'treasure') return askKeepsake(arrived, stop.keepsakes);
  if (stop.kind === 'fire') return thankForParcel(wakeAll(arrived), REGION_COUNT - 1);
  return arrived;
}

/** Whether the ship can sail on from here. */
export function canLeave(run) {
  if (run.asks.length > 0 || !run.stop) return false;
  if (run.step === 'event') return run.stop.answer !== null;
  if (run.step === 'fire') return run.stop.done !== null;
  return ['gift', 'reward', 'merchant', 'treasure'].includes(run.step);
}

/** Back to the chart; after a boss to the chart of the next region. */
export function leaveStop(run) {
  if (!canLeave(run)) return run;
  if (run.column === BOSS_COLUMN) return enterRegion(run, run.region + 1);
  const isStop = run.column !== FIRST_COLUMN;
  const next = { ...run, step: 'chart', stop: null, choices: null, tally: { ...run.tally, stops: run.tally.stops + (isStop ? 1 : 0) } };
  return run.stop.skipTo === 'campfire' ? arriveAt(next, FIRE_COLUMN, MIDDLE_LANE) : next;
}

const CLOSED_BY_CHOICE = ['gift', 'reward', 'treasure'];

/** Answers the first of `run.asks`, see asks.js. Where nothing else is left to do the ship sails on by itself. */
export function choose(run, choice) {
  const next = answerFirstAsk(run, choice);
  return next !== run && next.asks.length === 0 && CLOSED_BY_CHOICE.includes(run.step) ? leaveStop(next) : next;
}

// ---------------------------------------------------------------------------
// Battles
// ---------------------------------------------------------------------------
/**
 * The four go, the cards on the chart fall asleep, and the run as it stands is kept in case the battle is told again.
 *   party     four of the crew
 *   laid      ids of awake cards, at most `getLayLimit(run)`
 *   weather   only with The Weathervane with Opinions
 */
export function beginBattle(run, { party, laid = [], weather = null }) {
  if (run.step !== 'prepare' || !isParty(run, party) || laid.length > getLayLimit(run)) return run;
  if (weather !== null && !(hasKeepsake(run, 'weathervane') && BATTLE_WEATHERS[weather])) return run;
  const slept = laid.reduce((next, id) => next && (countAwake(next, id) > 0 ? putToSleep(next, id) : null), run);
  if (!slept) return run;
  return { ...slept, step: 'battle', choices: { party: [...party], laid: [...laid], weather }, before: { ...run, before: null } };
}

export function isParty(run, party) {
  return party?.length === PARTY_SIZE && new Set(party).size === PARTY_SIZE && party.every((id) => run.crew.includes(id));
}

/**
 * How a battle ended. The run given here may differ from the one `beginBattle` returned: what was used from the pouch or found
 * in chests is already in it (`useSupply`, `addSupply`, `addButtons` of cargo.js).
 *   outcome         'victory' or 'defeat'
 *   heroes          { heroId: { hp, mp } } of everybody who fought, as shares of the maximum, with hp 0 for the fallen
 *   turns, valor    turns taken, Valor left over
 *   used, tally     `used` and `tally` of `grid.tale` (src/battle/tale.js), as they are
 *   standingCards   ids of laid cards whose figure still stands
 */
export function settleBattle(run, { outcome, ...report }) {
  if (run.step !== 'battle') return run;
  const noted = noteBattleDeeds(run, { outcome, ...report });
  if (outcome === 'victory') return winBattle(noted, report);
  if (run.retellings > 0 && run.before) {
    return { ...run.before, retellings: run.retellings - 1, attempt: run.attempt + 1, choices: run.choices, deeds: noted.deeds };
  }
  return endRun(noted, false);
}

function noteBattleDeeds(run, { outcome, tally = {} }) {
  const isWitnessed = run.stop.boss === 'reyna' && outcome === 'victory' && tally.takeBacks === 0;
  const next = tally.mostSame >= 4 ? noteDeed(run, 'all_equal') : run;
  return isWitnessed ? noteDeed(next, 'witness') : next;
}

function winBattle(run, { heroes = {}, turns = 0, valor = 0, used = [], standingCards = [] }) {
  const { stop, choices, tally } = run;
  const hasHappened = new Set(used);
  let next = {
    ...recoverAfterBattle(run, heroes),
    before: null,
    next: stop.boss && run.next?.twist ? { twist: run.next.twist } : null,
    valor: hasKeepsake(run, 'loud_toast') ? Math.max(0, Math.round(valor)) : 0,
    tally: {
      ...tally,
      battles: tally.battles + 1,
      bosses: tally.bosses + (stop.boss ? 1 : 0),
      standing: tally.standing + Object.values(heroes).filter(({ hp }) => hp > 0).length,
      turns: tally.turns + turns,
    },
  };
  if (hasHappened.has('ace')) next = embroiderWeakestSide(next);
  if (hasKeepsake(run, 'obliging_shadow')) next = standingCards.reduce(wakeCard, next);
  const found = choices.laid.reduce((sum, id) => sum + (LAID_CARDS[id].buttonsAfter ?? 0), 0);
  return stop.boss ? beatBoss(next, found) : payForBattle(next, found);
}

function payForBattle(run, found) {
  const { isElite } = run.stop;
  const random = openOffer(run);
  const paid = getReward(run, isElite ? 'elite' : 'battle', PAY[isElite ? 'elite' : 'battle'][run.region] + found);
  return isElite ? askKeepsake(paid, drawEliteKeepsakes(paid, random)) : askCard(paid, drawBattleCards(paid, random), NO_CARD_PAY);
}

/** After a boss everybody is whole again and what was lent goes back. After the last one the tale is told. */
function beatBoss(run, found) {
  const whole = { ...makeWhole(run), loan: null };
  if (run.region === REGION_COUNT - 1) return endRun(whole, true);
  const random = openOffer(run);
  const paid = getReward(whole, 'boss', PAY.boss[run.region] + found);
  const offered = askCard(askKeepsake(paid, drawBossKeepsakes(paid, random)), drawBossCards(paid, random), NO_CARD_PAY);
  return thankForParcel(offered, run.region);
}

function getReward(run, from, buttons, outcome = null) {
  const stop = { kind: 'reward', from, outcome, buttons, isThanked: false };
  return addButtons({ ...run, step: 'reward', stop }, buttons);
}

/** Who kept the parcel is thanked with the reward of the next boss; in the last region, where the tale ends there, at the fire. */
function thankForParcel(run, region) {
  if (run.region !== region || !run.flags.includes('parcel_kept')) return run;
  const opened = { ...run, flags: run.flags.filter((flag) => flag !== 'parcel_kept'), stop: { ...run.stop, isThanked: true } };
  return applyEffects(opened, PARCEL_THANKS.effects, openStream(run.seed, 'offer', getStopNumber(run), 'parcel')).run;
}

/** The window was closed in a battle or a game of cards, or the battle was left: it begins again from its preparation. */
export function resumeRun(run) {
  const interruptions = run.interruptions + 1;
  if (run.step === 'match') return { ...run, step: 'duel', interruptions };
  if (run.step !== 'battle') return run;
  if (!run.before) return { ...run, step: 'prepare', choices: null, interruptions };
  return { ...run.before, choices: run.choices, interruptions };
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
/** Gives one of the answers of the event under way. An answer with `stays` can be given again. */
export function answerEvent(run, index) {
  if (run.step !== 'event' || run.stop.answer !== null || run.asks.length > 0) return run;
  const event = getEvent(run.stop.event);
  const answer = event.answers[index];
  if (!answer || getAnswerBar(run, event, answer)) return run;
  const random = openStream(run.seed, 'event', getStopNumber(run), index, run.stop.stays);
  const { run: next, gains, outcome, followUp } = applyEffects(run, answer.effects, random);
  const answered = noteAnswer(next, event.id, index);
  if (followUp?.duel) return { ...answered, step: 'duel', stop: setMirrorTable(run, followUp.duel) };
  const stop = answer.stays
    ? { ...run.stop, stays: run.stop.stays + 1, gains }
    : { ...run.stop, answer: index, outcome, gains, skipTo: followUp?.skipTo ?? null };
  return { ...answered, stop };
}

function noteAnswer(run, eventId, index) {
  const tried = [...new Set([...(run.seen.events[eventId] ?? []), index])].sort((a, b) => a - b);
  return { ...run, seen: { ...run.seen, events: { ...run.seen.events, [eventId]: tried } } };
}

// ---------------------------------------------------------------------------
// Duels
// ---------------------------------------------------------------------------
/** The five cards lie on the table. Whoever closes the window now has interrupted the tale. */
export function sitDown(run, hand) {
  return run.step === 'duel' && isDuelHand(run, hand) ? { ...run, step: 'match', choices: { hand: [...hand] } } : run;
}

/**
 * How a duel ended, also one that is only thrown dice for and has no table. `hand` are the five cards the player brought; `deeds`
 * may hold 'sparrow_queen' (data/voyage/feats.js). Leaving the table counts as 'lose'.
 */
export function settleDuel(run, { outcome, hand = [], deeds = [] }) {
  if (!['duel', 'match'].includes(run.step) || !['win', 'draw', 'lose'].includes(outcome)) return run;
  const { stake, prize, deck } = run.stop;
  const noted = deeds.reduce(noteDeed, { ...run, choices: null });
  if (stake) {
    const settled = getReward(noted, 'mirror', 0, outcome);
    const options = [...new Set(hand)].filter((id) => run.hand[id] > 0);
    return outcome === 'win' && options.length > 0 ? ask(settled, { kind: 'double', options }) : settled;
  }
  const buttons = { win: prize, draw: Math.floor(prize / 2), lose: -Math.min(TEA_PRICE, run.buttons) }[outcome];
  const settled = getReward(noted, 'duel', buttons, outcome);
  return outcome === 'win' ? askCard(settled, deck.filter((id) => isUsefulCard(id, run))) : settled;
}

// ---------------------------------------------------------------------------
// Merchants
// ---------------------------------------------------------------------------
const SHELVES = { keepsake: 'keepsakes', card: 'cards', supply: 'supplies' };
const getTag = (kind, id) => (id ? `${kind}/${id}` : kind);

function getListPrice(kind, id) {
  if (kind === 'keepsake') return PRICES.keepsake[KEEPSAKES[id].rarity];
  if (kind === 'card') return PRICES.card[TRIAD_CARDS[id].level];
  return kind === 'supply' ? PRICES.supply[id] : PRICES.soup;
}

/** Everything a merchant sells, as { kind: 'keepsake' | 'card' | 'supply' | 'soup', id, price, isSold, canBuy }. */
export function listGoods(run) {
  const { stop } = run;
  if (stop?.kind !== 'merchant') return [];
  const goods = Object.entries(SHELVES).flatMap(([kind, shelf]) => stop[shelf].map((id) => ({ kind, id })));
  return [...goods, { kind: 'soup', id: null }].map(({ kind, id }) => {
    const price = Math.round(getListPrice(kind, id) * getWindRules(run.wind).prices);
    const isSold = stop.sold.includes(getTag(kind, id));
    const hasRoom = kind !== 'supply' || (run.supplies[id] ?? 0) < CONSUMABLES[id].maxStack;
    return { kind, id, price, isSold, canBuy: !isSold && hasRoom && run.buttons >= price };
  });
}

/** Buys one thing. Things for the pouch stay on the shelf and can be bought again. */
export function buy(run, kind, id = null) {
  const good = listGoods(run).find((entry) => entry.kind === kind && entry.id === id);
  if (!good?.canBuy) return run;
  const paid = addButtons(run, -good.price);
  if (kind === 'supply') return addSupply(paid, id);
  const sold = { ...paid, stop: { ...run.stop, sold: [...run.stop.sold, getTag(kind, id)] } };
  if (kind === 'keepsake') return addKeepsake(sold, id);
  return kind === 'card' ? addCard(sold, id) : healAll(sold, SOUP_HEAL);
}

/** Lets a card go for a few buttons, never below five cards. */
export function sellCard(run, id) {
  if (run.stop?.kind !== 'merchant' || !canLoseCard(run) || !(run.hand[id] > 0)) return run;
  return addButtons(removeCard(run, id), CARD_BUYBACK);
}

// ---------------------------------------------------------------------------
// Campfires
// ---------------------------------------------------------------------------
/** The shares of health the fire gives back: { rest, other }. Under The Heavy Crown nobody sleeps well. */
export function getFireHealing(run) {
  return hasKeepsake(run, 'heavy_crown') ? { rest: 0, other: 0 } : { rest: getWindRules(run.wind).restHeal, other: SMALL_REST };
}

/**
 * One of three, once: { choice: 'rest' }, { choice: 'embroider', card } or { choice: 'story', heroes: [heroId, heroId] }.
 * MP is full again in any case.
 */
export function restAtFire(run, { choice, card = null, heroes = [] }) {
  if (run.step !== 'fire' || run.stop.done !== null) return run;
  const { rest, other } = getFireHealing(run);
  const finish = (next, share) => ({ ...refillMp(healAll(next, share)), stop: { ...run.stop, done: choice } });
  if (choice === 'rest') return finish(run, rest);
  if (choice === 'embroider' && canEmbroider(run, card)) return finish(embroider(run, card), other);
  if (choice === 'story' && heroes.length === 2 && canBond(run, ...heroes)) return finish(addBond(run, ...heroes), other);
  return run;
}

// ---------------------------------------------------------------------------
// The end
// ---------------------------------------------------------------------------
function endRun(run, isWon) {
  return { ...run, step: 'ended', stop: null, asks: [], choices: null, before: null, next: null, ending: { isWon } };
}

/** “And there they turned for home, which is also a way to end.” */
export const turnHome = (run) => (run.step === 'ended' ? run : endRun(run.before ?? run, false));
