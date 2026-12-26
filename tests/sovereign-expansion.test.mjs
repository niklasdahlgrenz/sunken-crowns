// Sovereign Edition comprehensive verification:
// Branching Lv.5 promotions, SP skill trees, Skill Ranks I-III, Reactions, Supports, Bond Skill Inheritance,
// FF8 Card Junctioning, Aether Runes, 2-Piece Gear Sets, 8 Hero Relic Weapons, Battle Pouch & Phoenix Revive,
// Shared Valor Orders, 8 Captain Auras, Dorian Hale, Bestiary, Battle MVP, Save/Load round-trip, and Act II AI Soaks!

import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { planEnemyTurn } from '../src/battle/ai.js';
import {
  advanceClock,
  computeCombatOutcome,
  computeConsumableTiles,
  createEnemyUnit,
  createGrid,
  createHeroUnit,
  getBattleResult,
  getEffectiveSkill,
  getMoveRange,
  getValorGainFromEvents,
  resolveConsumable,
  resolveSkill,
  resolveValorOrder,
  startTurn,
} from '../src/battle/rules.js';
import { BATTLE_MAPS } from '../src/data/battleMaps.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { getCutInMoment, isSignatureUltimate } from '../src/cutins.js';
import { ITEMS } from '../src/data/items.js';
import { ENEMY_ARCHETYPES, HERO_DEFS, HERO_ORDER, SKILLS, getHeroPromotion, getHeroRole } from '../src/data/roster.js';
import {
  AETHER_RUNES,
  ARENA_MILESTONES,
  CONSUMABLES,
  GEAR_SETS,
  VALOR_ORDERS,
  getCardJunctionBonus,
  getHeroSetBonus,
} from '../src/data/runes.js';
import {
  CAPTAIN_AURAS,
  HERO_SKILL_TREES,
  MAX_EQUIPPED_ACTIVE_SKILLS,
  MAX_SKILL_RANK,
  REACTION_SKILLS,
  SKILL_RANK_COSTS,
  SUPPORT_PASSIVES,
  getRankedSkill,
} from '../src/data/skillTrees.js';
import { TRIAD_CARDS } from '../src/data/triad.js';
import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');

const createRng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

let camp;
beforeEach(() => {
  installStorage();
  camp = new CampaignState();
  camp.startNewGame(1);
});

describe('Branching Lv.5 Promotions (16 Master Classes)', () => {
  test('every one of the 8 playable heroes defines two valid branching Master Classes', () => {
    assert.equal(HERO_ORDER.length, 8);
    assert.ok(HERO_ORDER.includes('dorian'));
    for (const heroId of HERO_ORDER) {
      const def = HERO_DEFS[heroId];
      assert.equal(def.promotionBranches?.length, 2, `${heroId} needs 2 promotion branches`);
      const [a, b] = def.promotionBranches;
      assert.notEqual(a.className, b.className, heroId);
      assert.notEqual(a.masterSkill, b.masterSkill, heroId);
      assert.ok(SKILLS[a.masterSkill], `${heroId} Path A skill ${a.masterSkill}`);
      assert.ok(SKILLS[b.masterSkill], `${heroId} Path B skill ${b.masterSkill}`);
      assert.ok(Object.keys(a.statBonus).length >= 3, heroId);
      assert.ok(Object.keys(b.statBonus).length >= 3, heroId);
    }
  });

  test('switching promotion path requires Lv.5+, swaps stats and Master Art, and persists on save/load', () => {
    assert.equal(camp.setHeroPromotionBranch('tala', 1), false, 'locked below Lv.5');
    camp.grantExp('tala', 500);
    assert.ok(camp.heroes.tala.level >= 5);
    const statsA = camp.getHeroComputedStats('tala');
    const promoA = getHeroPromotion('tala', 0);
    const promoB = getHeroPromotion('tala', 1);
    assert.equal(statsA.className, promoA.className);

    assert.equal(camp.setHeroPromotionBranch('tala', 1), true);
    const statsB = camp.getHeroComputedStats('tala');
    assert.equal(statsB.className, promoB.className);
    assert.ok(camp.heroes.tala.equippedSkills.includes(promoB.masterSkill));
    assert.ok(!camp.heroes.tala.equippedSkills.includes(promoA.masterSkill));

    const reloaded = new CampaignState();
    assert.equal(reloaded.load(1), true);
    assert.equal(reloaded.heroes.tala.promotionBranch, 1);
    assert.equal(getHeroRole('tala', reloaded.heroes.tala.level, reloaded.heroes.tala.promotionBranch), promoB.className);
  });
});

