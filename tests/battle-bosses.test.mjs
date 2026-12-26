// Boss phases, the help a boss calls and guards that hold their post.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { planEnemyTurn } from '../src/battle/ai.js';
import { finishWalk } from '../src/battle/encounter.js';
import {
  advanceClock,
  createEnemyUnit,
  createGrid,
  faceToward,
  forecastTurnOrder,
  getBattleResult,
  getHpAfter,
  isOnHold,
  resolveSkill,
  resolveValorOrder,
  startTurn,
  tileKey,
} from '../src/battle/rules.js';
import { ENEMY_ARCHETYPES, SKILLS } from '../src/data/roster.js';
import { createFighter, createRng, openField, sketchMap } from './helpers/battle.mjs';

const field = createGrid(openField(9, 9));
const noCrit = () => 0.999;

const strike = (attacker, target, units, grid = field) =>
  resolveSkill({
    grid, units, attacker, skill: SKILLS.basic_melee, gx: target.gx, gz: target.gz, rng: noCrit,
  }).events;

/** A hero next to a boss with the given phases. */
function bossFight(phases, { boss = {}, hero = {} } = {}) {
  const attacker = createFighter({ id: 'hero', team: 'player', gx: 4, gz: 5, ...hero });
  const target = createFighter({ id: 'boss', gx: 4, gz: 4, dir: { x: 0, z: 1 }, isBoss: true, phases, ...boss });
  return { hero: attacker, boss: target, units: [attacker, target] };
}

describe('boss phases', () => {
  const rage = { hpBelow: 0.5, name: 'Rage', line: 'Enough!', stats: { atk: 4, spd: 1 } };

  test('begin once the HP falls below their share, and only once', () => {
    const { hero, boss, units } = bossFight([rage], { boss: { hp: 72 } });
    assert.deepEqual(strike(hero, boss, units).map((e) => e.type), ['damage']);
    assert.equal(boss.hp, 50, 'exactly half is not below half');
    const events = strike(hero, boss, units);
    assert.deepEqual(events[1], { type: 'phase', unit: boss, phase: rage });
    assert.deepEqual([boss.stats.atk, boss.stats.spd, boss.phaseIndex], [24, 11, 1]);
    assert.equal(strike(hero, boss, units).length, 1);
    assert.equal(boss.stats.atk, 24);
  });

  test('the blow that starts one stops there, the next may finish the boss', () => {
    const { hero, boss, units } = bossFight([rage], { hero: { stats: { atk: 900 } } });
    assert.deepEqual([getHpAfter(boss, 30), getHpAfter(boss, 999)], [70, 49]);
    const [hit, phase] = strike(hero, boss, units);
    assert.deepEqual([hit.killed, hit.hp, boss.hp, boss.alive, phase.type], [false, 49, 49, true, 'phase']);
    assert.ok(hit.amount > 100, 'the full blow is still shown');
    assert.equal(getHpAfter(boss, 999), 0);
    assert.equal(strike(hero, boss, units)[0].killed, true);
  });

  test('every phase takes a blow of its own, however hard the blows are', () => {
    const phases = [[0.7, 'One'], [0.4, 'Two'], [0.05, 'Three']].map(([hpBelow, name]) => ({ hpBelow, name }));
    const { hero, boss, units } = bossFight(phases, { hero: { stats: { atk: 900 } } });
    const seen = [1, 2, 3].map(() => [strike(hero, boss, units).find((e) => e.type === 'phase').phase.name, boss.hp]);
    assert.deepEqual(seen, [['One', 69], ['Two', 39], ['Three', 4]]);
    assert.equal(strike(hero, boss, units)[0].killed, true);
  });

  test('can replace the skills without touching the shared data', () => {
    const phase = { hpBelow: 0.9, name: 'Storm', skills: ['frost_bind'] };
    const { hero, boss, units } = bossFight([phase], { boss: { skills: ['haribon_dive'] } });
    strike(hero, boss, units);
    assert.deepEqual(boss.skills, ['frost_bind']);
    boss.skills.push('gale_kampilan');
    assert.deepEqual(phase.skills, ['frost_bind']);
  });

  test('a burn can trigger one too', () => {
    const { boss, units } = bossFight([rage], { boss: { hp: 55, statuses: { burn: 1 } } });
    const events = startTurn(field, boss, units);
    assert.deepEqual(events.map((e) => e.type), ['damage', 'phase']);
  });

  test('a phase nobody can reach does not make the boss immortal', () => {
    const { hero, boss, units } = bossFight([{ hpBelow: 0, name: 'Never' }], { boss: { hp: 1 } });
    assert.equal(strike(hero, boss, units)[0].killed, true);
  });

  test('nothing hurts the boss on top of the blow that starts one', () => {
    const grid = createGrid({ ...sketchMap('1#', '1', '1'), kegs: [] });
    const { hero, boss, units } = bossFight([rage], {
      hero: { gx: 0, gz: 2, stats: { atk: 900 }, heroId: 'tala', bonds: { kaelen: 'A' } },
      boss: { gx: 0, gz: 1 },
    });
    const friend = createFighter({ id: 'friend', heroId: 'kaelen', team: 'player', gx: 0, gz: 2 });
    units.push(friend);
    friend.gx = 1; // beside the hero, off the map: enough for the assist
    const skill = { ...SKILLS.basic_melee, knockback: true };
    const { events } = resolveSkill({ grid, units, attacker: hero, skill, gx: 0, gz: 1, rng: noCrit });
    assert.deepEqual(events.filter((e) => e.unit === boss).map((e) => e.type), ['damage', 'phase'], 'no assist, no wall');
    assert.equal(boss.hp, 49);
  });

  test('archetypes hand their phases to the unit', () => {
    const { phases = [] } = ENEMY_ARCHETYPES.crimson_lancer;
    assert.deepEqual(createEnemyUnit({ archetype: 'crimson_lancer', gx: 0, gz: 0 }, 0).phases, phases);
  });
});

