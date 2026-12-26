// The Endless Sky inside a battle: every keepsake, twist, goal, quirk and boss trick, once with its effect and once without it.
// Fighters have round numbers (see createFighter): a plain strike from the front deals 22, a pushed fighter weighs 100 HP.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { planEnemyTurn } from '../src/battle/ai.js';
import {
  advanceClock,
  applyStepSurface,
  applyWaitBonus,
  chooseWeather,
  collectChestAt,
  computeCombatOutcome,
  computeReachable,
  createEnemyUnit,
  createGrid,
  createTale,
  describeGoal,
  dressFoes,
  dressMap,
  explorePaths,
  faceToward,
  getBattleResult,
  getDistance,
  getEffectiveSkill,
  getHpAfter,
  getMoveRange,
  getUsableSkills,
  getValorOrder,
  leaveTrail,
  mergeAuras,
  openBattle,
  resolveConsumable,
  resolveSkill,
  resolveValorOrder,
  settlePhaseDuel,
  startTurn,
  tickSurfaces,
  tileKey,
  turnRound,
} from '../src/battle/rules.js';
import { BATTLE_MAPS } from '../src/data/battleMaps.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { HERO_DEFS, SKILLS } from '../src/data/roster.js';
import { CAPTAIN_AURAS } from '../src/data/skillTrees.js';
import { FIELD_TILES } from '../src/data/voyage/battlefields.js';
import { BOSSES } from '../src/data/voyage/bosses.js';
import { KEEPSAKES } from '../src/data/voyage/keepsakes.js';
import { LAID_CARDS } from '../src/data/voyage/laidCards.js';
import { ELITE_NAMES, GOALS, QUIRKS, TWISTS, getEliteName } from '../src/data/voyage/twists.js';
import { createFighter, createHero, createRng, openField, sketchMap } from './helpers/battle.mjs';

const NO_CRIT = () => 0.99;
const ALWAYS_CRIT = () => 0;

// ---------------------------------------------------------------------------
// A small stage
// ---------------------------------------------------------------------------
/** A hero with the numbers of a plain fighter, looking north. */
const hero = (id, gx, gz, more = {}) =>
  createFighter({ team: 'player', heroId: id, name: HERO_DEFS[id].name, gx, gz, dir: { x: 0, z: -1 }, ...more, id });
const foe = (gx, gz, more = {}) => createFighter({ gx, gz, ...more });

/** A battle that has just begun, with whatever the tale brings. */
function stage(units, { map = openField(9, 9), understudy = null, valor = 0, ...plan } = {}) {
  const grid = createGrid(map);
  grid.tale = createTale({ keepsakes: [], ...plan });
  grid.tale.understudy = understudy;
  const opening = openBattle({ grid, units, random: createRng(1), valor });
  return { grid, units, opening };
}

/** The unit uses a skill as it has it in this tale. Without a skill it strikes. */
function use({ grid, units }, attacker, target, { skill = attacker.basicSkill, rng = NO_CRIT } = {}) {
  const { gx, gz } = target;
  return resolveSkill({ grid, units, attacker, skill: getEffectiveSkill(attacker, skill, grid), gx, gz, rng }).events;
}

const forecast = ({ grid, units }, attacker, target, skill = attacker.basicSkill) =>
  computeCombatOutcome(grid, units, attacker, getEffectiveSkill(attacker, skill, grid), target);

const ofType = (events, type) => events.filter((event) => event.type === type);
const bySource = (events, source) => events.filter((event) => event.source === source);
const hasTag = (outcome, words) => outcome.tags.some((tag) => tag.includes(words));
const setFire = (grid, gx, gz, turns = 3) => grid.surfaces.set(tileKey(gx, gz), { kind: 'burning', turns });

/** Plays the same scene with the keepsakes and without them. */
function compare(keepsakes, play) {
  return { with: play([keepsakes].flat()), without: play([]) };
}

// ---------------------------------------------------------------------------
describe('keepsakes: pushing', () => {
  test('The Rude Wind lets basic strikes push, and only those of the company', () => {
    const seen = compare('rude_wind', (keepsakes) => {
      const [tala, lancer] = [hero('tala', 4, 5), foe(4, 4)];
      const battle = stage([tala, lancer], { keepsakes });
      use(battle, tala, lancer);
      return { lancer: lancer.gz, foePushes: !!getEffectiveSkill(lancer, 'basic_melee', battle.grid).knockback };
    });
    assert.deepEqual(seen, { with: { lancer: 3, foePushes: false }, without: { lancer: 4, foePushes: false } });
  });

  test('The Row of Dominoes passes a push on, each one once', () => {
    const seen = compare('row_of_dominoes', (keepsakes) => {
      const [tala, a, b, c] = [hero('tala', 4, 6), foe(4, 5), foe(4, 4), foe(4, 3)];
      const events = use(stage([tala, a, b, c], { keepsakes }), tala, a, { skill: 'radiant_sunder' });
      return { rows: [a.gz, b.gz, c.gz], crushes: bySource(events, 'crush').length };
    });
    assert.deepEqual(seen, { with: { rows: [5, 4, 2], crushes: 4 }, without: { rows: [5, 4, 3], crushes: 2 } });
  });

  test('A Cliff in Your Pocket hurts on flat ground, and only foes', () => {
    const seen = compare('pocket_cliff', (keepsakes) => {
      const [tala, lancer] = [hero('tala', 4, 5), foe(4, 4)];
      const battle = stage([tala, lancer], { keepsakes });
      const mine = bySource(use(battle, tala, lancer, { skill: 'radiant_sunder' }), 'fall').map(({ amount }) => amount);
      Object.assign(tala, { gz: 4 });
      const theirs = bySource(use(battle, lancer, tala, { skill: 'radiant_sunder' }), 'fall');
      return { mine, theirs: theirs.length };
    });
    assert.deepEqual(seen, { with: { mine: [12], theirs: 0 }, without: { mine: [], theirs: 0 } });
  });

  test('The Dancing Shoes bring the next turn closer for every foe pushed, up to three', () => {
    const seen = compare('dancing_shoes', (keepsakes) => {
      const tala = hero('tala', 4, 5);
      const foes = [foe(4, 4), foe(4, 6), foe(3, 5), foe(5, 5)];
      use(stage([tala, ...foes], { keepsakes }), tala, tala, { skill: 'quake_slam' });
      return tala.ct;
    });
    // Quake Slam is aimed at a neighbor; aimed at the hero's own tile it takes all four around it.
    assert.deepEqual(seen, { with: 45, without: 0 });
  });

  test('The Dancing Shoes never hand out a turn', () => {
    const [tala, lancer] = [hero('tala', 4, 5, { ct: 90 }), foe(4, 4)];
    use(stage([tala, lancer], { keepsakes: ['dancing_shoes', 'rude_wind'] }), tala, lancer);
    assert.equal(tala.ct, 95);
  });

  test('The Buttered Deck lets the pushed slide until something stops them', () => {
    const slide = (keepsakes, map) => {
      const [tala, lancer] = [hero('tala', 4, 7), foe(4, 6)];
      const events = use(stage([tala, lancer], { keepsakes, map }), tala, lancer, { skill: 'radiant_sunder' });
      return { gz: lancer.gz, events };
    };
    assert.equal(slide([]).gz, 5);
    const open = slide(['buttered_deck']);
    assert.equal(open.gz, 1, 'five tiles at most');
    assert.deepEqual(ofType(open.events, 'knockback').map(({ from, to }) => [from.gz, to.gz]), [[6, 1]], 'one event for the whole way');
    const wall = slide(['buttered_deck'], sketchMap(...['1 '.repeat(9), '1 '.repeat(9), '1 1 1 1 1# 1 1 1 1', ...Array(6).fill('1 '.repeat(9))]));
    assert.equal(wall.gz, 3);
    assert.equal(bySource(wall.events, 'crush').length, 1);
  });

  test('a slide scorches on every burning tile and ends with a fall', () => {
    const [tala, lancer] = [hero('tala', 4, 8), foe(4, 7, { stats: { maxHp: 200 } })];
    const battle = stage([tala, lancer], { keepsakes: ['buttered_deck'] });
    setFire(battle.grid, 4, 6);
    setFire(battle.grid, 4, 4);
    const events = use(battle, tala, lancer, { skill: 'radiant_sunder' });
    assert.equal(bySource(events, 'surface').length, 2);
    assert.equal(lancer.gz, 2);
  });
});

// ---------------------------------------------------------------------------
describe('keepsakes: fire', () => {
  test('The Friendly Flame warms heroes on fire, in a blast and while they burn', () => {
    const seen = compare('friendly_flame', (keepsakes) => {
      const [tala, astrid, lancer] = [hero('tala', 1, 1, { hp: 50 }), hero('astrid', 6, 6, { hp: 50 }), foe(6, 4)];
      const map = { ...openField(9, 9), kegs: [{ gx: 6, gz: 5 }] };
      const { grid, units } = stage([tala, astrid, lancer], { keepsakes, map });
      setFire(grid, 1, 1);
      applyStepSurface(grid, tala, units);
      const stepped = tala.hp;
      tala.statuses.burn = 2;
      startTurn(grid, tala, units);
      const { events } = resolveSkill({ grid, units, attacker: lancer, skill: SKILLS.basic_bow, gx: 6, gz: 5, rng: NO_CRIT });
      return { stepped, started: tala.hp, blast: astrid.hp, burns: astrid.statuses.burn, foe: lancer.hp, events: events.length > 0 };
    });
    assert.deepEqual(seen.with, { stepped: 64, started: 88, blast: 76, burns: 0, foe: 74, events: true });
    assert.deepEqual(seen.without, { stepped: 42, started: 24, blast: 24, burns: 2, foe: 74, events: true });
  });

  test('fire that warms says nothing to somebody who is well', () => {
    const tala = hero('tala', 1, 1);
    const { grid, units } = stage([tala, foe(5, 5)], { keepsakes: ['friendly_flame'] });
    setFire(grid, 1, 1);
    assert.equal(applyStepSurface(grid, tala, units), null);
    assert.deepEqual(startTurn(grid, tala, units), []);
  });

  test('The Ship’s Cook puts two kegs beside the second and the third foe', () => {
    const foes = [{ gx: 1, gz: 1 }, { gx: 4, gz: 1 }, { gx: 7, gz: 1 }, { gx: 4, gz: 3 }];
    const seen = compare('ships_cook', (keepsakes) =>
      dressMap(openField(9, 9), { foes, heroTiles: [{ gx: 4, gz: 8 }], keepsakes, random: createRng(3) }).kegs
    );
    assert.equal(seen.without.length, 0);
    assert.equal(seen.with.length, 2);
    for (const [i, keg] of seen.with.entries()) {
      assert.equal(Math.abs(keg.gx - foes[i + 1].gx) + Math.abs(keg.gz - foes[i + 1].gz), 1);
    }
  });

  test('The Long Candle keeps fire burning, in rain as well', () => {
    const seen = compare('long_candle', (keepsakes) => {
      const { grid, units } = stage([hero('tala', 1, 1), foe(7, 7)], { keepsakes, map: { ...openField(9, 9), weather: 'rain' } });
      setFire(grid, 4, 4, 1);
      grid.surfaces.set(tileKey(5, 4), { kind: 'wet', turns: 1 });
      for (let i = 0; i < 5; i++) tickSurfaces(grid, units);
      return [...grid.surfaces.values()].map(({ kind }) => kind);
    });
    assert.deepEqual(seen, { with: ['burning'], without: [] });
  });

  test('The Painter’s Boots leave a trail after three tiles, but not under friends', () => {
    const walk = (keepsakes, length) => {
      const [tala, astrid] = [hero('tala', 1, 1), hero('astrid', 2, 1)];
      const { grid, units } = stage([tala, astrid, foe(7, 7)], { keepsakes });
      tala.walkedPath = Array.from({ length: length + 1 }, (_, i) => ({ gx: 1 + i, gz: 1 }));
      tala.gx = 1 + length;
      const hasChanged = leaveTrail({ grid, units, unit: tala });
      assert.equal(tala.walkedPath, null);
      return { hasChanged, tiles: [...grid.surfaces.keys()] };
    };
    assert.deepEqual(walk(['painters_boots'], 3), { hasChanged: true, tiles: ['1,1', '3,1'] });
    assert.deepEqual(walk(['painters_boots', 'friendly_flame'], 3).tiles, ['1,1', '2,1', '3,1']);
    assert.deepEqual(walk(['painters_boots'], 2), { hasChanged: false, tiles: [] });
    assert.deepEqual(walk([], 3), { hasChanged: false, tiles: [] });
  });
});

