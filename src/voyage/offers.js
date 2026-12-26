// What the company is offered: keepsakes and cards after battles, in treasures, in events and on the shelves of a merchant.

import { TRIAD_CARDS } from '../data/triad.js';
import { CARD_LEVELS, GIFT_COUNT, KEEPSAKE_WEIGHTS, RARITIES, STAND_IN, START_HAND } from '../data/voyage/dials.js';
import { KEEPSAKES } from '../data/voyage/keepsakes.js';
import { isOnlyWeather } from '../data/voyage/laidCards.js';
import { PRICES, SHELF } from '../data/voyage/merchants.js';
import { holdsWeather } from '../data/voyage/twists.js';
import { hasKeepsake } from './cargo.js';
import { pickOne, pickWeighted, shuffle } from './random.js';
import { REGION_COUNT, isAhead } from './route.js';
import { getWhimById } from './winds.js';

const LAST_CHOICE = 2; // from this column on the ship chooses its last stop of a region

/**
 * Whether tonight's whim holds the weather in every battle except against the bosses. Nothing that needs another weather is
 * offered on such a day.
 */
const isSkyHeld = (run) => holdsWeather(getWhimById(run.whim)?.twist);

const WEATHER_KEEPSAKES = ['weathervane', 'thunder_in_a_jar', 'moon_in_a_bucket'];

/** Whether a card can do something when it is laid on the chart tonight. */
export const isUsefulCard = (id, run) => !(isSkyHeld(run) && isOnlyWeather(id));

/** The cards a company sets out with. */
export const getStartHand = (run) => START_HAND.map((id) => (isUsefulCard(id, run) ? id : STAND_IN));

/** An event that gives such a card for an answer happens in another tale. */
export const isUsefulEvent = ({ answers }, run) => answers.every(({ effects }) => effects.every(({ card }) => !card || isUsefulCard(card, run)));

/** Whether a keepsake can still do something. Duel keepsakes always can: the First Falconer plays cards too. */
export function isUseful(id, run) {
  if (WEATHER_KEEPSAKES.includes(id)) return !isSkyHeld(run);
  if (id === 'loud_toast') return isAhead(run, 'e');
  if (id === 'cracked_compass') return run.region < REGION_COUNT - 1 || run.column < LAST_CHOICE;
  return true;
}

const isRarity = (id, rarity) => KEEPSAKES[id].rarity === rarity;

/**
 * Different keepsakes the company does not have, one for each entry of `rarities`. Those it has not been offered yet come first.
 * If a rarity is used up, the nearest one steps in; a great keepsake never does.
 */
function drawByRarity(run, rarities, random) {
  const pool = Object.keys(KEEPSAKES).filter((id) => !hasKeepsake(run, id) && isUseful(id, run));
  const drawn = [];
  for (const wanted of rarities) {
    const substitutes = ['uncommon', 'common', 'rare'].filter((rarity) => rarity !== wanted);
    const left = pool.filter((id) => !drawn.includes(id));
    const rarity = [wanted, ...substitutes].find((name) => left.some((id) => isRarity(id, name)));
    if (!rarity) break;
    const candidates = left.filter((id) => isRarity(id, rarity));
    const unseen = candidates.filter((id) => !run.piles.keepsake.includes(id));
    drawn.push(pickOne(unseen.length > 0 ? unseen : candidates, random));
  }
  return drawn;
}

const rollRarity = (weights, random) => pickWeighted(RARITIES.map((rarity) => [weights[rarity], rarity]), random);
const rollRarities = (count, weights, random) => Array.from({ length: count }, () => rollRarity(weights, random));

/** `rarity` is a rarity of dials.js, or null for the usual mixture of the region. */
export function drawKeepsakes(run, count, rarity, random) {
  const rarities = rarity ? Array(count).fill(rarity) : rollRarities(count, KEEPSAKE_WEIGHTS.region[run.region], random);
  return drawByRarity(run, rarities, random);
}

export const drawGift = (run, random) => drawKeepsakes(run, GIFT_COUNT, 'common', random);

export function drawEliteKeepsakes(run, random) {
  return drawByRarity(run, rollRarities(3, KEEPSAKE_WEIGHTS.elite, random), random);
}

export function drawBossKeepsakes(run, random) {
  return drawByRarity(run, rollRarities(3, KEEPSAKE_WEIGHTS.boss, random), random);
}

/** At least one uncommon and one rare one lie in every treasure. */
export function drawTreasure(run, random) {
  const third = rollRarity(KEEPSAKE_WEIGHTS.region[run.region], random);
  return shuffle(drawByRarity(run, ['rare', 'uncommon', third], random), random);
}

const listCards = (level) => Object.keys(TRIAD_CARDS).filter((id) => TRIAD_CARDS[id].level === level);

/** Different cards, the level of each drawn from `levels`. One-of-a-kind cards the hand already has stay away. */
export function drawCards(run, count, levels, random) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    const isFree = (id) => !drawn.includes(id) && !(TRIAD_CARDS[id].unique && run.hand[id] > 0) && isUsefulCard(id, run);
    const level = pickOne(levels, random);
    const candidates = [level, ...levels].map((n) => listCards(n).filter(isFree)).find((ids) => ids.length > 0);
    if (candidates) drawn.push(pickOne(candidates, random));
  }
  return drawn;
}

export const drawBattleCards = (run, random) => drawCards(run, 3, CARD_LEVELS.battle[run.region], random);
export const drawBossCards = (run, random) => drawCards(run, 3, CARD_LEVELS.boss, random);

/** What stands on the shelves of a merchant: { keepsakes, cards, supplies }. */
export function drawShelf(run, random) {
  const weights = { ...KEEPSAKE_WEIGHTS.region[run.region], great: 0 };
  return {
    keepsakes: drawByRarity(run, rollRarities(SHELF.keepsakes, weights, random), random),
    cards: drawCards(run, SHELF.cards, CARD_LEVELS.merchant[run.region], random),
    supplies: shuffle(Object.keys(PRICES.supply), random).slice(0, SHELF.supplies),
  };
}
