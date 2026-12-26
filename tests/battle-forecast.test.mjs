// What the forecast beside the pointer promises, held against what the blow then does.

import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';

import { advanceClock, computeCombatOutcome, createGrid, createTale, openBattle, resolveSkill, startTurn } from '../src/battle/rules.js';
import { SKILLS } from '../src/data/roster.js';
import { DIFFICULTY_MODES } from '../src/state.js';
import { createFighter, openField } from './helpers/battle.mjs';
import { installStorage } from './helpers/browserless.mjs';

let GameUI;

before(async () => {
  installStorage();
  globalThis.window ??= { addEventListener() {} };
  globalThis.document ??= { addEventListener() {} };
  ({ GameUI } = await import('../src/ui.js'));
});

/**
 * A hero beside a boss with 100 HP whose next phase starts below 50, and the text of a basic attack on him. With a `trick` he is
 * one of The Endless Sky.
 */
function aimAtBoss({ atk, crit = 0, hp = 100, trick = null, waits = false }) {
  const world = createGrid(openField(4, 4));
  const hero = createFighter({ id: 'hero', team: 'player', gx: 1, gz: 2, stats: { atk, crit } });
  const boss = createFighter({ id: 'boss', name: 'Boss', gx: 1, gz: 1, hp, isBoss: true, phases: [{ hpBelow: 0.5, name: 'Rage', trick, waits }] });
  const units = [hero, boss];
  if (trick) {
    world.tale = createTale({ keepsakes: [] });
    openBattle({ grid: world, units, random: () => 0.5, valor: 0 });
  }
  startTurn(world, hero, units);
  const ui = Object.create(GameUI.prototype);
  ui.getPortraitUrl = () => '';
  ui.game = {
    world, units,
    computeCombatOutcome: (attacker, skill, target, options) => computeCombatOutcome(world, units, attacker, skill, target, options),
  };
  const aim = { gx: boss.gx, gz: boss.gz };
  const text = ui.formatForecast(hero, SKILLS.basic_melee, aim).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const strike = (luck) => resolveSkill({ grid: world, units, attacker: hero, skill: SKILLS.basic_melee, ...aim, rng: () => luck });
  return { text, strike, boss, units };
}

test('the hint names the skill, its damage and the foe', () => {
  const hint = { skill: SKILLS.sky_jump, target: createFighter({ name: 'Crimson Lancer' }), amount: 141 };
  const text = GameUI.prototype.formatSkillHint(hint).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  assert.equal(text, `Tip You have the MP for ${SKILLS.sky_jump.name}: it could do 141 damage to Crimson Lancer.`);
});

test('a lost battle tells of Story mode, except to those who play in it', () => {
  const tell = (mode) => GameUI.prototype.formatEasierMode.call({ game: { campaign: { getDifficulty: () => mode } } });
  const { story, tactical, veteran } = DIFFICULTY_MODES;
  for (const mode of [tactical, veteran]) assert.match(tell(mode), /Pick <b>Story<\/b> under Difficulty in the settings/);
  assert.equal(tell(story), '');
});

describe('the forecast of a blow at a boss', () => {
  test('says where the blow stops and who acts next, and that is what happens', () => {
    const { text, strike, boss, units } = aimAtBoss({ atk: 400 });
    assert.match(text, /100 → 49 HP/);
    assert.match(text, /Blow stops at next phase · acts next/);
    assert.doesNotMatch(text, /KO/);
    strike(0.99);
    assert.equal(boss.hp, 49);
    assert.equal(advanceClock(units), boss);
  });

  test('warns when only a critical hit would start the phase', () => {
    const { text, strike, boss } = aimAtBoss({ atk: 24, crit: 30, hp: 80 });
    assert.match(text, /Crit: next phase · acts next/);
    strike(0);
    assert.equal(boss.phaseIndex, 1);
  });

  test('says nothing about phases when the blow does not reach one', () => {
    assert.doesNotMatch(aimAtBoss({ atk: 20, crit: 5 }).text, /phase/);
  });

  test('promises the fall of the boss only after his last phase', () => {
    const { text, strike, boss } = aimAtBoss({ atk: 400, hp: 100 });
    assert.doesNotMatch(text, /KO/);
    strike(0.99);
    const { killed, stopped } = strike(0.99).events[0];
    assert.deepEqual([killed, stopped, boss.alive], [true, false, false]);
  });

  test('names the trick of a boss of The Endless Sky, and leaves open who acts next when cards decide it', () => {
    const { text, strike, boss } = aimAtBoss({ atk: 400, trick: 'take_back' });
    assert.match(text, /♛ Blow stops here ♛ She takes it back: \+20 · acts next/);
    strike(0.99);
    assert.equal(boss.hp, 69);
    const cards = aimAtBoss({ atk: 400, trick: 'duel' }).text;
    assert.match(cards, /♛ Blow stops here ♛ She sits down to play/);
    assert.doesNotMatch(cards, /acts next/);
  });

  test('does not say that a boss acts next who waits for his turn', () => {
    const { text, strike, boss } = aimAtBoss({ atk: 400, trick: 'take_back', waits: true });
    assert.match(text, /♛ She takes it back: \+20/);
    const byCrit = aimAtBoss({ atk: 24, crit: 30, hp: 80, waits: true }).text;
    assert.match(byCrit, /Crit: next phase/);
    for (const told of [text, byCrit]) assert.doesNotMatch(told, /acts next/);
    strike(0.99);
    assert.equal(boss.actsNext, false);
  });
});
