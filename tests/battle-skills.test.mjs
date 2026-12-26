// What using a skill does: the events in their order, EXP, statuses, knockback, drain and healing.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { computeCombatOutcome, createGrid, resolveSkill, scaleActionExp } from '../src/battle/rules.js';
import { HERO_DEFS, SKILLS } from '../src/data/roster.js';
import { createFighter, openField, sketchMap } from './helpers/battle.mjs';

const field = createGrid(openField(9, 9));
const noCrit = () => 0.999;
const alwaysCrit = () => 0;

function use(skill, attacker, units, [gx, gz], { grid = field, rng = noCrit } = {}) {
  return resolveSkill({ grid, units, attacker, skill: SKILLS[skill] || skill, gx, gz, rng });
}
/** Events in short: 'type unit detail'. */
const brief = (events) =>
  events.map((e) => [e.type, e.unit.id, e.status ?? e.amount ?? e.tag ?? ''].join(' ').trim());

describe('attacks', () => {
  test('cost MP, end the action and deal what the forecast promised', () => {
    const attacker = createFighter({ id: 'a', team: 'player', gx: 4, gz: 5, mp: 20 });
    const target = createFighter({ id: 't', gx: 4, gz: 4, dir: { x: 1, z: 0 } });
    const { amount, tags } = computeCombatOutcome(field, [attacker, target], attacker, SKILLS.sky_jump, target);
    const { events, exp } = use('sky_jump', attacker, [attacker, target], [4, 4]);
    assert.deepEqual(events, [
      {
        type: 'damage', unit: target, amount, hp: 100 - amount, crit: false, tags, killed: false, stopped: false,
        source: 'skill',
      },
    ]);
    assert.deepEqual([attacker.mp, attacker.acted, exp], [20 - SKILLS.sky_jump.mpCost, true, 15]);
  });

  test('basic attacks restore 4 MP on hit, capped at max MP', () => {
    const attacker = createFighter({ id: 'a', team: 'player', gx: 4, gz: 5, mp: 10 });
    const target = createFighter({ id: 't', gx: 4, gz: 4 });
    const { events } = use('basic_melee', attacker, [attacker, target], [4, 4]);
    assert.equal(attacker.mp, 14);
    assert.deepEqual(events.at(-1), { type: 'mp', unit: attacker, amount: 4, source: 'basic' });
  });

  test('critical hits deal 140%', () => {
    const attacker = createFighter({ team: 'player', gx: 4, gz: 5 });
    const target = createFighter({ gx: 4, gz: 4, dir: { x: 0, z: 1 } });
    const [event] = use('basic_melee', attacker, [attacker, target], [4, 4], { rng: alwaysCrit }).events;
    assert.deepEqual([event.crit, event.amount], [true, 31]);
  });

  test('statuses follow the hit that caused them, and the fallen get none', () => {
    const mage = createFighter({ id: 'mage', team: 'player', gx: 4, gz: 8 });
    const strong = createFighter({ id: 'strong', gx: 4, gz: 5 });
    const weak = createFighter({ id: 'weak', gx: 4, gz: 4, hp: 5 });
    const { events, exp } = use('crimson_flare', mage, [mage, strong, weak], [4, 5]);
    assert.deepEqual(brief(events), ['damage strong 33', 'status strong burn', 'damage weak 25']);
    assert.deepEqual([strong.statuses.burn, weak.statuses.burn, weak.alive, exp], [2, 0, false, 15 + 32]);
  });

  test('a mark is spent by the next hit, which may leave a new one', () => {
    const lancer = createFighter({ team: 'player', gx: 4, gz: 6 });
    const target = createFighter({ gx: 4, gz: 4, stats: { maxHp: 900 }, statuses: { marked: 1 } });
    use('basic_melee', { ...lancer, gz: 5 }, [lancer, target], [4, 4]);
    assert.equal(target.statuses.marked, 0);
    use('haribon_dive', lancer, [lancer, target], [4, 4]);
    assert.equal(target.statuses.marked, 2);
  });

  test('delay takes CT away but never below zero', () => {
    const mage = createFighter({ team: 'player', gx: 4, gz: 6 });
    const { delayCt } = SKILLS.frost_bind;
    for (const [ct, left] of [[90, 90 - delayCt], [10, 0]]) {
      const target = createFighter({ gx: 4, gz: 4, ct });
      use('frost_bind', mage, [mage, target], [4, 4]);
      assert.equal(target.ct, left);
    }
  });

  test('Corsair Gambit pays 8 MP and 20 CT for every critical hit', () => {
    const { passive } = HERO_DEFS.kaelen;
    const corsair = createFighter({ id: 'c', team: 'player', gx: 4, gz: 8, mp: 20, ct: 10, passive });
    const foes = [createFighter({ id: 'x', gx: 4, gz: 5 }), createFighter({ id: 'y', gx: 4, gz: 4 })];
    const { events } = use('crimson_flare', corsair, [corsair, ...foes], [4, 5], { rng: alwaysCrit });
    assert.deepEqual(events.map((e) => e.type), ['damage', 'status', 'passive', 'damage', 'status', 'passive']);
    assert.deepEqual([corsair.mp, corsair.ct], [20 - SKILLS.crimson_flare.mpCost + 16, 50]);
  });

  test('one action never earns more than 50 EXP, and level difference scales combat EXP', () => {
    const mage = createFighter({ team: 'player', gx: 4, gz: 8 });
    const crowd = [[4, 5], [4, 4], [3, 5], [5, 5]].map(([gx, gz]) => createFighter({ gx, gz, hp: 1 }));
    const { exp } = use('crimson_flare', mage, [mage, ...crowd], [4, 5]);
    assert.ok(crowd.every((unit) => !unit.alive));
    assert.equal(exp, 50);
    assert.ok(scaleActionExp(32, 2, 5) > 32, 'higher-level foe grants bonus EXP');
    assert.ok(scaleActionExp(32, 6, 2) < 32, 'lower-level foe grants reduced EXP');
    assert.equal(scaleActionExp(32, 10, 1), 6, 'EXP decay floors at 20%');
    assert.equal(scaleActionExp(32, 1, 10), 48, 'EXP bonus caps at 150%');
  });

  test('everyone in an area takes what the forecast showed, even when a bulwark falls first', () => {
    const mage = createFighter({ id: 'mage', team: 'player', gx: 4, gz: 8 });
    const guard = createFighter({ id: 'guard', gx: 4, gz: 5, hp: 3, passive: HERO_DEFS.astrid.passive });
    const ward = createFighter({ id: 'ward', gx: 4, gz: 4 });
    const units = [mage, guard, ward];
    const skill = SKILLS.crimson_flare;
    const { amount } = computeCombatOutcome(field, units, mage, skill, ward, { isSplash: true });
    const { events } = use('crimson_flare', mage, units, [4, 5]);
    assert.equal(events.find((e) => e.unit === ward).amount, amount);
  });
});

