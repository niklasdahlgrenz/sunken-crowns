// From a stop on the chart to a battle: what waits there, who goes, and that every battle can be played.

import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';

import { createEnemyUnit, createGrid } from '../src/battle/rules.js';
import { CAPTAIN_AURAS } from '../src/data/skillTrees.js';
import { FIELD_TILES, REGIONS } from '../src/data/voyage/battlefields.js';
import { BOSSES } from '../src/data/voyage/bosses.js';
import { KEEPSAKES } from '../src/data/voyage/keepsakes.js';
import { LAID_CARDS } from '../src/data/voyage/laidCards.js';
import { QUIRKS, TWISTS } from '../src/data/voyage/twists.js';
import { installStorage } from './helpers/browserless.mjs';

installStorage(); // the kit of the heroes is computed by the campaign's own module, which looks for saves when it loads
const { buildBattle, openBattleDice } = await import('../src/voyage/battleBuilder.js');
const { createPreviewRun } = await import('../src/voyage/preview.js');
const { VoyageLedger } = await import('../src/voyage/ledger.js');
const { openVoyageBattle, playVoyageBattle } = await import('./helpers/voyageBattle.mjs');

const preview = (query) => createPreviewRun(new URLSearchParams(query));
const build = (query) => buildBattle(preview(query));
const isOn = (tiles, { gx, gz }) => tiles.some(([x, z]) => x === gx && z === gz);
const keyOf = ({ gx, gz }) => `${gx},${gz}`;
/** A ledger on a campaign that is nothing but the voyage. */
const openLedger = (run) => new VoyageLedger({ world: { voyage: { run } }, save: () => true }, run.kind);

describe('an encounter from a stop', () => {
  for (const [name, query] of Object.entries({
    battle: 'seed=3&region=1', elite: 'seed=3&region=1&step=elite', boss: 'seed=3&region=1&step=boss',
  })) {
    test(`${name}: everybody has a tile of their own, on ground`, () => {
      const run = preview(query);
      const def = buildBattle(run);
      const { heroes, foes } = FIELD_TILES[run.stop.battlefield];
      const grid = createGrid({ ...def.map, kegs: [], chests: [] });
      const people = [...def.heroSpawns.slice(0, 4), ...def.enemies];
      assert.ok(def.heroSpawns.every((tile) => isOn(heroes, tile)) && def.enemies.every((foe) => isOn(foes, foe)));
      assert.ok(people.every(({ gx, gz }) => grid.isWalkable(gx, gz)));
      const things = [...people, ...def.map.kegs, ...def.map.chests].map(keyOf);
      assert.equal(new Set(things).size, things.length, 'two things on one tile');
      assert.deepEqual([def.party.length, def.maxParty], [4, 4]);
      assert.ok(def.title && def.code && def.objective && def.musicTrack);
      assert.equal(def.isAnnounced, name === 'boss');
      assert.equal(def.introDialogue.length > 0, name === 'boss');
    });
  }

  test('the captain goes first, whoever rests', () => {
    const run = { ...preview('seed=4&crew=lucian,tala,astrid,elowen,corvus'), choices: { party: ['corvus', 'elowen', 'lucian', 'tala'], laid: [], weather: null } };
    const def = buildBattle(run);
    assert.deepEqual(def.party, ['lucian', 'tala', 'elowen', 'corvus']);
    assert.equal(def.captainAura.name, CAPTAIN_AURAS.lucian.name);
  });

  test('a named foe wears the name, the health and the oddities; the others are nobody', () => {
    const [first, ...others] = build('seed=5&step=elite&quirks=hungry,late_already').enemies;
    assert.deepEqual(first.guise.quirks, ['hungry', 'late_already']);
    assert.equal(first.guise.effects.lifeDrain, QUIRKS.hungry.guise.effects.lifeDrain);
    assert.ok(first.guise.name && first.guise.hpScale > 1);
    assert.deepEqual(createEnemyUnit(first, 0).quirks, ['hungry', 'late_already'], 'the unit still knows, for its card');
    assert.ok(others.every(({ guise }) => !guise));
  });

  test('a giant is a giant', () => {
    const [first] = build('seed=5&twist=giant').enemies;
    assert.equal(createEnemyUnit(first, 0).size, TWISTS.giant.guise.size);
  });

  test('only the hardest wind knows the last phase of a boss', () => {
    for (const [region, id] of Object.keys(BOSSES).entries()) {
      const phasesAt = (wind) => build(`seed=6&region=${region}&step=boss&wind=${wind}`).enemies[0].guise.phases;
      assert.equal(phasesAt(8).length, phasesAt(7).length + 1, id);
      assert.deepEqual(phasesAt(8).at(-1), BOSSES[id].lastPhase);
      const limits = phasesAt(8).map(({ hpBelow }) => hpBelow);
      assert.deepEqual(limits, [...limits].sort((a, b) => b - a), 'phases follow each other downwards');
    }
  });

  test('the bell hangs where the first foe stands', () => {
    const def = build('seed=8&region=1&goal=reach');
    const [{ gx, gz }] = def.enemies;
    assert.deepEqual(def.tale.goal, { kind: 'reach', gx, gz });
  });

  test('the bell and the one with the hat are at least two turns away', () => {
    for (const id of REGIONS.flatMap(({ battlefields }) => battlefields)) {
      for (const goal of ['reach', 'captain']) {
        const def = build(`seed=8&region=1&goal=${goal}&field=${id}`);
        const [first] = def.enemies;
        const steps = def.heroSpawns.map(({ gx, gz }) => Math.abs(gx - first.gx) + Math.abs(gz - first.gz));
        assert.ok(Math.min(...steps) >= 7, `${goal} on ${id}: ${Math.min(...steps)} steps`);
      }
    }
  });
});