// ---------------------------------------------------------------------------
describe('keepsakes: time', () => {
  test('The Stolen Minute lets the fastest foe oversleep, a boss less', () => {
    const seen = compare('stolen_minute', (keepsakes) => {
      const foes = [foe(1, 1), foe(3, 1, { stats: { spd: 14 } }), foe(5, 1, { stats: { spd: 18 }, isBoss: true })];
      stage([hero('tala', 4, 7), ...foes], { keepsakes });
      return foes.map(({ ct }) => ct);
    });
    assert.deepEqual(seen, { with: [0, -100, -40], without: [0, 0, 0] });
  });

  test('After You hands the turn to the nearest friend, if one does nothing', () => {
    const seen = compare('after_you', (keepsakes) => {
      const [tala, astrid, lucian] = [hero('tala', 1, 1), hero('astrid', 1, 3), hero('lucian', 6, 6)];
      const { grid, units } = stage([tala, astrid, lucian, foe(7, 7)], { keepsakes });
      const { events } = applyWaitBonus(tala, { grid, units });
      tala.acted = true;
      applyWaitBonus(tala, { grid, units });
      return { ct: [astrid.ct, lucian.ct], events: events.length };
    });
    assert.deepEqual(seen, { with: { ct: [30, 0], events: 1 }, without: { ct: [0, 0], events: 0 } });
  });

  test('The Broken Hourglass takes 10 CT with a basic strike and gives them to the hero', () => {
    const seen = compare('broken_hourglass', (keepsakes) => {
      const [tala, lancer] = [hero('tala', 4, 5), foe(4, 4)];
      const battle = stage([tala, lancer], { keepsakes });
      lancer.ct = 6;
      use(battle, tala, lancer);
      const basic = tala.ct;
      lancer.ct = 50;
      use(battle, tala, lancer, { skill: 'frost_bind' });
      return { basic, art: tala.ct, foe: lancer.ct };
    });
    // Only what was really there can be stolen: 6 first, then the 35 of Ashen Frost.
    assert.deepEqual(seen, { with: { basic: 6, art: 41, foe: 15 }, without: { basic: 0, art: 0, foe: 15 } });
  });

  test('Twelve O’Clock strikes when the twelfth turn begins', () => {
    const seen = compare('twelve_oclock', (keepsakes) => {
      const [tala, astrid, lancer] = [hero('tala', 1, 1), hero('astrid', 3, 1), foe(7, 7)];
      const { grid, units } = stage([tala, astrid, lancer], { keepsakes });
      const history = [];
      for (let turn = 1; turn <= 13; turn++) {
        startTurn(grid, lancer, units);
        history.push(astrid.ct);
        astrid.ct = 0;
      }
      return { history: history.slice(10), turns: grid.tale.turns, heroTurns: grid.tale.heroTurns };
    });
    assert.deepEqual(seen.with, { history: [0, 100, 0], turns: 13, heroTurns: 0 });
    assert.deepEqual(seen.without, { history: [0, 0, 0], turns: 13, heroTurns: 0 });
  });

  test('The Empty Throne makes Sovereign Union cheaper and takes the healing away', () => {
    const seen = compare('empty_throne', (keepsakes) => {
      const [tala, lancer] = [hero('tala', 4, 5, { hp: 20 }), foe(4, 4)];
      const { grid, units } = stage([tala, lancer], { keepsakes });
      const { cost } = resolveValorOrder({ grid, units, activeUnit: tala, orderId: 'sovereign_union' });
      return { cost, shown: getValorOrder('sovereign_union', grid).cost, rally: getValorOrder('formation_rally', grid).cost, hp: tala.hp, foe: lancer.hp };
    });
    assert.deepEqual(seen.with, { cost: 60, shown: 60, rally: 60, hp: 20, foe: 71 });
    assert.deepEqual(seen.without, { cost: 100, shown: 100, rally: 60, hp: 55, foe: 71 });
  });
});

// ---------------------------------------------------------------------------
describe('keepsakes: when somebody falls', () => {
  test('The Empty Chair makes the others stronger and faster while a hero is down', () => {
    const seen = compare('empty_chair', (keepsakes) => {
      const [tala, astrid, lancer] = [hero('tala', 4, 5), hero('astrid', 1, 1), foe(4, 4)];
      const battle = stage([tala, astrid, lancer], { keepsakes });
      const read = () => [forecast(battle, tala, lancer).amount, getMoveRange(tala, battle.grid), getMoveRange(lancer, battle.grid)];
      const before = read();
      Object.assign(astrid, { hp: 0, alive: false });
      return [before, read()];
    });
    assert.deepEqual(seen, { with: [[22, 3, 3], [29, 4, 3]], without: [[22, 3, 3], [22, 3, 3]] });
  });

  test('A Hat on a Stick takes the first deadly blow, and the forecast knows', () => {
    const seen = compare('hat_on_a_stick', (keepsakes) => {
      const [tala, lancer] = [hero('tala', 4, 5, { hp: 10 }), foe(4, 4)];
      const battle = stage([tala, hero('astrid', 0, 0), lancer], { keepsakes });
      const promised = getHpAfter(tala, forecast(battle, lancer, tala).amount);
      const [first] = use(battle, lancer, tala);
      assert.equal(first.hp, promised);
      const after = { hp: tala.hp, isHat: hasTag(first, 'ONLY THE HAT') };
      if (tala.alive) use(battle, lancer, tala);
      return { ...after, alive: tala.alive };
    });
    assert.deepEqual(seen, { with: { hp: 1, isHat: true, alive: false }, without: { hp: 0, isHat: false, alive: false } });
  });

  test('there is one hat, and the captain wears it', () => {
    const party = [hero('tala', 4, 5, { hp: 10 }), hero('astrid', 0, 0, { hp: 10 })];
    const [, astrid] = party;
    const archer = foe(0, 1);
    const battle = stage([...party, archer], { keepsakes: ['hat_on_a_stick'] });
    assert.deepEqual(party.map(({ lastStand }) => lastStand), [true, false]);
    use(battle, archer, astrid);
    assert.equal(astrid.alive, false);
  });

  test('a scratch leaves the hat where it is', () => {
    const [tala, lancer] = [hero('tala', 4, 5), foe(4, 4)];
    use(stage([tala, lancer], { keepsakes: ['hat_on_a_stick'] }), lancer, tala);
    assert.equal(tala.lastStand, true);
    assert.equal(tala.hp, 78);
  });

  test('The Dramatic Exit goes off like a keg, and only foes mind', () => {
    const seen = compare('dramatic_exit', (keepsakes) => {
      const [tala, astrid, lancer, other] = [hero('tala', 4, 5, { hp: 5 }), hero('astrid', 5, 5), foe(4, 4), foe(3, 6)];
      const battle = stage([tala, astrid, lancer, other], { keepsakes });
      const events = use(battle, lancer, tala);
      return { hp: [astrid.hp, lancer.hp, other.hp], fires: battle.grid.surfaces.size, bangs: ofType(events, 'keg').length };
    });
    assert.deepEqual(seen.with, { hp: [100, 74, 74], fires: 8, bangs: 1 }); // no fire under Astrid's feet
    assert.deepEqual(seen.without, { hp: [100, 100, 100], fires: 0, bangs: 0 });
  });

  test('a hero who falls into a fire on the way exits dramatically as well', () => {
    const [tala, lancer] = [hero('tala', 4, 5, { hp: 5 }), foe(4, 4)];
    const { grid, units } = stage([tala, hero('astrid', 0, 0), lancer], { keepsakes: ['dramatic_exit'] });
    setFire(grid, 4, 5);
    const event = applyStepSurface(grid, tala, units);
    assert.equal(event.killed, true);
    assert.equal(event.phaseEvents.filter(({ source }) => source === 'exit').length, 1);
    assert.equal(lancer.hp, 74);
  });

  test('The Understudy steps in the first time, not the second', () => {
    const seen = compare('understudy', (keepsakes) => {
      const [tala, astrid, lancer] = [hero('tala', 4, 5, { hp: 5 }), hero('astrid', 5, 4, { hp: 5 }), foe(4, 4)];
      const battle = stage([tala, astrid, lancer], { keepsakes, understudy: hero('corvus', 0, 0) });
      const events = use(battle, lancer, tala);
      const corvus = battle.units.find(({ id }) => id === 'corvus');
      const second = use(battle, lancer, astrid);
      return { at: corvus && [corvus.gx, corvus.gz, corvus.ct], summons: ofType([...events, ...second], 'summon').length };
    });
    assert.deepEqual(seen, { with: { at: [4, 5, 60], summons: 1 }, without: { at: undefined, summons: 0 } });
  });
});

