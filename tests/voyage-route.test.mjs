// The chart of The Endless Sky: whatever the seed, every way through it is worth sailing, and nothing is met twice.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { REGIONS } from '../src/data/voyage/battlefields.js';
import { VOYAGE_DUELISTS } from '../src/data/voyage/duelists.js';
import { VOYAGE_EVENTS } from '../src/data/voyage/events.js';
import { MERCHANTS } from '../src/data/voyage/merchants.js';
import { ROSTERS } from '../src/data/voyage/rosters.js';
import { ELITE_NAMES, QUIRKS, TWISTS } from '../src/data/voyage/twists.js';
import { createDice, fnv1a, openStream, pickWeighted, shuffle } from '../src/voyage/random.js';
import {
  BATTLES_PER_PATH, BOSS_COLUMN, FALLBACK_REGIONS, FIRE_COLUMN, LINK_PATTERNS, MIDDLE_LANE, drawRegion, getStopLetter, isGoodRegion,
  listNextStops, listPaths, listStops,
} from '../src/voyage/route.js';
import { drawFrom } from '../src/voyage/stops.js';
import { begin, playVoyage } from './helpers/voyage.mjs';

const SEEDS = 3000;
const REGION_INDEXES = [0, 1, 2];
const sorted = (letters) => [...letters].sort().join('');

/** The regions of many voyages, drawn once for all tests of this file. */
const DRAWN = REGION_INDEXES.map((index) =>
  Array.from({ length: SEEDS }, (_, seed) => drawRegion(index, openStream(seed, 'region', index)))
);

/** Every whole way through a region as letters, found by walking from stop to stop and not by the code that drew it. */
function walkAll(region) {
  const stops = listStops(region);
  const at = (column, lane) => stops.find((stop) => stop.column === column && stop.lane === lane);
  const walk = (stop) => (stop.column === BOSS_COLUMN ? [stop.letter] : stop.next.flatMap((lane) => walk(at(stop.column + 1, lane)).map((rest) => stop.letter + rest)));
  return walk(at(0, MIDDLE_LANE));
}

describe('the dice', () => {
  test('the same labels always open the same stream, other labels another one', () => {
    const roll = (...labels) => { const dice = openStream(...labels); return [dice(), dice(), dice()]; };
    assert.deepEqual(roll(7, 'offer', 3), roll(7, 'offer', 3));
    assert.notDeepEqual(roll(7, 'offer', 3), roll(7, 'offer', 4));
    assert.notDeepEqual(roll(7, 'offer', 3), roll(8, 'offer', 3));
    assert.equal(fnv1a(''), 0x811c9dc5);
    assert.equal(fnv1a('a'), 0xe40c292c); // the published value
  });

  test('shuffling keeps every entry and leaves the list alone', () => {
    const list = Object.freeze([1, 2, 3, 4, 5, 6]);
    assert.deepEqual(shuffle(list, createDice(3)).sort(), [1, 2, 3, 4, 5, 6]);
  });

  test('weights decide how often, and a weight of 0 means never', () => {
    const dice = createDice(1);
    const counts = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < 4000; i++) counts[pickWeighted([[3, 'a'], [0, 'b'], [1, 'c']], dice)] += 1;
    assert.equal(counts.b, 0);
    assert.ok(Math.abs(counts.a / 4000 - 0.75) < 0.03, `${counts.a}`);
    assert.equal(pickWeighted([[1, 'a'], [0, 'b']], () => 0.9999999), 'a');
  });
});

describe('every region', () => {
  test('has three battles, an elite, a duel, two events, a merchant and a treasure', () => {
    for (const region of DRAWN.flat()) assert.equal(sorted(region.kinds), 'bbbdemtvv');
  });

  test('is good to sail on every path', () => {
    for (const index of REGION_INDEXES) {
      for (const region of DRAWN[index]) {
        const ways = walkAll(region);
        const place = `region ${index}: ${JSON.stringify(region)}`;
        assert.ok(ways.length >= 3, place);
        for (const way of ways) {
          assert.equal(way.length, 6, place);
          assert.match(way, /^o.*fk$/, `${place}: a campfire before the boss`);
          assert.doesNotMatch(way.slice(1), /(.)\1/, `${place}: twice the same in a row on ${way}`);
          const fights = way.slice(1, 4).replace(/[^be]/g, '').length;
          assert.ok(fights >= BATTLES_PER_PATH[0] && fights <= BATTLES_PER_PATH[1], `${place}: ${fights} battles on ${way}`);
          assert.doesNotMatch(way[1], index === 0 ? /[etm]/ : /[et]/, `${place}: too early on ${way}`);
        }
        assert.ok(ways.some((way) => way[1] !== 'b'), `${place}: nothing but battles after the opening one`);
        assert.ok(ways.some((way) => !way.includes('e')), `${place}: no way around the elite`);
      }
    }
  });

  test('lets the ship reach every stop, and every stop leads on', () => {
    for (const region of DRAWN.flat().filter((_, i) => i % 10 === 0)) {
      const stops = listStops(region);
      assert.equal(stops.length, 12);
      for (const { column, lane, next } of stops) {
        if (column < BOSS_COLUMN) assert.ok(next.length > 0);
        if (column > 0) assert.ok(stops.some((stop) => stop.column === column - 1 && stop.next.includes(lane)));
      }
    }
  });

  test('is one of very many', () => {
    for (const index of REGION_INDEXES) {
      const different = new Set(DRAWN[index].map((region) => JSON.stringify(region))).size;
      assert.ok(different > SEEDS * 0.9, `region ${index}: ${different} different ones`);
    }
  });

  test('has a good one in reserve', () => {
    for (const index of REGION_INDEXES) {
      assert.equal(isGoodRegion(index, FALLBACK_REGIONS[index]), true);
      assert.equal(drawRegion(index, () => 0.999999), FALLBACK_REGIONS[index]); // dice that never make a good one
    }
  });

  test('ways between two columns never cross', () => {
    for (const pattern of LINK_PATTERNS) {
      const lines = [[0, 0], [1, 1], [2, 2], ...pattern];
      for (const [a, b] of lines) for (const [c, d] of lines) assert.ok((a - c) * (b - d) >= 0, JSON.stringify(pattern));
    }
    for (const region of FALLBACK_REGIONS) assert.equal(listPaths(region).length, walkAll(region).length);
  });

  test('is refused when it is broken', () => {
    const good = FALLBACK_REGIONS[0];
    for (const broken of [
      null, {}, { kinds: good.kinds }, { ...good, links: [0] }, { ...good, links: [0, 8] }, { ...good, links: ['0', 3] },
      { ...good, kinds: 'bvbdetbv' }, { ...good, kinds: 'bbbdetvvm' }, { ...good, kinds: 'bvxdetbvm' }, { ...good, kinds: 42 },
    ]) assert.equal(isGoodRegion(0, broken), false, JSON.stringify(broken));
  });
});

