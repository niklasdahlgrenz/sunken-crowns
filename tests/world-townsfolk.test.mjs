// The people of the walkable cities: who strolls where, and what they, the NPCs and the company have to say at
// every point of the story.

import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';

import { CHAPTERS } from '../src/data/chapters.js';
import { AREAS } from '../src/data/areas.js';
import { getCityScenes, getCitySpots, getWalkScene } from '../src/data/cityScenes.js';
import { CONTRACTS } from '../src/data/contracts.js';
import { HERO_ORDER } from '../src/data/roster.js';
import { COMPANION_BANTER, TOWNSFOLK, getAllTownsfolk, getTownsfolkLines } from '../src/data/townsfolk.js';
import { HOURS } from '../src/data/townHours.js';
import { TRIAD_CHALLENGERS, TRIAD_TOURNAMENTS } from '../src/data/triad.js';
import { WORLD_CITIES, WORLD_EVENTS } from '../src/data/worldData.js';
import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');

const SCENES = WORLD_CITIES.flatMap((city) => getCityScenes(city.id)); // the cities and their areas
const PEOPLE = getAllTownsfolk();
const MAX_LINE = 110; // four rows of a speech bubble
const isSpoken = (text) => text.length > 0 && text.length <= MAX_LINE && !/['"]/.test(text);

/** Plays from the first morning to the last feast and calls `visit(camp)` after every step. */
function forEveryStage(visit) {
  installStorage();
  const camp = new CampaignState();
  camp.startNewGame(1);
  const steps = [
    () => {},
    () => camp.recruitHero('kaelen'),
    ...[1, 2, 3].map((id) => () => camp.completeChapter(id)),
    ...CONTRACTS.map(({ id }) => () => camp.completeContract(id)),
    ...WORLD_CITIES.flatMap(({ id }) => camp.getCitySecrets(id).map((s) => () => camp.discoverSecret(id, s.id))),
    ...TRIAD_CHALLENGERS.map(({ id }) => () => camp.recordTriadMatch(id, 'win')),
    ...CHAPTERS.slice(3).map(({ id }) => () => camp.completeChapter(id)),
    () => camp.world.keyItems.push('mist_hollow_chart'),
    ...TRIAD_TOURNAMENTS.map(({ id }) => () => camp.world.tournamentsWon.push(id)),
    ...HOURS.map((hour) => () => camp.passTime(hour)),
    ...WORLD_EVENTS.map(({ id }) => () => Object.assign(camp.world, { activeEventId: id })),
  ];
  for (const step of steps) {
    step();
    visit(camp);
  }
}

/** Every `when` has to come true at some point and to be false at another: a mistyped id never does. */
function assertConditionsTurn(lines) {
  const seen = new Map(lines.filter((line) => line.when).map((line) => [line, new Set()]));
  forEveryStage((camp) => seen.forEach((values, line) => values.add(line.when(camp))));
  for (const [line, values] of seen) assert.deepEqual([...values].sort(), [false, true], line.text);
}

describe('townsfolk', () => {
  test('three to five people live in every city, each with a name of their own', () => {
    const cities = WORLD_CITIES.map((city) => city.id);
    assert.deepEqual(Object.keys(TOWNSFOLK).filter((id) => !AREAS[id]), cities);
    for (const id of cities) assert.ok(TOWNSFOLK[id].length >= 3 && TOWNSFOLK[id].length <= 5);
    for (const key of ['id', 'name']) assert.equal(new Set(PEOPLE.map((p) => p[key])).size, PEOPLE.length, key);
    const taken = WORLD_CITIES.flatMap((city) => getCitySpots(city.id).map((spot) => spot.name));
    for (const { name, role } of PEOPLE) {
      assert.ok(role);
      assert.ok(!taken.includes(name), name);
    }
  });

  test('they stroll inside the painting and stop next to nobody else’s place', () => {
    for (const { id: sceneId } of SCENES) {
      const places = [...getWalkScene(sceneId).spots, ...new CampaignState().getSceneSecrets(sceneId)];
      for (const { id, speed, route } of TOWNSFOLK[sceneId] ?? []) {
        assert.ok(speed >= 3.5 && speed <= 8, id);
        assert.ok(route.length >= 2, id);
        for (const { x, y, wait = 0 } of route) {
          assert.ok(x >= 3 && x <= 97 && y >= 25 && y <= 97 && wait >= 0, `${id} at ${x}/${y}`);
          for (const place of places) {
            assert.ok(Math.hypot(x - place.x, (y - place.y) * 0.6) >= 4, `${id} at ${x}/${y} hides ${place.id}`);
          }
        }
      }
    }
  });

  test('nobody looks like an NPC of the same city', () => {
    for (const city of SCENES) {
      const taken = getWalkScene(city.id).spots.filter((spot) => spot.kind === 'npc').map((spot) => spot.spriteKey);
      const figures = (TOWNSFOLK[city.id] ?? []).map((person) => person.spriteKey);
      assert.deepEqual(figures.filter((key) => taken.includes(key)), [], city.id);
      assert.equal(new Set(figures).size, figures.length, city.id);
    }
  });

  test('news comes before everyday talk', () => {
    for (const { id, lines } of PEOPLE) {
      const firstEveryday = lines.findIndex((line) => !line.when);
      assert.ok(firstEveryday >= 2, `${id} hardly reacts to anything`);
      assert.ok(lines.slice(firstEveryday).every((line) => !line.when), id);
    }
  });

  test('everybody has at least three lines at any time, and none is too long for a bubble', () => {
    for (const line of PEOPLE.flatMap((person) => person.lines)) assert.ok(isSpoken(line.text), line.text);
    forEveryStage((camp) => {
      for (const person of PEOPLE) assert.ok(getTownsfolkLines(person, camp).length >= 3, person.id);
    });
  });

  test('every condition comes true at some point of the story', () => {
    assertConditionsTurn(PEOPLE.flatMap((person) => person.lines));
  });
});

describe('NPCs', () => {
  test('always have something to say', () => {
    const npcs = WORLD_CITIES.flatMap((city) => getCitySpots(city.id)).filter((spot) => spot.kind === 'npc');
    forEveryStage((camp) => {
      for (const npc of npcs) assert.match(npc.getDialogue(camp), /^“[^'"]+”$/, npc.id);
    });
  });
});

describe('company banter', () => {
  const isHome = (city, heroId) => city.spots.some((spot) => spot.kind === 'npc' && spot.spriteKey === heroId);

  test('has unique lines that fit a bubble', () => {
    assert.ok(COMPANION_BANTER.length >= 24);
    assert.equal(new Set(COMPANION_BANTER.map((line) => line.id)).size, COMPANION_BANTER.length);
    for (const line of COMPANION_BANTER) assert.ok(isSpoken(line.text), line.text);
  });

  test('every condition comes true at some point of the story', () => {
    assertConditionsTurn(COMPANION_BANTER);
  });

  test('a hero who waits in a city never walks there, so has no line for it', () => {
    for (const { id, speakerId, cityId } of COMPANION_BANTER) {
      assert.ok(HERO_ORDER.includes(speakerId), id);
      if (cityId) assert.ok(!isHome(getWalkScene(cityId), speakerId), id);
    }
  });

  describe('every hero has something to say in every city, at any time', () => {
    const linesPerStage = [];
    before(() => {
      forEveryStage((camp) => {
        linesPerStage.push(COMPANION_BANTER.filter((line) => !line.when || line.when(camp)));
      });
    });

    for (const heroId of HERO_ORDER) {
      test(heroId, () => {
        for (const { id } of WORLD_CITIES.filter((city) => !isHome(city, heroId))) {
          for (const lines of linesPerStage) {
            assert.ok(lines.some((line) => line.speakerId === heroId && line.cityId === id), id);
          }
        }
      });
    }
  });
});