// ---------------------------------------------------------------------------
describe('keepsakes: together', () => {
  test('The Long Rope counts friends in a row or column as neighbors', () => {
    const seen = compare('long_rope', (keepsakes) => {
      const tala = hero('tala', 4, 5, { bonds: { kaelen: 'A', astrid: 'B' } });
      const units = [tala, hero('kaelen', 8, 5), hero('astrid', 7, 7), foe(4, 4)];
      const battle = stage(units, { keepsakes });
      const events = use(battle, tala, units[3]);
      return { isBonded: hasTag(events[0], 'BOND A'), assists: ofType(events, 'assist').map(({ ally }) => ally.id) };
    });
    assert.deepEqual(seen, { with: { isBonded: true, assists: ['kaelen'] }, without: { isBonded: false, assists: [] } });
  });

  test('Matching Scarves hand half the healing to neighbors who had none', () => {
    const seen = compare('matching_scarves', (keepsakes) => {
      const [elowen, tala, astrid, vaan] = [hero('elowen', 4, 6), hero('tala', 4, 4, { hp: 40 }), hero('astrid', 5, 4, { hp: 40 }), hero('vaan', 7, 4, { hp: 40 })];
      use(stage([elowen, tala, astrid, vaan, foe(0, 0)], { keepsakes }), elowen, tala, { skill: 'dawn_ward' });
      return [tala.hp, astrid.hp, vaan.hp];
    });
    // Dawn Ward: 20 × 1.05 + 10 = 31, and 16 for the neighbor.
    assert.deepEqual(seen, { with: [71, 56, 40], without: [71, 40, 40] });
  });

  test('Everybody’s Elbow lets all neighbors join a single strike with half a blow', () => {
    const seen = compare('everybodys_elbow', (keepsakes) => {
      const tala = hero('tala', 4, 5, { bonds: { kaelen: 'A' } });
      const units = [tala, hero('astrid', 3, 5), hero('kaelen', 5, 5), hero('vaan', 8, 8), foe(4, 4)];
      return ofType(use(stage(units, { keepsakes }), tala, units[4]), 'assist').map(({ ally, amount }) => `${ally.id} ${amount}`);
    });
    // A usual assist is 20 × 0.45 + 20 × 0.15 = 12. Who has bond A keeps it whole.
    assert.deepEqual(seen, { with: ['kaelen 12', 'astrid 6'], without: ['kaelen 12'] });
  });

  test('Thunder in a Jar jumps on in the rain only', () => {
    const jump = (keepsakes, weather) => {
      const units = [hero('tala', 4, 5), foe(4, 4), foe(5, 4), foe(3, 4)];
      return bySource(use(stage(units, { keepsakes, map: { ...openField(9, 9), weather } }), units[0], units[1]), 'chain').length;
    };
    assert.equal(jump(['thunder_in_a_jar'], 'rain'), 2);
    assert.equal(jump(['thunder_in_a_jar'], 'clear'), 0);
    assert.equal(jump([], 'rain'), 0);
  });

  test('The Moon in a Bucket makes skills cheaper during an eclipse, for heroes only', () => {
    const price = (keepsakes, weather) => {
      const units = [hero('tala', 4, 5, { skills: ['haribon_dive', 'sunken_bell'] }), foe(4, 4, { skills: ['haribon_dive'] })];
      const { grid } = stage(units, { keepsakes, map: { ...openField(9, 9), weather } });
      return units.map((unit) => getEffectiveSkill(unit, 'haribon_dive', grid).mpCost);
    };
    assert.deepEqual(price(['moon_in_a_bucket'], 'eclipse'), [6, 12]);
    assert.deepEqual(price(['moon_in_a_bucket'], 'clear'), [12, 12]);
    assert.deepEqual(price([], 'eclipse'), [12, 12]);
  });

  test('a skill that the moon made free is still no basic strike', () => {
    SKILLS.test_whisper = { ...SKILLS.haribon_dive, id: 'test_whisper', mpCost: 6, minRange: 1 };
    const [tala, lancer] = [hero('tala', 4, 5, { mp: 10, skills: ['test_whisper'] }), foe(4, 4)];
    const battle = stage([tala, lancer], { keepsakes: ['moon_in_a_bucket', 'rude_wind'], map: { ...openField(9, 9), weather: 'eclipse' } });
    const events = use(battle, tala, lancer, { skill: 'test_whisper' });
    delete SKILLS.test_whisper;
    assert.equal(tala.mp, 10, 'neither paid for nor rewarded');
    assert.equal(ofType(events, 'knockback').length, 0);
  });

  test('The Weathervane’s choice wins against the map, not against Midnight or a laid card', () => {
    const map = { ...openField(3, 3), weather: 'rain' };
    assert.equal(chooseWeather({ map }), 'rain');
    assert.equal(chooseWeather({ map, choice: 'clear' }), 'clear');
    assert.equal(chooseWeather({ map, choice: 'gale', laid: [LAID_CARDS.ember_brazier] }), 'ashfall');
    assert.equal(chooseWeather({ map, choice: 'gale', laid: [LAID_CARDS.ember_brazier], twist: 'midnight' }), 'eclipse');
    assert.equal(chooseWeather({ map: { ...map, weather: undefined } }), 'clear');
  });

  test('The Captain’s Other Hat adds a second aura to the first', () => {
    const both = mergeAuras(CAPTAIN_AURAS.astrid, CAPTAIN_AURAS.lucian);
    assert.deepEqual(both.statBonus, { def: 2, res: 2, maxHp: 10, jmp: 1 });
    assert.equal(both.pierceBonus, 0.1);
    assert.equal(mergeAuras(CAPTAIN_AURAS.corvus, { valorMult: 2, name: '', summary: '' }).valorMult, 2.5);
    assert.equal(mergeAuras({ goldMult: 1.15 }, { valorMult: 2 }).valorMult, 2);
    assert.equal(mergeAuras(CAPTAIN_AURAS.tala, null), CAPTAIN_AURAS.tala);
    assert.equal(mergeAuras(null, null), null);
    assert.deepEqual(CAPTAIN_AURAS.astrid.statBonus, { def: 2, res: 2, maxHp: 10 }, 'the catalog stays as it is');
  });
});

// ---------------------------------------------------------------------------
describe('keepsakes: buttons and cards', () => {
  test('The Miser’s Bell counts four buttons for one percent, thirty at most', () => {
    const amount = (keepsakes, buttons) => {
      const units = [hero('tala', 4, 5, { stats: { atk: 73 } }), foe(4, 4)];
      return forecast(stage(units, { keepsakes, buttons }), ...units).amount;
    };
    assert.equal(amount([], 80), 101); // 73 × 1.48 − 10 × 0.72 = 100.84
    assert.equal(amount(['misers_bell'], 3), 101);
    assert.equal(amount(['misers_bell'], 80), 121);
    assert.equal(amount(['misers_bell'], 999), 131);
  });

  test('Empty Pockets begin with 60 Valor below five buttons', () => {
    const begin = (keepsakes, buttons, valor = 0) => stage([hero('tala', 4, 5), foe(4, 4)], { keepsakes, buttons, valor }).opening.valor;
    assert.equal(begin(['empty_pockets'], 4), 60);
    assert.equal(begin(['empty_pockets'], 5), 0);
    assert.equal(begin(['empty_pockets'], 0, 75), 75);
    assert.equal(begin([], 0, 25), 25);
  });

  test('An Ace up the Sleeve remembers the first critical strike of a hero', () => {
    const play = (keepsakes, rng) => {
      const units = [hero('tala', 4, 5), foe(4, 4, { stats: { maxHp: 500 } })];
      const battle = stage(units, { keepsakes });
      const events = [...use(battle, ...units, { rng }), ...use(battle, ...units, { rng })];
      return [battle.grid.tale.used.has('ace'), events.filter(({ keepsake }) => keepsake === 'ace_up_a_sleeve').length];
    };
    assert.deepEqual(play(['ace_up_a_sleeve'], ALWAYS_CRIT), [true, 1]);
    assert.deepEqual(play(['ace_up_a_sleeve'], NO_CRIT), [false, 0]);
    assert.deepEqual(play([], ALWAYS_CRIT), [false, 0]);
  });

  test('a laid figure remembers its card, for The Obliging Shadow', () => {
    const { units } = stage([hero('tala', 4, 5), foe(4, 4)], { laid: [{ cardId: 'crimson_lancer', ...LAID_CARDS.crimson_lancer }], figureLevel: 7 });
    const figure = units.at(-1);
    assert.equal(figure.cardId, 'crimson_lancer');
    assert.equal(figure.alive, true);
  });
});