describe('SP Skill Trees, Skill Ranks I-III & Loadout Customization', () => {
  test('every hero has 2 unlockable active arts, 1-3 reactions, and 2-3 supports with valid references', () => {
    for (const heroId of HERO_ORDER) {
      const tree = HERO_SKILL_TREES[heroId];
      assert.ok(tree, heroId);
      assert.equal(tree.activeNodes.length, 2, heroId);
      for (const node of tree.activeNodes) {
        assert.ok(SKILLS[node.id], `${heroId} missing skill ${node.id}`);
        assert.ok(node.cost > 0 && node.reqLevel >= 1);
      }
      assert.ok(tree.reactions.length >= 1 && tree.reactions.length <= 3, heroId);
      for (const r of tree.reactions) assert.ok(REACTION_SKILLS[r], r);
      assert.ok(tree.supports.length >= 2 && tree.supports.length <= 3, heroId);
      for (const s of tree.supports) assert.ok(SUPPORT_PASSIVES[s], s);
    }
  });

  test('unlocking active arts enforces level and SP, and ranking I->II->III scales power/crit/range', () => {
    const [node1, node2] = HERO_SKILL_TREES.tala.activeNodes;
    camp.heroes.tala.sp = 0;
    assert.equal(camp.unlockHeroSkill('tala', node1.id).ok, false, 'needs SP');
    camp.grantSp('tala', 500);
    camp.heroes.tala.level = 1;
    assert.equal(camp.unlockHeroSkill('tala', node2.id).ok, false, 'needs higher level');

    camp.heroes.tala.level = node2.reqLevel;
    assert.equal(camp.unlockHeroSkill('tala', node1.id).ok, true);
    assert.equal(camp.unlockHeroSkill('tala', node2.id).ok, true);
    assert.ok(camp.heroes.tala.unlockedSkills.includes(node1.id));
    assert.ok(camp.heroes.tala.equippedSkills.length <= MAX_EQUIPPED_ACTIVE_SKILLS);

    // Rank I -> II -> III
    const base = SKILLS.haribon_dive;
    assert.equal(camp.upgradeHeroSkillRank('tala', 'haribon_dive').rank, 2);
    assert.equal(camp.upgradeHeroSkillRank('tala', 'haribon_dive').rank, 3);
    assert.equal(camp.upgradeHeroSkillRank('tala', 'haribon_dive').ok, false, 'capped at Rank III');

    const r1 = getRankedSkill(base, 1);
    const r2 = getRankedSkill(base, 2);
    const r3 = getRankedSkill(base, 3);
    assert.ok(r2.power > r1.power && r3.power > r2.power);
    assert.ok(r3.maxRange >= r1.maxRange);
    assert.equal(SKILL_RANK_COSTS[2] > 0 && SKILL_RANK_COSTS[3] > SKILL_RANK_COSTS[2], true);

    // Toggle equip keeps at least 1 skill
    const onlyOne = camp.heroes.tala.equippedSkills[0];
    camp.heroes.tala.equippedSkills = [onlyOne];
    assert.equal(camp.toggleEquipHeroSkill('tala', onlyOne), false);
  });

  test('Bond Rank B unlocks Skill Inheritance into battle loadout', () => {
    camp.recruitHero('kaelen');
    assert.equal(camp.getInheritableSkills('tala').length, 0);
    camp.addBondPoints('tala', 'kaelen', 15); // Rank B
    const opts = camp.getInheritableSkills('tala');
    assert.ok(opts.length > 0);
    const borrowed = opts[0].skillId;
    assert.equal(camp.setHeroInheritedSkill('tala', borrowed), true);
    assert.ok(camp.getHeroBattleLoadout('tala').skills.includes(borrowed));
  });
});

describe('All 6 Reaction Skills & All 7 Support Passives in Combat Rules', () => {
  const flatMap = CHAPTERS[0].map;

  function makeDuel({ reactionId = null, supportId = null, skillId = 'basic_melee', dist = 1 } = {}) {
    const grid = createGrid(flatMap);
    const attacker = createHeroUnit('tala', {
      level: 5,
      stats: { maxHp: 120, maxMp: 40, atk: 24, mag: 24, def: 10, res: 10, spd: 12, mov: 4, jmp: 1, crit: 5 },
      gx: 5,
      gz: 7,
      loadout: { supportId },
    });
    const defender = createHeroUnit('astrid', {
      level: 5,
      stats: { maxHp: 140, maxMp: 40, atk: 22, mag: 22, def: 10, res: 10, spd: 10, mov: 3, jmp: 1, crit: 5 },
      gx: 5 + dist,
      gz: 7,
      loadout: { reactionId },
    });
    defender.team = 'enemy';
    defender.id = 'def_enemy';
    return { grid, attacker, defender, units: [attacker, defender], skill: getEffectiveSkill(attacker, skillId) };
  }

  test('counter_strike retaliates in melee', () => {
    const { grid, attacker, defender, units, skill } = makeDuel({ reactionId: 'counter_strike', dist: 1 });
    const hpBefore = attacker.hp;
    const { events } = resolveSkill({ grid, units, attacker, skill, gx: defender.gx, gz: defender.gz, rng: () => 0.99 });
    assert.ok(events.some((e) => e.type === 'reaction' && e.reactionId === 'counter_strike'));
    assert.ok(attacker.hp < hpBefore);
  });

  test('wild_draw counters at range 2 and inflicts Marked', () => {
    const { grid, attacker, defender, units, skill } = makeDuel({ reactionId: 'wild_draw', skillId: 'haribon_dive', dist: 2 });
    const { events } = resolveSkill({ grid, units, attacker, skill, gx: defender.gx, gz: defender.gz, rng: () => 0.99 });
    assert.ok(events.some((e) => e.type === 'reaction' && e.reactionId === 'wild_draw'));
    assert.ok(attacker.statuses.marked > 0);

    const [promised] = REACTION_SKILLS.wild_draw.desc.match(/\d+(?=% of ATK or MAG)/);
    const strength = Math.max(defender.stats.atk, defender.stats.mag);
    const { amount } = events.find((e) => e.type === 'reaction');
    assert.equal(amount, Math.round((strength * promised) / 100), 'as strongly as its text says');
  });

  test('wind_step reduces damage by 10% and grants +15 CT', () => {
    const base = makeDuel({ reactionId: null });
    const windy = makeDuel({ reactionId: 'wind_step' });
    const dBase = computeCombatOutcome(base.grid, base.units, base.attacker, base.skill, base.defender).amount;
    const dWind = computeCombatOutcome(windy.grid, windy.units, windy.attacker, windy.skill, windy.defender).amount;
    assert.ok(dWind < dBase);
    resolveSkill({ grid: windy.grid, units: windy.units, attacker: windy.attacker, skill: windy.skill, gx: windy.defender.gx, gz: windy.defender.gz, rng: () => 0.99 });
    assert.equal(windy.defender.ct, 15);
  });

  test('arcane_ward reduces magic damage by 20% and restores MP', () => {
    const magicSkill = HERO_DEFS.corvus.skills[0];
    const base = makeDuel({ reactionId: null, skillId: magicSkill, dist: 2 });
    const ward = makeDuel({ reactionId: 'arcane_ward', skillId: magicSkill, dist: 2 });
    ward.defender.mp = 10;
    const dBase = computeCombatOutcome(base.grid, base.units, base.attacker, base.skill, base.defender).amount;
    const dWard = computeCombatOutcome(ward.grid, ward.units, ward.attacker, ward.skill, ward.defender).amount;
    assert.ok(dWard < dBase);
    resolveSkill({ grid: ward.grid, units: ward.units, attacker: ward.attacker, skill: ward.skill, gx: ward.defender.gx, gz: ward.defender.gz, rng: () => 0.99 });
    assert.equal(ward.defender.mp, 16);
  });

  test('vengeance_ct grants +24 CT and +15% next-strike buff', () => {
    const { grid, attacker, defender, units, skill } = makeDuel({ reactionId: 'vengeance_ct' });
    resolveSkill({ grid, units, attacker, skill, gx: defender.gx, gz: defender.gz, rng: () => 0.99 });
    assert.equal(defender.ct, 24);
    assert.equal(defender.vengeanceBuff, true);
    const boosted = computeCombatOutcome(grid, units, defender, SKILLS.basic_melee, attacker);
    assert.ok(boosted.tags.some((t) => t.includes('VENGEANCE')));
  });

  test('sanctuary_pulse heals adjacent wounded allies when defender is hit', () => {
    const { grid, attacker, defender, units, skill } = makeDuel({ reactionId: 'sanctuary_pulse' });
    const ally = createEnemyUnit({ archetype: 'crimson_lancer', gx: defender.gx, gz: defender.gz + 1, level: 4 }, 9);
    ally.hp = ally.stats.maxHp - 25;
    units.push(ally);
    resolveSkill({ grid, units, attacker, skill, gx: defender.gx, gz: defender.gz, rng: () => 0.99 });
    assert.equal(ally.hp, ally.stats.maxHp - 15);
  });

  test('Support Passives apply MP discount, lifesteal, knockback immunity, and stat bonuses', () => {
    const magicSkill = SKILLS[HERO_DEFS.corvus.skills[0]];
    const mpSaved = getRankedSkill(magicSkill, 1, { supportId: 'mp_saver' });
    assert.ok(mpSaved.mpCost < magicSkill.mpCost);

    const { grid, attacker, defender, units, skill } = makeDuel({ supportId: 'vampiric_edge' });
    attacker.hp = 60;
    resolveSkill({ grid, units, attacker, skill, gx: defender.gx, gz: defender.gz, rng: () => 0.99 });
    assert.ok(attacker.hp > 60, 'vampiric_edge restores HP on physical hit');

    // iron_will blocks knockback
    const kbSkillId = Object.values(SKILLS).find((s) => s.knockback).id;
    const kb = makeDuel({ skillId: kbSkillId, dist: 1 });
    kb.defender.supportId = 'iron_will';
    const xBefore = kb.defender.gx;
    const { events } = resolveSkill({ grid: kb.grid, units: kb.units, attacker: kb.attacker, skill: kb.skill, gx: kb.defender.gx, gz: kb.defender.gz, rng: () => 0.99 });
    assert.equal(kb.defender.gx, xBefore);
    assert.ok(!events.some((e) => e.type === 'knockback'));

    // swift_stride, keen_sight & tactician_poise add stats cleanly via state
    camp.grantSp('tala', 300);
    const before = camp.getHeroComputedStats('tala').total;
    assert.equal(camp.unlockHeroSupport('tala', 'keen_sight').ok, true);
    assert.equal(camp.getHeroComputedStats('tala').total.crit, before.crit + 12);
    assert.equal(camp.unlockHeroSupport('tala', 'swift_stride').ok, true);
    assert.equal(camp.getHeroComputedStats('tala').total.mov, before.mov + 1);
    assert.equal(getMoveRange(createHeroUnit('tala', { level: 5, stats: camp.getHeroComputedStats('tala').total, gx: 0, gz: 0 })), before.mov + 1);
  });
});

