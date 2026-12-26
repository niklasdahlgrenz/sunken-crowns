// Regression tests for functional, visual, and performance bugs fixed during the full QA pass.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');
const { CHAPTERS } = await import('../src/data/chapters.js');
const { CONTRACTS } = await import('../src/data/contracts.js');
const { TRIAD_CARDS, TRIAD_CHALLENGERS, isUniqueTriadCard } = await import('../src/data/triad.js');
const { WORLD_CITIES } = await import('../src/data/worldData.js');
const { CITY_LAYOUTS, findPath, isWalkable, nearestGround } = await import('../src/data/cityLayouts.js');
const { CITY_ARRIVAL_REMARKS } = await import('../src/data/voiceBarks.js');
const { voice } = await import('../src/voice.js');
const { computeConsumableTiles, createGrid, createHeroUnit, resolveConsumable } = await import('../src/battle/rules.js');

const ROOT = path.resolve(import.meta.dirname, '..');
const commonCardId = Object.keys(TRIAD_CARDS).find((id) => !isUniqueTriadCard(id));
const uniqueCardId = Object.keys(TRIAD_CARDS).find((id) => isUniqueTriadCard(id));
const firstChallengerId = TRIAD_CHALLENGERS[0].id;
const firstContractId = CONTRACTS[0].id;

test('CampaignState.batch coalesces multiple mutations into a single save() call', () => {
  const camp = new CampaignState();
  const startGold = camp.gold;
  let saveCalls = 0;
  const origSave = camp.save.bind(camp);
  camp.save = (...args) => {
    saveCalls += 1;
    return origSave(...args);
  };
  camp.batch(() => {
    camp.grantRewards({ gold: 50 });
    camp.addTriadCard(commonCardId);
    camp.recordTriadMatch(firstChallengerId, 'win');
    camp.commit();
  });
  assert.equal(saveCalls, 1, `expected 1 batched save() call, got ${saveCalls}`);
  assert.ok(camp.gold >= startGold + 50, 'batched mutations should all apply');
});

test('Veteran difficulty scales chapter and contract Gold rewards by 1.35x', () => {
  const tactical = new CampaignState();
  tactical.setDifficulty('tactical');
  const ch1Tac = tactical.completeChapter(1);

  const veteran = new CampaignState();
  veteran.setDifficulty('veteran');
  const ch1Vet = veteran.completeChapter(1);

  const baseGold = CHAPTERS.find((c) => c.id === 1).rewards.gold;
  assert.equal(ch1Tac.goldEarned, baseGold);
  assert.equal(ch1Vet.goldEarned, Math.round(baseGold * 1.35));

  const tacContract = tactical.getContractRewards(firstContractId);
  const vetContract = veteran.getContractRewards(firstContractId);
  assert.equal(vetContract.gold, Math.round(tacContract.gold * 1.35));
});

test('consumeDuplicate and load repair unequip excess card junction holders when copies drop', () => {
  const camp = new CampaignState();
  camp.unlockedHeroes.push('kaelen');
  camp.triad.ownedCards[commonCardId] = 2;

  assert.equal(camp.setHeroJunctionCard('tala', commonCardId), true);
  assert.equal(camp.setHeroJunctionCard('kaelen', commonCardId), true);

  // Consuming one duplicate must leave only 1 copy, clearing the excess hero junction
  camp.consumeDuplicate(commonCardId);
  assert.equal(camp.triad.ownedCards[commonCardId], 1);
  const holders = ['tala', 'kaelen'].filter((id) => camp.heroes[id].junctionCard === commonCardId);
  assert.equal(holders.length, 1, 'excess junction holder should be cleared when copy count drops');

  // Corrupting a saved slot so 2 heroes junction a 1-copy card is repaired on load
  camp.heroes.tala.junctionCard = commonCardId;
  camp.heroes.kaelen.junctionCard = commonCardId;
  camp.save();

  const reloaded = new CampaignState();
  assert.equal(reloaded.load(camp.activeSlot), true);
  const reloadedHolders = ['tala', 'kaelen'].filter((id) => reloaded.heroes[id].junctionCard === commonCardId);
  assert.equal(reloadedHolders.length, 1, 'repairCampaign should trim excess junction holders on load');
});