// ---------------------------------------------------------------------------
describe('keepsakes: the ones people talk about', () => {
  test('The Rule of Same wounds everybody with exactly the same health, once', () => {
    const seen = compare('rule_of_same', (keepsakes) => {
      const tala = hero('tala', 4, 5);
      const foes = [foe(4, 4), foe(0, 0), foe(8, 8), foe(8, 0, { hp: 99 })];
      const battle = stage([tala, ...foes], { keepsakes });
      const events = use(battle, tala, foes[0]);
      return { hp: foes.map(({ hp }) => hp), same: bySource(events, 'same').length, most: battle.grid.tale.tally.mostSame };
    });
    assert.deepEqual(seen.with, { hp: [78, 78, 78, 99], same: 2, most: 3 });
    assert.deepEqual(seen.without, { hp: [78, 100, 100, 99], same: 0, most: 0 });
  });

  test('foes know nothing of the Rule of Same', () => {
    const units = [hero('tala', 4, 5), hero('astrid', 0, 0), foe(4, 4)];
    use(stage(units, { keepsakes: ['rule_of_same'] }), units[2], units[0]);
    assert.deepEqual([units[0].hp, units[1].hp], [78, 100]);
  });

  test('The Bookkeeper’s Delight doubles a round sum, and only that', () => {
    const amounts = (keepsakes, atk) => {
      const units = [hero('tala', 4, 5, { stats: { atk } }), foe(4, 4, { stats: { atk, maxHp: 500 } })];
      const battle = stage(units, { keepsakes });
      const seen = [forecast(battle, ...units).amount, forecast(battle, units[1], units[0]).amount];
      const [hit] = use(battle, ...units);
      assert.equal(hit.amount, seen[0]);
      return seen;
    };
    assert.deepEqual(amounts([], 32), [40, 40]); // 32 × 1.48 − 7.2 = 40.16
    assert.deepEqual(amounts(['bookkeepers_delight'], 32), [80, 40]);
    assert.deepEqual(amounts(['bookkeepers_delight'], 33), [42, 42]);
  });

  test('The Honest Duelist strikes hardest face to face', () => {
    const seen = compare('honest_duelist', (keepsakes) => {
      const units = [hero('tala', 4, 5), hero('astrid', 4, 3), foe(4, 4)]; // the foe looks south, at Tala
      const battle = stage(units, { keepsakes });
      const [front, back] = [forecast(battle, units[0], units[2]), forecast(battle, units[1], units[2])];
      const theirs = forecast(battle, units[2], units[0]).amount;
      return { front: front.amount, back: back.amount, tag: hasTag(front, 'FACE TO FACE +30%'), theirs };
    });
    assert.deepEqual(seen, {
      with: { front: 29, back: 22, tag: true, theirs: 22 },
      without: { front: 22, back: 29, tag: false, theirs: 22 },
    });
  });

  test('The Polite Ghost’s Slippers walk through foes, but do not stop on them', () => {
    const seen = compare('polite_ghost', (keepsakes) => {
      const units = [hero('tala', 0, 0), foe(1, 0)];
      const { grid } = stage(units, { keepsakes, map: sketchMap('1 1 1 1') });
      return { mine: [...computeReachable(grid, units, units[0]).keys()], theirs: [...computeReachable(grid, units, units[1]).keys()] };
    });
    assert.deepEqual(seen, { with: { mine: ['2,0', '3,0'], theirs: ['2,0', '3,0'] }, without: { mine: [], theirs: ['2,0', '3,0'] } });
  });

  test('The Parrot’s Beak says a skill back once, at no MP', () => {
    const seen = compare('parrots_beak', (keepsakes) => {
      const [tala, reyna] = [hero('tala', 4, 6, { mp: 0 }), foe(4, 4, { skills: ['broadside'], stats: { maxHp: 300 } })];
      const battle = stage([tala, reyna], { keepsakes });
      use(battle, reyna, tala, { skill: 'broadside' });
      const offered = getUsableSkills(tala, battle.grid).map(({ id, mpCost }) => `${id} ${mpCost}`);
      if (tala.borrowed) use(battle, tala, reyna, { skill: 'broadside' });
      return { offered, hp: reyna.hp < 300, left: tala.borrowed, mp: tala.mp };
    });
    assert.deepEqual(seen.with, { offered: ['broadside 0', 'basic_melee 0'], hp: true, left: null, mp: 0 });
    assert.deepEqual(seen.without, { offered: ['basic_melee 0'], hp: false, left: null, mp: 0 });
  });

  test('a basic strike is nothing to repeat, and a new skill takes the place of the old', () => {
    const [tala, reyna] = [hero('tala', 4, 5, { stats: { maxHp: 900 } }), foe(4, 4)];
    const battle = stage([tala, reyna], { keepsakes: ['parrots_beak'] });
    use(battle, reyna, tala);
    assert.equal(tala.borrowed, null);
    use(battle, reyna, tala, { skill: 'shadow_cut' });
    use(battle, reyna, tala, { skill: 'lions_guard' });
    assert.equal(tala.borrowed, 'lions_guard');
  });

  test('The White Handkerchief lets foes below 15% give up, bosses never', () => {
    const seen = compare('white_handkerchief', (keepsakes) => {
      const foes = [foe(4, 4, { hp: 36 }), foe(0, 0, { hp: 15 }), foe(8, 8, { hp: 10, isBoss: true })];
      const units = [hero('tala', 4, 5), ...foes];
      const events = use(stage(units, { keepsakes }), units[0], foes[0]);
      return { alive: foes.map(({ alive }) => alive), surrendered: bySource(events, 'surrender').map(({ amount, killed }) => [amount, killed]) };
    });
    assert.deepEqual(seen.with, { alive: [false, true, true], surrendered: [[14, true]] });
    assert.deepEqual(seen.without, { alive: [true, true, true], surrendered: [] });
  });

  test('The Big Spoon is enough for the neighbors, a feather still wakes one', () => {
    const seen = compare('big_spoon', (keepsakes) => {
      const units = [hero('tala', 4, 4, { hp: 10 }), hero('astrid', 4, 5, { hp: 10 }), hero('vaan', 7, 7, { hp: 10 }), foe(0, 0)];
      const { grid } = stage(units, { keepsakes });
      resolveConsumable({ grid, units, actor: units[0], consumableId: 'healing_draught', gx: 4, gz: 4 });
      const healed = units.slice(0, 3).map(({ hp }) => hp > 10);
      Object.assign(units[1], { alive: false, hp: 0 });
      const { events } = resolveConsumable({ grid, units, actor: units[0], consumableId: 'phoenix_feather', gx: 4, gz: 5 });
      return { healed, feather: events.length };
    });
    assert.deepEqual(seen, { with: { healed: [true, true, false], feather: 1 }, without: { healed: [true, false, false], feather: 1 } });
  });

  test('The Heavy Crown and The Glass Kampilan strike harder', () => {
    const amount = (keepsakes) => {
      const units = [hero('tala', 4, 5, { stats: { atk: 73 } }), foe(4, 4)];
      return forecast(stage(units, { keepsakes }), ...units).amount;
    };
    assert.equal(amount([]), 101);
    assert.equal(amount(['heavy_crown']), 121);
    assert.equal(amount(['glass_kampilan']), 177);
    assert.equal(amount(['heavy_crown', 'glass_kampilan']), 212); // 101 × 1.2 × 1.75
  });

  test('a laid figure earns no hero bonuses', () => {
    const figure = foe(4, 5, { team: 'player', id: 'figure' });
    const battle = stage([hero('tala', 0, 0), figure, foe(4, 4)], { keepsakes: ['heavy_crown', 'glass_kampilan', 'honest_duelist'] });
    assert.equal(forecast(battle, figure, battle.units[2]).amount, 22);
  });
});

// ---------------------------------------------------------------------------
describe('combinations', () => {
  test('The Billiard Table: one strike across the deck into three friends', () => {
    const units = [hero('tala', 1, 4), foe(2, 4), foe(5, 4), foe(6, 4), foe(7, 4)];
    const events = use(stage(units, { keepsakes: ['rude_wind', 'buttered_deck', 'row_of_dominoes'] }), units[0], units[1]);
    assert.deepEqual(units.slice(1).map(({ gx }) => gx), [4, 5, 6, 8]);
    assert.equal(bySource(events, 'crush').length, 7, 'three collisions and a wall');
  });

  test('Everyone Is Equal: a Sunken Crown on the chart, then one blow wounds them all', () => {
    const units = [hero('tala', 4, 5), foe(4, 4, { hp: 90 }), foe(0, 0, { hp: 60 }), foe(8, 8), foe(8, 0, { isBoss: true, hp: 77 })];
    const battle = stage(units, { keepsakes: ['rule_of_same'], laid: [{ cardId: 'sunken_crown_relic', ...LAID_CARDS.sunken_crown_relic }] });
    assert.deepEqual(units.slice(1).map(({ hp }) => hp), [60, 60, 60, 77]);
    use(battle, units[0], units[1]);
    assert.deepEqual(units.slice(1).map(({ hp }) => hp), [38, 38, 38, 77]);
    units[2].hp -= 1; // an uneven one breaks the spell
    use(battle, units[0], units[1]);
    assert.deepEqual(units.slice(1).map(({ hp }) => hp), [16, 37, 16, 77]);
  });

  test('Creative Bookkeeping: buttons bring a forecast to a round sum', () => {
    const amount = (buttons) => {
      const units = [hero('tala', 4, 5, { stats: { atk: 73 } }), foe(4, 4)];
      return forecast(stage(units, { keepsakes: ['bookkeepers_delight', 'misers_bell'], buttons }), ...units).amount;
    };
    assert.equal(amount(32), 109);
    assert.equal(amount(36), 220);
  });

  test('The Happy Arsonist: the company stands in the fire and is well', () => {
    const units = [hero('tala', 3, 4, { hp: 30 }), hero('astrid', 5, 4, { hp: 30 }), foe(4, 2)];
    const map = { ...openField(9, 9), kegs: [{ gx: 4, gz: 3 }] };
    const { grid } = stage(units, { keepsakes: ['friendly_flame', 'ships_cook', 'long_candle'], map });
    resolveSkill({ grid, units, attacker: units[0], skill: SKILLS.basic_card, gx: 4, gz: 3, rng: NO_CRIT });
    assert.deepEqual(units.map(({ hp }) => hp), [56, 56, 74]);
    for (let round = 0; round < 6; round++) tickSurfaces(grid, units);
    startTurn(grid, units[0], units);
    assert.equal(units[0].hp, 70);
  });

  test('The Last Act: losing a hero is a plan', () => {
    const units = [hero('tala', 4, 5, { hp: 5 }), hero('astrid', 1, 1), foe(4, 4, { hp: 80 })];
    const battle = stage(units, { keepsakes: ['empty_chair', 'dramatic_exit', 'understudy'], understudy: hero('lucian', 0, 0) });
    use(battle, units[2], units[0]);
    const lucian = units.at(-1);
    assert.deepEqual([lucian.id, lucian.gx, lucian.gz, units[2].hp], ['lucian', 4, 5, 54]);
    assert.equal(forecast(battle, lucian, units[2]).amount, 29);
    assert.equal(getMoveRange(lucian, battle.grid), 4);
  });

  test('The Echo Lesson: Reyna’s Broadside, said back to Reyna', () => {
    const reyna = createEnemyUnit({ archetype: 'captain_reyna', level: 8, gx: 4, gz: 2, guise: BOSSES.reyna.guise }, 0);
    const units = [hero('kaelen', 4, 5, { mp: 0 }), reyna];
    const battle = stage(units, { keepsakes: ['parrots_beak'] });
    use(battle, reyna, units[0], { skill: 'broadside' });
    const [hit] = use(battle, units[0], reyna, { skill: 'broadside' });
    assert.equal(hit.unit, reyna);
    assert.equal(units[0].borrowed, null);
  });

  test('The Moon Kitchen: most skills cost next to nothing', () => {
    const laid = [LAID_CARDS.dusk_owl];
    const tala = createHero({ id: 'tala', gx: 4, gz: 5, level: 5 });
    const map = dressMap(openField(9, 9), { foes: [{ gx: 4, gz: 1 }], heroTiles: [{ gx: 4, gz: 5 }], laid, random: createRng(1) });
    const { grid } = stage([tala, foe(4, 1)], { keepsakes: ['moon_in_a_bucket'], map, laid });
    for (const id of tala.skills) assert.equal(getEffectiveSkill(tala, id, grid).mpCost, SKILLS[id].mpCost - 6);
  });
});

// ---------------------------------------------------------------------------
describe('limits', () => {
  test('a share of health never costs a boss more than 40', () => {
    const push = (isBoss) => {
      const units = [hero('tala', 4, 1), foe(4, 0, { isBoss, stats: { maxHp: 1000 } })];
      return bySource(use(stage(units, {}), units[0], units[1], { skill: 'radiant_sunder' }), 'crush')[0].amount;
    };
    assert.deepEqual([push(false), push(true)], [140, 40]);

    const blast = (isBoss) => {
      const units = [hero('tala', 4, 6), foe(4, 2, { isBoss, stats: { maxHp: 1000 } })];
      const { grid } = stage(units, { map: { ...openField(9, 9), kegs: [{ gx: 4, gz: 3 }] } });
      resolveSkill({ grid, units, attacker: units[0], skill: SKILLS.basic_bow, gx: 4, gz: 3, rng: NO_CRIT });
      return 1000 - units[1].hp;
    };
    assert.deepEqual([blast(false), blast(true)], [260, 40]);

    const share = (isBoss) => {
      const units = [hero('tala', 4, 5, { stats: { atk: 73 } }), foe(4, 4, { stats: { maxHp: 1000 } }), foe(0, 0, { isBoss, stats: { maxHp: 1000 } })];
      use(stage(units, { keepsakes: ['rule_of_same'] }), units[0], units[1]);
      return 1000 - units[2].hp;
    };
    assert.deepEqual([share(false), share(true)], [101, 40]);
  });

  test('a campaign battle knows no such limit', () => {
    const units = [hero('tala', 4, 1), foe(4, 0, { isBoss: true, stats: { maxHp: 1000 } })];
    const { events } = resolveSkill({ grid: createGrid(openField(9, 9)), units, attacker: units[0], skill: SKILLS.radiant_sunder, gx: 4, gz: 0, rng: NO_CRIT });
    assert.equal(bySource(events, 'crush')[0].amount, 140);
  });

  test('one attack sets off 24 things at most', () => {
    const tala = hero('tala', 4, 5);
    const crowd = [];
    for (let gz = 0; gz < 9; gz++) for (let gx = 0; gx < 9; gx++) if (gx !== 4 || gz !== 5) crowd.push(foe(gx, gz));
    const events = use(stage([tala, ...crowd], { keepsakes: ['rule_of_same'] }), tala, crowd.find(({ gx, gz }) => gx === 4 && gz === 4));
    assert.equal(bySource(events, 'same').length, 24);
  });
});