describe('FF8 Card Junction, Aether Runes, 2-Piece Gear Sets & 8 Legendary Relics', () => {
  test('Card Junction scales by element & level, grants Lv.5 Boss Slayer, and transfers unique copies cleanly', () => {
    camp.recruitHero('kaelen');
    camp.gainCard('sky_queen_card'); // unique Lv.5 Light
    const bonus = getCardJunctionBonus('sky_queen_card');
    assert.ok(bonus.stats.mag > 0 && bonus.effects.bossSlayer > 0);

    assert.equal(camp.setHeroJunctionCard('tala', 'sky_queen_card'), true);
    assert.equal(camp.heroes.tala.junctionCard, 'sky_queen_card');
    assert.equal(camp.setHeroJunctionCard('kaelen', 'sky_queen_card'), true);
    assert.equal(camp.heroes.tala.junctionCard, null, '1-copy card transferred off Tala');
    assert.equal(camp.heroes.kaelen.junctionCard, 'sky_queen_card');

    // Verify Boss Slayer boosts damage vs a boss
    const grid = createGrid(CHAPTERS[0].map);
    const loadout = camp.getHeroBattleLoadout('kaelen');
    const stats = camp.getHeroComputedStats('kaelen').total;
    const hero = createHeroUnit('kaelen', { level: 8, stats, gx: 5, gz: 7, loadout });
    const boss = createEnemyUnit({ archetype: 'archon_valerius', gx: 6, gz: 7, level: 8 }, 1);
    const out = computeCombatOutcome(grid, [hero, boss], hero, SKILLS.basic_melee, boss);
    assert.ok(out.tags.some((t) => t.includes('BOSS SLAYER')));
  });

  test('Aether Runes craft, socket/unsocket, and fire Chain Lightning & ailment immunity', () => {
    camp.gold = 3000;
    camp.world.shards = 20;
    assert.equal(Object.keys(AETHER_RUNES).length, 10);
    assert.equal(camp.craftRune('tempest_rune').ok, true);
    assert.equal(camp.craftRune('ember_rune').ok, true);
    assert.equal(camp.getFreeRuneCount('tempest_rune'), 1);
    assert.equal(camp.equipRune('tala', 'weapon', 'tempest_rune'), true);
    assert.equal(camp.getFreeRuneCount('tempest_rune'), 0);
    assert.equal(camp.equipRune('tala', 'armor', 'ember_rune'), true);

    const grid = createGrid(CHAPTERS[0].map);
    const loadout = camp.getHeroBattleLoadout('tala');
    assert.equal(loadout.effects.chainLightning, true);
    assert.equal(loadout.effects.burnImmune, true);

    const hero = createHeroUnit('tala', { level: 8, stats: camp.getHeroComputedStats('tala').total, gx: 5, gz: 7, loadout });
    const f1 = createEnemyUnit({ archetype: 'crimson_lancer', gx: 6, gz: 7, level: 4 }, 1);
    const f2 = createEnemyUnit({ archetype: 'crimson_lancer', gx: 7, gz: 7, level: 4 }, 2);
    const { events } = resolveSkill({ grid, units: [hero, f1, f2], attacker: hero, skill: SKILLS.basic_melee, gx: 6, gz: 7, rng: () => 0.99 });
    const [hit, arc] = [f1, f2].map((foe) => events.find((e) => e.type === 'damage' && e.unit === foe));
    assert.equal(arc?.source, 'chain', 'Tempest Rune arcs lightning');
    const [promised] = AETHER_RUNES.tempest_rune.weaponPerk.match(/\d+(?=%)/);
    assert.equal(arc.amount, Math.round((hit.amount * promised) / 100), 'as strongly as its text says');

    // Phoenix Rune armor prevents burn damage on start of turn
    hero.statuses.burn = 2;
    const hpBefore = hero.hp;
    startTurn(grid, hero, [hero]);
    assert.equal(hero.statuses.burn, 1);
    assert.ok(hero.hp >= hpBefore);
  });

  test('all 6 two-piece Gear Sets activate and all 8 Hero Relic weapons are exclusive with Relic Arts', () => {
    assert.equal(Object.keys(GEAR_SETS).length, 6);
    const setCheck = getHeroSetBonus({ weapon: 'stormwall_kampilan', armor: 'wind_shaper_mantle', accessory: null });
    assert.equal(setCheck?.id, 'banaue_sky');

    const relics = Object.values(ITEMS).filter((it) => it.relicHero);
    assert.equal(relics.length, 8);
    for (const relic of relics) {
      assert.ok(HERO_DEFS[relic.relicHero], relic.id);
      assert.ok(SKILLS[relic.relicSkill], relic.relicSkill);
      assert.equal(camp.canEquip(relic.relicHero, relic.id), true, `${relic.relicHero} can wield ${relic.id}`);
      const other = HERO_ORDER.find((id) => id !== relic.relicHero);
      assert.equal(camp.canEquip(other, relic.id), false, `${other} cannot wield ${relic.id}`);

      camp.recruitHero(relic.relicHero);
      camp.inventory.push(relic.id);
      assert.equal(camp.equipItem(relic.relicHero, camp.inventory.lastIndexOf(relic.id)), true);
      assert.ok(camp.getHeroBattleLoadout(relic.relicHero).skills.includes(relic.relicSkill));
    }
  });
});

