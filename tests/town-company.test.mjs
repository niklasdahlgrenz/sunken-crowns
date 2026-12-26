// Tala and her companions in a town: where a click takes her, and that nobody of them stands in somebody else.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { installStorage } from './helpers/browserless.mjs';
import { enterTown, wait } from './helpers/town.mjs';
import { AREAS, getPaths } from '../src/data/areas.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { CITY_LAYOUTS, nearestDoorstep } from '../src/data/cityLayouts.js';
import { HERO_ORDER } from '../src/data/roster.js';
import { HOURS } from '../src/data/townHours.js';
import { WORLD_CITIES } from '../src/data/worldData.js';
import { openStoryAt } from '../src/storyProgress.js';

installStorage();
const { CampaignState } = await import('../src/state.js');

const SCENES = [...WORLD_CITIES.map(({ id }) => id), ...Object.keys(AREAS)];

/** Everybody has joined, and every way is open. */
function travelAt(hour) {
  const campaign = new CampaignState();
  campaign.persist = false;
  campaign.completedChapters = CHAPTERS.map(({ id }) => id);
  campaign.unlockedHeroes = [...HERO_ORDER];
  campaign.world.hour = hour;
  return campaign;
}

/** Where Tala comes out of an area. */
function comeBackFrom(areaId) {
  const { cityId } = AREAS[areaId];
  const { arriveAt } = getPaths(areaId).find(({ to }) => to === cityId);
  return nearestDoorstep(CITY_LAYOUTS[cityId], arriveAt.x, arriveAt.y);
}

const isInside = (a, b) => Math.abs(a.x - b.x) < 1.5 && Math.abs(a.y - b.y) < 1.2;

/** The pairs of which one is in the company and stands in the other. */
function listCollisions({ player, companions, targets }, company = [player, ...companions]) {
  const others = targets.filter((target) => target.spriteKey && !target.moving && target.shownAs !== 0);
  return company.flatMap((one, i) => [...company.slice(i + 1), ...others].filter((other) => isInside(one, other)).map(({ id }) => `${id} in ${one.id ?? 'tala'}`));
}

describe('a click', () => {
  /** Lets Tala walk to a place or a target, and returns what she has used by then. */
  function click(town, goal) {
    const used = [];
    town.onInteractSpot = ({ id }) => used.push(id);
    town.ripple = () => {};
    town.game.ui.cutscene.isCurtainMoving = true; // nobody waits for a curtain here
    if (goal.id) town.approach(goal);
    else town.walkTo(goal);
    wait(town, 40, () => used.length > 0 || (!town.walk && !town.scripted));
    return used;
  }

  const enterQuarter = () => enterTown('observatory_quarter', travelAt('day'));
  const findBattle = (town) => town.targets.find(({ id }) => id === 'spot_ch3_battle');
  const findPath = (town) => town.targets.find(({ data }) => data?.kind === 'path');

  test('on a battle leads past the end of a path on the way', () => {
    const town = enterQuarter();
    assert.deepEqual(click(town, findBattle(town)), ['spot_ch3_battle']);
  });

  test('on the ground behind it as well', () => {
    const town = enterQuarter();
    assert.deepEqual(click(town, { ...findBattle(town).door }), []);
  });

  test('on the path itself, or on the ground at its end, takes it', () => {
    for (const pickGoal of [(path) => path, ({ door }) => ({ x: door.x, y: door.y })]) {
      const town = enterQuarter();
      const path = findPath(town);
      assert.deepEqual(click(town, pickGoal(path)), [path.id]);
    }
  });
});

describe('Tala and her companions', () => {
  test('stand in nobody when they come in, wherever and whenever', () => {
    for (const sceneId of SCENES) {
      for (const hour of HOURS) {
        const town = enterTown(sceneId, travelAt(hour));
        assert.deepEqual(listCollisions(town), [], `${sceneId}, ${hour}`);
        wait(town, 1.5);
        assert.deepEqual(listCollisions(town), [], `${sceneId}, ${hour}, a moment later`);
      }
    }
  });

  test('step aside for a scene that waits where a path comes out', () => {
    const campaign = travelAt('morning');
    openStoryAt(campaign, 'st_big_one', 'first_ledge', ['leap']);
    const town = enterTown('watchtower_outpost', campaign, comeBackFrom('watchtower_anchor'));
    assert.deepEqual(listCollisions(town), []);
  });

  test('keep clear of everybody beside whom Tala stops', () => { // where she stands herself is up to getTalkSpot()
    for (const sceneId of SCENES) {
      const town = enterTown(sceneId, travelAt('evening'));
      town.interact = () => {};
      town.ripple = () => {};
      for (const person of town.targets.filter(({ kind }) => kind === 'npc').slice(0, 6)) {
        town.approach(person);
        wait(town, 40, () => !town.walk);
        wait(town, 2);
        wait(town, 3, () => listCollisions(town, town.companions).length === 0); // a stroller may have stopped there just now
        assert.deepEqual(listCollisions(town, town.companions), [], `${sceneId}, beside ${person.id}`);
      }
    }
  });
});
