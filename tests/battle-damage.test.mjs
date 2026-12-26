// The numbers of every hit and heal. They are the owner's balance: a change here is a change to the game.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  computeCombatOutcome,
  createEnemyUnit,
  createGrid,
  getValorGainFromEvents,
  resolveSkill,
  scaleEnemyStats,
} from '../src/battle/rules.js';
import { ENEMY_ARCHETYPES, HERO_DEFS, SKILLS } from '../src/data/roster.js';
import { AETHER_RUNES } from '../src/data/runes.js';
import { createFighter, createHero, openField, sketchMap } from './helpers/battle.mjs';

const field = createGrid(openField(9, 9));
const FACING = { attacker: { x: 0, z: 1 }, side: { x: 1, z: 0 }, away: { x: 0, z: -1 } };

/** Attacker one tile in front of a target that looks back at it, unless the fields say otherwise. */
function duel({ attacker = {}, target = {}, others = [] } = {}) {
  const a = createFighter({ team: 'player', gx: 4, gz: 5, ...attacker });
  const t = createFighter({ gx: 4, gz: 4, dir: FACING.attacker, ...target });
  return { units: [a, t, ...others], a, t };
}

function outcomeOf(skillId, situation, options) {
  const { units, a, t } = duel(situation);
  const { amount, critChance, tags } = computeCombatOutcome(field, units, a, SKILLS[skillId], t, options);
  return [amount, critChance, tags];
}

describe('attack skills', () => {
  const cases = [
    ['basic_melee', 22, 5, []],
    ['basic_staff', 18, 5, []],
    ['sky_jump', 37, 5, []],
    ['trigger_draw', 32, 25, []],
    ['crimson_flare', 33, 5, ['INFLICTS BURN']],
    ['frost_bind', 28, 5, ['DELAY TURN']],
    ['concussion_shot', 24, 5, ['KNOCKBACK']],
  ];
  for (const [skillId, amount, crit, tags] of cases) {
    test(`${skillId} deals ${amount} to an even opponent`, () => {
      assert.deepEqual(outcomeOf(skillId), [amount, crit, tags]);
    });
  }

  test('area skills deal 76% to the tiles around the centre', () => {
    assert.deepEqual(outcomeOf('crimson_flare', {}, { isSplash: true }), [25, 5, ['INFLICTS BURN']]);
  });

  test('a hopeless attack still scratches', () => {
    const situation = { attacker: { stats: { atk: 1 } }, target: { stats: { def: 99 } } };
    assert.deepEqual(outcomeOf('basic_melee', situation), [6, 5, []]);
  });
});

describe('facing', () => {
  test('flank and backstab strengthen physical attacks', () => {
    assert.deepEqual(outcomeOf('basic_melee', { target: { dir: FACING.side } }), [26, 6, ['✦ FLANK +15%']]);
    assert.deepEqual(outcomeOf('basic_melee', { target: { dir: FACING.away } }), [29, 15, ['✦ BACKSTAB +30%']]);
  });

  test('spells and area skills ignore it', () => {
    assert.deepEqual(outcomeOf('basic_staff', { target: { dir: FACING.away } }), [18, 5, []]);
    assert.deepEqual(outcomeOf('crimson_flare', { target: { dir: FACING.away } }), [33, 5, ['INFLICTS BURN']]);
  });
});

describe('terrain', () => {
  const hill = createGrid(sketchMap('1 1 1', '1 1 1', '2 2 2', '3 3 3', '1s 1b 1*'));

  function strike([ax, az], [tx, tz], skillId = 'basic_melee') {
    const attacker = createFighter({ team: 'player', gx: ax, gz: az });
    const target = createFighter({ gx: tx, gz: tz, dir: { x: Math.sign(ax - tx), z: Math.sign(az - tz) } });
    const { amount, tags } = computeCombatOutcome(hill, [attacker, target], attacker, SKILLS[skillId], target);
    return [amount, tags];
  }

  test('high ground adds 20%, low ground takes 15%', () => {
    assert.deepEqual(strike([1, 2], [1, 1]), [27, ['▲ HIGH GROUND +20%']]);
    assert.deepEqual(strike([1, 1], [1, 2]), [19, ['▼ LOW GROUND -15%']]);
  });

  test('some skills ignore low ground, spells ignore height altogether', () => {
    assert.deepEqual(strike([1, 1], [1, 2], 'gale_kampilan'), [34, []]);
    assert.deepEqual(strike([1, 1], [1, 2], 'basic_staff'), [18, []]);
    assert.deepEqual(strike([1, 2], [1, 1], 'basic_staff'), [18, []]);
  });

  test('stone and shrines take 10% off, bridges 5%', () => {
    assert.equal(strike([1, 3], [0, 4])[0], 24);
    assert.equal(strike([1, 3], [1, 4])[0], 26);
    assert.equal(strike([1, 3], [2, 4])[0], 24);
  });
});