test('startNewGamePlus resets beatenChallengers while preserving Triad cards and deck', () => {
  const camp = new CampaignState();
  camp.completeChapter(1);
  camp.completeChapter(2);
  camp.completeChapter(3);
  camp.addTriadCard(uniqueCardId);
  camp.recordTriadMatch(firstChallengerId, 'win');
  assert.ok(camp.triad.beatenChallengers.includes(firstChallengerId));

  const ok = camp.startNewGamePlus();
  assert.equal(ok, true);
  assert.equal(camp.triad.beatenChallengers.length, 0, 'NG+ should reset beaten challengers for fresh clears');
  assert.equal(camp.triad.playedChallengers.length, 0, 'NG+ should invite to every table again');
  assert.equal(camp.triad.ownedCards[uniqueCardId], 1, 'NG+ should preserve owned cards');
  assert.equal(camp.triad.deck.length, 5, 'NG+ should preserve player deck');
});

test('Phoenix Feather refuses to revive onto an occupied tile and resets taunt cleanly', () => {
  const grid = createGrid(CHAPTERS[0].map);
  const healer = createHeroUnit('tala', { gx: 3, gz: 5 });
  const fallen = createHeroUnit('astrid', { gx: 4, gz: 5 });
  const blocker = createHeroUnit('kaelen', { gx: 4, gz: 5 });
  fallen.alive = false;
  fallen.hp = 0;
  fallen.statuses.taunt = 2;

  // Occupied fallen tile: must not revive stacked underneath a living unit
  const blockedRes = resolveConsumable({ units: [healer, fallen, blocker], actor: healer, consumableId: 'phoenix_feather', gx: 4, gz: 5 });
  assert.equal(fallen.alive, false, 'occupied fallen hero must not revive stacked under living unit');
  assert.equal(blockedRes.events.some((e) => e.type === 'revive'), false);

  // Move blocker away: revive now succeeds and clears taunt to 0
  blocker.gx = 5;
  healer.acted = false;
  const openTiles = computeConsumableTiles(grid, [healer, fallen, blocker], healer, 'phoenix_feather');
  assert.equal(openTiles.has('4,5'), true);
  const res = resolveConsumable({ units: [healer, fallen, blocker], actor: healer, consumableId: 'phoenix_feather', gx: 4, gz: 5 });
  assert.equal(res.ok, true);
  assert.equal(fallen.alive, true);
  assert.equal(fallen.statuses.taunt, 0, 'revived hero must start with taunt: 0');
  assert.equal(fallen.statuses.aegis, 1, 'revived hero starts protected with 1-turn Aegis');
});

test('cityLayouts nearestGround LUT and A* findPath return valid walkable points for every city and interior', () => {
  for (const [id, layout] of Object.entries(CITY_LAYOUTS)) {
    const snapped = nearestGround(layout, 50, 50);
    assert.equal(isWalkable(layout, snapped.x, snapped.y), true, `${id}: nearestGround(50,50) must be walkable`);

    const spawn = nearestGround(layout, layout.spawn.x, layout.spawn.y);
    const goal = nearestGround(layout, 20, 75);
    const route = findPath(layout, spawn, goal);
    assert.ok(Array.isArray(route) && route.length >= 1, `${id}: findPath should return a non-empty route`);
    for (const pt of route) {
      assert.equal(isWalkable(layout, pt.x, pt.y), true, `${id}: route point (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) must be walkable`);
    }
  }
});

test('voice.pickCityArrival surfaces bespoke CITY_ARRIVAL_REMARKS alongside voiced barks', () => {
  for (const city of WORLD_CITIES) {
    const expectedRemarks = new Set(CITY_ARRIVAL_REMARKS[city.id].map((r) => r.text));
    let sawRemark = false;
    for (let i = 0; i < 40; i++) {
      const picked = voice.pickCityArrival(city.id, ['tala', 'kaelen', 'astrid']);
      if (picked && expectedRemarks.has(picked.text)) {
        sawRemark = true;
        break;
      }
    }
    assert.equal(sawRemark, true, `expected pickCityArrival(${city.id}) to surface CITY_ARRIVAL_REMARKS`);
  }
});

test('Triad UI maps every world city including Stormwall Bastion to an existing painted backdrop', () => {
  const triadSrc = fs.readFileSync(path.join(ROOT, 'src', 'triadUI.js'), 'utf8');
  const mapMatch = triadSrc.match(/const CITY_PAINTINGS\s*=\s*\{([\s\S]*?)\};/);
  assert.ok(mapMatch, 'CITY_PAINTINGS map must exist in src/triadUI.js');
  const mapBody = mapMatch[1];
  for (const city of WORLD_CITIES) {
    const entryMatch = mapBody.match(new RegExp(`${city.id}:\\s*'([^']+)'`));
    assert.ok(entryMatch, `CITY_PAINTINGS missing entry for ${city.id}`);
    const assetPath = path.join(ROOT, entryMatch[1].replace(/^\.\//, ''));
    assert.ok(fs.existsSync(assetPath), `CITY_PAINTINGS backdrop missing on disk: ${entryMatch[1]}`);
  }
});
