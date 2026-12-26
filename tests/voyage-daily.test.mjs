// Tonight's tale: the same at every fire, one for each date, with points to compare and a line to copy.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { START_HAND } from '../src/data/voyage/dials.js';
import { LAID_CARDS, isOnlyWeather } from '../src/data/voyage/laidCards.js';
import { TWISTS } from '../src/data/voyage/twists.js';
import { WHIMS } from '../src/data/voyage/winds.js';
import { countCards } from '../src/voyage/cargo.js';
import {
  closeTelling, describeEnding, formatTrail, getDailyState, getPoints, getShareText, getTakenHome, rememberTelling,
} from '../src/voyage/results.js';
import { createFreshVoyage } from '../src/voyage/repairRun.js';
import { settleBattle, beginBattle, sailTo, startDaily } from '../src/voyage/run.js';
import { suggestParty } from '../src/voyage/crew.js';
import { formatDateKey, getDailySeed, getDateKey, getWhim, isDateKey } from '../src/voyage/winds.js';
import { playVoyage } from './helpers/voyage.mjs';

const CREW = ['vaan', 'dorian', 'tala', 'lucian', 'elowen'];
const tell = (dateKey, options) => playVoyage(startDaily({ dateKey, crew: CREW }), { playerSeed: 5, ...options });
const { records: NOTHING } = createFreshVoyage();

describe('the date', () => {
  test('is the one on the player’s own calendar', () => {
    assert.equal(getDateKey(new Date(2026, 11, 24, 0, 0, 0)), '2026-12-24');
    assert.equal(getDateKey(new Date(2026, 11, 24, 23, 59, 59, 999)), '2026-12-24');
    assert.equal(getDateKey(new Date(2026, 11, 31, 23, 59, 59)), '2026-12-31');
    assert.equal(getDateKey(new Date(2027, 0, 1, 0, 0, 0)), '2027-01-01');
    assert.equal(getDateKey(new Date(2028, 1, 29, 12)), '2028-02-29');
    assert.equal(formatDateKey('2026-12-24'), 'December 24');
    assert.equal(formatDateKey('2028-02-29'), 'February 29');
  });

  test('must exist', () => {
    for (const good of ['2026-12-24', '2028-02-29', '2027-01-01']) assert.equal(isDateKey(good), true, good);
    for (const bad of ['2027-02-29', '2026-13-01', '2026-00-10', '2026-1-1', '24.12.2026', '', null, 20261224]) assert.equal(isDateKey(bad), false, `${bad}`);
  });
});

describe('tonight’s tale', () => {
  test('is the same for everybody on one date, and another one on the next', () => {
    assert.deepEqual(tell('2026-12-24'), tell('2026-12-24'));
    const [today, tomorrow] = [tell('2026-12-24', { winChance: 1 }), tell('2026-12-25', { winChance: 1 })];
    assert.notEqual(today.seed, tomorrow.seed);
    assert.notDeepEqual(today.regions, tomorrow.regions);
    const seeds = new Set(Array.from({ length: 366 }, (_, day) => getDailySeed(getDateKey(new Date(2028, 0, 1 + day)))));
    assert.equal(seeds.size, 366);
  });

  test('blows as a Fair Wind, lends everybody and begins with the whim of the day', () => {
    const run = startDaily({ dateKey: '2026-12-24', crew: CREW });
    const whim = getWhim('2026-12-24');
    assert.deepEqual([run.kind, run.wind, run.step, run.whim], ['daily', 0, 'chart', whim.id]);
    assert.deepEqual(run.keepsakes, [whim.keepsake]);
    assert.deepEqual(run.asks, []);
    assert.equal(run.letter, null);
  });

  test('follows its law in every battle but those against the bosses', () => {
    for (let day = 1; day <= 28; day++) {
      const dateKey = getDateKey(new Date(2027, 1, day));
      const { twist, buttons = 30 } = getWhim(dateKey);
      const start = startDaily({ dateKey, crew: CREW });
      assert.equal(start.buttons, buttons);
      playVoyage(start, {
        winChance: 1,
        onStep: ({ step, stop }, before) => {
          if (step !== 'prepare' || !twist || before.next?.twist) return;
          assert.equal(stop.twist, stop.boss ? null : twist, `${dateKey} ${stop.kind}`);
        },
      });
    }
  });

  test('offers nothing that only changes the weather when the weather cannot change', () => {
    const LATER = ['weathervane', 'thunder_in_a_jar', 'moon_in_a_bucket'];
    const seen = { held: new Set(), free: new Set() };
    let days = 0;
    for (let day = 0; day < 120; day++) {
      const dateKey = getDateKey(new Date(2027, 0, day));
      const whim = getWhim(dateKey);
      const isHeld = Boolean(TWISTS[whim.twist]?.weather);
      days += isHeld;
      const note = ({ hand, keepsakes, asks, stop }) => {
        const offered = [...Object.keys(hand), ...keepsakes, ...asks.flatMap(({ options = [] }) => options), ...(stop?.keepsakes ?? []), ...(stop?.cards ?? [])];
        for (const id of offered) {
          if (id === whim.keepsake) continue;
          if (LATER.includes(id) || (LAID_CARDS[id] && isOnlyWeather(id))) seen[isHeld ? 'held' : 'free'].add(id);
        }
      };
      const start = startDaily({ dateKey, crew: CREW });
      assert.equal(countCards(start), START_HAND.length);
      note(start);
      playVoyage(start, { winChance: 1, onStep: note });
    }
    assert.ok(days > 10);
    assert.deepEqual([...seen.held], []);
    assert.deepEqual([...seen.free].sort(), ['cloud_koi', 'dusk_owl', 'ember_brazier', 'moon_in_a_bucket', 'solis_skiff', 'thunder_in_a_jar', 'weathervane']);
  });

  test('has every whim now and then', () => {
    const met = new Set(Array.from({ length: 200 }, (_, day) => getWhim(getDateKey(new Date(2027, 0, day))).id));
    assert.equal(met.size, WHIMS.length);
  });
});