describe('statuses', () => {
  test('a mark adds 25%, Aegis takes 25% off, both multiply', () => {
    assert.deepEqual(outcomeOf('basic_melee', { target: { statuses: { marked: 2 } } }), [28, 5, ['MARKED +25%']]);
    assert.deepEqual(outcomeOf('basic_melee', { target: { statuses: { aegis: 1 } } }), [17, 5, ['AEGIS -25%']]);
    assert.deepEqual(
      outcomeOf('basic_melee', { target: { dir: FACING.away, statuses: { marked: 1, aegis: 2 } } }),
      [27, 15, ['✦ BACKSTAB +30%', 'MARKED +25%', 'AEGIS -25%']]
    );
  });
});

describe('passives', () => {
  const { tala, astrid, lucian, elowen, corvus } = HERO_DEFS;

  test('Highland Gale: +15% and +10 crit from higher ground or from elevation 3', () => {
    const steps = createGrid(sketchMap('1 2 3 3'));
    const strike = (from, to) => {
      const attacker = createFighter({ team: 'player', gx: from, passive: tala.passive });
      const target = createFighter({ gx: to, dir: { x: from - to, z: 0 } });
      const { amount, critChance, tags } = computeCombatOutcome(
        steps, [attacker, target], attacker, SKILLS.basic_melee, target
      );
      return [amount, critChance, tags];
    };
    assert.deepEqual(strike(1, 0), [31, 10, ['▲ HIGH GROUND +20%', '✦ HIGHLAND GALE +15%']]);
    assert.deepEqual(strike(2, 3), [26, 10, ['✦ HIGHLAND GALE +15%']]);
    assert.deepEqual(strike(0, 1), [19, 5, ['▼ LOW GROUND -15%']]);
  });

  test('Skyward Momentum: +20% after three tiles, nothing after two', () => {
    const after = (tilesMovedThisTurn) =>
      outcomeOf('basic_melee', { attacker: { passive: lucian.passive, tilesMovedThisTurn } });
    assert.deepEqual(after(3), [27, 5, ['✦ MOMENTUM +20%']]);
    assert.deepEqual(after(2), [22, 5, []]);
  });

  test('Forbidden Resonance: +25% on spells against marked or burning foes', () => {
    const cast = (statuses, skillId = 'frost_bind') =>
      outcomeOf(skillId, { attacker: { passive: corvus.passive }, target: { statuses } });
    assert.deepEqual(cast({ marked: 1 }), [43, 5, ['✦ RESONANCE +25%', 'MARKED +25%', 'DELAY TURN']]);
    assert.deepEqual(cast({ burn: 1 }), [35, 5, ['✦ RESONANCE +25%', 'DELAY TURN']]);
    assert.deepEqual(cast({}), [28, 5, ['DELAY TURN']]);
    assert.deepEqual(cast({ burn: 1 }, 'basic_melee'), [22, 5, []]);
  });

  test('Bulwark of the Rose: neighbours of its bearer take 15% less, the bearer does not', () => {
    const paladin = createFighter({ gx: 5, gz: 4, passive: astrid.passive });
    assert.deepEqual(outcomeOf('basic_melee', { others: [paladin] }), [19, 5, ['🛡 ROSE BULWARK -15%']]);
    assert.deepEqual(outcomeOf('basic_melee', { target: { passive: astrid.passive } }), [22, 5, []]);
    const fallen = { ...paladin, alive: false };
    const diagonal = { ...paladin, gz: 5 };
    const foe = { ...paladin, team: 'player' };
    for (const other of [fallen, diagonal, foe]) {
      assert.deepEqual(outcomeOf('basic_melee', { others: [other] }), [22, 5, []]);
    }
  });

  test('Lantern’s Grace: heals announce the 6 MP they restore', () => {
    const { units, a, t } = duel({ attacker: { passive: elowen.passive }, target: { team: 'player' } });
    assert.deepEqual(computeCombatOutcome(field, units, a, SKILLS.sanctuary_cure, t), {
      isHeal: true, amount: 41, critChance: 0, tags: ['CLEANSE', '✦ LANTERN +6 MP'],
    });
    assert.deepEqual(computeCombatOutcome(field, units, { ...a, passive: null }, SKILLS.rose_aegis, t), {
      isHeal: true, amount: 24, critChance: 0, tags: ['AEGIS -25% DMG'],
    });
  });
});