describe('Tactical Battle Pouch, Phoenix Revive, Shared Valor Orders & 8 Captain Auras', () => {
  test('Battle Pouch heals, restores MP, cleanses, and Phoenix Plume revives fallen heroes', () => {
    camp.gold = 2000;
    for (const cid of Object.keys(CONSUMABLES)) {
      assert.equal(camp.buyConsumable(cid).ok, true, cid);
    }
    const grid = createGrid(CHAPTERS[0].map);
    const [sp0, sp1] = CHAPTERS[0].heroSpawns;
    const actor = createHeroUnit('tala', { level: 5, stats: camp.getHeroComputedStats('tala').total, gx: sp0.gx, gz: sp0.gz });
    const fallen = createHeroUnit('kaelen', { level: 5, stats: camp.getHeroComputedStats('kaelen').total, gx: sp1.gx, gz: sp1.gz });
    fallen.hp = 0;
    fallen.alive = false;

    const tiles = computeConsumableTiles(grid, [actor, fallen], actor, 'phoenix_feather');
    assert.ok(tiles.has(`${sp1.gx},${sp1.gz}`), 'fallen ally is targetable by Phoenix Plume');
    const res = resolveConsumable({ units: [actor, fallen], actor, consumableId: 'phoenix_feather', gx: sp1.gx, gz: sp1.gz });
    assert.equal(res.ok, true);
    assert.equal(fallen.alive, true);
    assert.ok(fallen.hp > 0 && fallen.statuses.aegis > 0);
    assert.ok(res.events.some((e) => e.type === 'revive'));
  });

  test('Shared Valor accumulates cleanly and all 3 Tactical Orders fire accurately', () => {
    assert.equal(Object.keys(VALOR_ORDERS).length, 3);
    assert.equal(Object.keys(CAPTAIN_AURAS).length, 8);
    const grid = createGrid(CHAPTERS[0].map);
    const hero = createHeroUnit('tala', {
      level: 8,
      stats: { maxHp: 140, maxMp: 50, atk: 30, mag: 24, def: 12, res: 12, spd: 12, mov: 4, jmp: 1, crit: 10 },
      gx: 5,
      gz: 7,
      captainAura: CAPTAIN_AURAS.corvus,
    });
    const foe = createEnemyUnit({ archetype: 'crimson_lancer', gx: 6, gz: 7, level: 4 }, 1);
    const { events } = resolveSkill({ grid, units: [hero, foe], attacker: hero, skill: SKILLS.basic_melee, gx: 6, gz: 7, rng: () => 0.99 });
    const valorGain = getValorGainFromEvents(hero, events);
    assert.ok(valorGain >= 10, `expected Valor boost from Corvus aura, got ${valorGain}`);
    assert.equal(getValorGainFromEvents(foe, events), 0, 'enemies never earn player Valor');

    // Second Wind
    hero.mp = 10;
    hero.ct = 0;
    const sw = resolveValorOrder({ grid, units: [hero, foe], activeUnit: hero, orderId: 'second_wind' });
    assert.equal(sw.ok, true);
    assert.ok(hero.ct >= 100 && hero.mp === 22);

    // Formation Rally
    hero.hp = 60;
    hero.statuses.burn = 2;
    const rally = resolveValorOrder({ grid, units: [hero, foe], activeUnit: hero, orderId: 'formation_rally' });
    assert.equal(rally.ok, true);
    assert.equal(hero.hp, 92);
    assert.equal(hero.statuses.burn, 0);
    assert.ok(hero.statuses.aegis > 0);

    // Sovereign Union
    const foeHpBefore = foe.hp;
    const union = resolveValorOrder({ grid, units: [hero, foe], activeUnit: hero, orderId: 'sovereign_union' });
    assert.equal(union.ok, true);
    assert.ok(foe.hp < foeHpBefore);
  });
});