describe('knockback', () => {
  const push = (rows, positions, aim) => {
    const grid = createGrid(sketchMap(...rows));
    const [attacker, ...targets] = positions.map(([gx, gz], i) =>
      createFighter({ id: `${i}`, team: i ? 'enemy' : 'player', gx, gz })
    );
    const { events } = use('concussion_shot', attacker, [attacker, ...targets], aim, { grid });
    return { targets, moves: events.filter((e) => e.type === 'knockback') };
  };

  test('pushes a survivor one tile straight away', () => {
    const { targets, moves } = push(['1 1 1 1 1'], [[0, 0], [2, 0]], [2, 0]);
    assert.deepEqual(moves, [
      { type: 'knockback', unit: targets[0], from: { gx: 2, gz: 0 }, to: { gx: 3, gz: 0 } },
    ]);
    assert.deepEqual([targets[0].gx, targets[0].gz], [3, 0]);
  });

  test('stops at the edge of the map, at water, blocked tiles, other units and high ledges', () => {
    const cases = [
      [['1 1 1'], [[0, 0], [2, 0]]],
      [['1 1 1 ~'], [[0, 0], [2, 0]]],
      [['1 1 1 .'], [[0, 0], [2, 0]]],
      [['1 1 1 1#'], [[0, 0], [2, 0]]],
      [['1 1 1 3'], [[0, 0], [2, 0]]],
      [['1 1 1 1'], [[0, 0], [2, 0], [3, 0]]],
    ];
    for (const [rows, positions] of cases) {
      const { targets, moves } = push(rows, positions, [2, 0]);
      assert.deepEqual([moves.length, targets[0].gx], [0, 2], rows[0]);
    }
  });

  test('drops off cliffs and climbs one step', () => {
    for (const row of ['3 3 3 1', '1 1 1 2']) assert.equal(push([row], [[0, 0], [2, 0]], [2, 0]).moves.length, 1);
  });

  test('moves the farthest foe first, so a whole row can be pushed', () => {
    const grid = createGrid(sketchMap('1 1 1 1 1 1'));
    const bowler = createFighter({ id: 'b', team: 'player', gx: 0 });
    const row = [1, 2].map((gx) => createFighter({ id: `${gx}`, gx }));
    const skill = { ...SKILLS.dragon_sweep, knockback: 1 };
    const { events } = use(skill, bowler, [bowler, ...row], [1, 0], { grid });
    assert.deepEqual(brief(events).slice(2), ['knockback 2', 'knockback 1']);
    assert.deepEqual(row.map((unit) => unit.gx), [2, 3]);
  });

  test('never hits a unit twice when it lands on another affected tile', () => {
    const mage = createFighter({ id: 'm', team: 'player', gx: 4, gz: 6 });
    const target = createFighter({ id: 't', gx: 4, gz: 4 });
    const { events } = use({ ...SKILLS.crimson_flare, knockback: 1 }, mage, [mage, target], [4, 4]);
    assert.deepEqual(events.map((e) => e.type), ['damage', 'status', 'knockback']);
  });
});