// ---------------------------------------------------------------------------
describe('twists', () => {
  const duel = (twist, { map, stats } = {}) => {
    const units = [hero('tala', 4, 5, { stats }), foe(4, 4, { stats: { maxHp: 300 } })];
    return stage(units, { twist, map });
  };

  test('every twist, goal and quirk has its words', () => {
    assert.equal(Object.keys(TWISTS).length, 14);
    for (const { name, line, text } of Object.values(TWISTS)) assert.ok(name && line && text);
    for (const { text } of Object.values(GOALS)) assert.ok(text);
    for (const { ending, text } of Object.values(QUIRKS)) assert.ok(ending && text);
    assert.equal(new Set(ELITE_NAMES).size, 12);
    assert.equal(getEliteName('Old Marrow', ['cold_hands']), 'Old Marrow with the cold hands');
  });

  test('Wet Paint: every tile is wet and stays so, even after a fire', () => {
    const { grid, units } = duel('wet_paint', { map: sketchMap('1 1 ~ 1', '1 1 2# 1', '1 1 1 1', '. 1 1 1', '1 1 1 1', '1 1 1 1') });
    const wet = () => [...grid.surfaces.values()].filter(({ kind }) => kind === 'wet').length;
    assert.equal(wet(), 21);
    setFire(grid, 0, 0, 1);
    for (let round = 0; round < 8; round++) tickSurfaces(grid, units);
    assert.equal(wet(), 21);
    assert.equal(duel(null).grid.surfaces.size, 0);
  });

  test('Powder Day: four more kegs between the lines, and nobody is cut off', () => {
    for (const [id, { heroes, foes }] of Object.entries(FIELD_TILES)) {
      const map = id === 'bridge_ruins' ? CHAPTERS[0].map : BATTLE_MAPS[id];
      const asTiles = (list) => list.map(([gx, gz]) => ({ gx, gz }));
      const about = { heroTiles: asTiles(heroes), foes: asTiles(foes), random: createRng(id.length) };
      const reach = (field) => explorePaths(createGrid(field), [], { ...about.heroTiles[0], stats: { jmp: 1 } }).size;
      const plain = dressMap(map, about);
      const powder = dressMap(map, { ...about, twist: 'powder_day' });
      assert.equal(powder.kegs.length, plain.kegs.length + 4, id);
      assert.equal(reach(powder), reach(plain) - 4, id);
      const spawns = [...about.heroTiles, ...about.foes].map(({ gx, gz }) => tileKey(gx, gz));
      for (const keg of powder.kegs.slice(-4)) assert.ok(!spawns.includes(tileKey(keg.gx, keg.gz)), id);
      assert.equal(new Set(powder.kegs.map(({ gx, gz }) => tileKey(gx, gz))).size, powder.kegs.length, id);
    }
  });

  test('Hot Floor: three tiles catch fire each round and are known one round ahead', () => {
    const { grid, units } = duel('hot_floor');
    const random = createRng(5);
    for (let round = 2; round < 6; round++) {
      const announced = grid.tale.forecastTiles.map(({ gx, gz }) => tileKey(gx, gz));
      assert.equal(new Set(announced).size, 3);
      assert.equal(turnRound({ grid, units, random }).groundChanged, true);
      for (const key of announced) assert.equal(grid.surfaces.get(key).kind, 'burning');
    }
    assert.equal(turnRound({ ...duel(null), random }).groundChanged, false);
  });

  test('Kite Day: every push goes one tile further, also those of foes', () => {
    const push = (twist) => {
      const { grid, units } = duel(twist);
      use({ grid, units }, units[0], units[1], { skill: 'radiant_sunder' });
      Object.assign(units[1], { gx: 4, gz: 4 });
      use({ grid, units }, units[1], units[0], { skill: 'radiant_sunder' });
      return units[0].gz;
    };
    assert.deepEqual([push('kite_day'), push(null)], [7, 6]);
    assert.equal(chooseWeather({ map: {}, twist: 'kite_day' }), 'gale');
  });

  test('A Giant: the first foe is larger, tougher and slower', () => {
    const spawns = [{ archetype: 'crimson_lancer', gx: 1, gz: 1, level: 1 }, { archetype: 'crimson_lancer', gx: 3, gz: 1, level: 1 }];
    const [giant, other] = dressFoes(spawns, { twist: 'giant' }).map((spawn, i) => createEnemyUnit(spawn, i));
    assert.deepEqual([giant.size, giant.stats.maxHp, giant.hp, giant.stats.spd], [1.4, 109, 109, 8]);
    assert.deepEqual([other.size, other.stats.maxHp, other.stats.spd], [undefined, 68, 10]);
    assert.equal(spawns[0].guise, undefined, 'the roster stays as it is');
  });

  test('One Shoe: everyone moves one tile less, at least one', () => {
    const { grid, units } = duel('one_shoe');
    assert.deepEqual(units.map((unit) => getMoveRange(unit, grid)), [2, 2]);
    units[0].stats.mov = 1;
    assert.equal(getMoveRange(units[0], grid), 1);
    assert.equal(getMoveRange(units[1], duel(null).grid), 3);
  });

  test('Good Manners: everyone has the same speed, whoever comes later too', () => {
    const { grid, units } = duel('good_manners', { stats: { spd: 21 } });
    assert.deepEqual(units.map(({ stats }) => stats.spd), [14, 14]);
    units[1].phases = [{ hpBelow: 0.9, name: 'x', summon: [{ archetype: 'sky_poacher', gx: 0, gz: 0 }] }];
    units[1].hp = 280;
    use({ grid, units }, units[0], units[1]);
    assert.equal(units[2].stats.spd, 14);
    assert.equal(duel(null, { stats: { spd: 21 } }).units[0].stats.spd, 21);
  });

  test('Tea First: everyone starts with Aegis and full MP', () => {
    const open = (twist) => {
      const units = [hero('tala', 4, 5, { mp: 3 }), foe(4, 4, { mp: 0 })];
      stage(units, { twist });
      return units.map(({ mp, statuses }) => [mp, statuses.aegis]);
    };
    assert.deepEqual(open('tea_first'), [[40, 2], [40, 2]]);
    assert.deepEqual(open(null), [[3, 0], [0, 0]]);
  });

  test('More Came: the second and the third foe arrive again in round 3', () => {
    const arrive = (twist) => {
      const units = [hero('tala', 4, 8), ...['crimson_lancer', 'sky_poacher', 'imperial_mage', 'dock_reaver'].map((archetype, i) => createEnemyUnit({ archetype, gx: i * 2, gz: 0, level: 5 }, i))];
      const { grid } = stage(units, { twist });
      const rounds = [2, 3, 4].map(() => turnRound({ grid, units, random: createRng(1) }).events.map(({ unit }) => `${unit.archetype} ${unit.level}`));
      assert.equal(new Set(units.map(({ id }) => id)).size, units.length);
      return rounds;
    };
    assert.deepEqual(arrive('more_came'), [[], ['sky_poacher 5', 'imperial_mage 5'], []]);
    assert.deepEqual(arrive(null), [[], [], []]);
  });

  test('Upside Down: low ground counts as high ground', () => {
    const map = sketchMap('1 1 1', '1 3 1', '1 1 1');
    const look = (twist) => {
      const units = [hero('tala', 1, 2), foe(1, 1)];
      const battle = stage(units, { twist, map });
      return [forecast(battle, ...units), forecast(battle, units[1], units[0])].map(({ tags }) => tags[0]);
    };
    assert.deepEqual(look('upside_down'), ['▲ HIGH GROUND +20%', '▼ LOW GROUND -15%']);
    assert.deepEqual(look(null), ['▼ LOW GROUND -15%', '▲ HIGH GROUND +20%']);
  });

  test('All the Same: every foe is a copy of the first one', () => {
    const spawns = [{ archetype: 'imperial_mage', gx: 1, gz: 1, level: 6 }, { archetype: 'crimson_lancer', gx: 3, gz: 1, level: 5 }];
    assert.deepEqual(dressFoes(spawns, { twist: 'all_the_same' })[1], { archetype: 'imperial_mage', gx: 3, gz: 1, level: 6 });
    assert.deepEqual(dressFoes(spawns)[1], spawns[1]);
  });

  test('Nobody Looks: no critical strikes and no marks', () => {
    const look = (twist) => {
      const { grid, units } = duel(twist);
      const { critChance } = forecast({ grid, units }, ...units);
      use({ grid, units }, units[0], units[1], { skill: 'pilfer_strike' });
      return { critChance, marked: units[1].statuses.marked };
    };
    assert.deepEqual(look('nobody_looks'), { critChance: 0, marked: 0 });
    assert.deepEqual(look(null), { critChance: 5, marked: 2 });
  });

  test('In a Hurry: from round 4 on everyone deals half as much again', () => {
    const { grid, units } = duel('in_a_hurry');
    const amounts = [];
    for (let round = 1; round <= 4; round++) {
      amounts.push(forecast({ grid, units }, ...units).amount, forecast({ grid, units }, units[1], units[0]).amount);
      turnRound({ grid, units, random: createRng(1) });
    }
    assert.deepEqual(amounts, [22, 22, 22, 22, 22, 22, 33, 33]);
  });

  test('Midnight is an eclipse, whatever the map says', () => {
    assert.equal(chooseWeather({ map: { weather: 'gale' }, twist: 'midnight', choice: 'rain' }), 'eclipse');
  });
});

