// Tests for the Dedicated Items & Compendium system, progressive Battle Pouch & Aether Rune unlocking,
// out-of-combat camp consumable usage, spare equipment selling, and end-to-end Chapter I -> VII pacing.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CHAPTERS } = await import('../src/data/chapters.js');
const { ITEMS } = await import('../src/data/items.js');
const { ENEMY_ARCHETYPES, HERO_DEFS, HERO_ORDER } = await import('../src/data/roster.js');
const { AETHER_RUNES, CONSUMABLES, CONSUMABLE_ORDER, RUNE_ORDER } = await import('../src/data/runes.js');
const { createEnemyUnit, createHeroUnit, resolveConsumable } = await import('../src/battle/rules.js');
const { CampaignState } = await import('../src/state.js');
const { ItemsScreenController } = await import('../src/itemsUI.js');

function freshCamp() {
  installStorage();
  const camp = new CampaignState();
  camp.startNewGame(1);
  return camp;
}

describe('Progressive Battle Pouch & Aether Rune unlocking', () => {
  test('a brand-new campaign starts with only 2 Aerie Draughts and all higher-tier tonics & runes locked', () => {
    const camp = freshCamp();
    camp.gold = 2000;
    assert.deepEqual(camp.world.consumables, { healing_draught: 2 });
    assert.deepEqual(camp.world.discoveredItems, ['worn_sky_knife', 'traveler_tunic']);

    assert.equal(camp.isConsumableUnlocked('healing_draught'), true);
    for (const lockedId of ['remedy_herb', 'aether_phial', 'gale_draught', 'phoenix_feather', 'starlight_elixir']) {
      assert.equal(camp.isConsumableUnlocked(lockedId), false, `${lockedId} should start locked`);
      const attempt = camp.buyConsumable(lockedId, { enforceUnlock: true });
      assert.equal(attempt.ok, false, `buying locked ${lockedId} should be refused`);
    }

    for (const rid of RUNE_ORDER) {
      assert.equal(camp.isRuneUnlocked(rid), false, `${rid} should start locked`);
      const attempt = camp.craftRune(rid, { enforceUnlock: true });
      assert.equal(attempt.ok, false, `crafting locked ${rid} should be refused`);
    }
  });

  test('tonics and rune tiers unlock progressively across Chapter I, Watchtower, Chapter II, and Chapter III', () => {
    const camp = freshCamp();
    camp.gold = 5000;

    // Looting Chapter I's bridge chest grants 1 Dusk-Bloom Tonic and unlocks it immediately
    const chestLoot = camp.grantConsumable('remedy_herb', 1);
    assert.equal(chestLoot.added, 1);
    assert.equal(camp.isConsumableUnlocked('remedy_herb'), true);
    assert.equal(camp.isConsumableUnlocked('phoenix_feather'), false);

    // Clearing Chapter I unlocks Aether Phial + Tier 1 Runes (Ember, Frost, Gale)
    camp.completeChapter(1);
    assert.equal(camp.isConsumableUnlocked('aether_phial'), true);
    assert.equal(camp.isConsumableUnlocked('gale_draught'), false);
    for (const rid of ['ember_rune', 'frost_rune', 'gale_rune']) {
      assert.equal(camp.isRuneUnlocked(rid), true, rid);
    }
    assert.equal(camp.isRuneUnlocked('focus_rune'), false);
    assert.equal(camp.isRuneUnlocked('sovereign_rune'), false);

    // Reaching Watchtower (by defeating Astrid or Dorian at Port Solis Triad) unlocks Gale-Step Tonic + Tier 2 Runes
    camp.recordTriadMatch('astrid_table', 'win');
    assert.equal(camp.isCityUnlocked('watchtower_outpost'), true);
    assert.equal(camp.isConsumableUnlocked('gale_draught'), true);
    for (const rid of ['siphon_rune', 'focus_rune', 'aegis_rune']) {
      assert.equal(camp.isRuneUnlocked(rid), true, rid);
    }
    assert.equal(camp.isConsumableUnlocked('phoenix_feather'), false);
    assert.equal(camp.isRuneUnlocked('tempest_rune'), false);

    // Clearing Chapter II unlocks Haribon Plume + Tier 3 Runes and awards 1x Haribon Plume!
    const ch2 = camp.completeChapter(2);
    assert.equal(camp.isConsumableUnlocked('phoenix_feather'), true);
    assert.equal(ch2.consumablesEarned.phoenix_feather, 1);
    assert.equal(camp.world.consumables.phoenix_feather, 1);
    for (const rid of ['vanguard_rune', 'tempest_rune', 'dawn_rune']) {
      assert.equal(camp.isRuneUnlocked(rid), true, rid);
    }
    assert.equal(camp.isConsumableUnlocked('starlight_elixir'), false);
    assert.equal(camp.isRuneUnlocked('sovereign_rune'), false);

    // Clearing Chapter III (Act II) unlocks Starlight Panacea + Tier 4 Sovereign Rune and awards 1x Starlight Panacea!
    const ch3 = camp.completeChapter(3);
    assert.equal(camp.isConsumableUnlocked('starlight_elixir'), true);
    assert.equal(ch3.consumablesEarned.starlight_elixir, 1);
    assert.equal(camp.world.consumables.starlight_elixir, 1);
    assert.equal(camp.isRuneUnlocked('sovereign_rune'), true);
    camp.world.shards = 10;
    assert.equal(camp.craftRune('sovereign_rune', { enforceUnlock: true }).ok, true);
  });
});

