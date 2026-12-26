// What a battle takes from the campaign and what it gives back: src/battle/encounter.js and the arena waves.

import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import {
  bookEvent,
  createBattleStats,
  createEncounterUnits,
  earnExp,
  finishWalk,
  gainValor,
  getPhaseWeather,
  grantChestLoot,
  placeParty,
  settleVictory,
  tickRound,
} from '../src/battle/encounter.js';
import { createEnemyUnit, createGrid, resolveSkill } from '../src/battle/rules.js';
import { createArenaWave } from '../src/data/arena.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { CONTRACTS, VETERAN_LEVELS } from '../src/data/contracts.js';
import { SKILLS } from '../src/data/roster.js';
import { CAPTAIN_AURAS } from '../src/data/skillTrees.js';
import { CampaignState, DIFFICULTY_MODES } from '../src/state.js';
import { createFighter, openField } from './helpers/battle.mjs';
import { installStorage } from './helpers/browserless.mjs';

const [CHAPTER_1] = CHAPTERS;
let campaign;

beforeEach(() => {
  installStorage();
  campaign = new CampaignState();
  campaign.unlockChapterHeroes(1);
});

/** A battle that has just begun, as the game keeps it. */
function startBattle({ def = CHAPTER_1, kind = 'chapter', party = ['tala', 'kaelen'], ...more } = {}) {
  const encounter = { kind, def, party, ...more };
  const { units, captainId, valor } = createEncounterUnits(campaign, encounter);
  return {
    encounter, units, valor, squadCaptainId: captainId, battleStats: createBattleStats(units),
    heroKoCount: 0, playerTurns: 0, valorUsedCount: 0, battleExpTotal: 0,
  };
}

describe('the start of a battle', () => {
  test('chapters give heroes the tile that is meant for them, and everybody else a free one', () => {
    const placed = placeParty(campaign, CHAPTER_1, ['astrid', 'tala']);
    const spawnOf = (id) => CHAPTER_1.heroSpawns.find((spawn) => spawn.id === id);
    for (const { id, gx, gz } of placed) if (spawnOf(id)) assert.deepEqual([gx, gz], [spawnOf(id).gx, spawnOf(id).gz]);
    assert.equal(new Set(placed.map(({ gx, gz }) => `${gx},${gz}`)).size, placed.length);
  });

  test('contracts fill their spots in the order of the party', () => {
    const contract = CONTRACTS[0];
    const placed = placeParty(campaign, contract, ['kaelen', 'tala']);
    assert.deepEqual(placed, [
      { id: 'kaelen', ...contract.deploySpots[0] },
      { id: 'tala', ...contract.deploySpots[1] },
    ]);
  });

  test('nobody fights who has not joined, and no more than the map has room for', () => {
    assert.deepEqual(placeParty(campaign, CHAPTER_1, ['tala', 'corvus']).map(({ id }) => id), ['tala']);
    campaign.unlockedHeroes = ['tala', 'kaelen', 'astrid', 'lucian', 'elowen', 'corvus'];
    assert.equal(placeParty(campaign, CHAPTER_1, campaign.unlockedHeroes).length, CHAPTER_1.maxParty);
  });

  test('veteran contracts bring stronger enemies', () => {
    const [def] = CONTRACTS;
    const levels = (veteran) => startBattle({ def, kind: 'contract', veteran }).units.filter((u) => !u.heroId).map((u) => u.level);
    assert.deepEqual(levels(true), levels(false).map((level) => level + VETERAN_LEVELS));
  });
});