// ---------------------------------------------------------------------------
describe('foes with a name', () => {
  const spawns = [{ archetype: 'crimson_lancer', gx: 1, gz: 1, level: 1 }, { archetype: 'sky_poacher', gx: 3, gz: 1, level: 1 }];
  const create = (quirks, more = {}) => createEnemyUnit(dressFoes(spawns, { elite: { name: 'Old Marrow', quirks, ...more } })[0], 0);
  const plain = createEnemyUnit(spawns[0], 0);

  test('a name, half as much health again, and one quirk', () => {
    const marrow = create(['hungry']);
    assert.deepEqual([marrow.name, marrow.role, marrow.stats.maxHp, marrow.hp], ['Old Marrow', 'who never let go', 102, 102]);
    assert.deepEqual([plain.name, plain.stats.maxHp], ['Crimson Lancer', 68]);
    assert.equal(create(['hungry'], { hpScale: 1.8 }).stats.maxHp, 122);
  });

  test('hungry, cold hands, ten and short temper work through effects', () => {
    const fight = (quirks) => {
      const marrow = quirks ? create(quirks) : createEnemyUnit(spawns[0], 0);
      Object.assign(marrow, { gx: 4, gz: 4, hp: 40 });
      const tala = hero('tala', 4, 5, { ct: 50 });
      const battle = stage([tala, marrow], {});
      const started = bySource(startTurn(battle.grid, marrow, battle.units), 'regen').length;
      const events = use(battle, marrow, tala, { rng: ALWAYS_CRIT });
      return { ct: tala.ct, drains: bySource(events, 'drain').length, started, burn: tala.statuses.burn };
    };
    const nothing = { ct: 50, drains: 0, started: 0, burn: 0 };
    assert.deepEqual(fight(null), nothing);
    assert.deepEqual(fight(['hungry']), { ...nothing, drains: 1 });
    assert.deepEqual(fight(['cold_hands']), { ...nothing, ct: 35 });
    assert.deepEqual(fight(['ten_counter']), { ...nothing, started: 1 });
    assert.deepEqual(fight(['hot_temper']), { ...nothing, burn: 2 });
    assert.deepEqual(fight(['hungry', 'hot_temper']), { ...nothing, drains: 1, burn: 2 });
  });

  test('the thunder-in-law brings rain and chain lightning', () => {
    assert.equal(create(['thunder_in_law']).effects.chainLightning, true);
    assert.equal(chooseWeather({ map: { weather: 'gale' }, quirks: ['thunder_in_law'] }), 'rain');
    assert.equal(chooseWeather({ map: { weather: 'gale' }, quirks: ['hungry'] }), 'gale');
  });

  test('nobody can push a rooted one', () => {
    const push = (quirks) => {
      const marrow = quirks ? create(quirks) : createEnemyUnit(spawns[0], 0);
      Object.assign(marrow, { gx: 4, gz: 4 });
      const units = [hero('tala', 4, 5), marrow];
      use(stage(units), ...units, { skill: 'radiant_sunder' });
      return marrow.gz;
    };
    assert.deepEqual([push(['rooted']), push(null)], [4, 3]);
    const { stats } = create(['rooted']);
    assert.deepEqual([stats.def, stats.res], [plain.stats.def + 6, plain.stats.res + 6]);
  });

  test('who had somewhere to be is faster', () => {
    const { stats } = create(['late_already']);
    assert.deepEqual([stats.spd, stats.mov], [plain.stats.spd + 5, plain.stats.mov + 1]);
  });

  test('all his cousins come at half health', () => {
    const marrow = create(['family']);
    Object.assign(marrow, { gx: 4, gz: 4, hp: 52 });
    const units = [hero('tala', 4, 5), marrow];
    const events = use(stage(units), ...units);
    assert.deepEqual(ofType(events, 'summon').map(({ unit }) => unit.archetype), ['sky_poacher', 'sky_poacher']);
    assert.equal(units.length, 4);
  });

  test('an elite can be a giant as well', () => {
    const [spawn] = dressFoes(spawns, { twist: 'giant', elite: { name: 'Madam No', quirks: ['late_already'] } });
    const { name, size, stats } = createEnemyUnit(spawn, 0);
    assert.deepEqual([name, size, stats.maxHp, stats.spd], ['Madam No', 1.4, 163, 13]);
  });
});

// ---------------------------------------------------------------------------
describe('goals', () => {
  const field = (goal, foes = [foe(1, 1), foe(3, 1), foe(5, 1), foe(7, 1)], map) => {
    const units = [hero('tala', 4, 7), ...foes];
    const { grid } = stage(units, { goal, map });
    return { grid, units, result: () => getBattleResult(units, grid), goal: () => describeGoal(units, grid) };
  };
  const fell = (...units) => units.forEach((unit) => Object.assign(unit, { alive: false, hp: 0 }));

  test('rout: everyone', () => {
    const { units, result, goal } = field({ kind: 'rout' });
    fell(units[1], units[2], units[3]);
    assert.equal(result(), null);
    assert.deepEqual([goal().done, goal().total], [3, 4]);
    fell(units[4]);
    assert.equal(result(), 'victory');
  });

  test('captain: only the one with the hat counts', () => {
    const { units, result, goal } = field({ kind: 'captain' });
    assert.equal(goal().unitId, units[1].id);
    fell(units[2], units[3]);
    assert.equal(result(), null);
    fell(units[1]);
    assert.equal(result(), 'victory');
  });

  test('hold: five rounds, with one more foe in rounds 2 and 4', () => {
    const { grid, units, result, goal } = field({ kind: 'hold', rounds: 5 });
    const arrivals = [];
    for (let round = 2; round <= 6; round++) {
      assert.equal(result(), null, `round ${round - 1}`);
      arrivals.push(turnRound({ grid, units, random: createRng(1) }).events.length);
    }
    assert.deepEqual(arrivals, [1, 0, 1, 0, 0]);
    assert.equal(result(), 'victory');
    assert.deepEqual([goal().done, goal().total], [5, 5]);
  });

  test('chests: all three, and there are always three', () => {
    const tiles = { foes: [{ gx: 1, gz: 1 }], heroTiles: [{ gx: 4, gz: 7 }], random: createRng(2) };
    const map = dressMap(openField(9, 9), { ...tiles, goal: { kind: 'chests' } });
    assert.equal(map.chests.length, 3);
    assert.equal(dressMap(openField(9, 9), tiles).chests.length, 0);
    const { grid, units, result, goal } = field({ kind: 'chests' }, undefined, map);
    for (const [i, { gx, gz }] of map.chests.entries()) {
      assert.equal(goal().tiles.length, 3 - i);
      assert.equal(result(), null);
      collectChestAt(grid, Object.assign(units[0], { gx, gz }));
    }
    assert.equal(result(), 'victory');
  });

  test('reach: a hero has to end the turn there', () => {
    const { grid, units, result, goal } = field({ kind: 'reach', gx: 4, gz: 2 });
    assert.deepEqual(goal().tiles, [{ gx: 4, gz: 2 }]);
    startTurn(grid, units[0], units);
    Object.assign(units[0], { gz: 2, moved: true });
    assert.equal(result(), null, 'the walk can still be taken back');
    applyWaitBonus(units[0], { grid, units });
    assert.equal(result(), 'victory');
    Object.assign(units[1], { gx: 4, gz: 2 });
    Object.assign(units[0], { gz: 7 });
    assert.equal(result(), null, 'a foe on the tile rings nothing');
  });

  test('without a hero the battle is lost, even if a figure stands', () => {
    const units = [hero('tala', 4, 7), foe(1, 1)];
    const { grid } = stage(units, { laid: [LAID_CARDS.crimson_lancer] });
    fell(units[0]);
    assert.equal(units.filter((unit) => unit.alive && unit.team === 'player').length, 1);
    assert.equal(getBattleResult(units, grid), 'defeat');
    assert.equal(getBattleResult(units), null, 'the campaign counts differently');
  });
});

// ---------------------------------------------------------------------------
describe('cards on the chart', () => {
  const lay = (cardId, { units = [hero('tala', 4, 7, { hp: 50, mp: 5 }), hero('astrid', 5, 7), foe(1, 1), foe(3, 1, { stats: { maxHp: 160 }, hp: 160 })], ...more } = {}) => ({
    ...stage(units, { laid: cardId ? [{ cardId, ...(LAID_CARDS[cardId] || cardId) }] : [], figureLevel: 7, ...more }),
  });
  const read = (units, pick) => units.map(pick);

  test('nothing laid, nothing changed', () => {
    const { units, opening } = lay(null);
    assert.deepEqual(read(units, ({ hp, mp, ct }) => [hp, mp, ct]), [[50, 5, 0], [100, 40, 0], [100, 40, 0], [160, 40, 0]]);
    assert.deepEqual(opening, { valor: 0, events: [] });
  });

  test('time, health and MP', () => {
    assert.deepEqual(read(lay('village_sparrow').units, ({ ct }) => ct), [20, 20, 0, 0]);
    assert.deepEqual(read(lay('militia_spear').units, ({ ct }) => ct), [0, 0, -20, -20]);
    assert.deepEqual(read(lay('first_falconer_card').units, ({ ct }) => ct), [95, 95, 0, 0]);
    assert.deepEqual(read(lay('lantern_moth').units, ({ hp }) => hp), [70, 100, 100, 160]);
    const star = lay('morning_star_relic').units;
    assert.deepEqual([star[0].mp, star[0].stats.crit, star[2].stats.crit], [40, 15, 0]);
    assert.deepEqual(read(lay('corsair_flagship').units, ({ hp }) => hp), [50, 100, 85, 136]);
    assert.deepEqual(read(lay('sunken_crown_relic').units, ({ hp }) => hp), [50, 100, 100, 100]);
  });

  test('a foe that hardly stands survives the broadside of the flagship', () => {
    assert.equal(lay('corsair_flagship', { units: [hero('tala', 4, 7), foe(1, 1, { hp: 3 })] }).units[1].hp, 1);
  });

  test('wards, marks and legs', () => {
    assert.deepEqual(read(lay('wood_buckler').units, ({ statuses }) => statuses.aegis), [2, 2, 0, 0]);
    assert.deepEqual(read(lay('terrace_hound').units, ({ statuses }) => statuses.marked), [0, 0, 0, 2]);
    assert.deepEqual(read(lay('terrace_hound', { twist: 'nobody_looks' }).units, ({ statuses }) => statuses.marked), [0, 0, 0, 0]);
    assert.deepEqual(read(lay('watchtower_anchor').units, ({ stats }) => stats.mov), [3, 3, 2, 2]);
    assert.deepEqual(read(lay('banaue_arch').units, ({ stats }) => stats.jmp), [3, 3, 1, 1]);
  });

  test('Valor and critical strikes that come with the weather', () => {
    assert.equal(lay('stormwall_turbine_card', { valor: 25 }).opening.valor, 55);
    assert.equal(lay('harbor_lighthouse').units[0].stats.crit, 10);
  });

  test('what an event promised is laid in the same shape', () => {
    const units = [hero('tala', 4, 7), foe(1, 1)];
    const { opening } = stage(units, { laid: [{ kind: 'opening', foeHurt: 0.35, valor: 60 }] });
    assert.deepEqual([units[1].hp, opening.valor], [65, 60]);
  });

  test('a figure fights for the company with 60% health', () => {
    const { units, grid, opening } = lay('crimson_lancer');
    const figure = units.at(-1);
    assert.deepEqual([figure.team, figure.heroId, figure.level], ['player', null, 7]);
    assert.equal(figure.hp, Math.round(figure.stats.maxHp * 0.6));
    assert.ok(Math.abs(figure.gx - 4) + Math.abs(figure.gz - 7) <= 2, 'near the captain');
    assert.deepEqual(ofType(opening.events, 'summon').map(({ unit }) => unit), [figure]);
    assert.ok(planEnemyTurn({ grid, units, unit: units[2] }));
  });

  test('the captain may use a lent skill once', () => {
    const { units, grid } = lay('haribon');
    const [tala, astrid, lancer] = units;
    assert.deepEqual([tala.borrowed, astrid.borrowed], ['sky_dive_foe', null]);
    Object.assign(lancer, { gx: 4, gz: 5 });
    use({ grid, units }, tala, lancer, { skill: 'sky_dive_foe' });
    assert.deepEqual([tala.borrowed, tala.mp], [null, 5]);
  });

  test('a crest lets the first who falls get up, the Sky Queen everybody once', () => {
    const fall = (cardId) => {
      const units = [hero('tala', 4, 7, { hp: 5 }), hero('astrid', 5, 6, { hp: 5 }), foe(4, 6)];
      const battle = lay(cardId, { units });
      const events = [...use(battle, units[2], units[0]), ...use(battle, units[2], units[1])];
      const twice = Object.assign(units[0], { hp: units[0].alive ? 1 : 0 });
      if (twice.alive) use(battle, units[2], twice);
      return { hp: [units[1].hp, twice.hp], revived: ofType(events, 'revive').map(({ unit, hp }) => `${unit.id} ${hp}`) };
    };
    assert.deepEqual(fall('golden_rose_crest'), { hp: [0, 0], revived: ['tala 40'] });
    assert.deepEqual(fall('sky_queen_card'), { hp: [50, 0], revived: ['tala 50', 'astrid 50'] });
    assert.deepEqual(fall(null), { hp: [0, 0], revived: [] });
  });

  test('who gets up again looks for a free tile if somebody was pushed onto the old one', () => {
    const units = [hero('tala', 4, 7, { hp: 5 }), hero('astrid', 4, 6), foe(4, 4)];
    const battle = lay('sky_queen_card', { units });
    const events = use(battle, units[2], units[1], { skill: 'stormbreak' });
    const [{ to }] = ofType(events, 'revive');
    assert.deepEqual([units[1].gx, units[1].gz], [4, 7], 'Astrid was pushed there');
    assert.ok(units[0].alive);
    assert.deepEqual([units[0].gx, units[0].gz], [to.gx, to.gz]);
    assert.equal(getDistance(units[0], units[1]), 1);
  });

  test('the strongest foe comes three rounds late, or never', () => {
    const { units, grid } = lay('sky_vault_gate_card');
    assert.equal(units.length, 3);
    const counts = [2, 3, 4, 5].map(() => turnRound({ grid, units, random: createRng(1) }).events.length);
    assert.deepEqual(counts, [0, 0, 1, 0]);
    assert.equal(units.at(-1).stats.maxHp, 160);

    const never = stage([hero('tala', 4, 7), foe(1, 1)], { laid: [{ kind: 'opening', late: 9 }] });
    assert.equal(getBattleResult(never.units, never.grid), 'victory');
    assert.equal(never.grid.tale.arrivals.length, 0);
  });

  test('the foe everything is about is never the one who comes late', () => {
    const units = [hero('tala', 4, 7), foe(1, 1, { stats: { maxHp: 400 } }), foe(3, 1)];
    const { grid } = stage(units, { goal: { kind: 'captain' }, laid: [{ kind: 'opening', late: 3 }] });
    assert.ok(units.some(({ id }) => id === grid.tale.goal.unitId));
    assert.equal(units.length, 2);
  });

  test('every card of the game can be laid', () => {
    for (const [cardId, card] of Object.entries(LAID_CARDS)) {
      const units = [hero('tala', 4, 7), hero('astrid', 5, 7), foe(1, 1), foe(3, 1)];
      const { opening } = stage(units, { laid: [{ cardId, ...card }], figureLevel: 5 });
      assert.ok(opening.events.every(({ type, unit }) => type && unit), cardId);
      if (card.kind === 'lend') assert.ok(SKILLS[units[0].borrowed], cardId);
      if (card.kind === 'figure') assert.equal(units.length, 5, cardId);
    }
  });
});