describe('what the chart gives along', () => {
  test('laid cards come with their entry, a promise and kept Valor like one more', () => {
    const run = { ...preview('seed=9&cards=cloud_koi'), valor: 25, next: { opening: { ct: 30 }, valor: 10 } };
    const { laid } = buildBattle(run).tale;
    assert.deepEqual(laid[0], { cardId: 'cloud_koi', ...LAID_CARDS.cloud_koi });
    assert.deepEqual(laid[1], { kind: 'opening', ct: 30, valor: 35 });
    assert.equal(buildBattle(preview('seed=9')).tale.laid.length, 0);
    const { valor } = openVoyageBattle(openLedger(run));
    assert.equal(valor, 35 + (CAPTAIN_AURAS.tala.startValor ?? 0));
  });

  test('another hat and laid captains add up', () => {
    const alone = build('seed=9').captainAura;
    const both = build('seed=9&keepsakes=other_hat').captainAura;
    const three = build('seed=9&keepsakes=other_hat&cards=astrid_card').captainAura;
    assert.equal(alone.name, CAPTAIN_AURAS.tala.name);
    assert.equal(both.name, `${CAPTAIN_AURAS.tala.name} · ${CAPTAIN_AURAS.kaelen.name}`);
    assert.ok(three.name.endsWith(CAPTAIN_AURAS.astrid.name));
  });

  test('the weather: a twist beats a card, a card the choice, the choice the stop', () => {
    const run = preview('seed=9&cards=cloud_koi');
    const at = (changes) => buildBattle({ ...run, ...changes }).map.weather;
    const choices = { ...run.choices, weather: 'gale' };
    assert.equal(at({ choices, stop: { ...run.stop, twist: 'midnight' } }), 'eclipse');
    assert.equal(at({ choices, stop: { ...run.stop, twist: null } }), LAID_CARDS.cloud_koi.weather);
    assert.equal(at({ choices: { ...choices, laid: [] }, stop: { ...run.stop, twist: null, weather: 'ashfall' } }), 'gale');
    assert.equal(at({ choices: { ...choices, laid: [], weather: null }, stop: { ...run.stop, twist: null, weather: 'ashfall' } }), 'ashfall');
  });
});