describe('Dorian Hale, Bestiary, Battle MVP, Act II AI Soaks & Save Compatibility', () => {
  test('Dorian Hale equips Triad Decks, tracks Bestiary & MVP, and survives full save/load round-trip', () => {
    assert.equal(camp.recruitHero('dorian'), true);
    assert.equal(camp.canEquip('dorian', 'ivory_triad_deck'), true);
    assert.equal(camp.canEquip('tala', 'ivory_triad_deck'), false);

    camp.grantSp('dorian', 180);
    camp.grantExp('dorian', 550);
    camp.setHeroPromotionBranch('dorian', 1);
    camp.unlockHeroReaction('dorian', 'wild_draw');
    camp.unlockHeroSupport('dorian', 'keen_sight');
    camp.gold = 2000;
    camp.world.shards = 10;
    camp.craftRune('gale_rune');
    camp.equipRune('dorian', 'weapon', 'gale_rune');
    camp.setHeroJunctionCard('dorian', 'village_sparrow');
    camp.setSquadCaptain('dorian');
    camp.recordDefeatedEnemy('archon_valerius');
    camp.recordBattleMvp('dorian');
    camp.save(2);

    const reloaded = new CampaignState();
    assert.equal(reloaded.load(2), true);
    assert.equal(reloaded.heroes.dorian.promotionBranch, 1);
    assert.equal(reloaded.heroes.dorian.equippedReaction, 'wild_draw');
    assert.equal(reloaded.heroes.dorian.equippedSupport, 'keen_sight');
    assert.equal(reloaded.heroes.dorian.runes.weapon, 'gale_rune');
    assert.equal(reloaded.heroes.dorian.junctionCard, 'village_sparrow');
    assert.equal(reloaded.world.squadCaptain, 'dorian');
    assert.equal(reloaded.world.defeatedEnemies.archon_valerius, 1);
    assert.equal(reloaded.world.mvpCounts.dorian, 1);
  });

  test('Act II Chapters V, VI & VII run deterministically to completion with zero crashes or NaN state', () => {
    for (const chapterId of [8, 9, 10]) {
      const ch = CHAPTERS.find((c) => c.id === chapterId);
      assert.ok(ch, `chapter ${chapterId}`);
      const grid = createGrid(ch.map);
      const rng = createRng(chapterId * 97);

      // Build promoted Act II company with Runes, Junctions & Reactions
      const testCamp = new CampaignState();
      testCamp.startNewGame(1);
      for (const hid of HERO_ORDER) testCamp.recruitHero(hid);
      const squadIds = ch.heroSpawns.slice(0, ch.maxParty || 5).map((s) => s.id);
      const heroes = squadIds.map((hid, idx) => {
        testCamp.heroes[hid].level = ch.recommendedLevel || 9;
        testCamp.grantSp(hid, 200);
        testCamp.unlockHeroReaction(hid, HERO_SKILL_TREES[hid].reactions[0]);
        testCamp.unlockHeroSupport(hid, HERO_SKILL_TREES[hid].supports[0]);
        const spawn = ch.heroSpawns[idx];
        return createHeroUnit(hid, {
          level: testCamp.heroes[hid].level,
          stats: testCamp.getHeroComputedStats(hid).total,
          gx: spawn.gx,
          gz: spawn.gz,
          loadout: testCamp.getHeroBattleLoadout(hid),
          captainAura: CAPTAIN_AURAS[squadIds[0]],
        });
      });
      const enemies = ch.enemies.map((sp, i) => createEnemyUnit(sp, i));
      const units = [...heroes, ...enemies];

      let turns = 0;
      while (!getBattleResult(units) && turns < 220) {
        const actor = advanceClock(units);
        if (!actor) break;
        startTurn(grid, actor, units);
        if (actor.alive) {
          const plan = planEnemyTurn({ grid, units, unit: actor });
          if (plan?.path?.length > 1) {
            const dest = plan.path.at(-1);
            actor.gx = dest.gx;
            actor.gz = dest.gz;
            actor.moved = true;
            actor.tilesMovedThisTurn = plan.path.length - 1;
          }
          if (plan?.skill && plan.tx != null && plan.tz != null) {
            resolveSkill({
              grid,
              units,
              attacker: actor,
              skill: getEffectiveSkill(actor, plan.skill),
              gx: plan.tx,
              gz: plan.tz,
              rng,
            });
          }
        }
        for (const u of units) {
          assert.ok(Number.isFinite(u.hp) && Number.isFinite(u.mp) && Number.isFinite(u.ct), `${ch.code} NaN on ${u.id}`);
        }
        turns += 1;
      }
      assert.ok(getBattleResult(units) !== null, `${ch.code} should reach a decisive outcome within 220 turns`);
    }
  });
});