describe('the difficulty mode', () => {
  const { story, tactical, veteran } = DIFFICULTY_MODES;
  const chapter = (id) => CHAPTERS.find((def) => def.id === id);
  const strengthOf = ({ stats, dmgMult }) => [stats.maxHp, stats.spd, dmgMult];

  /** The first foe of a battle as the campaign's mode makes him, and as `mode` should. */
  function assertStrength(def, mode, note) {
    const spawn = def.enemies[0];
    const [foe] = startBattle({ def }).units.filter((unit) => !unit.heroId);
    const extraLevels = foe.level - spawn.level;
    assert.deepEqual(strengthOf(foe), strengthOf(createEnemyUnit(spawn, 0, extraLevels, mode)), note);
  }

  test('Veteran spares the opening and is in earnest once Chapter I is won', () => {
    campaign.setDifficulty('veteran');
    const [contract] = CONTRACTS;
    const opening = { ...veteran, ...veteran.opening };
    assertStrength(chapter(1), opening, 'Chapter I');
    assertStrength(contract, opening, 'whatever can be fought before it');
    campaign.completedChapters = [1];
    assertStrength(chapter(2), veteran, 'Chapter II');
    assertStrength(contract, veteran, 'a contract after Chapter I');
    assertStrength(createArenaWave(1), veteran, 'the arena');
    assertStrength(chapter(1), opening, 'Chapter I once more');
  });

  test('New Game+, which is always Veteran, adds levels to the milder strength and not to the full one', () => {
    campaign.completedChapters = [1];
    campaign.world.ngPlusCount = 1;
    campaign.setDifficulty('veteran');
    assertStrength(chapter(2), { ...veteran, ...veteran.opening });
    const [foe] = startBattle({ def: chapter(2) }).units.filter((unit) => !unit.heroId);
    assert.equal(foe.level, chapter(2).enemies[0].level + 2);
  });

  test('Story and Tactical are the same from the first battle to the last', () => {
    for (const mode of [story, tactical]) {
      campaign.setDifficulty(mode.id);
      for (const done of [[], [1, 2, 3]]) {
        campaign.completedChapters = done;
        assertStrength(chapter(1), mode, mode.id);
        assertStrength(chapter(8), mode, mode.id);
      }
    }
  });

  test('help that a boss calls in the middle of a battle follows it', () => {
    const valerius = chapter(8);
    campaign.completedChapters = [1, 2, 3, 7];
    for (const mode of [story, tactical, veteran]) {
      campaign.setDifficulty(mode.id);
      const { units } = startBattle({ def: valerius });
      const boss = units.find((unit) => unit.isBoss);
      const known = new Set(units);
      const hero = createFighter({ team: 'player', gx: boss.gx, gz: boss.gz + 1, stats: { atk: 2000 } });
      const grid = createGrid(valerius.map);
      resolveSkill({ grid, units, attacker: hero, skill: SKILLS.basic_melee, gx: boss.gx, gz: boss.gz, rng: () => 0.99 });
      const [helper] = units.filter((unit) => !known.has(unit));
      const [spawn] = boss.phases[0].summon;
      assert.deepEqual(strengthOf(helper), strengthOf(createEnemyUnit(spawn, 0, 0, mode)), mode.id);
    }
  });

  test('is described with the numbers it has', () => {
    const percent = (factor) => `${Math.round(Math.abs(factor - 1) * 100)}%`;
    assert.match(story.blurb, new RegExp(`${percent(story.enemyHpMult)} less HP and deal ${percent(story.enemyDmgMult)} less damage`));
    assert.match(veteran.blurb, new RegExp(`from Chapter II on, foes have ${percent(veteran.enemyHpMult)} more HP, deal ${percent(veteran.enemyDmgMult)} more damage and are faster`));
    assert.ok(veteran.opening.enemyHpMult > 1 && veteran.opening.enemyDmgMult > 1);
    assert.match(veteran.blurb, /In Chapter I, and in New Game\+, where foes gain levels, the difference is small/);
    for (const mode of [story, veteran]) {
      if (mode.goldMult > 1.2) assert.ok(mode.blurb.includes(`+${percent(mode.goldMult)} Gold`));
      if (mode.expMult > 1.2) assert.ok(mode.blurb.includes(`+${percent(mode.expMult)} EXP`));
    }
  });
});

