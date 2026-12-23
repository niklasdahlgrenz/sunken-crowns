// The illustrated cast: every sprite key the game uses leads to a figure, a sheet and a file that exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { CAST, FIGURES, PAINTED_PORTRAITS, SHEETS } from '../src/data/spriteCast.js';
import { TRIAD_CHALLENGERS } from '../src/data/triad.js';
import { WORLD_CITIES } from '../src/data/worldData.js';

const DATA_DIR = new URL('../src/data/', import.meta.url);
const assets = new Set(readdirSync(new URL('../assets/', import.meta.url)));

/** All values stored under `key` anywhere inside `value`. */
function collect(value, key, found = new Set()) {
  if (!value || typeof value !== 'object') return found;
  for (const [name, inner] of Object.entries(value)) {
    if (name === key && typeof inner === 'string') found.add(inner);
    else collect(inner, key, found);
  }
  return found;
}

test('figures stand on sheets that ship with the game, spelled exactly like the files', () => {
  for (const file of Object.values(SHEETS)) assert.ok(assets.has(file), file);
  for (const [name, { sheet, x0, x1, faces }] of Object.entries(FIGURES)) {
    assert.ok(SHEETS[sheet], `${name}: unknown sheet ${sheet}`);
    assert.ok(x0 >= 0 && x0 < x1, `${name}: columns`);
    assert.match(faces, /^(left|right)$/, name);
  }
});

test('every member of the cast has a figure, a portrait and a look in Classic mode', () => {
  for (const [key, { figure, classic }] of Object.entries(CAST)) {
    assert.ok(FIGURES[figure]?.head, `${key}: figure ${figure} needs a head for the portrait`);
    if (classic) assert.equal(FIGURES[classic]?.sheet, 'classic', `${key}: ${classic}`);
  }
  for (const [key, { art }] of Object.entries(PAINTED_PORTRAITS)) {
    assert.ok(CAST[key], key);
    assert.ok(assets.has(art), art);
  }
});

test('every sprite key in the game data is painted', async () => {
  for (const file of readdirSync(DATA_DIR)) {
    for (const key of collect({ ...(await import(new URL(file, DATA_DIR))) }, 'spriteKey')) {
      assert.ok(CAST[key], `${file}: unknown sprite key ${key}`);
    }
  }
});

test('dyes recolour the garment and leave the face alone', () => {
  const cloth = {
    sorceress: [84, 66, 120], arcanist: [84, 66, 110], ranger: [86, 120, 58], huntress: [86, 120, 66],
    halberdier: [130, 40, 48], hooded_sage: [70, 62, 110], pikeman: [150, 30, 45], knight: [52, 86, 140],
  };
  const face = { sorceress: [520, 250], arcanist: [530, 285], knight: [210, 245] };
  const wear = (dyes, rgb, [x, y]) => {
    dyes.forEach((apply) => apply(rgb, x, y));
    return rgb;
  };
  for (const [key, { figure, dyes }] of Object.entries(CAST)) {
    if (!dyes) continue;
    const dyed = wear(dyes, [...cloth[figure]], [0, 0]);
    const change = Math.max(...dyed.map((v, c) => Math.abs(v - cloth[figure][c])));
    assert.ok(change > 20, `${key}: the garment barely changes (${change.toFixed(0)})`);
    if (key === 'first_falconer') continue; // an apparition, golden all over
    const skin = [236, 184, 141];
    assert.deepEqual(wear(dyes, [...skin], face[figure] ?? [0, 0]), skin, `${key}: skin`);
  }
});

test('Old Tomas uses his own bespoke elderly fisherman sprite and painted portrait', () => {
  assert.equal(SHEETS.old_tomas, 'npc_sprite_old_tomas.jpg');
  assert.ok(assets.has(SHEETS.old_tomas));
  assert.equal(FIGURES.old_tomas?.sheet, 'old_tomas');
  assert.equal(CAST.old_tomas?.figure, 'old_tomas');
  assert.equal(PAINTED_PORTRAITS.old_tomas?.art, 'portrait_old_tomas.jpg');
  assert.ok(assets.has(PAINTED_PORTRAITS.old_tomas.art));

  const banaue = WORLD_CITIES.find((c) => c.id === 'banaue_aerie');
  const tomasSpot = banaue?.spots.find((s) => s.id === 'spot_tomas');
  assert.equal(tomasSpot?.spriteKey, 'old_tomas');

  const tomasChallenger = TRIAD_CHALLENGERS.find((c) => c.id === 'tomas_fisher');
  assert.equal(tomasChallenger?.spriteKey, 'old_tomas');
});