describe('the ship', () => {
  test('sees only the stops its place leads to', () => {
    const region = { kinds: 'bvbdetbvm', links: [0, 3] };
    const at = (column, lane, more = {}) =>
      listNextStops({ regions: [region], region: 0, column, lane, keepsakes: [], loan: null, compassUsed: [false], ...more });
    assert.deepEqual(at(-1, 1).map(({ letter }) => letter), ['o']);
    assert.deepEqual(at(0, 1).map(({ letter }) => letter).join(''), 'bvb');
    assert.deepEqual(at(1, 0).map(({ lane }) => lane), [0, 1]);
    assert.deepEqual(at(2, 2).map(({ lane }) => lane), [1, 2]);
    assert.deepEqual(at(3, 2), [{ column: FIRE_COLUMN, lane: MIDDLE_LANE, letter: 'f', byCompass: false }]);
    assert.deepEqual(at(BOSS_COLUMN, 1), []);
    const compass = at(1, 2, { keepsakes: ['cracked_compass'] });
    assert.deepEqual(compass.map(({ lane, byCompass }) => [lane, byCompass]), [[0, true], [1, true], [2, false]]);
    assert.equal(at(1, 2, { keepsakes: ['cracked_compass'], compassUsed: [true] }).length, 1);
    assert.equal(getStopLetter(region, 0, 0), null);
  });
});

describe('the piles', () => {
  test('give nothing twice until they are empty, and then begin again', () => {
    let run = { seed: 9, piles: { event: [] } };
    const drawn = [];
    for (let i = 0; i < 3; i++) {
      const next = drawFrom(run, 'event', ['a', 'b', 'c']);
      drawn.push(next.drawn);
      run = next.run;
    }
    assert.deepEqual([...drawn].sort(), ['a', 'b', 'c']);
    assert.equal(drawFrom(run, 'event', ['a', 'b', 'c']).drawn, drawn[0]);
  });

  test('never run dry, not even for somebody who sails by compass', () => {
    const PILED = ['battlefield', 'event', 'duelist', 'twist', 'name', 'merchant'];
    for (let seed = 0; seed < 250; seed++) {
      const seen = {};
      const run = { ...begin(seed, { wind: 4 }), keepsakes: ['cracked_compass'] };
      playVoyage(run, {
        winChance: 1,
        onStep: (next, before) => {
          if (next.stop === null || next.trail === before.trail) return;
          // What the listeners wished for in an event may come again: that was their decision
          const isWished = (field) => field === 'twist' && before.next?.twist;
          const isNew = (field) => next.stop[field] && !next.stop.boss && !isWished(field);
          for (const field of PILED.filter(isNew)) (seen[field] ??= []).push(next.stop[field]);
          if (next.stop.roster != null) (seen.roster ??= []).push(`${next.region}/${next.stop.roster}`);
          if (next.stop.quirks) (seen.quirk ??= []).push(...next.stop.quirks);
        },
      });
      for (const [pile, list] of Object.entries(seen)) assert.equal(new Set(list).size, list.length, `seed ${seed}: ${pile} ${list}`);
    }
  });

  test('are deep enough for the longest way', () => {
    const mostFights = 4; // the opening battle and, with the compass, three more
    for (const { battlefields } of REGIONS) assert.ok(battlefields.length >= mostFights);
    for (const rosters of ROSTERS) assert.ok(rosters.length >= mostFights);
    assert.ok(Object.keys(TWISTS).length >= 9);
    assert.ok(ELITE_NAMES.length >= 3 && Object.keys(QUIRKS).length >= 6);
    assert.ok(VOYAGE_DUELISTS.length >= 3 && MERCHANTS.length >= 3);
    for (const region of [1, 2, 3]) {
      const here = VOYAGE_EVENTS.filter(({ regions, needs }) => regions.includes(region) && !needs);
      assert.ok(here.length >= 6, `region ${region} has ${here.length} events of its own`);
    }
  });
});
