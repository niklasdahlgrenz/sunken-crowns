// The areas of a city: ways lead there and back, everything in them can be reached, and saves remember where Tala is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { AREAS, findWay, getCityAreas, getPaths } from '../src/data/areas.js';
import { getCityScenes, getCitySpots, getWalkScene } from '../src/data/cityScenes.js';
import { CITY_LAYOUTS, findPath, groundDistance, isWalkable, nearestDoorstep } from '../src/data/cityLayouts.js';
import { loadAllTownScenes } from '../src/data/townScenes.js';
import { TOWNSFOLK, getAllTownsfolk } from '../src/data/townsfolk.js';
import { WORLD_CITIES } from '../src/data/worldData.js';
import { OST_TRACKS } from '../src/music.js';
import { CampaignState } from '../src/state.js';
import { installStorage } from './helpers/browserless.mjs';

const TOWN_SCENES = await loadAllTownScenes();

const ALL = Object.values(AREAS);
const FINISHED = { completedChapters: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], world: { completedQuests: [], keyItems: ['mist_hollow_chart'] } };

test('every area has its painting, layers, layout and a city', () => {
  for (const area of ALL) {
    assert.ok(WORLD_CITIES.some(({ id }) => id === area.cityId), `${area.id}: unknown city ${area.cityId}`);
    assert.ok(existsSync(new URL(`../${area.layout.image}`, import.meta.url)), `${area.id}: no painting`);
    assert.ok(existsSync(new URL(`../assets/towns/${area.id}.json`, import.meta.url)), `${area.id}: not cut yet`);
    assert.equal(CITY_LAYOUTS[area.id], area.layout);
    assert.equal(TOWN_SCENES[area.id], area.scene);
    for (const text of [area.name, area.subtitle, area.summary]) assert.ok(text?.length > 5, `${area.id}: a text is missing`);
  }
});

test('ways work in both directions and end where one can stand', () => {
  for (const area of ALL) {
    assert.ok(getPaths(area.id).length > 0, `${area.id}: no way leads there`);
    for (const { to, at, arriveAt } of getPaths(area.id)) {
      const back = getPaths(to).find((path) => path.to === area.id);
      assert.deepEqual([back.at, back.arriveAt], [arriveAt, at], `${area.id} ↔ ${to}`);
      for (const [sceneId, spot] of [[area.id, at], [to, arriveAt]]) {
        const door = nearestDoorstep(CITY_LAYOUTS[sceneId], spot.x, spot.y);
        assert.ok(groundDistance(door.x, door.y, spot.x, spot.y) < 6, `${sceneId}: the way at ${spot.x},${spot.y} hangs in the air`);
      }
    }
    assert.ok(findWay(area.cityId, area.id, FINISHED), `${area.id} can never be reached`);
  }
});

test('two ways out of one painting never lie on top of each other or of something else', () => {
  for (const city of WORLD_CITIES) {
    for (const scene of getCityScenes(city.id)) {
      const { spots } = getWalkScene(scene.id);
      for (const path of spots.filter(({ kind }) => kind === 'path')) {
        for (const other of spots) {
          if (other === path) continue;
          assert.ok(groundDistance(path.x, path.y, other.x, other.y) > 7, `${scene.id}: ${path.id} and ${other.id}`);
        }
      }
    }
  }
});

test('everything in an area can be reached on foot', () => {
  for (const area of ALL) {
    const { layout } = area;
    assert.ok(isWalkable(layout, layout.spawn.x, layout.spawn.y), `${area.id}: spawn`);
    for (const { id, x, y } of [...getWalkScene(area.id).spots, ...(area.secrets ?? [])]) {
      const door = nearestDoorstep(layout, x, y);
      assert.deepEqual(findPath(layout, layout.spawn, door).at(-1), door, `${area.id}: ${id}`);
    }
  }
});

test('ids are unique in the whole archipelago', () => {
  const spots = WORLD_CITIES.flatMap(({ id }) => getCitySpots(id)).map(({ id }) => id);
  const secrets = WORLD_CITIES.flatMap(({ id }) => new CampaignState().getCitySecrets(id)).map(({ id }) => id);
  const people = getAllTownsfolk().map(({ id }) => id);
  for (const ids of [spots, secrets, people]) assert.equal(new Set(ids).size, ids.length);
  for (const area of ALL) assert.equal(TOWNSFOLK[area.id], area.people);
});

test('a save remembers the area, and flying away leaves it', () => {
  const [area] = ALL;
  installStorage();
  const camp = new CampaignState();
  camp.startNewGame(1);
  camp.world.currentCityId = area.cityId;
  assert.equal(camp.walkToScene('nowhere'), false);
  assert.equal(camp.walkToScene(area.id), true);
  assert.equal(camp.getCurrentScene().id, area.id);
  assert.equal(camp.getCurrentCity().id, area.cityId);

  const later = new CampaignState();
  assert.ok(later.load(1));
  assert.equal(later.getCurrentScene().id, area.id);
  assert.deepEqual(later.world.visitedAreas, [area.id]);
  later.isCityUnlocked = () => true;
  later.travelToCity(WORLD_CITIES.find(({ id }) => id !== area.cityId).id);
  assert.equal(later.world.currentAreaId, null);
});

test('a save from before the areas, or with an unknown one, opens in the city', () => {
  const storage = installStorage();
  const camp = new CampaignState();
  camp.startNewGame(1);
  const key = 'sunken_crowns_save_slot_1';
  for (const change of [
    (world) => { delete world.currentAreaId; delete world.visitedAreas; },
    (world) => Object.assign(world, { currentAreaId: 'sunken_attic', visitedAreas: ['sunken_attic', 3, null] }),
    (world) => Object.assign(world, { currentAreaId: ALL[0].id, currentCityId: 'port_solis', visitedAreas: 'all' }),
  ]) {
    const save = JSON.parse(storage.getItem(key));
    change(save.world);
    storage.setItem(key, JSON.stringify(save));
    const loaded = new CampaignState();
    assert.ok(loaded.load(1));
    assert.equal(loaded.world.currentAreaId, null);
    assert.deepEqual(loaded.world.visitedAreas, []);
    assert.equal(loaded.getCurrentScene().id, loaded.world.currentCityId);
  }
});

test('finds of an area belong to its city and are found only once', () => {
  for (const area of ALL.filter(({ secrets }) => secrets?.length > 0)) {
    const camp = new CampaignState();
    const ids = camp.getCitySecrets(area.cityId).map(({ id }) => id);
    for (const secret of area.secrets) {
      assert.ok(ids.includes(secret.id));
      assert.ok(!camp.getSceneSecrets(area.cityId).includes(secret));
      assert.equal(camp.discoverSecret(area.cityId, secret.id), secret);
      assert.equal(camp.discoverSecret(area.cityId, secret.id), null);
    }
  }
  assert.ok(getCityAreas('banaue_aerie').length > 0);
});

test('the land of a scene is one outline, and its layers show it', () => {
  for (const { id, scene } of ALL) {
    assert.equal(typeof scene.ground[0][0], 'number', `${id}: scene.ground is one outline of [x, y] corners`);
    const { size } = statSync(new URL(`../assets/towns/${id}_land.webp`, import.meta.url));
    assert.ok(size > 20000, `${id}: the land is empty`);
  }
});

test('music of an area is a track the game has', () => {
  for (const { id, music } of ALL) assert.ok(!music || OST_TRACKS[music], `${id}: ${music}`);
});
