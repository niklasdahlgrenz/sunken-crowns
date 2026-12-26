// The illustrated cast: every sprite key the game uses leads to a figure, a sheet and a file that exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { CAST, FIGURES, PAINTED_PORTRAITS, SHEETS } from '../src/data/spriteCast.js';
import { FIGURE_RIGS } from '../src/data/figureRigs.js';
import { TOWNSPEOPLE_PORTRAITS, TOWNSPEOPLE_SHEETS } from '../src/data/townspeopleArt.js';
import { loadAllTownScenes } from '../src/data/townScenes.js';
import { TOWNSFOLK } from '../src/data/townsfolk.js';
import { CONTRACTS } from '../src/data/contracts.js';
import { ENEMY_ARCHETYPES } from '../src/data/roster.js';
import { TRIAD_CARDS, TRIAD_CHALLENGERS } from '../src/data/triad.js';
import { WORLD_CITIES, WORLD_SHOPS } from '../src/data/worldData.js';

const TOWN_SCENES = await loadAllTownScenes();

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
  for (const file of readdirSync(DATA_DIR).filter((name) => name.endsWith('.js'))) {
    for (const key of collect({ ...(await import(new URL(file, DATA_DIR))) }, 'spriteKey')) {
      assert.ok(CAST[key], `${file}: unknown sprite key ${key}`);
    }
  }
});

test('dyes recolour the garment and leave the face alone', () => {
  const cloth = {
    sorceress: [84, 66, 120], arcanist: [84, 66, 110], ranger: [86, 120, 58], huntress: [86, 120, 66],
    halberdier: [130, 40, 48], hooded_sage: [70, 62, 110], pikeman: [150, 30, 45], knight: [52, 86, 140],
    dorian: [58, 88, 140], tilda: [90, 74, 110], tamsin: [70, 112, 96],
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

test('Step 1 bespoke townspeople (Mina, Lola Sabel, Amihan) use their own sprites and painted portraits', () => {
  for (const [key, sheetFile, portraitFile] of [
    ['mina', 'npc_sprite_mina.jpg', 'portrait_mina.jpg'],
    ['lola_sabel', 'npc_sprite_lola_sabel.jpg', 'portrait_lola_sabel.jpg'],
    ['amihan', 'npc_sprite_amihan.jpg', 'portrait_amihan.jpg'],
  ]) {
    assert.equal(SHEETS[key], sheetFile);
    assert.ok(assets.has(sheetFile), sheetFile);
    assert.equal(FIGURES[key]?.sheet, key);
    assert.equal(CAST[key]?.figure, key);
    assert.equal(PAINTED_PORTRAITS[key]?.art, portraitFile);
    assert.ok(assets.has(portraitFile), portraitFile);
  }
});

test('captains with a painted portrait show it in battle and on their card', () => {
  const portraits = { captain_reyna: 'captain_reyna', warlord_hadrik: 'hadrik', sir_aldric: 'sir_aldric' };
  for (const [archetype, portrait] of Object.entries(portraits)) {
    const key = ENEMY_ARCHETYPES[archetype].spriteKey;
    assert.equal(PAINTED_PORTRAITS[key]?.art, `portrait_${portrait}.jpg`);
    const card = Object.values(TRIAD_CARDS).find(({ name }) => name.startsWith(ENEMY_ARCHETYPES[archetype].name));
    assert.equal(card.spriteKey, key, card.name);
  }
  const elder = CONTRACTS.flatMap((c) => [...c.introDialogue, ...c.victoryDialogue]).filter((b) => b.speaker === 'Elder Mateo');
  assert.ok(elder.length > 0);
  for (const { spriteKey } of elder) assert.equal(spriteKey, 'elder_mateo');
});

test('Step 2 bespoke townspeople have valid sheets, portraits, and two-leg walking rigs', () => {
  const keys = Object.keys(TOWNSPEOPLE_SHEETS);
  assert.ok(keys.length >= 80, `expected at least 80 Step 2 bespoke sprites, got ${keys.length}`);
  for (const key of keys) {
    assert.ok(assets.has(SHEETS[key]), `missing sheet file for ${key}`);
    assert.equal(FIGURES[key]?.sheet, key);
    assert.equal(CAST[key]?.figure, key);
    const rig = FIGURE_RIGS[key];
    assert.ok(rig, `missing walking rig for ${key}`);
    assert.equal(rig.legs?.length, 2, `${key}: expected 2 legs`);
    assert.ok(rig.legs[0].cut.length >= 4 && rig.legs[1].cut.length >= 4, `${key}: valid leg polygons`);
    assert.ok(Math.abs(rig.legs[0].foot[0] - rig.legs[1].foot[0]) > 4, `${key}: distinct feet`);
  }
  assert.ok(Object.keys(TOWNSPEOPLE_PORTRAITS).length >= 47, 'expected at least 47 painted portraits');
  for (const [key, { art }] of Object.entries(TOWNSPEOPLE_PORTRAITS)) {
    assert.ok(assets.has(art), `missing portrait ${art} for ${key}`);
  }
});

test('no two named people in ANY of the six towns share a base figure', () => {
  for (const city of WORLD_CITIES) {
    const cityId = city.id;
    const seen = new Map(); // figure -> person label
    const claim = (label, spriteKey) => {
      if (!spriteKey) return;
      const fig = CAST[spriteKey]?.figure;
      assert.ok(fig, `${cityId} ${label}: unknown spriteKey ${spriteKey}`);
      if (seen.has(fig)) {
        // Same named person appearing as both shopkeeper & outdoor worker (e.g. Mina, Smith Gardo) is intentional
        const prev = seen.get(fig);
        assert.equal(prev.name, label.name, `${cityId}: ${label.desc} shares figure '${fig}' with ${prev.desc}`);
      } else {
        seen.set(fig, label);
      }
    };
    for (const spot of city.spots) {
      if (spot.spriteKey) claim({ name: spot.name, desc: `spot:${spot.id}` }, spot.spriteKey);
      if (spot.shopId && WORLD_SHOPS[spot.shopId]) {
        const sh = WORLD_SHOPS[spot.shopId];
        claim({ name: sh.keeper, desc: `shop:${sh.id}(${sh.keeper})` }, sh.spriteKey);
      }
    }
    for (const tf of TOWNSFOLK[cityId] || []) {
      claim({ name: tf.name, desc: `tf:${tf.id}(${tf.name})` }, tf.spriteKey);
    }
    const life = TOWN_SCENES[cityId]?.life;
    for (const w of life?.workers || []) {
      claim({ name: w.name, desc: `worker:${w.id}(${w.name})` }, w.spriteKey);
    }
    for (const [idx, key] of (life?.children?.spriteKeys || []).entries()) {
      claim({ name: `child_${idx}`, desc: `child:${idx}` }, key);
    }
  }
});