describe('told again', () => {
  test('the same battle is on the very same map, with other dice', () => {
    const run = preview('seed=11&region=1&twist=powder_day');
    const again = { ...run, attempt: run.attempt + 1 };
    assert.equal(buildBattle(run).map, buildBattle(again).map, 'or the world would be built anew');
    assert.deepEqual(buildBattle(run), buildBattle(again));
    const roll = (dice) => [dice(), dice(), dice()];
    assert.deepEqual(roll(openBattleDice(run)), roll(openBattleDice(run)));
    assert.notDeepEqual(roll(openBattleDice(run)), roll(openBattleDice(again)));
  });

  test('another battle in between does not mix the maps', () => {
    const run = preview('seed=11');
    const first = buildBattle(run).map;
    build('seed=12&region=2');
    assert.deepEqual(buildBattle(run).map, first);
  });

  test('building changes neither the run nor the catalogs', () => {
    const run = preview('seed=13&region=2&step=boss&wind=8&keepsakes=ships_cook&cards=tala_card');
    const [runBefore, bossesBefore] = [JSON.stringify(run), JSON.stringify(BOSSES)];
    playVoyageBattle(openLedger(run));
    assert.equal(JSON.stringify(run), runBefore);
    assert.equal(JSON.stringify(BOSSES), bossesBefore);
  });
});

describe('the preview route', () => {
  test('opens every step of a voyage', () => {
    for (const step of ['gift', 'chart', 'prepare', 'battle', 'reward', 'event', 'duel', 'merchant', 'treasure', 'fire', 'ended']) {
      assert.equal(preview(`seed=2&region=1&step=${step}`).step, step);
    }
  });

  test('puts the ship where it is wanted, with a trail behind it', () => {
    const run = preview('seed=2&wind=3&region=2&column=5&keepsakes=rude_wind,ships_cook&buttons=77');
    assert.deepEqual([run.wind, run.region, run.column, run.stop.boss, run.buttons], [3, 2, 5, 'falconer', 77]);
    assert.equal(run.regions.length, 3);
    assert.equal(run.trail.length, 18, 'six stops in each of three regions');
    assert.deepEqual(buildBattle(run).tale.keepsakes, ['rude_wind', 'ships_cook']);
  });

  test('takes no notice of what it does not know', () => {
    const run = preview('seed=x&wind=99&region=7&keepsakes=nonsense,rude_wind&cards=,toString&crew=tala');
    assert.deepEqual([run.seed, run.wind, run.region, run.step, run.crew.length], [1, 8, 2, 'battle', 5]);
    assert.deepEqual(run.choices.laid, []);
    assert.deepEqual(buildBattle(run).tale.keepsakes, ['rude_wind']);
  });
});

describe('every battle can be played', () => {
  const IN_BATTLE = Object.values(KEEPSAKES).filter(({ acts }) => acts === 'battle').map(({ id }) => id);
  const cards = Object.keys(LAID_CARDS);
  const played = { victory: 0, defeat: 0 };

  before(() => {
    for (let seed = 1; seed <= 36; seed++) {
      const step = ['battle', 'elite', 'boss'][seed % 3];
      const keepsakes = [IN_BATTLE[seed % IN_BATTLE.length], IN_BATTLE[(seed * 7) % IN_BATTLE.length], 'two_of_a_kind'];
      const laid = [cards[seed % cards.length], cards[(seed * 5) % cards.length]];
      const query = `seed=${seed}&wind=${seed % 9}&region=${Math.floor(seed / 3) % 3}&step=${step}&keepsakes=${keepsakes}&cards=${laid}`;
      try {
        const run = preview(query);
        const { outcome } = playVoyageBattle(openLedger(run), { duelOutcome: ['win', 'draw', 'lose'][Math.floor(seed / 9) % 3] });
        played[outcome] += 1;
      } catch (error) {
        throw new Error(`${query}: ${error.message}`, { cause: error });
      }
    }
  });

  test('three dozen stops with keepsakes and cards come to an end', () => {
    assert.equal(played.victory + played.defeat, 36);
    assert.ok(played.victory > 0, 'some are won');
  });
});