describe('on the way', () => {
  test('a round is over when somebody has a second turn', () => {
    const grid = createGrid(openField(3, 1));
    const [a, b] = [createFighter({ gx: 0 }), createFighter({ gx: 2 })];
    grid.surfaces.set('1,0', { kind: 'burning', turns: 1 });
    const seen = new Set();
    assert.ok(!tickRound(grid, [a, b], a, seen));
    assert.ok(!tickRound(grid, [a, b], b, seen));
    assert.ok(tickRound(grid, [a, b], a, seen), 'the fire has gone out');
    assert.deepEqual([...seen], [a.id]);
  });

  test('a walk ends on its last tile and counts its steps', () => {
    const grid = createGrid(openField(4, 1));
    const unit = createFighter({ team: 'player' });
    const found = finishWalk(grid, [unit], unit, [{ gx: 0, gz: 0 }, { gx: 1, gz: 0 }, { gx: 2, gz: 0 }]);
    assert.deepEqual(found, { chest: null, scorch: null });
    assert.deepEqual([unit.gx, unit.gz, unit.moved, unit.tilesMovedThisTurn], [2, 0, true, 2]);
  });

  test('after a walk around a corner a unit looks where its last step went', () => {
    const grid = createGrid(openField(4, 4));
    const end = (...tiles) => {
      const unit = createFighter({ team: 'player', gx: 0, gz: 0, dir: { x: 0, z: -1 } });
      finishWalk(grid, [unit], unit, tiles.map(([gx, gz]) => ({ gx, gz })));
      return unit.dir;
    };
    assert.deepEqual(end([0, 0], [1, 0], [2, 0], [2, 1]), { x: 0, z: 1 });
    assert.deepEqual(end([0, 0], [0, 1], [0, 2], [1, 2]), { x: 1, z: 0 });
    assert.deepEqual(end([0, 0]), { x: 0, z: -1 }, 'who stays keeps looking the same way');
  });

  test('a boss phase only changes a clear sky', () => {
    assert.equal(getPhaseWeather('rain', 'highland'), null);
    assert.equal(getPhaseWeather('clear', 'highland'), 'gale');
    assert.equal(getPhaseWeather('clear', 'canyon'), 'gale');
    assert.equal(getPhaseWeather('clear', 'citadel'), 'eclipse');
  });

  test('chests pay gold and shards', () => {
    const [gold, shards] = [campaign.gold, campaign.world.shards || 0];
    assert.deepEqual(grantChestLoot(campaign, { gold: 40, shards: 2 }), ['+40 G', '+2 Sky-Shards']);
    assert.deepEqual([campaign.gold, campaign.world.shards], [gold + 40, shards + 2]);
  });

  test('what a battle turns up can be used at once, and goes back when the battle is not won', () => {
    const { consumables } = campaign.world;
    consumables.healing_draught = 9; // the pouch is full: the next one is paid in gold
    const purse = () => [campaign.gold, campaign.world.shards, consumables.remedy_herb ?? 0, campaign.inventory.length];
    const before = purse();
    const open = () => {
      grantChestLoot(campaign, { gold: 40, shards: 2, consumable: 'remedy_herb', item: 'flintlock_saber' });
      grantChestLoot(campaign, { consumable: 'healing_draught' });
      bookEvent(campaign, startBattle(), { type: 'steal', amount: 25 });
    };
    open();
    assert.ok(purse().every((n, i) => n > before[i]));
    campaign.returnFinds();
    assert.deepEqual(purse(), before);
    campaign.returnFinds();
    assert.deepEqual(purse(), before, 'only once');

    open();
    const reloaded = new CampaignState();
    reloaded.load();
    assert.equal(reloaded.gold, before[0], 'the same when the page is closed in the middle');

    campaign.useConsumable('remedy_herb');
    campaign.returnFinds();
    assert.deepEqual(purse(), before, 'nothing is taken that is no longer there');
  });

  test('a victory keeps what the battle has turned up', () => {
    const battle = startBattle();
    grantChestLoot(campaign, { gold: 40, shards: 2 });
    settleVictory(campaign, battle);
    const { gold } = campaign;
    campaign.returnFinds();
    assert.equal(campaign.gold, gold);
  });

  test('Valor stops at its brim', () => {
    const battle = { valor: 95 };
    gainValor(battle, 20);
    assert.equal(battle.valor, 100);
  });

  test('blows are booked for whoever struck them, and lost heroes are counted', () => {
    const battle = startBattle();
    const [tala, kaelen] = battle.units;
    const foe = battle.units.find((unit) => !unit.heroId);
    bookEvent(campaign, battle, { type: 'damage', unit: foe, amount: 30, killed: true }, tala);
    bookEvent(campaign, battle, { type: 'assist', unit: foe, ally: kaelen, amount: 12, killed: false }, tala);
    bookEvent(campaign, battle, { type: 'heal', unit: tala, amount: 9 }, kaelen);
    bookEvent(campaign, battle, { type: 'damage', unit: tala, amount: 99, killed: true }, foe);
    assert.deepEqual(battle.battleStats, {
      tala: { damage: 30, healing: 0, kills: 1 },
      kaelen: { damage: 12, healing: 9, kills: 0 },
    });
    assert.equal(battle.heroKoCount, 1);
  });

  test('a hero counts as lost however the last blow came', () => {
    const battle = startBattle();
    const [tala, kaelen] = battle.units;
    const foe = battle.units.find((unit) => !unit.heroId);
    bookEvent(campaign, battle, { type: 'reaction', unit: tala, actor: foe, amount: 99, killed: true }, tala);
    bookEvent(campaign, battle, { type: 'assist', unit: kaelen, ally: foe, amount: 99, killed: true }, foe);
    assert.equal(battle.heroKoCount, 2);
  });

  test('EXP makes a hero grow in the middle of a battle', () => {
    const battle = startBattle();
    const [tala] = battle.units;
    const { maxHp } = tala.stats;
    tala.mp = 0;
    earnExp(campaign, battle, tala, 100);
    assert.equal(battle.battleExpTotal, 100);
    assert.equal(tala.level, campaign.heroes.tala.level);
    assert.ok(tala.level > 1 && tala.stats.maxHp > maxHp);
    assert.equal(tala.mp, tala.stats.maxMp);
  });

  test('a new level does not take the captain’s bonus away', () => {
    campaign.setSquadCaptain('astrid');
    const battle = startBattle({ party: ['astrid', 'tala'] });
    const tala = battle.units.find((unit) => unit.heroId === 'tala');
    const getBonus = () => {
      const { total } = campaign.getHeroComputedStats('tala');
      return Object.keys(total).filter((stat) => tala.stats[stat] !== total[stat]).map((stat) => [stat, tala.stats[stat] - total[stat]]);
    };
    const promised = Object.entries(CAPTAIN_AURAS.astrid.statBonus).sort();
    assert.deepEqual(getBonus().sort(), promised);
    earnExp(campaign, battle, tala, 100);
    assert.ok(tala.level > 1);
    assert.deepEqual(getBonus().sort(), promised);
  });
});

