// What the forecast says is what happens, whatever the company carries: random fighters attack each other with random keepsakes,
// twists, weather and ground, and the blow has to be the one computeCombatOutcome() announced.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  CRIT_MULT,
  computeCombatOutcome,
  createEnemyUnit,
  createGrid,
  createTale,
  dressFoes,
  getEffectiveSkill,
  getHpAfter,
  getSkillTargets,
  getUsableSkills,
  isInRange,
  openBattle,
  resolveSkill,
  tileKey,
} from '../src/battle/rules.js';
import { BATTLE_WEATHERS } from '../src/data/battleWeather.js';
import { KEEPSAKES } from '../src/data/voyage/keepsakes.js';
import { QUIRKS, TWISTS } from '../src/data/voyage/twists.js';
import { createHero, createRng, sketchMap } from './helpers/battle.mjs';

const ATTACKS = 500;
const HERO_IDS = ['tala', 'kaelen', 'astrid', 'elowen', 'corvus', 'lucian', 'vaan'];
const FOE_IDS = ['crimson_lancer', 'sky_poacher', 'imperial_mage', 'dock_reaver', 'storm_halberdier', 'tempest_harpy', 'sky_alchemist'];
const HILLS = ['1 1 2 1 1 3', '1 2 2 1 1 1', '1 1 1 1 2 2', '3 1 1 2 1 1', '1 1 2 1 1 1', '2 1 1 1 3 1'];
const CARRIED = Object.values(KEEPSAKES).filter(({ acts }) => acts === 'battle').map(({ id }) => id);

/** Seven fighters on random tiles in a random state, and one of them about to attack. Null if nobody is in reach. */
function rollScene(rng, { hasTale = true } = {}) {
  const roll = (list) => list[Math.floor(rng() * list.length)];
  const tiles = [];
  for (let gz = 0; gz < 6; gz++) for (let gx = 0; gx < 6; gx++) tiles.push({ gx, gz });
  const takeTile = () => tiles.splice(Math.floor(rng() * tiles.length), 1)[0];

  const twist = roll([null, ...Object.keys(TWISTS)]);
  const spawns = Array.from({ length: 4 }, () => ({ archetype: roll(FOE_IDS), level: 6, ...takeTile() }));
  const elite = rng() < 0.4 ? { name: 'Old Marrow', quirks: [roll(Object.keys(QUIRKS))] } : null;
  const crew = [...HERO_IDS].sort(() => rng() - 0.5).slice(0, 4).map((id) => createHero({ id, level: 6, ...takeTile() }));
  const foes = (hasTale ? dressFoes(spawns, { twist, elite }) : spawns).map((spawn, i) => createEnemyUnit(spawn, i));
  const units = [...crew, ...foes];

  const grid = createGrid({ ...sketchMap(...HILLS), weather: roll(Object.keys(BATTLE_WEATHERS)) });
  const keepsakes = [...new Set(Array.from({ length: 8 }, () => roll(CARRIED)))];
  if (hasTale) {
    grid.tale = createTale({ keepsakes, twist, buttons: Math.floor(rng() * 160) });
    openBattle({ grid, units, random: rng, valor: 0 });
    grid.tale.round = 1 + Math.floor(rng() * 5);
  }
  for (const { gx, gz } of [...units, ...tiles.slice(0, 6)]) {
    if (rng() < 0.3) grid.surfaces.set(tileKey(gx, gz), { kind: roll(['burning', 'wet']), turns: 3 });
  }
  for (const unit of units) {
    unit.hp = Math.max(1, Math.round(unit.stats.maxHp * (0.1 + rng() * 0.9)));
    unit.dir = roll([{ x: 0, z: 1 }, { x: 0, z: -1 }, { x: 1, z: 0 }, { x: -1, z: 0 }]);
    unit.bonds = { [roll(HERO_IDS)]: roll(['A', 'B', 'C']) };
    for (const status of ['marked', 'aegis', 'burn', 'chill']) unit.statuses[status] = rng() < 0.2 ? 2 : 0;
  }
  if (rng() < 0.3) Object.assign(crew[3], { alive: false, hp: 0 });

  const attacker = roll(units.filter(({ alive }) => alive));
  const skills = getUsableSkills(attacker, grid).filter(({ target }) => target === 'enemy');
  const aims = skills.flatMap((skill) =>
    units
      .filter(({ alive, team, gx, gz }) => alive && team !== attacker.team && isInRange(attacker, skill, gx, gz, grid))
      .map((target) => ({ skill, target }))
  );
  if (aims.length === 0) return null;
  return { grid, units, attacker, ...roll(aims), keepsakes, twist };
}