describe('a boss who enters a phase', () => {
  const phases = [{ hpBelow: 0.7, name: 'One' }, { hpBelow: 0.4, name: 'Two' }];

  test('acts next, before heroes whose turn was already due', () => {
    const { hero, boss, units } = bossFight(phases, { hero: { stats: { atk: 900 } } });
    const fast = createFighter({ id: 'fast', team: 'player', gx: 0, gz: 0, ct: 120, stats: { spd: 30 } });
    units.push(fast);
    boss.ct = 3;
    startTurn(field, hero, units);
    strike(hero, boss, units);
    const forecast = forecastTurnOrder(units, hero, 6).map((unit) => unit.id);
    assert.deepEqual(forecast.slice(0, 3), ['hero', 'boss', 'fast']);
    assert.deepEqual(['hero', ...[1, 2, 3, 4, 5].map(() => advanceClock(units).id)], forecast);
    assert.ok(!boss.actsNext);
  });

  test('waits for his turn when the phase says so', () => {
    const { hero, boss, units } = bossFight([{ ...phases[0], waits: true }], { hero: { stats: { atk: 900 } } });
    const fast = createFighter({ id: 'fast', team: 'player', gx: 0, gz: 0, ct: 120, stats: { spd: 30 } });
    units.push(fast);
    boss.ct = 3;
    startTurn(field, hero, units);
    strike(hero, boss, units);
    assert.equal(boss.phaseIndex, 1);
    assert.equal(advanceClock(units), fast);
  });

  test('gets his turn early and not on top: in the end he has had as many as ever', () => {
    const countTurns = (blows) => {
      const { hero, boss, units } = bossFight(phases.map(({ name, hpBelow }) => ({ name, hpBelow })), { hero: { stats: { atk: 900 } } });
      let turns = 0;
      for (let i = 0; i < 60; i++) {
        const unit = advanceClock(units);
        startTurn(field, unit, units);
        if (unit === boss) turns += 1;
        else if (blows-- > 0) strike(hero, boss, units);
      }
      return turns;
    };
    assert.equal(countTurns(2), countTurns(0));
  });

  test('is not helped by a blow that would have delayed him', () => {
    const { hero, boss, units } = bossFight(phases, { hero: { stats: { atk: 900 } } });
    startTurn(field, hero, units);
    strike(hero, boss, units);
    assert.equal(advanceClock(units), boss);
    const waiting = boss.ct;
    assert.ok(waiting < 0);
    resolveSkill({ grid: field, units, attacker: hero, skill: { ...SKILLS.basic_melee, power: 0.1, delayCt: 25 }, gx: boss.gx, gz: boss.gz, rng: noCrit });
    assert.equal(boss.ct, waiting);
  });

  test('goes before the extra turn a hero has bought, and the hero still gets it', () => {
    const { hero, boss, units } = bossFight(phases, { hero: { stats: { atk: 900 } } });
    startTurn(field, hero, units);
    strike(hero, boss, units);
    resolveValorOrder({ grid: field, units, activeUnit: hero, orderId: 'second_wind' });
    assert.deepEqual([advanceClock(units).id, advanceClock(units).id], ['boss', 'hero']);
  });

  test('on his own turn, by a burn or a counter-strike, gets no second one', () => {
    const burning = bossFight(phases, { boss: { hp: 75, statuses: { burn: 1 } } });
    assert.equal(startTurn(field, burning.boss, burning.units).at(-1).type, 'phase');
    assert.deepEqual([burning.boss.actsNext, burning.boss.ct], [false, 0]);

    const { hero, boss, units } = bossFight(phases, { boss: { hp: 71 }, hero: { reactionId: 'counter_strike' } });
    startTurn(field, boss, units);
    assert.ok(strike(boss, hero, units).some((e) => e.type === 'phase'));
    assert.deepEqual([boss.actsNext, boss.ct], [false, 0]);
  });

  test('and falls all the same leaves the turn to the others', () => {
    const { hero, boss, units } = bossFight([phases[0]], { hero: { stats: { atk: 900 } } });
    units.push(createFighter({ id: 'guard', gx: 0, gz: 0 }));
    startTurn(field, hero, units);
    strike(hero, boss, units);
    strike(hero, boss, units);
    assert.equal(boss.alive, false);
    assert.equal(advanceClock(units).id, 'hero');
  });

  test('never brings a battle to a stop: bosses, burns, counters, kegs and Valor orders by chance', () => {
    const summon = [{ archetype: 'crimson_lancer', gx: 0, gz: 0, level: 1 }];
    const wild = [0.8, 0.6, 0.35, 0.1].map((hpBelow, i) => ({ hpBelow, name: `Phase ${i}`, stats: { atk: 2, spd: 2 }, ...(i % 2 && { summon }) }));
    const outcomes = { victory: 0, defeat: 0 };
    let granted = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const rng = createRng(seed);
      const grid = createGrid({ ...sketchMap('1 1 1 1 1 1', '1 1 3 1 1 1', '1 1 1 1 1#', '1 1 1 1 1 1', '1 1 1 1 1 1'), kegs: [{ gx: 2, gz: 2 }, { gx: 4, gz: 3 }] });
      const hero = (id, gx) => createFighter({
        id, team: 'player', gx, gz: 4, reactionId: 'counter_strike', effects: { burnChance: 0.6 },
        stats: { maxHp: 300, atk: 30 + Math.floor(rng() * 70), spd: 9 + Math.floor(rng() * 14) }, hp: 300,
        skills: ['concussion_shot', 'crimson_flare'],
      });
      const bossOf = (id, gx) => createFighter({ id, gx, gz: 0, isBoss: true, phases: wild, skills: ['crimson_flare'], stats: { maxHp: 260, atk: 26 }, hp: 260 });
      const units = [hero('a', 1), hero('b', 3), bossOf('x', 1), bossOf('y', 3)];
      const due = new Set(); // bosses who have been promised the next turn
      const listen = (actor, events) => {
        for (const { type, unit } of events) if (type === 'phase' && unit !== actor && unit.alive) due.add(unit);
      };
      let turns = 0;
      while (!getBattleResult(units) && turns < 400) {
        const unit = advanceClock(units);
        const waiting = [...due].filter((boss) => boss.alive);
        if (waiting.length > 0) {
          assert.ok(waiting.includes(unit), `seed ${seed}: ${unit.id} went before a boss in a new phase`);
          granted += 1;
        }
        due.delete(unit);
        turns += 1;
        listen(unit, startTurn(grid, unit, units));
        const plan = unit.alive && planEnemyTurn({ grid, units, unit });
        if (!plan) continue;
        if (plan.path.length > 1) {
          const { scorch } = finishWalk(grid, units, unit, plan.path);
          listen(unit, scorch?.phaseEvents || []);
        }
        if (plan.skill && unit.alive) {
          faceToward(unit, plan.tx, plan.tz);
          listen(unit, resolveSkill({ grid, units, attacker: unit, skill: plan.skill, gx: plan.tx, gz: plan.tz, rng }).events);
        }
        if (unit.team === 'player' && unit.alive && rng() < 0.15) {
          const orderId = rng() < 0.5 ? 'sovereign_union' : 'second_wind';
          listen(unit, resolveValorOrder({ grid, units, activeUnit: unit, orderId }).events);
        }
      }
      assert.ok(turns < 400, `seed ${seed} comes to an end`);
      outcomes[getBattleResult(units)] += 1;
      for (const boss of units.filter((u) => u.id === 'x' || u.id === 'y')) {
        if (!boss.alive) assert.equal(boss.phaseIndex, wild.length, 'nobody falls before the last phase');
      }
    }
    assert.ok(outcomes.victory > 5 && outcomes.defeat > 5 && granted > 60, JSON.stringify({ outcomes, granted }));
  });
});

