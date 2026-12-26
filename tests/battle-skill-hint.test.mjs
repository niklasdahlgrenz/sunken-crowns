// The quiet word about a forgotten skill: when it comes, what it says, and that it holds what it says.

import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { computeReachable, createGrid, resolveSkill, startTurn, tileKey } from '../src/battle/rules.js';
import { createHintMemory, findSkillHint, isHintDue, noteDeed } from '../src/battle/skillHint.js';
import { SKILLS } from '../src/data/roster.js';
import { createFighter, openField } from './helpers/battle.mjs';

const { basic_melee: BASIC, sky_jump: SKY_JUMP } = SKILLS;
let grid, hero, foe, units, memory;

beforeEach(() => {
  grid = createGrid(openField(8, 8));
  hero = createFighter({ id: 'hero', team: 'player', gx: 4, gz: 6, mp: 30, skills: ['sky_jump'], stats: { mov: 3 } });
  foe = createFighter({ id: 'foe', gx: 4, gz: 2, hp: 300, stats: { maxHp: 300 } });
  units = [hero, foe];
  memory = createHintMemory();
  startTurn(grid, hero, units);
});

const note = (skill, target = foe) => noteDeed(memory, { grid, units, hero, skill, target });
const isDueAfter = (...deeds) => {
  for (const deed of deeds) note(...[deed].flat());
  return isHintDue(memory, hero);
};
const find = () => findSkillHint({ grid, units, hero });

describe('a hint is due', () => {
  test('after two basic hits in a row by a hero who had the MP for much more', () => {
    assert.equal(isDueAfter(BASIC), false);
    assert.equal(isDueAfter(BASIC), true);
  });

  test('not when a skill came in between', () => {
    assert.equal(isDueAfter(BASIC, SKY_JUMP, BASIC), false);
  });

  test('not when there was no MP, no better skill, or a basic hit was enough', () => {
    hero.mp = SKY_JUMP.mpCost - 1;
    assert.equal(isDueAfter(BASIC, BASIC), false);
    Object.assign(hero, { mp: 30, skills: ['basic_ranged'] });
    assert.equal(isDueAfter(BASIC, BASIC), false);
    Object.assign(hero, { skills: ['sky_jump'] });
    foe.hp = 5;
    assert.equal(isDueAfter(BASIC, BASIC), false);
  });

  test('not for blows at a keg', () => {
    assert.equal(isDueAfter([BASIC, null], [BASIC, null]), false);
  });

  test('once per hero and battle', () => {
    assert.equal(isDueAfter(BASIC, BASIC), true);
    memory.told.add(hero.id);
    assert.equal(isDueAfter(BASIC, BASIC), false);
    assert.equal(isHintDue(createHintMemory(), hero), false, 'a new battle starts from nothing');
  });
});

describe('the hint', () => {
  test('names a blow that the hero can really deal in this turn', () => {
    const { skill, target, amount } = find();
    assert.deepEqual([skill.id, target], ['sky_jump', foe]);
    const start = { gx: hero.gx, gz: hero.gz };
    const dealt = [[start], ...computeReachable(grid, units, hero).values()].map((path) => {
      const [unit, victim] = [hero, foe].map((u) => ({ ...u, stats: { ...u.stats }, statuses: { ...u.statuses } }));
      Object.assign(unit, path.at(-1), { moved: path.length > 1, tilesMovedThisTurn: path.length - 1 });
      const { events } = resolveSkill({ grid, units: [unit, victim], attacker: unit, skill, gx: foe.gx, gz: foe.gz, rng: () => 0.99 });
      return events?.find(({ type }) => type === 'damage')?.amount ?? 0;
    });
    assert.equal(amount, Math.max(...dealt));
    assert.equal(tileKey(hero.gx, hero.gz), '4,6', 'and nobody has been moved for it');
  });

  test('after the walk it only speaks of what can be reached from there', () => {
    hero.moved = true;
    assert.equal(find(), null);
    hero.gz = 3;
    assert.equal(find().target, foe);
  });

  test('is silent without MP, without a foe in reach, and when the basic attack fells him as well', () => {
    hero.mp = 0;
    assert.equal(find(), null);
    hero.mp = 30;
    foe.gz = 0;
    hero.stats.mov = 1;
    assert.equal(find(), null);
    Object.assign(foe, { gz: 5, hp: 3 });
    assert.equal(find(), null);
  });
});