// ---------------------------------------------------------------------------
describe('the three bosses', () => {
  // Always of the same size, whatever the dials in bosses.js say today: these tests are about the tricks.
  const LEVELS = { reyna: 8, hadrik: 11, falconer: 12 };
  const createBoss = (id, gx, gz, more = {}) => {
    const { archetype, guise } = BOSSES[id];
    return createEnemyUnit({ archetype, level: LEVELS[id], gx, gz, guise: { ...guise, hpScale: 1.3, ...more } }, 0);
  };

  test('they wear their guise', () => {
    const [reyna, hadrik, falconer] = ['reyna', 'hadrik', 'falconer'].map((id) => createBoss(id, 0, 0));
    assert.deepEqual([reyna, hadrik, falconer].map(({ stats }) => stats.maxHp), [295, 390, 450]);
    assert.equal(falconer.name, 'The First Falconer');
    assert.equal(hadrik.trick, 'weather_wheel');
    assert.equal(reyna.isBoss, true);
  });

  describe('Captain Reyna', () => {
    /** Tala strikes her across the first threshold; `witnesses` are heroes who stand beside her. */
    const challenge = (witnesses, more) => {
      const reyna = createBoss('reyna', 4, 4, more);
      const tala = hero('tala', 4, 6, { basicSkill: 'basic_lance', mp: 20 });
      const others = ['astrid', 'kaelen', 'vaan'].map((id, i) => (i < witnesses ? hero(id, 3 + i, i === 1 ? 3 : 4) : hero(id, i, 8)));
      if (witnesses === 3) Object.assign(others[2], { gx: 5, gz: 4 });
      const battle = stage([tala, ...others, reyna]);
      reyna.hp = 200;
      startTurn(battle.grid, reyna, battle.units);
      const hit = use(battle, tala, reyna, { skill: 'dragon_sweep' });
      return { reyna, tala, hit, tally: battle.grid.tale.tally };
    };

    test('takes back what was done to her, and pays for it', () => {
      const { reyna, tala, hit, tally } = challenge(0);
      const [blow] = bySource(hit, 'skill');
      assert.ok(blow.hp < 295 * 0.66);
      assert.equal(reyna.hp, 200);
      assert.equal(reyna.phaseIndex, 1);
      assert.deepEqual([tala.ct, tala.mp], [30, 20], 'time, and the 14 MP that Dragon Sweep had cost');
      assert.equal(tally.takeBacks, 1);
      assert.equal(bySource(hit, 'take_back').length, 1);
    });

    test('at most a fifth of her health', () => {
      const reyna = createBoss('reyna', 4, 4);
      const units = [hero('tala', 4, 5, { stats: { atk: 160 } }), reyna];
      const battle = stage(units);
      const [blow, ...rest] = use(battle, ...units);
      assert.ok(blow.amount > 200, 'far more than a fifth');
      assert.ok(blow.stopped, 'the next phase holds the rest of it off');
      assert.equal(bySource(rest, 'take_back')[0].amount, 59);
      assert.equal(reyna.hp, blow.hp + 59);
      assert.ok(reyna.hp < 295, 'so she is not as well as before');
    });

    test('two witnesses settle it, one does not', () => {
      assert.equal(challenge(1).reyna.hp, 200);
      const { reyna, tally } = challenge(2);
      assert.ok(reyna.hp < 200);
      assert.equal(tally.takeBacks, 0);
    });

    test('at the hardest wind she needs three', () => {
      const phases = [{ hpBelow: 0.66, trick: 'take_back', witnesses: 3, name: 'x' }];
      assert.equal(challenge(2, { phases }).reyna.hp, 200);
      assert.ok(challenge(3, { phases }).reyna.hp < 200);
    });

    test('without the trick a phase takes nothing back', () => {
      const { reyna, tala } = challenge(0, { phases: [{ hpBelow: 0.66, name: 'x' }] });
      assert.ok(reyna.hp < 200);
      assert.equal(tala.ct, 0);
    });
  });

  describe('Warlord Hadrik', () => {
    const start = ({ weather = 'gale', height = 1, more } = {}) => {
      const hadrik = createBoss('hadrik', 1, 0, more);
      const units = [hero('astrid', 1, 2), hadrik, foe(0, 0)];
      const map = { ...sketchMap('1 1 1', '1 1 1', `1 ${height} 1`), weather };
      return { hadrik, ...stage(units, { map, wheel: BOSSES.hadrik.wheel }) };
    };

    test('turns the weather and his skills with every turn', () => {
      const { grid, units, hadrik } = start();
      assert.equal(grid.tale.nextWeather, 'rain');
      const seen = [1, 2, 3].map(() => {
        const [event] = startTurn(grid, hadrik, units).filter(({ type }) => type === 'weather');
        return [event.weather, event.next, grid.weather, hadrik.skills.join(), !!hadrik.effects.chainLightning];
      });
      assert.deepEqual(seen, [
        ['rain', 'ashfall', 'rain', 'thunder_thrust,undertow', true],
        ['ashfall', 'gale', 'ashfall', 'stormbreak', false],
        ['gale', 'rain', 'gale', 'thunder_thrust', false],
      ]);
      startTurn(grid, units[0], units);
      assert.equal(grid.weather, 'gale', 'the turns of others change nothing');
    });

    test('a laid card sets the first step, weather from elsewhere starts at the beginning', () => {
      const next = (weather) => {
        const { grid, units, hadrik } = start({ weather });
        startTurn(grid, hadrik, units);
        return grid.weather;
      };
      assert.deepEqual([next('rain'), next('ashfall'), next('eclipse')], ['ashfall', 'gale', 'gale']);
    });

    test('the storm listens to whoever stands higher', () => {
      const { grid, units, hadrik } = start({ height: 2 });
      hadrik.ct = 50;
      const events = startTurn(grid, hadrik, units);
      assert.deepEqual([grid.weather, hadrik.ct], ['gale', 30]);
      assert.ok(events.some(({ tag }) => tag === 'THE STORM LISTENS TO ASTRID'));
    });

    test('at the hardest wind it turns with every turn of anybody', () => {
      const { grid, units, hadrik } = start({ more: { phases: [{ hpBelow: 0.2, trick: 'wheel_for_all', name: 'x' }] } });
      hadrik.hp = 80;
      use({ grid, units }, Object.assign(units[0], { gz: 1 }), hadrik);
      startTurn(grid, units[0], units);
      assert.equal(grid.weather, 'rain');
      startTurn(grid, units[2], units);
      assert.equal(grid.weather, 'ashfall');
    });
  });

  describe('the First Falconer', () => {
    const sit = (outcome, more) => {
      const falconer = createBoss('falconer', 4, 4, more);
      falconer.hp = 230;
      falconer.ct = 40;
      const units = [hero('tala', 4, 5), falconer];
      const battle = stage(units);
      battle.grid.tale.phaseDuel = outcome;
      const events = use(battle, ...units);
      return { ...battle, falconer, tala: units[0], events, hp: falconer.hp };
    };

    test('a win costs her 15% of her health, a mark and her time', () => {
      const { falconer, events } = sit('win');
      const [cards] = bySource(events, 'duel');
      assert.equal(cards.amount, Math.round(450 * 0.15));
      assert.deepEqual([falconer.ct, falconer.statuses.marked], [0, 2]);
    });

    test('a draw is a ward for everybody, and what happens if nobody plays', () => {
      const { falconer, tala } = sit('draw');
      assert.deepEqual([falconer.statuses.aegis, tala.statuses.aegis], [2, 2]);
      assert.equal(createTale({ keepsakes: [] }).phaseDuel, 'draw');
    });

    test('a loss brings her a ward, strength and a valkyrie', () => {
      const plain = createBoss('falconer', 0, 0).stats.atk;
      const { falconer, units } = sit('lose');
      assert.deepEqual([falconer.statuses.aegis, falconer.stats.atk], [2, plain + 3]);
      assert.deepEqual([units.at(-1).archetype, units.at(-1).level], ['aether_valkyrie', 11]);
    });

    test('with a real table the rules wait for the outcome', () => {
      const { grid, units, falconer, events } = sit('table');
      assert.equal(ofType(events, 'phase')[0].phase.trick, 'duel');
      assert.equal(falconer.statuses.aegis, 0);
      const more = settlePhaseDuel({ grid, units, unit: falconer, outcome: 'win' });
      assert.equal(more[0].source, 'duel');
    });

    test('at the hardest wind she lays the card herself', () => {
      const phases = [BOSSES.falconer.guise.phases[0], { hpBelow: 0.2, trick: 'lay_card', name: 'x' }];
      const lay = (cardId) => {
        const battle = sit('table', { phases });
        const card = cardId && { cardId, ...LAID_CARDS[cardId] };
        settlePhaseDuel({ ...battle, unit: battle.falconer, outcome: 'draw', card });
        battle.falconer.hp = 91;
        Object.assign(battle.falconer.statuses, { aegis: 0 });
        return { ...battle, events: use(battle, battle.tala, battle.falconer) };
      };
      assert.equal(lay('cloud_koi').grid.weather, 'rain');
      assert.equal(lay('crimson_lancer').units.at(-1).team, 'enemy');
      assert.equal(lay('militia_spear').tala.ct, -20);
      assert.equal(lay('captain_reyna').falconer.borrowed, 'broadside');
      assert.equal(lay('elowen_card').falconer.captainAura.turnHpRegen, 4);
      assert.equal(ofType(lay(null).events, 'phase').length, 1, 'no card, no harm');
      for (const cardId of Object.keys(LAID_CARDS)) lay(cardId);
    });
  });

  describe('the rule of all bosses: a blow stops where the next phase begins, and then it is his turn', () => {
    const sit = (outcome, phases = BOSSES.falconer.guise.phases) => {
      const falconer = createBoss('falconer', 4, 4, { phases });
      const battle = stage([hero('tala', 4, 5, { stats: { atk: 400 } }), falconer]);
      battle.grid.tale.phaseDuel = outcome;
      falconer.ct = -20;
      return { ...battle, falconer, events: use(battle, ...battle.units) };
    };
    const LATER = [BOSSES.falconer.guise.phases[0], { hpBelow: 0.2, trick: 'lay_card', name: 'x' }];

    test('the First Falconer sits down at half her health, and after a draw or a loss she is next', () => {
      const { events, falconer } = sit('table');
      assert.deepEqual([events[0].stopped, events[0].hp, falconer.hp], [true, 224, 224]);
      for (const outcome of ['draw', 'lose']) {
        const { units, falconer: boss } = sit(outcome);
        assert.equal(advanceClock(units), boss, outcome);
      }
    });

    test('whoever wins the game takes that turn from her, even when it brings on her last phase', () => {
      const won = sit('win');
      assert.deepEqual([won.falconer.actsNext, won.falconer.ct], [false, -20]);
      const { grid, units, falconer } = sit('table', LATER);
      falconer.hp = 100;
      settlePhaseDuel({ grid, units, unit: falconer, outcome: 'win' });
      assert.deepEqual([falconer.hp, falconer.phaseIndex, falconer.actsNext], [89, 2, false]);
    });

    test('at the table she can be hurt but not beaten, and nothing else begins', () => {
      const battle = sit('table', LATER);
      const [blow] = use(battle, ...battle.units);
      assert.deepEqual([blow.stopped, battle.falconer.hp, battle.falconer.phaseIndex], [false, 1, 1]);
    });

    test('friends who strike along leave a boss alone who has reached his next phase', () => {
      const helpers = (phases) => {
        const hadrik = createBoss('hadrik', 4, 4, { phases });
        const units = [hero('tala', 4, 5, { stats: { atk: 60 } }), hero('astrid', 3, 5), hero('vaan', 5, 5), hadrik];
        hadrik.hp = 198; // half of it is 195
        return ofType(use(stage(units, { keepsakes: ['everybodys_elbow'] }), units[0], hadrik), 'assist').length;
      };
      assert.deepEqual([helpers([]), helpers([{ hpBelow: 0.5, name: 'x' }])], [2, 0]);
    });

    test('the storm does not give Hadrik back the time he has used up', () => {
      const hadrik = createBoss('hadrik', 1, 0);
      const { grid, units } = stage([hero('astrid', 1, 2), hadrik], { map: sketchMap('1 1 1', '1 1 1', '1 2 1'), wheel: BOSSES.hadrik.wheel });
      hadrik.ct = -60;
      startTurn(grid, hadrik, units);
      assert.equal(hadrik.ct, -60);
    });
  });
});