/** What the forecast says about everybody the skill reaches. */
function readForecast({ grid, units, attacker, skill, target }) {
  return getSkillTargets(units, attacker, skill, target.gx, target.gz).map(({ unit, isSplash }) => {
    const { amount, critChance } = computeCombatOutcome(grid, units, attacker, skill, unit, { isSplash });
    return { id: unit.id, amount, critChance, hp: getHpAfter(unit, amount) };
  });
}

/** Plays `count` attacks; `rng` rolls the crits. Calls `check` with the scene, its forecast and the blows that fell. */
function playAttacks({ seed, count, rng, hasTale }, check) {
  const dice = createRng(seed);
  for (let played = 0; played < count; ) {
    const scene = rollScene(dice, { hasTale });
    if (!scene) continue;
    played += 1;
    const forecast = readForecast(scene);
    assert.deepEqual(readForecast(scene), forecast, 'asking changes nothing');
    const { grid, units, attacker, skill, target } = scene;
    const { events } = resolveSkill({ grid, units, attacker, skill, gx: target.gx, gz: target.gz, rng });
    const blows = events
      .filter(({ type, source }) => type === 'damage' && source === 'skill')
      .map(({ unit, amount, hp, crit }) => ({ id: unit.id, amount, hp, crit }));
    check(scene, forecast, blows);
  }
}

const describeScene = ({ attacker, skill, keepsakes, twist }) => `${attacker.id}, ${skill.id}, ${twist}, ${keepsakes}`;

describe('the forecast tells the truth', () => {
  test(`${ATTACKS} attacks with random keepsakes`, () => {
    const seen = { byHeroes: 0, twists: new Set(), keepsakes: new Set() };
    playAttacks({ seed: 2024, count: ATTACKS, rng: () => 0.999 }, (scene, forecast, blows) => {
      assert.deepEqual(
        blows.map(({ id, amount, hp }) => ({ id, amount, hp })),
        forecast.map(({ id, amount, hp }) => ({ id, amount, hp })),
        describeScene(scene)
      );
      if (scene.attacker.heroId) seen.byHeroes += 1;
      seen.twists.add(scene.twist);
      scene.keepsakes.forEach((id) => seen.keepsakes.add(id));
    });
    // The dice have to reach everything, or the test would prove little.
    assert.ok(seen.byHeroes > ATTACKS / 4, `${seen.byHeroes} attacks by heroes`);
    assert.equal(seen.twists.size, Object.keys(TWISTS).length + 1);
    assert.equal(seen.keepsakes.size, CARRIED.length);
  });

  test('a critical strike is the forecast times the usual factor, and never comes where the forecast rules it out', () => {
    playAttacks({ seed: 7, count: 100, rng: () => 0 }, (scene, forecast, blows) => {
      for (const [i, { amount, critChance }] of forecast.entries()) {
        const isCrit = critChance > 0;
        assert.equal(blows[i].crit, isCrit, describeScene(scene));
        assert.equal(blows[i].amount, isCrit ? Math.round(amount * CRIT_MULT) : amount, describeScene(scene));
      }
    });
  });

  test('the keepsakes do change the forecast', () => {
    let changed = 0;
    const dice = createRng(99);
    for (let played = 0; played < 200; ) {
      const scene = rollScene(dice);
      if (!scene) continue;
      played += 1;
      const amounts = readForecast(scene).map(({ amount }) => amount);
      const plain = getEffectiveSkill(scene.attacker, scene.skill.id, null);
      const { tale } = scene.grid;
      scene.grid.tale = undefined;
      const without = readForecast({ ...scene, skill: plain }).map(({ amount }) => amount);
      scene.grid.tale = tale;
      if (amounts.join() !== without.join()) changed += 1;
    }
    assert.ok(changed > 40, `${changed} of 200`);
  });

  test('and it holds without a tale as well', () => {
    playAttacks({ seed: 5, count: 150, rng: () => 0.999, hasTale: false }, (scene, forecast, blows) => {
      assert.deepEqual(blows.map(({ amount, hp }) => [amount, hp]), forecast.map(({ amount, hp }) => [amount, hp]), describeScene(scene));
    });
  });
});