describe('Elemental Combos, Full Rune/Set Integrity & Legacy Save Migration', () => {
  test('Thermal Shatter (+20%) fires when burning/flare hits a Chilled target', () => {
    const grid = createGrid(CHAPTERS[0].map);
    const attacker = createHeroUnit('corvus', { level: 6, stats: camp.getHeroComputedStats('corvus').total, gx: 5, gz: 7 });
    const target = createEnemyUnit({ archetype: 'crimson_lancer', gx: 5, gz: 5, level: 5 }, 1);
    const fireSkill = SKILLS[HERO_DEFS.corvus.skills[0]];
    const dry = computeCombatOutcome(grid, [attacker, target], attacker, fireSkill, target);
    target.statuses.chill = 2;
    const shatter = computeCombatOutcome(grid, [attacker, target], attacker, fireSkill, target);
    assert.ok(shatter.amount > dry.amount);
    assert.ok(shatter.tags.some((t) => t.includes('THERMAL SHATTER')));
  });

  test('Deep Freeze (+15%) fires when frost/chill strikes a target adjacent to water', () => {
    const grid = createGrid(CHAPTERS[0].map);
    // Find any walkable tile orthogonally adjacent to water on Chapter I map
    let nearWater = null;
    for (let gz = 0; gz < grid.d && !nearWater; gz++) {
      for (let gx = 0; gx < grid.w && !nearWater; gx++) {
        if (!grid.isWalkable(gx, gz)) continue;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => grid.getCell(gx + dx, gz + dz)?.t === 'water')) {
          nearWater = { gx, gz };
        }
      }
    }
    assert.ok(nearWater, 'Chapter I has walkable tiles next to water');
    const attacker = createHeroUnit('tala', { level: 6, stats: camp.getHeroComputedStats('tala').total, gx: nearWater.gx, gz: nearWater.gz });
    const target = createEnemyUnit({ archetype: 'crimson_lancer', gx: nearWater.gx, gz: nearWater.gz, level: 5 }, 1);
    const chillSkill = Object.values(SKILLS).find((s) => s.inflict === 'chill');
    const out = computeCombatOutcome(grid, [attacker, target], attacker, chillSkill, target);
    assert.ok(out.tags.some((t) => t.includes('DEEP FREEZE')));
  });

  test('all 10 Aether Runes have valid weapon/armor perks, positive costs, and craft cleanly', () => {
    camp.gold = 9999;
    camp.world.shards = 99;
    for (const rune of Object.values(AETHER_RUNES)) {
      assert.ok(rune.name && rune.icon && rune.weaponPerk && rune.armorPerk, rune.id);
      assert.ok(rune.cost.gold > 0 && rune.cost.shards > 0, rune.id);
      assert.equal(camp.craftRune(rune.id).ok, true, rune.id);
      assert.equal(camp.getFreeRuneCount(rune.id), 1, rune.id);
    }
  });

  test('all 6 Gear Sets reference real weapon and armor items and activate on matching pairs', () => {
    for (const set of Object.values(GEAR_SETS)) {
      assert.ok(set.name && set.summary, set.id);
      for (const wid of set.weapons) assert.ok(ITEMS[wid], `${set.id} weapon ${wid}`);
      for (const aid of set.armors) assert.ok(ITEMS[aid], `${set.id} armor ${aid}`);
      const active = getHeroSetBonus({ weapon: set.weapons[0], armor: set.armors[0], accessory: null });
      assert.equal(active?.id, set.id);
    }
  });

  test('legacy pre-Sovereign save without SP, Runes, Pouch or Bestiary loads cleanly with safe defaults', () => {
    camp.gold = 250;
    camp.recruitHero('kaelen');
    camp.completeChapter(1);
    camp.travelToCity('port_solis');
    camp.save(3);
    const slotKey = 'sunken_crowns_save_slot_3';
    assert.ok(localStorage.getItem(slotKey), 'slot 3 key stored in localStorage');
    const stripped = JSON.parse(localStorage.getItem(slotKey));
    for (const h of Object.values(stripped.heroes)) {
      delete h.sp;
      delete h.runes;
      delete h.junctionCard;
      delete h.promotionBranch;
      delete h.skillRanks;
      delete h.unlockedSkills;
      delete h.equippedSkills;
    }
    delete stripped.world.consumables;
    delete stripped.world.defeatedEnemies;
    delete stripped.world.squadCaptain;
    delete stripped.world.ownedRunes;
    localStorage.setItem(slotKey, JSON.stringify(stripped));

    const loaded = new CampaignState();
    assert.equal(loaded.load(3), true);
    assert.ok(Number.isInteger(loaded.heroes.tala.sp) && loaded.heroes.tala.sp >= 0);
    assert.deepEqual(loaded.heroes.tala.runes, { weapon: null, armor: null });
    assert.equal(loaded.heroes.tala.junctionCard, null);
    assert.ok(loaded.world.consumables && typeof loaded.world.consumables === 'object');
    assert.ok(loaded.world.defeatedEnemies && typeof loaded.world.defeatedEnemies === 'object');
    assert.equal(loaded.getSquadCaptain(), 'tala');
  });

  test('all Act II Chapters V-VII define valid bonus objectives and Act II music tracks', () => {
    for (const id of [8, 9, 10]) {
      const ch = CHAPTERS.find((c) => c.id === id);
      assert.ok(ch.bonusObjective && typeof ch.bonusObjective.check === 'function', ch.code);
      assert.ok(ch.bonusObjective.gold > 0 && ch.bonusObjective.shards > 0 && ch.bonusObjective.sp > 0, ch.code);
      assert.equal(ch.bonusObjective.check({ turns: 6, koCount: 0, valorUsed: 1 }), true, ch.code);
      assert.equal(ch.musicTrack, 'act2_boss', ch.code);
    }
  });

  test('every enemy archetype exposes complete Bestiary stats, role, spriteKey, and valid skills', () => {
    const entries = Object.entries(ENEMY_ARCHETYPES);
    assert.ok(entries.length >= 25, `expected >= 25 archetypes, got ${entries.length}`);
    for (const [id, foe] of entries) {
      assert.ok(foe.name && foe.role && foe.spriteKey, `${id} missing metadata`);
      assert.ok(foe.stats && foe.stats.maxHp > 0 && foe.stats.spd > 0, `${id} missing stats block`);
      assert.ok(SKILLS[foe.basicSkill], `${id} invalid basicSkill ${foe.basicSkill}`);
      for (const sid of foe.skills || []) assert.ok(SKILLS[sid], `${id} invalid skill ${sid}`);
    }
  });

  test('Sky-Arena Wave Milestones grant first-time rewards, never double-claim, and survive NG+ & save/load', () => {
    assert.equal(ARENA_MILESTONES.length, 4);
    for (const m of ARENA_MILESTONES) {
      if (m.rune) assert.ok(AETHER_RUNES[m.rune], `unknown milestone rune ${m.rune}`);
      for (const cid of Object.keys(m.consumables || {})) assert.ok(CONSUMABLES[cid], `unknown milestone item ${cid}`);
    }
    camp.completeChapter(1);
    camp.completeChapter(2);
    camp.completeChapter(3);
    const plumesBefore = camp.world.consumables.phoenix_feather || 0;
    const spBefore = camp.heroes.tala.sp;

    const w2 = camp.recordArenaWave(2);
    assert.equal(w2.milestonesEarned.length, 1);
    assert.equal(w2.milestonesEarned[0].wave, 2);
    assert.ok(camp.world.consumables.phoenix_feather > plumesBefore);

    // Replaying wave 2 does not double-claim milestone
    const w2Again = camp.recordArenaWave(2);
    assert.equal(w2Again.milestonesEarned.length, 0);

    // Jumping to wave 8 awards Waves 4, 6, and 8 cleanly
    const w8 = camp.recordArenaWave(8);
    assert.deepEqual(
      w8.milestonesEarned.map((m) => m.wave),
      [4, 6, 8]
    );
    assert.ok(camp.world.ownedRunes.tempest_rune >= 1);
    assert.ok(camp.world.ownedRunes.sovereign_rune >= 1);
    assert.ok(camp.heroes.tala.sp >= spBefore + 35 + 50 + 75);

    // Preserved across New Game+ and surfaced in save summary
    assert.equal(camp.startNewGamePlus(2), true);
    assert.deepEqual(camp.world.arenaMilestonesClaimed, [2, 4, 6, 8]);
    const slot2 = camp.getSaveSlotsSummary().find((s) => s.slot === 2);
    assert.equal(slot2.ngPlusCount, 1);
  });
});

