import { groundDistance, nearestGround } from '../data/cityLayouts.js';

// Where Tala and her companions stand while several people talk in a town: nobody covers anybody who has something to say,
// nobody vanishes behind a wall, and the company keeps out of the middle.
//
// `sight` is what a town knows about its painting: { layout, headOf({ x, y }), getCover({ x, y }) }, see TownEngine. Every place
// around the wanted one is tried, and the one with the lowest price is taken. Prices are in percent of the painting: a
// price of 10 is as bad as standing 10 percent farther away.

const WIDTH = 0.4; // of somebody with elbows and a sword, in percent across, for each percent of height
const RINGS = [0, 2.5, 5, 7.5, 10, 13, 16]; // percent around the wanted place
const TURNS = 12; // places on each ring
const TALK_DISTANCE = 6.4;
const TOO_CROWDED = 13; // a companion who has to pay more than that waits outside the picture

const PRICES = { hides: 42, isHidden: 26, isBehindPaint: 34, isInTheMiddle: 15, isBehindOthers: 16, crowds: 8 };

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const add = (list, getPrice) => list.reduce((sum, item) => sum + getPrice(item), 0);

/** How much of the one behind cannot be seen if two people stand at these places, 0 to 1. */
export function getOverlap(a, b, headOf) {
  const [headA, headB] = [headOf(a), headOf(b)];
  const [tallA, tallB] = [a.y - headA, b.y - headB];
  const across = clamp(1 - Math.abs(a.x - b.x) / (((tallA + tallB) / 2) * WIDTH), 0, 1);
  const down = clamp((Math.min(a.y, b.y) - Math.max(headA, headB)) / Math.min(tallA, tallB), 0, 1);
  return across * down;
}

/** What it costs to stand at `place`: in front of or behind the `speakers`, or in a crowd of `others`. */
function getPrice(place, { speakers, others }, { headOf }) {
  const beside = (other) => getOverlap(place, other, headOf);
  return (
    add(speakers, (other) => beside(other) * (place.y >= other.y ? PRICES.hides : PRICES.isHidden)) +
    add(others, (other) => beside(other) * (place.y >= other.y ? PRICES.crowds : PRICES.isBehindOthers))
  );
}

/**
 * The place with the lowest price, walls and posts included: { place, cost, hidden }. To find out what the painting hides takes
 * far longer than everything else, so that is only asked of places that can still win.
 */
function pickCheapest(places, getCost, { getCover }) {
  const ranked = places.map((place) => ({ place, cost: getCost(place) })).sort((a, b) => a.cost - b.cost);
  let best = null;
  for (const { place, cost } of ranked) {
    if (best && cost >= best.cost) break;
    const hidden = getCover(place) * PRICES.isBehindPaint;
    if (!best || cost + hidden < best.cost) best = { place, cost: cost + hidden, hidden };
  }
  return best;
}

function listPlacesAround({ x, y }, layout) {
  const places = RINGS.flatMap((far) =>
    Array.from({ length: far === 0 ? 1 : TURNS }, (_, i) => {
      const angle = (i / TURNS) * Math.PI * 2;
      return nearestGround(layout, x + Math.cos(angle) * far, y + (Math.sin(angle) * far) / 2);
    }),
  );
  return places;
}

/**
 * Where Tala stands to talk to somebody at `target`: an arm's length beside him, or at the end of the group if there is no room.
 * `company` are the places of everybody else who has a part in the scene, `others` those of people who just stand there.
 */
export function findPlaceToTalk(player, target, company, others, sight) {
  const speakers = [target, ...company];
  const ownSide = player.x < target.x ? -1 : 1;
  const places = speakers
    .filter((one) => groundDistance(one.x, one.y, target.x, target.y) < TALK_DISTANCE * 2)
    .flatMap(({ x, y }) => [-1, 1].flatMap((side) => [0.8, 1, 1.3].flatMap((away) =>
      [-4, -2, 0.6, 2.6, 4.4].map((down) => nearestGround(sight.layout, x + side * away * TALK_DISTANCE, y + down)))));
  const getCost = (place) => {
    const isOwnSide = (place.x - target.x) * ownSide > 0;
    const gap = groundDistance(place.x, place.y, target.x, target.y);
    return getPrice(place, { speakers, others }, sight) + Math.abs(gap - TALK_DISTANCE) + Math.abs(place.y - target.y - 0.6) + (isOwnSide ? 0 : 3);
  };
  return pickCheapest(places, getCost, sight).place;
}

/** A place near `wanted` for Tala, who only looks at something: `speakers` may be there as well. */
export function findPlaceNear(wanted, speakers, others, sight) {
  const getCost = (place) => getPrice(place, { speakers, others }, sight) + groundDistance(place.x, place.y, wanted.x, wanted.y);
  return pickCheapest(listPlacesAround(wanted, sight.layout), getCost, sight).place;
}

/**
 * Where a companion waits, near `wanted`, while the `speakers` talk, Tala among them; null if there is no room without being in
 * everybody's way.
 */
export function findPlaceAside(wanted, speakers, others, sight) {
  const [left, right] = [Math.min(...speakers.map(({ x }) => x)), Math.max(...speakers.map(({ x }) => x))];
  const [top, bottom] = [Math.min(...speakers.map(sight.headOf)), Math.max(...speakers.map(({ y }) => y))];
  const isInTheMiddle = (place) => place.x > left - 1 && place.x < right + 1 && place.y > top && sight.headOf(place) < bottom;
  const getTrouble = (place) => getPrice(place, { speakers, others }, sight) + (isInTheMiddle(place) ? PRICES.isInTheMiddle : 0);
  const getCost = (place) => getTrouble(place) + groundDistance(place.x, place.y, wanted.x, wanted.y) * 0.4;
  const { place, hidden } = pickCheapest(listPlacesAround(wanted, sight.layout), getCost, sight);
  return getTrouble(place) + hidden > TOO_CROWDED ? null : place;
}