describe('summons', () => {
  const calling = (...summon) => [{ hpBelow: 0.99, name: 'Call', summon }];
  const lancer = (gx, gz, level = 2) => ({ archetype: 'crimson_lancer', gx, gz, level });
  const summoned = (events) => events.filter((e) => e.type === 'summon').map((e) => e.unit);

  test('join the battle on their tiles, right after the phase event', () => {
    const { hero, boss, units } = bossFight(calling(lancer(0, 0), lancer(8, 0, 3)));
    const events = strike(hero, boss, units);
    assert.deepEqual(events.map((e) => e.type), ['damage', 'phase', 'summon', 'summon']);
    const [first, second] = summoned(events);
    assert.deepEqual([first.gx, first.gz, first.level, second.gx, second.level], [0, 0, 2, 8, 3]);
    assert.deepEqual(units.slice(2), [first, second]);
    assert.deepEqual([first.team, first.ct, first.hp], ['enemy', 0, first.stats.maxHp]);
    assert.equal(new Set(units.map((u) => u.id)).size, 4);
  });

  test('take the nearest free tile when theirs is taken or not walkable', () => {
    const grid = createGrid(sketchMap('1 1 1 1 ~', '1 1 1 1 ~', '1 1 1 1 ~'));
    const { hero, boss, units } = bossFight(calling(lancer(4, 1), lancer(1, 1), lancer(99, 99)), {
      boss: { gx: 1, gz: 1 },
      hero: { gx: 1, gz: 2 },
    });
    const places = summoned(strike(hero, boss, units, grid)).map((u) => tileKey(u.gx, u.gz));
    assert.deepEqual(places, ['3,1', '1,0', '3,2']);
  });

  test('stay away when not a single tile is free', () => {
    const grid = createGrid(sketchMap('1 1 ~'));
    const { hero, boss, units } = bossFight(calling(lancer(2, 0)), {
      boss: { gx: 0, gz: 0 },
      hero: { gx: 1, gz: 0 },
    });
    assert.deepEqual(strike(hero, boss, units, grid).map((e) => e.type), ['damage', 'phase']);
    assert.equal(units.length, 2);
  });

  test('come with the veteran levels of the contract', () => {
    const { hero, boss, units } = bossFight(calling(lancer(0, 0, 2)), { boss: { extraLevels: 3 } });
    assert.equal(summoned(strike(hero, boss, units))[0].level, 5);
  });
});