describe('drain', () => {
  const bite = { ...SKILLS.basic_melee, drain: 0.5 };
  const feed = (attackerHp, targetHp) => {
    const attacker = createFighter({ id: 'a', gx: 4, gz: 5, hp: attackerHp });
    const target = createFighter({ team: 'player', gx: 4, gz: 4, hp: targetHp, dir: { x: 0, z: 1 } });
    const { events } = use(bite, attacker, [attacker, target], [4, 4]);
    return { attacker, events };
  };

  test('heals the attacker by its share of the damage, after the hits', () => {
    const { attacker, events } = feed(50, 100);
    assert.deepEqual(events[1], { type: 'heal', unit: attacker, amount: 11, hp: 61, source: 'drain' });
  });

  test('only counts HP the target really had, and stays silent at full health', () => {
    assert.equal(feed(50, 6).events[1].amount, 3);
    assert.equal(feed(100, 100).events.length, 1);
    assert.equal(feed(97, 100).events[1].amount, 3);
  });

  test('is announced in the forecast', () => {
    const attacker = createFighter({ gx: 4, gz: 5 });
    const target = createFighter({ team: 'player', gx: 4, gz: 4, dir: { x: 0, z: 1 } });
    const { tags } = computeCombatOutcome(field, [attacker, target], attacker, bite, target);
    assert.deepEqual(tags, ['DRAINS LIFE']);
  });
});

test('chill is inflicted for two turns and announced in the forecast', () => {
  const mage = createFighter({ id: 'm', team: 'player', gx: 4, gz: 6 });
  const target = createFighter({ id: 't', gx: 4, gz: 4 });
  const skill = { ...SKILLS.basic_staff, maxRange: 3, inflict: 'chill' };
  const { tags } = computeCombatOutcome(field, [mage, target], mage, skill, target);
  assert.deepEqual(tags, ['INFLICTS CHILL']);
  const { events } = use(skill, mage, [mage, target], [4, 4]);
  assert.deepEqual(events[1], { type: 'status', unit: target, status: 'chill', turns: 2 });
  assert.equal(target.statuses.chill, 2);
});

