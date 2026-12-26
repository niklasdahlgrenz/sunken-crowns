// The painted cities: walkable ground, obstacles, path finding, and that everything in the data can be reached.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { WORLD_CITIES, WORLD_SHOPS } from '../src/data/worldData.js';
import { ALL_INTERIORS, INN_INTERIORS, SHOP_INTERIORS } from '../src/data/interiors.js';
import { AREAS } from '../src/data/areas.js';
import { loadAllTownScenes } from '../src/data/townScenes.js';
import { TOWNSFOLK } from '../src/data/townsfolk.js';
import {
  CITY_LAYOUTS,
  findPath,
  groundDistance,
  isWalkable,
  nearestDoorstep,
  nearestGround,
  stepOnGround,
} from '../src/data/cityLayouts.js';

const TOWN_SCENES = await loadAllTownScenes();

const LAYOUTS = Object.entries(CITY_LAYOUTS);

function createRng(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function assertPathOnGround(layout, from, path, label) {
  let at = from;
  for (const next of path) {
    const steps = Math.ceil(groundDistance(at.x, at.y, next.x, next.y) / 0.5);
    for (let i = 0; i <= steps; i++) {
      const x = at.x + ((next.x - at.x) * i) / Math.max(1, steps);
      const y = at.y + ((next.y - at.y) * i) / Math.max(1, steps);
      if (isWalkable(layout, x, y)) continue;
      const ground = nearestGround(layout, x, y);
      assert.ok(groundDistance(x, y, ground.x, ground.y) < 1, `${label} leaves the ground at ${x},${y}`);
    }
    at = next;
  }
}

test('every city has a layout with an existing painting and sane shapes', () => {
  for (const city of WORLD_CITIES) assert.ok(CITY_LAYOUTS[city.id], `no layout for ${city.id}`);
  for (const [id, layout] of LAYOUTS) {
    assert.ok(existsSync(new URL(`../${layout.image}`, import.meta.url)), `${id}: ${layout.image} is missing`);
    for (const shape of [...layout.ground, ...layout.holes, ...layout.covers.map((c) => c.shape)]) {
      assert.ok(shape.length >= 3, `${id}: a shape needs three corners`);
      for (const [x, y] of shape) assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 101, `${id}: corner ${x},${y}`);
    }
    for (const { base, shape } of layout.covers) {
      assert.ok(Math.min(...shape.map(([, y]) => y)) < base, `${id}: a cover must rise above its base`);
    }
  }
});

test('Tala starts on the ground and can walk to every part of it', () => {
  for (const [id, layout] of LAYOUTS) {
    assert.ok(isWalkable(layout, layout.spawn.x, layout.spawn.y), `${id}: spawn`);
    let ground = 0;
    for (let x = 0.5; x < 100; x++) {
      for (let y = 0.5; y < 100; y++) {
        if (!isWalkable(layout, x, y)) continue;
        ground += 1;
        assert.deepEqual(nearestGround(layout, x, y), { x, y }, `${id}: ${x},${y} is cut off`);
      }
    }
    assert.ok(ground > (AREAS[id] ? 180 : 500), `${id}: only ${ground} percent cells of ground`); // an area may be a bridge
  }
});

test('sky, water and roofs are not walkable', () => {
  const offGround = {
    banaue_aerie: [[80, 75], [70, 20], [20, 20], [55, 42], [95, 80]],
    port_solis: [[92, 65], [70, 20], [28, 65], [52, 76], [80, 95]],
    watchtower_outpost: [[48, 80], [48, 48], [26, 72], [64, 12], [70, 85]],
    observatory_quarter: [[10, 20], [45, 90], [22, 45], [56, 74], [60, 30]],
    mist_hollow: [[30, 60], [42, 60], [60, 95], [15, 65], [95, 50]],
    stormwall_bastion: [[50, 15], [10, 30], [88, 35], [2, 90], [98, 90]],
  };
  for (const [id, points] of Object.entries(offGround)) {
    for (const [x, y] of points) assert.ok(!isWalkable(CITY_LAYOUTS[id], x, y), `${id}: ${x},${y}`);
  }
});

test('a path leads to every spot and secret, and stays on the ground', () => {
  for (const city of WORLD_CITIES) {
    const layout = CITY_LAYOUTS[city.id];
    for (const place of [...city.spots, city.secretSpot, ...(city.extraSecrets || [])]) {
      const door = nearestDoorstep(layout, place.x, place.y);
      const path = findPath(layout, layout.spawn, door);
      assert.deepEqual(path.at(-1), door, `${place.id}: the path must end at its doorstep`);
      assertPathOnGround(layout, layout.spawn, path, `${city.id} → ${place.id}`);
    }
  }
});