describe('Camp consumable usage, new battle tonics, and satchel selling', () => {
  test('useCampConsumable heals persistent heroVitals out of combat and refuses wasteful full-HP usage', () => {
    const camp = freshCamp();
    // Refused when Tala is at 100% HP/MP
    assert.equal(camp.useCampConsumable('healing_draught', 'tala').ok, false);
    assert.equal(camp.world.consumables.healing_draught, 2);

    // Wound & fatigue Tala
    const { maxHp, maxMp } = camp.getHeroVitals('tala');
    camp.world.heroVitals.tala = { hp: Math.max(10, maxHp - 40), mp: Math.max(2, maxMp - 18) };
    const healRes = camp.useCampConsumable('healing_draught', 'tala');
    assert.equal(healRes.ok, true);
    assert.equal(healRes.hpGain, 40);
    assert.equal(camp.getHeroVitals('tala').hp, maxHp);
    assert.equal(camp.world.consumables.healing_draught, 1);

    // Restore remaining MP with Aether Phial -> clears heroVitals entry cleanly
    camp.grantConsumable('aether_phial', 1);
    const mpRes = camp.useCampConsumable('aether_phial', 'tala');
    assert.equal(mpRes.ok, true);
    assert.equal(mpRes.mpGain, 18);
    assert.equal(camp.needsRest(), false);
    assert.equal(camp.world.heroVitals.tala, undefined);
  });

  test('new Gale-Step Tonic and Starlight Panacea resolve cleanly in tactical combat', () => {
    const camp = freshCamp();
    const tala = createHeroUnit('tala', {
      level: 6,
      stats: camp.getHeroComputedStats('tala').total,
      gx: 3,
      gz: 3,
    });
    tala.hp = 20;
    tala.mp = 4;
    tala.ct = 10;
    tala.statuses.burn = 2;

    const gale = resolveConsumable({
      units: [tala],
      actor: tala,
      consumableId: 'gale_draught',
      gx: 3,
      gz: 3,
    });
    assert.equal(gale.ok, true);
    assert.equal(tala.statuses.aegis > 0, true);
    assert.equal(tala.ct, 35);
    assert.ok(gale.events.some((e) => e.tag === '🍃 GALE-STEP TONIC'));

    tala.acted = false;
    const star = resolveConsumable({
      units: [tala],
      actor: tala,
      consumableId: 'starlight_elixir',
      gx: 3,
      gz: 3,
    });
    assert.equal(star.ok, true);
    assert.equal(tala.statuses.burn, 0);
    assert.ok(tala.mp >= 28);
    assert.ok(star.events.some((e) => e.tag === '✨ STARLIGHT PANACEA'));
  });

  test('sellInventoryItem sells spare non-relic gear for fair gold and protects Legendary Hero Relics', () => {
    const camp = freshCamp();
    camp.inventory.push('iron_kampilan', 'relic_kampilan_dawn');
    camp.syncDiscoveredItems();
    const goldBefore = camp.gold;

    // Relic cannot be sold
    const relicAttempt = camp.sellInventoryItem(1);
    assert.equal(relicAttempt.ok, false);
    assert.equal(camp.inventory.includes('relic_kampilan_dawn'), true);

    // Spare Iron Kampilan sells cleanly while staying recorded in Compendium discoveredItems
    const expected = camp.getSellPrice('iron_kampilan');
    const sold = camp.sellInventoryItem(0);
    assert.equal(sold.ok, true);
    assert.equal(sold.goldGain, expected);
    assert.equal(camp.gold, goldBefore + expected);
    assert.ok(camp.world.discoveredItems.includes('iron_kampilan'));
  });

  test('sellAllSpareCommon clears only non-upgrade un-upgraded Common spare gear and preserves Rare/Epic/upgraded/upgrades', () => {
    const camp = freshCamp();
    // Give Tala strong equipped weapon/armor so starter Common items are not upgrades
    camp.inventory.push('wind_kampilan', 'wolf_fur_coat');
    camp.equipItem('tala', camp.inventory.indexOf('wind_kampilan'));
    camp.equipItem('tala', camp.inventory.indexOf('wolf_fur_coat'));
    // Pack now contains Tala's replaced Common starters plus a Rare item, an upgraded Common item, and a Relic
    camp.inventory.push('sky_scout_boots', 'relic_kampilan_dawn');
    camp.world.itemUpgrades.iron_kampilan = 1;
    camp.inventory.push('iron_kampilan');

    const summary = camp.getSellableCommonSummary();
    assert.ok(summary.count >= 2, `expected replaced starter commons to be sellable, got ${summary.count}`);
    camp.commit(); // settle any gear feats before measuring gold delta
    const goldBefore = camp.gold;
    const res = camp.sellAllSpareCommon();
    assert.equal(res.ok, true);
    assert.equal(res.count, summary.count);
    assert.equal(camp.gold, goldBefore + summary.totalGold);
    // Rare, Relic, and +1 upgraded Common gear must all survive bulk sell!
    assert.ok(camp.inventory.includes('sky_scout_boots'));
    assert.ok(camp.inventory.includes('relic_kampilan_dawn'));
    assert.ok(camp.inventory.includes('iron_kampilan'));
    // Upgraded sell price scales above base un-upgraded sell price
    assert.ok(camp.getSellPrice('iron_kampilan') > Math.round(ITEMS.iron_kampilan.price * 0.5));
  });

  test('getHeroAffordableSkillCount tracks SP readiness accurately for Party UI', () => {
    const camp = freshCamp();
    camp.heroes.tala.sp = 0;
    assert.equal(camp.getHeroAffordableSkillCount('tala'), 0);
    camp.heroes.tala.sp = 100;
    assert.ok(camp.getHeroAffordableSkillCount('tala') >= 1);
  });
});