describe('runes', () => {
  test('Ember Rune: +10% against chilled foes and nobody else', () => {
    const bearer = { effects: AETHER_RUNES.ember_rune.weaponEffect };
    const strike = (attacker, statuses) => outcomeOf('basic_melee', { attacker, target: { statuses } });
    assert.deepEqual(strike(bearer, { chill: 1 }), [25, 5, ['🔥 EMBER RUNE +10%']]);
    assert.deepEqual(strike(bearer, {}), [22, 5, []]);
    assert.deepEqual(strike({}, { chill: 1 }), [22, 5, []]);
  });

  test('Sovereign Rune: its bearer earns 10% more Valor', () => {
    const earn = (effects) => {
      const { units, a, t } = duel({ attacker: { effects }, target: { hp: 5 } });
      const { events } = resolveSkill({ grid: field, units, attacker: a, skill: SKILLS.basic_melee, gx: t.gx, gz: t.gz, rng: () => 0 });
      return getValorGainFromEvents(a, events);
    };
    assert.equal(earn({}), 20); // a knock-out by a critical hit
    assert.equal(earn(AETHER_RUNES.sovereign_rune.weaponEffect), 22);
  });
});

describe('levels', () => {
  test('each enemy level adds 11 HP, 3 MP, 2 ATK, 2 MAG, 1 DEF, 1 RES and 1 SPD every 3 levels', () => {
    const { stats } = ENEMY_ARCHETYPES.crimson_lancer;
    assert.deepEqual(createEnemyUnit({ archetype: 'crimson_lancer', gx: 0, gz: 0, level: 4 }, 0).stats, {
      ...stats,
      maxHp: stats.maxHp + 33,
      maxMp: stats.maxMp + 9,
      atk: stats.atk + 6,
      mag: stats.mag + 6,
      def: stats.def + 3,
      res: stats.res + 3,
      spd: stats.spd + 1,
    });
  });

  test('a veteran contract adds its levels on top', () => {
    const spawn = { archetype: 'imperial_mage', gx: 0, gz: 0, level: 2 };
    const veteran = createEnemyUnit(spawn, 0, 3);
    assert.equal(veteran.level, 5);
    assert.deepEqual(veteran.stats, createEnemyUnit({ ...spawn, level: 5 }, 0).stats);
  });

  test('odd levels never break the numbers', () => {
    const { stats } = ENEMY_ARCHETYPES.imperial_archer;
    for (const level of [undefined, null, NaN, -3, 0, 1]) assert.deepEqual(scaleEnemyStats(stats, level), stats);
    for (const level of [undefined, 0, 1, 99, 5000]) {
      const enemy = createEnemyUnit({ archetype: 'imperial_archer', gx: 4, gz: 4, level }, 0);
      const hero = createHero({ id: 'corvus', gx: 4, gz: 5, level: 12 });
      for (const [attacker, target] of [[enemy, hero], [hero, enemy]]) {
        const skill = SKILLS[attacker.basicSkill];
        const { amount, critChance } = computeCombatOutcome(field, [enemy, hero], attacker, skill, target);
        assert.ok(Number.isInteger(amount) && amount >= 4, `level ${level}: ${amount} damage`);
        assert.ok(critChance >= 5 && critChance <= 95);
      }
    }
  });
});