describe('support', () => {
  const healer = (fields) => createFighter({ id: 'h', team: 'player', gx: 4, gz: 6, ...fields });
  const friend = (fields) => createFighter({ id: 'f', team: 'player', gx: 4, gz: 4, ...fields });

  test('a heal restores no more than what is missing', () => {
    const [a, b] = [healer(), friend({ hp: 95 })];
    const { events, exp } = use('sanctuary_cure', a, [a, b], [4, 4]);
    assert.deepEqual(events, [{ type: 'heal', unit: b, amount: 5, hp: 100, source: 'skill' }]);
    assert.equal(exp, 16);
  });

  test('helping nobody earns nothing and shows nothing', () => {
    const [a, b] = [healer(), friend()];
    assert.deepEqual(use('sanctuary_cure', a, [a, b], [4, 4]), { events: [], exp: 0 });
    b.statuses.aegis = 2;
    assert.deepEqual(use('rose_aegis', a, [a, b], [4, 4]), { events: [], exp: 0 });
  });

  test('cleansing counts as help and removes every ailment, not the Aegis', () => {
    const [a, b] = [healer(), friend({ statuses: { marked: 1, burn: 2, chill: 1, aegis: 1 } })];
    const { events, exp } = use('sanctuary_cure', a, [a, b], [4, 4]);
    assert.deepEqual(events, [{ type: 'heal', unit: b, amount: 0, hp: 100, source: 'skill', cleansed: true }]);
    assert.deepEqual(b.statuses, { marked: 0, burn: 0, chill: 0, aegis: 1, taunt: 0 });
    assert.equal(exp, 16);
  });

  test('a ward on a healthy ally is a buff, on a wounded one it comes with the heal', () => {
    const [a, b] = [healer(), friend()];
    assert.deepEqual(use('rose_aegis', a, [a, b], [4, 4]), {
      events: [{ type: 'buff', unit: b, status: 'aegis' }],
      exp: 16,
    });
    const wounded = friend({ hp: 40 });
    const [event] = use('rose_aegis', a, [a, wounded], [4, 4]).events;
    assert.deepEqual([event.type, event.buff, wounded.statuses.aegis], ['heal', 'aegis', 2]);
  });

  test('Lantern’s Grace restores up to 4 MP, which alone earns no EXP', () => {
    const { passive } = HERO_DEFS.elowen;
    const [a, b] = [healer({ passive }), friend({ mp: 38 })];
    const { events, exp } = use('sanctuary_cure', a, [a, b], [4, 4]);
    assert.deepEqual([events[0].amount, events[0].mp, b.mp, exp], [0, 2, 40, 0]);
    assert.ok(!('mp' in use('sanctuary_cure', a, [a, friend({ hp: 50 })], [4, 4]).events[0]));
  });

  test('area heals reach wounded neighbours at full strength and skip the healthy', () => {
    const wounded = friend({ id: 'x', hp: 50 });
    const dying = friend({ id: 'z', gx: 3, hp: 1 });
    const units = [healer(), wounded, friend({ id: 'y', gx: 5 }), dying];
    assert.deepEqual(brief(use('sanctuary_cure', units[0], units, [4, 4]).events), ['heal x 41', 'heal z 41']);
  });

  test('an attack can heal wounded neighbours and ward its user before it lands', () => {
    const hero = healer({ id: 'hero' });
    const foe = createFighter({ id: 'foe', gx: 4, gz: 5, dir: { x: 0, z: 1 } });
    const units = [hero, foe, friend({ id: 'ally', gx: 5, gz: 6, hp: 40 }), friend({ id: 'fit', gx: 3, gz: 6 })];
    const { events } = use({ ...SKILLS.oath_cleave, selfBuff: 'aegis' }, hero, units, [4, 5]);
    assert.deepEqual(brief(events), ['heal ally 14', 'buff hero aegis', 'damage foe 31']);
    assert.equal(events[0].source, 'splash');
  });
});

describe('misuse is harmless', () => {
  test('the fallen neither act nor get hit', () => {
    const fallen = createFighter({ team: 'player', gx: 4, gz: 5, alive: false, hp: 0 });
    const foe = createFighter({ gx: 4, gz: 4 });
    const units = [fallen, foe];
    const before = JSON.stringify(units);
    assert.deepEqual(use('basic_melee', fallen, units, [4, 4]), { events: [], exp: 0 });
    assert.equal(JSON.stringify(units), before);
    assert.deepEqual(use('basic_melee', foe, units, [4, 5]).events, []);
    assert.equal(fallen.hp, 0);
  });

  test('any skill can be aimed at any tile, on the map or off it', () => {
    const grid = createGrid(sketchMap('1 ~ 1', '. 1 1#', '1 1 1'));
    for (const skill of Object.values(SKILLS)) {
      for (let gz = -2; gz < 5; gz++) {
        for (let gx = -2; gx < 5; gx++) {
          const units = [
            createFighter({ team: 'player', gx: 1, gz: 1, mp: 0 }),
            createFighter({ gx: 1, gz: 2 }),
            createFighter({ team: 'player', gx: 0, gz: 2, hp: 5 }),
          ];
          const { events, exp } = use(skill, units[0], units, [gx, gz], { grid });
          assert.ok(Number.isFinite(exp) && events.every((e) => Number.isFinite(e.hp ?? 0)));
          assert.ok(units[0].mp >= 0 && units[0].mp <= (skill.mpCost === 0 ? 4 : 0));
          assert.equal(new Set(units.map((u) => `${u.gx},${u.gz}`)).size, 3);
          const hits = events.filter((e) => e.type === 'damage' && e.source === 'skill').map((e) => e.unit);
          assert.equal(new Set(hits).size, hits.length, 'nobody is hit twice');
        }
      }
    }
  });
});