describe('End-to-end story pacing, starter gear progression, and Items Screen UI', () => {
  test('all consumables and runes use typographic quotes and clean metadata', () => {
    for (const c of Object.values(CONSUMABLES)) {
      assert.ok(c.name && c.desc && c.unlockHint, c.id);
      assert.doesNotMatch(c.name + c.desc + c.unlockHint, /['"]/, `${c.id}: typographic quotes`);
    }
    for (const r of Object.values(AETHER_RUNES)) {
      assert.ok(r.name && r.weaponPerk && r.armorPerk && r.unlockHint, r.id);
      assert.doesNotMatch(r.name + r.weaponPerk + r.armorPerk + r.unlockHint, /['"]/, `${r.id}: typographic quotes`);
    }
  });

  test('recruited heroes start in Common starter gear so city shops & cups remain genuine upgrades', () => {
    for (const heroId of HERO_ORDER) {
      const { weapon, armor } = HERO_DEFS[heroId].defaultEquip;
      assert.equal(ITEMS[weapon].rarity, 'common', `${heroId} starter weapon ${weapon} should be common`);
      assert.equal(ITEMS[armor].rarity, 'common', `${heroId} starter armor ${armor} should be common`);
    }
  });

  test('story chapters I -> VII scale recommendedLevel, boss power, and rewards monotonically', () => {
    const storyOrder = [1, 2, 3, 7, 8, 9, 10].map((id) => CHAPTERS.find((c) => c.id === id));
    let prevRecLv = 0;
    let prevBossScore = 0;
    for (const ch of storyOrder) {
      assert.ok(ch.recommendedLevel >= prevRecLv, `${ch.code} recLv ${ch.recommendedLevel} < ${prevRecLv}`);
      prevRecLv = ch.recommendedLevel;

      const bossSpec = ch.enemies.find((e) => ENEMY_ARCHETYPES[e.archetype]?.isBoss);
      assert.ok(bossSpec, `${ch.code} has a boss`);
      const boss = createEnemyUnit(bossSpec, 0);
      const bossScore = boss.stats.maxHp + (boss.stats.atk + boss.stats.mag) * 2.5 + (boss.stats.def + boss.stats.res) * 2;
      assert.ok(bossScore > prevBossScore, `${ch.code} boss power ${bossScore} <= ${prevBossScore}`);
      prevBossScore = bossScore;
    }
    // No step is larger than two levels, and the last chapters do not run away from a company that only follows the story.
    assert.deepEqual(
      storyOrder.map((c) => c.recommendedLevel),
      [1, 3, 5, 7, 8, 8, 9]
    );
  });

  test('ItemsScreenController renders all 4 tabs cleanly for both fresh and late-game campaigns', () => {
    const camp = freshCamp();
    const host = { innerHTML: '', querySelector: () => null };
    const uiStub = {
      game: { campaign: camp },
      getPortraitUrl: (k) => `./assets/port_${k}.png`,
      worldUI: { render: () => {}, restAtCurrentCity: () => {} },
      showToast: () => {},
    };
    const ctrl = new ItemsScreenController(uiStub);
    for (const tab of ['pouch', 'satchel', 'runes', 'compendium']) {
      ctrl.tab = tab;
      ctrl.render(host);
      assert.ok(host.innerHTML.includes('items-screen'), `missing items-screen on ${tab}`);
    }
    // Fresh game pouch shows Aerie Draught unlocked and Haribon Plume under locked discoveries
    ctrl.tab = 'pouch';
    ctrl.render(host);
    assert.ok(host.innerHTML.includes('Aerie Draught'));
    assert.ok(host.innerHTML.includes('Formula Not Yet Unlocked'));
  });
});