describe('guards on hold', () => {
  const guard = (fields) => createFighter({ id: 'guard', gx: 4, gz: 4, hold: 3, ...fields });
  const hero = (gx, gz, fields) => createFighter({ id: 'hero', team: 'player', gx, gz, ...fields });

  test('keep their post until a foe is within that many steps', () => {
    const unit = guard();
    assert.equal(isOnHold(field, [unit, hero(4, 0)], unit), true);
    assert.equal(isOnHold(field, [unit, hero(4, 1)], unit), false);
    assert.equal(isOnHold(field, [unit, hero(4, 1, { alive: false })], unit), true);
    assert.equal(isOnHold(field, [unit, hero(4, 1, { team: 'enemy' })], unit), true);
  });

  test('count steps around water, not across it', () => {
    const grid = createGrid(sketchMap('1 ~ 1', '1 ~ 1', '1 1 1'));
    const unit = guard({ gx: 0, gz: 0 });
    assert.equal(isOnHold(grid, [unit, hero(2, 0)], unit), true);
    assert.equal(isOnHold(grid, [unit, hero(1, 2)], unit), false);
  });

  test('once alarmed they stay alarmed', () => {
    const unit = guard();
    const visitor = hero(4, 2);
    startTurn(field, unit, [unit, visitor]);
    visitor.gz = 0;
    assert.deepEqual([unit.hold, isOnHold(field, [unit, visitor], unit)], [0, false]);
  });

  test('any damage alarms them', () => {
    const unit = guard({ dir: { x: 0, z: 1 } });
    const sniper = hero(4, 8);
    resolveSkill({
      grid: field, units: [unit, sniper], attacker: sniper, skill: SKILLS.basic_bow, gx: 4, gz: 4, rng: noCrit,
    });
    assert.equal(unit.hold, 0);
  });

  test('a spawn point sets it, other units have none', () => {
    const spawn = { archetype: 'crimson_lancer', gx: 1, gz: 1 };
    assert.equal(createEnemyUnit({ ...spawn, hold: 4 }, 0).hold, 4);
    const free = createEnemyUnit(spawn, 0);
    assert.deepEqual([free.hold, isOnHold(field, [free], free)], [0, false]);
  });
});