describe('a victory', () => {
  test('pays the chapter, skill points and the bonus for losing nobody', () => {
    const battle = startBattle();
    battle.battleStats.tala = { damage: 80, healing: 0, kills: 2 };
    const gold = campaign.gold;
    const sp = campaign.heroes.kaelen.sp || 0;
    const rewards = settleVictory(campaign, battle);
    assert.deepEqual(rewards.spGrants, { tala: 45, kaelen: 25 });
    assert.equal(rewards.mvp.heroId, 'tala');
    assert.ok(rewards.bonusObjective);
    assert.ok(campaign.completedChapters.includes(1));
    assert.ok(campaign.gold >= gold + rewards.goldEarned);
    assert.ok(campaign.heroes.kaelen.sp >= sp + 25);
  });

  test('is saved once, when everything is paid', () => {
    const battle = startBattle();
    let saves = 0;
    const save = campaign.save.bind(campaign);
    campaign.save = (...slot) => {
      if (campaign.batchDepth === 0) saves += 1;
      return save(...slot);
    };
    settleVictory(campaign, battle);
    assert.equal(saves, 1);
  });

  test('pays no bonus when a hero fell', () => {
    const battle = startBattle({ def: { ...CHAPTER_1, bonusObjective: null } });
    battle.heroKoCount = 1;
    assert.equal(settleVictory(campaign, battle).bonusObjective, null);
  });

  test('time goes on after a battle, but not between the waves of the arena', () => {
    for (const [kind, isLater] of [['chapter', true], ['arena', false]]) {
      const battle = startBattle();
      Object.assign(battle.encounter, { kind, wave: 1 });
      const { hour } = campaign.world;
      settleVictory(campaign, battle);
      assert.equal(campaign.world.hour !== hour, isLater, kind);
    }
  });
});

describe('arena waves', () => {
  test('grow in level, fit their maps and bring a champion every third time', () => {
    const waves = Array.from({ length: 12 }, (_, i) => createArenaWave(i + 1));
    for (const [i, { map, enemies, heroSpawns, maxParty }] of waves.entries()) {
      assert.ok(maxParty <= heroSpawns.length);
      for (const { gx, gz } of enemies) assert.ok(map.cells[gz]?.[gx], `wave ${i + 1} at ${gx},${gz}`);
      if (i > 0) assert.ok(enemies[1].level >= waves[i - 1].enemies[1].level);
    }
    const [champion, companion] = waves[2].enemies;
    assert.equal(champion.level, companion.level + 1);
  });

  test('give every challenger a tile of its own to stand on, away from the heroes', () => {
    for (let wave = 1; wave <= 24; wave++) {
      const { map, enemies, heroSpawns } = createArenaWave(wave);
      const places = [...enemies, ...heroSpawns].map(({ gx, gz }) => `${gx},${gz}`);
      assert.equal(new Set(places).size, places.length, `wave ${wave}`);
      const grid = createGrid(map);
      for (const { gx, gz } of enemies) assert.ok(grid.isWalkable(gx, gz), `wave ${wave} at ${gx},${gz}`);
    }
  });
});