// ---------------------------------------------------------------------------
describe('what the foes make of it', () => {
  test('on the day the world is upside down they look for low ground', () => {
    // The hero is out of reach, and two ways around the rock are equally long: over a hill or through a hollow.
    const map = sketchMap('1 1 1', '2 1# 0', ...Array(7).fill('1 1 1'));
    const pickHeight = (twist) => {
      const units = [hero('tala', 1, 8), foe(1, 0, { stats: { mov: 2, jmp: 2 } })];
      const { grid } = stage(units, { twist, map });
      const { path } = planEnemyTurn({ grid, units, unit: units[1] });
      return grid.getCell(path.at(-1).gx, path.at(-1).gz).h;
    };
    assert.deepEqual([pickHeight(null), pickHeight('upside_down')], [2, 0]);
  });

  test('nobody lights a keg to warm the company', () => {
    const seen = compare('friendly_flame', (keepsakes) => {
      const units = [hero('tala', 3, 7, { hp: 60 }), hero('astrid', 5, 7, { hp: 60 }), foe(4, 2, { basicSkill: 'basic_bow', stats: { mov: 1 } })];
      const { grid } = stage(units, { keepsakes, map: { ...openField(9, 9), kegs: [{ gx: 4, gz: 6 }] } });
      const { skill, tx, tz } = planEnemyTurn({ grid, units, unit: units[2] });
      return !!skill && tx === 4 && tz === 6;
    });
    assert.deepEqual(seen, { with: false, without: true });
  });
});

/**
 * One turn as the game carries it out: every tile of the walk counts, chests are picked up, trails are left and waiting is
 * waiting. (playTurn() of the helpers knows nothing of a tale.)
 */
function playTaleTurn({ grid, units, rng }) {
  const unit = advanceClock(units);
  const events = startTurn(grid, unit, units);
  const plan = unit.alive ? planEnemyTurn({ grid, units, unit }) : null;
  if (!plan) return { unit, events };
  unit.walkedPath = plan.path;
  for (const { gx, gz } of plan.path.slice(1)) {
    faceToward(unit, gx, gz);
    Object.assign(unit, { gx, gz, moved: true, tilesMovedThisTurn: unit.tilesMovedThisTurn + 1 });
    const event = applyStepSurface(grid, unit, units);
    if (event) events.push(event, ...(event.phaseEvents || []));
    if (!unit.alive) return { unit, events };
  }
  if (unit.team === 'player') collectChestAt(grid, unit);
  if (plan.skill) {
    faceToward(unit, plan.tx, plan.tz);
    events.push(...resolveSkill({ grid, units, attacker: unit, skill: plan.skill, gx: plan.tx, gz: plan.tz, rng }).events);
  } else {
    events.push(...applyWaitBonus(unit, { grid, units }).events);
  }
  leaveTrail({ grid, units, unit });
  return { unit, events };
}

describe('whole battles', () => {
  const IN_BATTLE = Object.values(KEEPSAKES).filter(({ acts }) => acts === 'battle').map(({ id }) => id);

  test('random sets of ten keepsakes end, and make sense after every turn', () => {
    const rng = createRng(77);
    const roll = (list) => list[Math.floor(rng() * list.length)];
    const heroIds = ['tala', 'kaelen', 'astrid', 'elowen', 'corvus'];
    let decided = 0;
    for (let battle = 0; battle < 40; battle++) {
      const keepsakes = [...new Set(Array.from({ length: 10 }, () => roll(IN_BATTLE)))];
      const twist = roll([null, ...Object.keys(TWISTS)]);
      const fieldId = roll(Object.keys(FIELD_TILES).filter((id) => id !== 'bridge_ruins'));
      const [heroTiles, foeTiles] = ['heroes', 'foes'].map((side) => FIELD_TILES[fieldId][side].map(([gx, gz]) => ({ gx, gz })));
      const goal = roll([{ kind: 'rout' }, { kind: 'captain' }, { kind: 'hold', rounds: 5 }, { kind: 'chests' }, { kind: 'reach', ...foeTiles[0] }]);
      const quirks = battle % 3 === 0 ? [roll(Object.keys(QUIRKS)), roll(Object.keys(QUIRKS))] : [];
      const cardId = roll(Object.keys(LAID_CARDS));
      const laid = [{ cardId, ...LAID_CARDS[cardId] }];
      const spawns = ['storm_halberdier', 'tempest_harpy', 'imperial_sapper', 'sky_alchemist'].map((archetype, i) => ({ archetype, ...foeTiles[i], level: 7 }));
      const foes = dressFoes(spawns, { twist, elite: quirks.length > 0 ? { name: roll(ELITE_NAMES), quirks } : null });
      const map = dressMap(BATTLE_MAPS[fieldId], { foes: spawns, heroTiles, goal, twist, quirks, keepsakes, laid, random: rng });
      const crew = heroIds.map((id, i) => createHero({ id, ...(heroTiles[i] || heroTiles[0]), level: 7 }));
      const units = [...crew.slice(0, 4), ...foes.map((spawn, i) => createEnemyUnit(spawn, i))];
      const { grid } = stage(units, { map, keepsakes, twist, goal, laid, figureLevel: 7, buttons: 40, understudy: crew[4] });

      const about = `battle ${battle}: ${fieldId}, ${goal.kind}, ${twist}, ${cardId}, ${quirks}, ${keepsakes}`;
      const seen = new Set();
      let turns = 0;
      while (!getBattleResult(units, grid) && turns < 300) {
        const { unit, events } = playTaleTurn({ grid, units, rng });
        turns += 1;
        if (seen.has(unit.id)) {
          seen.clear();
          tickSurfaces(grid, units);
          turnRound({ grid, units, random: rng });
        }
        seen.add(unit.id);
        assert.ok(events.length < 90, `${about}: ${events.length} events in one turn`);
        const tiles = units.filter(({ alive }) => alive).map(({ gx, gz }) => tileKey(gx, gz));
        assert.equal(new Set(tiles).size, tiles.length, `${about}: two on one tile`);
        assert.equal(new Set(units.map(({ id }) => id)).size, units.length, `${about}: two with one id`);
        for (const u of units) {
          assert.ok(Number.isFinite(u.hp) && u.hp >= 0 && u.hp <= u.stats.maxHp && u.alive === u.hp > 0, `${about}: ${u.id} ${u.hp}`);
          assert.ok(Number.isFinite(u.ct) && Number.isFinite(u.mp) && u.mp >= 0 && u.mp <= u.stats.maxMp, `${about}: ${u.id}`);
        }
      }
      if (getBattleResult(units, grid)) decided += 1;
    }
    assert.equal(decided, 40);
  });

  test('the clock moves on when everybody is late', () => {
    const units = [hero('tala', 4, 7, { ct: -60 }), foe(1, 1, { ct: -100 })];
    assert.equal(advanceClock(units), units[0]);
  });
});