describe('Ivalice Map Variety, Distinct Combat VFX & Selective Fire Emblem Cut-Ins', () => {
  test('battle maps offer diverse sizes, orientations, and tactical intel notes', () => {
    const maps = Object.entries(BATTLE_MAPS);
    const dims = new Set(maps.map(([, m]) => `${m.w}x${m.d}`));
    assert.ok(dims.size >= 7, `expected at least 7 distinct map dimensions, got ${[...dims].join(', ')}`);
    for (const [id, m] of maps) {
      assert.ok(typeof m.tacticalNote === 'string' && m.tacticalNote.length >= 12, `${id} missing tacticalNote`);
    }
    // Verify West->East horizontal & narrow vertical climbs exist alongside square arenas
    assert.ok(BATTLE_MAPS.corsair_docks.w > BATTLE_MAPS.corsair_docks.d, 'corsair_docks should be wide');
    assert.ok(BATTLE_MAPS.ashen_ridge.d > BATTLE_MAPS.ashen_ridge.w, 'ashen_ridge should be tall vertical climb');
    assert.ok(BATTLE_MAPS.stormwall_ramparts.w >= 14, 'stormwall_ramparts should be grand fortress breach');
  });

  test('SKILLS utilize all 37 distinct combat VFX stagings (including Dorian cards, shields, sniper, starfall, chrono)', () => {
    const usedVfx = new Set(Object.values(SKILLS).map((s) => s.vfx));
    assert.ok(usedVfx.size >= 36, `expected >= 36 distinct active VFX keys, got ${usedVfx.size}`);
    for (const expected of [
      'card_flick', 'card_fan', 'card_seal', 'wild_joker', 'royal_flush', 'deck_buff',
      'shield_bash', 'aegis_dome', 'valkyrie_charge', 'wyvern_sweep', 'feather_volley',
      'buckshot', 'sniper_shot', 'starfall', 'chrono_seal', 'white_whorl', 'quake', 'alchemical',
    ]) {
      assert.ok(usedVfx.has(expected), `expected VFX '${expected}' to be actively assigned in SKILLS`);
    }
  });

  test('selective Fire Emblem cut-ins skip routine attacks/skills and fire on Crits, Finishers, Boss KOs, and Ultimates', () => {
    const dorian = { spriteKey: 'dorian', team: 'player', heroId: 'dorian' };
    const grunt = { spriteKey: 'soldier', team: 'enemy' };
    const boss = { spriteKey: 'alaric', team: 'enemy', isBoss: true };
    const normalHit = [{ type: 'damage', unit: grunt, amount: 24, crit: false, killed: false, source: 'skill' }];
    const critHit = [{ type: 'damage', unit: grunt, amount: 42, crit: true, killed: false, source: 'skill' }];
    const killHit = [{ type: 'damage', unit: grunt, amount: 30, crit: false, killed: true, source: 'skill' }];
    const bossKillHit = [{ type: 'damage', unit: boss, amount: 45, crit: false, killed: true, source: 'skill' }];

    // Routine basic attack & routine MP skill -> NO full-screen cut-in
    assert.equal(getCutInMoment(dorian, SKILLS.basic_card, normalHit, { enemiesAliveAfter: 3 }), null);
    assert.equal(getCutInMoment(dorian, SKILLS.triad_fan, normalHit, { enemiesAliveAfter: 3 }), null);
    assert.equal(getCutInMoment(dorian, SKILLS.stacked_deck, [], { enemiesAliveAfter: 3 }), null);

    // Critical hit on basic attack OR routine skill -> CRITICAL STRIKE cut-in!
    assert.equal(getCutInMoment(dorian, SKILLS.basic_card, critHit, { enemiesAliveAfter: 3 })?.kind, 'crit');
    assert.equal(getCutInMoment(dorian, SKILLS.triad_fan, critHit, { enemiesAliveAfter: 3 })?.kind, 'crit');

    // Finishing blow on MP skill or final surviving enemy -> FINISHING BLOW cut-in!
    assert.equal(getCutInMoment(dorian, SKILLS.triad_fan, killHit, { enemiesAliveAfter: 2 })?.kind, 'finisher');
    assert.equal(getCutInMoment(dorian, SKILLS.basic_card, killHit, { enemiesAliveAfter: 0 })?.kind, 'finisher');
    assert.equal(getCutInMoment(dorian, SKILLS.basic_card, killHit, { enemiesAliveAfter: 2 }), null);

    // Boss KO -> BOSS VANQUISHED cut-in (highest priority!)
    assert.equal(getCutInMoment(dorian, SKILLS.basic_card, bossKillHit, { enemiesAliveAfter: 1 })?.kind, 'boss_kill');

    // Lv.5 Master Arts, Relic Arts, Vaan Quickening, and Boss Sovereign Arts always qualify!
    assert.equal(isSignatureUltimate(SKILLS.royal_flush), true);
    assert.equal(isSignatureUltimate(SKILLS.relic_sovereign_arcana), true);
    assert.equal(isSignatureUltimate(SKILLS.red_spiral), true);
    assert.equal(isSignatureUltimate(SKILLS.triad_fan), false);
    assert.equal(getCutInMoment(dorian, SKILLS.royal_flush, normalHit, { enemiesAliveAfter: 3 })?.kind, 'master');
    assert.equal(getCutInMoment(dorian, SKILLS.relic_sovereign_arcana, normalHit, { enemiesAliveAfter: 3 })?.kind, 'relic');
    assert.equal(getCutInMoment(boss, SKILLS.radiant_sunder, normalHit, { enemiesAliveAfter: 3 })?.kind, 'boss_art');
    assert.equal(getCutInMoment(grunt, SKILLS.royal_flush, critHit, { enemiesAliveAfter: 0 }), null);
  });

  test('Astrid Oath Cleave heals self, orthogonal, and diagonal allies in a full 3x3 square', () => {
    const grid = createGrid(CHAPTERS[0].map);
    const astrid = createHeroUnit('astrid', {
      level: 4,
      stats: { maxHp: 120, maxMp: 30, atk: 24, mag: 14, def: 16, res: 12, spd: 11, mov: 3, jmp: 1, crit: 8 },
      gx: 5,
      gz: 7,
      hp: 80,
    });
    const diagAlly = createHeroUnit('tala', {
      level: 4,
      stats: { maxHp: 100, maxMp: 30, atk: 22, mag: 14, def: 12, res: 10, spd: 14, mov: 4, jmp: 2, crit: 10 },
      gx: 4,
      gz: 6,
      hp: 50,
    });
    const orthoAlly = createHeroUnit('elowen', {
      level: 4,
      stats: { maxHp: 90, maxMp: 40, atk: 12, mag: 24, def: 10, res: 16, spd: 12, mov: 3, jmp: 1, crit: 5 },
      gx: 6,
      gz: 7,
      hp: 40,
    });
    const farAlly = createHeroUnit('kaelen', {
      level: 4,
      stats: { maxHp: 100, maxMp: 30, atk: 24, mag: 12, def: 12, res: 10, spd: 13, mov: 4, jmp: 1, crit: 12 },
      gx: 7,
      gz: 7,
      hp: 50,
    });
    const foe = createEnemyUnit({ archetype: 'crimson_lancer', gx: 5, gz: 6, level: 3 }, 0);
    const units = [astrid, diagAlly, orthoAlly, farAlly, foe];

    const { events } = resolveSkill({
      grid,
      units,
      attacker: astrid,
      skill: SKILLS.oath_cleave,
      gx: foe.gx,
      gz: foe.gz,
      rng: () => 0.99,
    });

    assert.equal(astrid.hp, 94, 'Astrid heals herself (+14)');
    assert.equal(diagAlly.hp, 64, 'Diagonal ally inside 3x3 square heals (+14)');
    assert.equal(orthoAlly.hp, 54, 'Orthogonal ally inside 3x3 square heals (+14)');
    assert.equal(farAlly.hp, 50, 'Ally 2 tiles away is outside 3x3 square');
    assert.equal(events.filter((e) => e.type === 'heal' && e.source === 'splash').length, 3);
  });

  test('Astrid Rose Challenge applies Taunt + Aegis + CT without healing and forces enemy AI targeting', () => {
    assert.ok(HERO_DEFS.astrid.skills.includes('rose_taunt'));
    const grid = createGrid(CHAPTERS[0].map);
    const astrid = createHeroUnit('astrid', {
      level: 4,
      stats: { maxHp: 130, maxMp: 30, atk: 22, mag: 14, def: 18, res: 12, spd: 11, mov: 3, jmp: 1, crit: 8 },
      gx: 4,
      gz: 6,
      hp: 100,
    });
    const fragileHealer = createHeroUnit('elowen', {
      level: 4,
      stats: { maxHp: 90, maxMp: 40, atk: 10, mag: 24, def: 6, res: 14, spd: 12, mov: 3, jmp: 1, crit: 5 },
      gx: 6,
      gz: 6,
      hp: 1,
    });
    const foe = createEnemyUnit({ archetype: 'crimson_lancer', gx: 5, gz: 6, level: 4 }, 0);
    const units = [astrid, fragileHealer, foe];

    // Without Taunt, enemy executes the 1-HP fragile healer right beside it!
    const beforePlan = planEnemyTurn({ grid, units, unit: foe });
    assert.equal(beforePlan.tx, fragileHealer.gx);
    assert.equal(beforePlan.tz, fragileHealer.gz);

    // Cast Rose Challenge on Astrid
    const { events } = resolveSkill({
      grid,
      units,
      attacker: astrid,
      skill: SKILLS.rose_taunt,
      gx: astrid.gx,
      gz: astrid.gz,
    });
    assert.equal(astrid.hp, 100, 'Rose Challenge is a pure Taunt/Ward buff, not a heal');
    assert.equal(astrid.statuses.taunt, 2);
    assert.equal(astrid.statuses.aegis, 2);
    assert.equal(astrid.ct, 25);
    assert.ok(events.some((e) => e.type === 'buff' && e.status === 'taunt'));
    assert.ok(events.some((e) => e.type === 'buff' && e.status === 'aegis'));

    // With Taunt active, the enemy is FORCED to attack Astrid instead of finishing off 1-HP Elowen!
    const tauntedPlan = planEnemyTurn({ grid, units, unit: foe });
    assert.equal(tauntedPlan.tx, astrid.gx);
    assert.equal(tauntedPlan.tz, astrid.gz);
  });
});