test('townsfolk routes follow the painted ground', () => {
  for (const [cityId, people] of Object.entries(TOWNSFOLK)) {
    const layout = CITY_LAYOUTS[cityId];
    for (const person of people) {
      for (const { x, y } of person.route) {
        const ground = nearestGround(layout, x, y);
        assert.ok(groundDistance(x, y, ground.x, ground.y) < 4, `${person.id}: ${x},${y} is off the ground`);
      }
    }
  }
});

test('a figure never walks off the ground, whatever keys are held', () => {
  const random = createRng(7);
  for (const [id, layout] of LAYOUTS) {
    const pos = { ...layout.spawn };
    let heading = 0;
    for (let i = 0; i < 4000; i++) {
      if (i % 25 === 0) heading = random() * Math.PI * 2;
      stepOnGround(layout, pos, Math.cos(heading) * 0.4, Math.sin(heading) * 0.3);
      assert.ok(isWalkable(layout, pos.x, pos.y), `${id}: walked off at ${pos.x},${pos.y}`);
    }
  }
});

test('walking against an edge at an angle slides along it, straight against it stops', () => {
  const layout = { spawn: { x: 5, y: 5 }, ground: [[[0, 0], [10, 0], [10, 10], [0, 10]]], holes: [] };
  const sliding = { x: 5, y: 9.9 };
  for (let i = 0; i < 10; i++) stepOnGround(layout, sliding, 0.3, 0.3);
  assert.ok(sliding.x > 6 && sliding.y < 10, `slid to ${sliding.x},${sliding.y}`);
  const blocked = { x: 5, y: 9.99 };
  assert.equal(stepOnGround(layout, blocked, 0, 0.3), false);
  assert.deepEqual(blocked, { x: 5, y: 9.99 });
});

test('paths go around holes, and targets off the ground lead to its nearest point', () => {
  const layout = {
    spawn: { x: 5, y: 20 },
    ground: [[[0, 0], [40, 0], [40, 40], [0, 40]]],
    holes: [[[15, 0], [20, 0], [20, 30], [15, 30]]],
  };
  const path = findPath(layout, layout.spawn, { x: 35, y: 10 });
  assert.ok(path.length > 1, 'the straight line is blocked');
  assertPathOnGround(layout, layout.spawn, path, 'around the hole');
  assert.deepEqual(path.at(-1), { x: 35, y: 10 });
  const outside = findPath(layout, layout.spawn, { x: 5, y: -200 }).at(-1);
  assert.ok(isWalkable(layout, outside.x, outside.y) && outside.y < 1);
});

test('every shop and walkable inn has a living interior with cut assets, reachable spots, keeper, and return door', () => {
  for (const shopId of Object.keys(WORLD_SHOPS)) {
    assert.ok(SHOP_INTERIORS[shopId], `shop ${shopId} is missing a walkable interior`);
  }
  assert.ok(Object.keys(INN_INTERIORS).length >= 2, 'Port Solis and Stormwall inns must both be walkable');
  for (const [interiorKey, interior] of Object.entries(ALL_INTERIORS)) {
    const layout = CITY_LAYOUTS[interior.id];
    assert.ok(layout, `${interiorKey}: missing CITY_LAYOUTS.${interior.id}`);
    assert.ok(TOWN_SCENES[interior.id], `${interiorKey}: missing TOWN_SCENES.${interior.id}`);
    assert.ok(
      existsSync(new URL(`../assets/towns/${interior.id}.json`, import.meta.url)),
      `${interiorKey}: missing cut manifest assets/towns/${interior.id}.json`
    );
    const outerCity = WORLD_CITIES.find((c) => c.id === interior.cityId);
    assert.ok(outerCity?.spots.some((s) => s.id === interior.returnSpotId), `${interiorKey}: missing returnSpotId`);
    assert.ok(interior.spots.some((s) => s.kind === 'exit'), `${interiorKey}: missing exit door`);
    assert.ok(
      interior.spots.filter((s) => s.kind === 'examine').length >= 2,
      `${interiorKey}: needs at least 2 examinable curios`
    );
    if (interior.shopId) {
      assert.ok(
        interior.spots.some((s) => s.kind === 'npc' && s.opensShopId === interior.shopId),
        `${interiorKey}: missing shopkeeper`
      );
    } else if (interior.innCityId) {
      assert.ok(
        interior.spots.some((s) => s.kind === 'npc' && s.opensInnCityId === interior.innCityId),
        `${interiorKey}: missing innkeeper`
      );
    }
    for (const spot of interior.spots) {
      const door = nearestDoorstep(layout, spot.x, spot.y);
      const path = findPath(layout, layout.spawn, door);
      assert.deepEqual(path.at(-1), door, `${interior.id} → ${spot.id}: must be reachable`);
      assertPathOnGround(layout, layout.spawn, path, `${interior.id} → ${spot.id}`);
    }
  }
});
