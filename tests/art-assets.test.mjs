import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ITEMS } from '../src/data/items.js';
import { AETHER_RUNES, CONSUMABLES } from '../src/data/runes.js';
import { PAINTED_ITEM_ICONS, getPaintedItemIcon } from '../src/data/itemIcons.js';
import { TRIAD_CARDS } from '../src/data/triad.js';
import { WORLD_CITIES, WORLD_SHOPS } from '../src/data/worldData.js';
import { ALL_INTERIORS } from '../src/data/interiors.js';
import { CITY_LAYOUTS } from '../src/data/cityLayouts.js';
import { loadAllTownScenes } from '../src/data/townScenes.js';

const TOWN_SCENES = await loadAllTownScenes();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function resolveAsset(relPath) {
  return path.join(ROOT, relPath.replace(/^\.\//, ''));
}

describe('painted artwork coverage', () => {
  it('every Triad card has its own unique painted illustration on disk', () => {
    const cards = Object.values(TRIAD_CARDS);
    assert.equal(cards.length, 55, 'expected all 55 Triad cards');
    const seen = new Set();
    for (const card of cards) {
      assert.ok(card.cardArt, `card ${card.id} is missing cardArt`);
      assert.ok(!seen.has(card.cardArt), `card ${card.id} shares cardArt ${card.cardArt}`);
      seen.add(card.cardArt);
      const abs = resolveAsset(card.cardArt);
      assert.ok(fs.existsSync(abs), `card ${card.id} artwork missing on disk: ${card.cardArt}`);
      assert.ok(fs.statSync(abs).size > 4096, `card ${card.id} artwork looks empty: ${card.cardArt}`);
    }
  });

  it('every equipment item, consumable, Aether rune, and key item has its own painted PNG icon on disk', () => {
    const keyItemIds = Object.values(WORLD_SHOPS)
      .filter((s) => s.specialKeyItem?.id)
      .map((s) => s.specialKeyItem.id);
    const allIds = [
      ...Object.keys(ITEMS),
      ...Object.keys(CONSUMABLES),
      ...Object.keys(AETHER_RUNES),
      ...keyItemIds,
    ];
    const uniqueIds = [...new Set(allIds)];
    const seenPaths = new Set();
    for (const id of uniqueIds) {
      const iconPath = getPaintedItemIcon(id);
      assert.ok(iconPath, `item/consumable/rune/key item "${id}" missing from PAINTED_ITEM_ICONS`);
      assert.ok(iconPath.endsWith('.png'), `icon for "${id}" must be a transparent PNG, got ${iconPath}`);
      assert.ok(!seenPaths.has(iconPath), `item "${id}" reuses icon path ${iconPath}`);
      seenPaths.add(iconPath);
      const abs = resolveAsset(iconPath);
      assert.ok(fs.existsSync(abs), `icon file missing on disk for "${id}": ${iconPath}`);
      assert.ok(fs.statSync(abs).size > 2048, `icon file looks empty for "${id}": ${iconPath}`);
    }
    assert.equal(Object.keys(PAINTED_ITEM_ICONS).length, uniqueIds.length, 'no orphaned entries in PAINTED_ITEM_ICONS');
  });

  it('every world map city has its own painted miniature landmark and the drifting airship exists', () => {
    for (const city of WORLD_CITIES) {
      const rel = `./assets/map/landmark_${city.id}.png`;
      const abs = resolveAsset(rel);
      assert.ok(fs.existsSync(abs), `world map landmark missing for ${city.id}: ${rel}`);
      assert.ok(fs.statSync(abs).size > 8192, `world map landmark looks empty for ${city.id}: ${rel}`);
    }
    const airship = resolveAsset('./assets/map/sky_airship.png');
    assert.ok(fs.existsSync(airship), 'world map drifting sky_airship.png is missing');
  });

  it('all 11 shops and both walkable inns have cut 3D interior assets on disk', () => {
    for (const shop of Object.values(WORLD_SHOPS)) {
      const interiorId = Object.keys(ALL_INTERIORS).find((id) => ALL_INTERIORS[id].shopId === shop.id);
      assert.ok(interiorId, `shop ${shop.id} has no walkable interior in ALL_INTERIORS`);
    }
    for (const [key, spec] of Object.entries(ALL_INTERIORS)) {
      const sceneId = spec.id || `interior_${key}`;
      assert.ok(TOWN_SCENES[sceneId], `interior ${sceneId} missing from TOWN_SCENES`);
      const layout = CITY_LAYOUTS[sceneId];
      assert.ok(layout?.image, `interior ${sceneId} missing image in CITY_LAYOUTS`);
      assert.ok(fs.existsSync(resolveAsset(layout.image)), `interior ${sceneId} painting missing: ${layout.image}`);
      const base = `assets/towns/${sceneId}`;
      for (const suffix of ['_sky.webp', '_land.webp', '_pieces.webp', '.json']) {
        assert.ok(fs.existsSync(resolveAsset(`${base}${suffix}`)), `interior ${sceneId} missing layer ${base}${suffix}`);
      }
    }
  });
});
