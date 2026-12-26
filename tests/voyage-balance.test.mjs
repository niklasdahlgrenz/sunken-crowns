// How hard The Endless Sky is, told by numbers. Whole voyages with the real battles, played by the simulated people of
// helpers/voyagePlayer.mjs. This is the small version: with forty tales a share is only certain to about eight percentage points.
// Before a dial is turned (data/voyage/dials.js, bosses.js, rosters.js, winds.js), tools/measure-voyages.mjs says it better.

import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';

import { FOE_LEVELS } from '../src/data/voyage/rosters.js';
import { BOSSES } from '../src/data/voyage/bosses.js';
import { WINDS } from '../src/data/voyage/winds.js';
import { getWindRules } from '../src/voyage/winds.js';
import { installStorage } from './helpers/browserless.mjs';
import { measureAll } from './helpers/voyageCrowd.mjs';

installStorage(); // the kit of the heroes is computed by the campaign's own module, which looks for saves when it loads
const { buildBattle } = await import('../src/voyage/battleBuilder.js');
const { createPreviewRun } = await import('../src/voyage/preview.js');

const TALES = 40;

describe('a plain player', () => {
  let results;
  before(async () => {
    const jobs = [0, 2].flatMap((wind) => Array.from({ length: TALES }, (_, i) => ({ mode: 'voyages', who: 'plain', wind, seed: i + 1 })));
    results = await measureAll(jobs);
  });
  const countWins = (wind) => results.filter((tale) => tale.wind === wind && tale.isWon).length;

  test('hears most tales to their end without a wind, but not all', () => {
    assert.equal(results.length, 2 * TALES);
    const wins = countWins(0);
    assert.ok(wins >= 0.75 * TALES && wins < TALES, `${wins} of ${TALES}`);
  });

  test('and at Wind II still more than half', () => {
    assert.ok(countWins(2) >= 0.6 * TALES, `${countWins(2)} of ${TALES}`);
  });

  test('spends an evening on it, not a week', () => {
    for (const { isWon, battles, heroTurns, seed } of results.filter(({ isWon }) => isWon)) {
      assert.ok(battles >= 6 && battles <= 14 && heroTurns < 220, `seed ${seed}: ${battles} battles, ${heroTurns} turns, ${isWon}`);
    }
  });
});

/** Ten keepsakes at random, a laid card and a twist: the more things meet, the more can go wrong between them. */
test('ten random keepsakes at once never lead to a chain without end or to a number that is none', async () => {
  const jobs = Array.from({ length: 120 }, (_, i) => ({ mode: 'wild', who: 'plain', wind: (i % 3) * 4, seed: 30500 + i }));
  const battles = await measureAll(jobs);
  assert.deepEqual(battles.flatMap(({ seed, faults }) => faults.map((fault) => `seed ${seed}: ${fault}`)), []);
  const most = (key) => Math.max(...battles.map((battle) => battle[key]));
  assert.ok(most('mostEvents') <= 80, `${most('mostEvents')} events in one turn`);
  assert.ok(most('turns') < 300, 'every battle comes to an end');
});

describe('the dials', () => {
  const buildBoss = (region, wind) => buildBattle(createPreviewRun(new URLSearchParams({ seed: 5, region, wind, step: 'boss' }))).enemies[0];

  test('make foes stronger from stop to stop and never weaker with the wind', () => {
    for (const levels of FOE_LEVELS.map(Object.values)) assert.ok(levels.every((level, i) => i === 0 || level >= levels[i - 1]), levels.join());
    const rules = [...WINDS.keys()].map(getWindRules);
    for (const [i, now] of rules.entries()) {
      if (i === 0) continue;
      const past = rules[i - 1];
      for (const key of ['foeLevel', 'quirks', 'eliteHp', 'bossHp', 'bossCompany', 'bossHaste', 'prices', 'twistChance']) assert.ok(now[key] >= past[key], `${key} at ${WINDS[i].name}`);
      assert.ok(now.restHeal <= past.restHeal && now.retellings <= past.retellings, WINDS[i].name);
    }
  });

  test('a boss has the health that the wind promises', () => {
    for (const [region, id] of ['reyna', 'hadrik', 'falconer'].entries()) {
      for (const wind of WINDS.keys()) {
        const { hpScale } = BOSSES[id].guise;
        assert.equal(buildBoss(region, wind).guise.hpScale, hpScale * getWindRules(wind).bossHp, `${id} at wind ${wind}`);
      }
    }
  });

  test('a gentle wind gives a boss a weaker company and no early turn, and Long Shadows ends that', () => {
    for (const region of [0, 1, 2]) {
      for (const wind of WINDS.keys()) {
        const isGentle = wind < 4;
        const { enemies } = buildBattle(createPreviewRun(new URLSearchParams({ seed: 5, region, wind, step: 'boss' })));
        const [boss, ...company] = enemies;
        assert.deepEqual(company.map(({ level }) => level - boss.level), isGentle ? [-2, -2] : [0, 0], `region ${region}, wind ${wind}`);
        assert.ok(boss.guise.phases.every(({ waits = false }) => waits === isGentle), `region ${region}, wind ${wind}`);
      }
    }
  });

  test('whoever a boss calls is as much stronger with the wind as the boss', () => {
    let called = 0;
    for (const region of [0, 1, 2]) {
      const [calm, storm] = [0, 8].map((wind) => buildBoss(region, wind));
      const listCalled = ({ guise }) => guise.phases.flatMap(({ summon = [] }) => summon);
      for (const [i, { level }] of listCalled(calm).entries()) {
        assert.equal(listCalled(storm)[i].level - level, storm.level - calm.level);
        assert.ok(storm.level > calm.level);
        called += 1;
      }
    }
    assert.ok(called > 0);
  });

  test('the lines of the winds say what the numbers do', () => {
    const shares = { 'a quarter': 1.25, '1.8 times': 1.8 };
    for (const { name, text, rules } of WINDS.slice(1)) {
      if (rules.bossHp > 1) assert.ok(Object.entries(shares).some(([words, factor]) => text.toLowerCase().includes(words) && factor === rules.bossHp), name);
      if (rules.eliteHp) assert.match(text, new RegExp(`${rules.eliteHp} times`), name);
      if (rules.foeLevel) assert.match(text, /level higher/, name);
      if (rules.bossHaste) assert.match(text, /act at once in a new phase/, name);
      if (rules.bossCompany === 0) assert.match(text, /company of their own level/, name);
      if (rules.restHeal) assert.match(text, new RegExp(`${rules.restHeal * 100}%`), name);
    }
  });
});