describe('points', () => {
  test('count stops, bosses, who stands, buttons and an untouched telling', () => {
    const run = { tally: { stops: 13, bosses: 3, standing: 34 }, buttons: 20, retellings: 1, wind: 0, ending: { isWon: true } };
    assert.equal(getPoints(run), 1300 + 900 + 170 + 40 + 50);
    assert.equal(getPoints({ ...run, retellings: 0 }), 2410);
    assert.equal(getPoints({ ...run, ending: { isWon: false } }), 2410, 'only for a tale told to the end');
  });

  test('come from what really happened', () => {
    let run = startDaily({ dateKey: '2026-12-24', crew: CREW });
    run = sailTo(run, 1);
    run = beginBattle(run, { party: suggestParty(run) });
    const heroes = Object.fromEntries(run.choices.party.map((id, i) => [id, { hp: i === 0 ? 0 : 0.5, mp: 0 }]));
    run = settleBattle(run, { outcome: 'victory', heroes, turns: 9 });
    assert.equal(getPoints(run), 3 * 5 + run.buttons * 2);
  });
});

describe('the line to copy', () => {
  test('looks exactly like this', () => {
    const text = getShareText({ dateKey: '2026-12-24', trail: 'ovbefkodbtfkobvefk', isWon: true, points: 2140, interruptions: 1 });
    assert.equal(text, 'The Endless Sky, December 24\n⚔?⚔♜🔥♛ ⚔🃏⚔✦🔥♛ ⚔⚔?♜🔥♛ ↺1\nTold to the end · 2,140 points');
  });

  test('says where somebody turned for home, and no ↺ for a tale told in one go', () => {
    const text = getShareText({ dateKey: '2027-01-02', trail: 'ovbefkom', isWon: false, points: 940, interruptions: 0 });
    assert.equal(text, 'The Endless Sky, January 2\n⚔?⚔♜🔥♛ ⚔●\nTurned for home in The Red Weather · 940 points');
    assert.equal(formatTrail(''), '');
  });
});

describe('one telling per date', () => {
  test('is new, under way, told, or an old one that was never finished', () => {
    const fresh = createFreshVoyage();
    assert.equal(getDailyState(fresh, '2026-12-24'), 'new');
    const daily = startDaily({ dateKey: '2026-12-24', crew: CREW });
    assert.equal(getDailyState({ ...fresh, daily }, '2026-12-24'), 'under way');
    assert.equal(getDailyState({ ...fresh, daily }, '2026-12-25'), 'old');
    const { voyage } = closeTelling({ ...fresh, daily: tell('2026-12-24') }, 'daily', '2026-12-26');
    assert.equal(voyage.daily, null);
    assert.equal(getDailyState(voyage, '2026-12-24'), 'told');
    assert.equal(getDailyState(voyage, '2026-12-25'), 'new');
  });

  test('pays its small extra once', () => {
    const run = tell('2026-12-24', { winChance: 1 });
    assert.deepEqual([getTakenHome(run, NOTHING).gold, getTakenHome(run, NOTHING).shards], [550, 6]);
    const records = rememberTelling(NOTHING, run, '2026-12-24');
    assert.deepEqual([getTakenHome(run, records).gold, getTakenHome(run, records).shards], [400, 3]);
    assert.equal(getTakenHome(tell('2026-12-23', { winChance: 1 }), records).gold, 400, 'not for an old one either');
    assert.equal(getTakenHome(tell('2026-12-25', { winChance: 1 }), records).gold, 450);
  });

  test('an old one told later does not hide tonight’s', () => {
    const tonight = rememberTelling(NOTHING, tell('2026-12-24'), '2026-12-24');
    const later = rememberTelling(tonight, tell('2026-12-20'), '2026-12-24');
    assert.equal(later.dailyLast.dateKey, '2026-12-24');
    assert.equal(later.tellings.length, 2);
  });

  test('the last screen knows everything it shows', () => {
    const run = tell('2026-12-24', { winChance: 1 });
    const ending = describeEnding(run, NOTHING);
    assert.equal(ending.isWon, true);
    assert.equal(ending.points, getPoints(run));
    assert.ok(ending.shareText.startsWith('The Endless Sky, December 24\n'));
    assert.deepEqual([ending.takenHome.page, ending.takenHome.wind], [0, 1]);
  });
});
