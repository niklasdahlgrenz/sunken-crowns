// The four hours of the towns: the clock of the campaign, the light on the paintings, the lamps, and who is out when.

import test, { beforeEach, describe } from 'node:test';
import assert from 'node:assert/strict';

import { AREAS } from '../src/data/areas.js';
import { CITY_LAYOUTS, findPath, nearestGround } from '../src/data/cityLayouts.js';
import { SHOP_INTERIORS } from '../src/data/interiors.js';
import { atHour, whoIsOut } from '../src/data/routines.js';
import { HOURS, LIGHT_FROM, TOWN_HOURS, getHourLook, getNextHour, getPaintedHour } from '../src/data/townHours.js';
import { loadAllTownScenes } from '../src/data/townScenes.js';
import { TOWNSFOLK, getAllTownsfolk } from '../src/data/townsfolk.js';
import { WORLD_CITIES } from '../src/data/worldData.js';
import { blendLight, getHoursBetween, getHoursOf, getLight, relight } from '../src/town/hourLight.js';
import { findLamps, lampAt } from '../src/town/lamplight.js';
import { groundPoint, uprightPoint } from '../src/town/perspective.js';
import { pickGlass } from '../src/town/windowGlass.js';
import { installStorage } from './helpers/browserless.mjs';

const TOWN_SCENES = await loadAllTownScenes();

installStorage();
const { CampaignState } = await import('../src/state.js');

const SCENES = Object.entries(TOWN_SCENES);
const numbersOf = (light) => Object.values(light).flat();
const getHoursOut = (person) => HOURS.filter((hour) => atHour(person, hour));
const brightness = ([r, g, b]) => r * 0.299 + g * 0.587 + b * 0.114;

describe('the clock', () => {
  let camp;
  beforeEach(() => {
    installStorage();
    camp = new CampaignState();
    camp.startNewGame(1);
    camp.completeChapter(1);
    camp.world.hour = 'day';
  });

  test('a new adventure starts at the hour of the first painting', () => {
    camp.startNewGame(2);
    assert.equal(camp.world.hour, getPaintedHour('banaue_aerie'));
  });

  test('the first sight of a town is the painted one, and every later flight takes one hour', () => {
    camp.travelToCity('port_solis');
    assert.equal(camp.world.hour, 'evening');
    camp.travelToCity('port_solis');
    assert.equal(camp.world.hour, 'evening', 'staying is no journey');
    camp.travelToCity('banaue_aerie');
    assert.equal(camp.world.hour, 'night');
    camp.travelToCity('port_solis');
    assert.equal(camp.world.hour, 'morning');
  });

  test('a short rest takes one hour, an inn as many as the player likes', () => {
    camp.recordBattleVitals([{ heroId: 'tala', hp: 20, mp: 0 }]);
    assert.equal(camp.world.hour, 'day', 'wounds take no time');
    assert.equal(camp.restAtCity('banaue_aerie').ok, true);
    assert.equal(camp.world.hour, 'evening');
    camp.recordBattleVitals([{ heroId: 'tala', hp: 20, mp: 0 }]);
    assert.equal(camp.restAtCity('banaue_aerie', { until: 'morning' }).ok, true);
    assert.equal(camp.world.hour, 'morning');
  });

  test('whoever is not tired may wait for another hour, for free', () => {
    camp.gold = 0;
    assert.equal(camp.restAtCity('port_solis').ok, false);
    assert.equal(camp.world.hour, 'day');
    assert.deepEqual(camp.restAtCity('port_solis', { until: 'night' }).cost, 0);
    assert.equal(camp.world.hour, 'night');
  });

  test('the hour is saved, and a save without one or with nonsense gets the hour of the town’s painting', () => {
    const reload = () => {
      const loaded = new CampaignState();
      loaded.load(1);
      return loaded.world.hour;
    };
    camp.passTime('night');
    assert.equal(reload(), 'night');
    for (const hour of [undefined, 'noon', 7, null]) {
      camp.world.currentCityId = 'mist_hollow';
      camp.world.hour = hour;
      camp.save();
      assert.equal(reload(), 'morning', String(hour));
    }
  });

  test('the hours follow each other around the clock', () => {
    assert.deepEqual(HOURS.map(getNextHour), ['day', 'evening', 'night', 'morning']);
    assert.deepEqual(getHoursBetween('evening', 'morning'), ['night', 'morning']);
    assert.deepEqual(getHoursBetween('day', 'day'), []);
  });
});

describe('the light', () => {
  test('every scene has a complete light at every hour', () => {
    for (const [id, { evening }] of SCENES) {
      const fields = Object.keys(getLight(id, evening, getHoursOf(id).painted)).sort();
      for (const hour of HOURS) {
        const light = getLight(id, evening, hour);
        assert.deepEqual(Object.keys(light).sort(), fields, `${id}, ${hour}`);
        assert.ok(numbersOf(light).every(Number.isFinite), `${id}, ${hour}`);
      }
    }
  });

  test('at its painted hour a painting is shown as it was painted', () => {
    const paints = [[0.05, 0.1, 0.3], [0.5, 0.5, 0.5], [0.9, 0.7, 0.4], [1, 1, 1]];
    for (const [id, { evening }] of SCENES) {
      const { painted } = getHoursOf(id);
      const light = getLight(id, evening, painted);
      for (const paint of paints) relight(paint, light).forEach((v, i) => assert.ok(Math.abs(v - paint[i]) < 1e-9, id));
      const { skyOwn, windows, lamplight, moon, rim, air, faceLit, faceDim, faceVivid, daylight, pane } = light;
      assert.deepEqual({ skyOwn, windows, lamplight, moon, faceVivid, daylight }, { skyOwn: 1, windows: 1, lamplight: 0, moon: 0, faceVivid: 1, daylight: 1 }, id);
      assert.deepEqual([rim, air, faceLit, faceDim, pane], [[0, 0, 0], ...Array(4).fill([1, 1, 1])], id);
      for (const [field, value] of Object.entries(evening)) {
        if (field in light && field !== 'mist' && field !== 'beams') assert.deepEqual(light[field], value, `${id}: ${field}`);
      }
    }
  });

  test('nights are dark and blue, faces are easier to see than houses, and lamps are lit', () => {
    for (const [id, { evening }] of SCENES) {
      if (getHoursOf(id).painted === 'night') continue;
      const night = getLight(id, evening, 'night');
      const wall = relight([0.7, 0.7, 0.7], night);
      assert.ok(brightness(wall) < 0.42 && wall[2] > wall[0], id);
      assert.ok(brightness(night.faceLit) > brightness(night.lit) * 1.2, id);
      assert.ok(night.windows > 1 && night.lamplight > 0.8, id);
    }
  });

  test('one light turns into another without a jump', () => {
    const [from, to] = ['day', 'night'].map((hour) => getLight('banaue_aerie', TOWN_SCENES.banaue_aerie.evening, hour));
    assert.deepEqual(blendLight(from, to, 0), from);
    const half = blendLight(from, to, 0.5);
    assert.ok(Math.abs(half.windows - (from.windows + to.windows) / 2) < 1e-9);
    assert.ok(half.lit.every((v, i) => v < from.lit[i] && v > to.lit[i]));
  });

  test('from the painted sky to another one, no darker sky comes in between', () => {
    for (const [id, { evening }] of SCENES) {
      const painted = getLight(id, evening, getPaintedHour(id));
      assert.equal(painted.skyOwn, 1, id);
      for (const hour of HOURS.filter((other) => other !== getPaintedHour(id))) {
        const light = getLight(id, evening, hour);
        for (const share of [0.1, 0.5, 0.9]) {
          for (const half of [blendLight(painted, light, share), blendLight(light, painted, 1 - share)]) {
            for (const key of ['skyLow', 'skyMiddle', 'skyHigh', 'skyTop']) {
              [half[key]].flat().forEach((v, i) => assert.ok(Math.abs(v - [light[key]].flat()[i]) < 1e-9, `${id}, ${hour}: ${key} ${half[key]}`));
            }
          }
        }
      }
    }
  });

  test('every town and every area says when it was painted, and only known fields are changed', () => {
    const fields = new Set(['mist', 'beams', ...Object.keys(getLight('banaue_aerie', TOWN_SCENES.banaue_aerie.evening, 'day'))]);
    for (const { id } of [...WORLD_CITIES, ...Object.values(AREAS)]) assert.ok(HOURS.includes(getHoursOf(id).painted) && TOWN_HOURS[id], id);
    const changes = [...Object.values(LIGHT_FROM), ...Object.values(TOWN_HOURS)].flatMap((entry) => HOURS.map((hour) => entry[hour] ?? {}));
    for (const change of changes) for (const field of Object.keys(change)) assert.ok(fields.has(field), field);
    assert.equal(getHourLook('observatory_quarter', 'day').name, 'Blue Hour');
    assert.equal(getHourLook('mist_sanctum', 'day').name, 'Pale Hour');
    assert.equal(getHourLook('interior_mina_curios', 'night').name, 'Night');
  });
});

describe('the lamps', () => {
  test('shine on what is near, and never too strongly', () => {
    for (const [id, plan] of SCENES) {
      const lamps = findLamps(plan, id.startsWith('interior_'));
      for (const { x, y, base, kind = 'window' } of plan.windows ?? []) {
        if (kind === 'window') continue;
        const light = lampAt(lamps, uprightPoint(x, y, base));
        assert.ok(light.every((v) => v > 0 && v <= 1), id);
      }
      assert.deepEqual(lampAt(lamps, uprightPoint(400, 90, 60)), [0, 0, 0], id);
    }
  });

  test('on a high post light the people below only if they say so', () => {
    const lamp = { x: 50, y: 20, base: 60, kind: 'lantern' };
    const getLightBelow = (window) => lampAt(findLamps({ windows: [window] }), groundPoint(50, 62))[0];
    assert.equal(getLightBelow(lamp), 0);
    assert.ok(getLightBelow({ ...lamp, shine: 40 }) > 0.05);
  });

  test('of a room light both sides of an edge alike, however far apart its walls stand', () => {
    const lamps = findLamps({ windows: [{ x: 50, y: 40, base: 60, kind: 'lantern' }] }, true);
    const [behind, before] = [uprightPoint(55, 50, 55), uprightPoint(55, 50, 95)].map((spot) => lampAt(lamps, spot));
    behind.forEach((v, i) => assert.ok(v > 0.05 && Math.abs(v - before[i]) < 1e-6));
    lampAt(lamps, groundPoint(55, 50)).forEach((v, i) => assert.ok(Math.abs(v - behind[i]) < 1e-6));

    const outline = [[40, 30], [54, 30], [54, 60], [40, 60]];
    const inside = findLamps({ outline, windows: [{ x: 50, y: 40, base: 60, kind: 'lantern' }] }, true);
    assert.deepEqual(lampAt(inside, uprightPoint(56, 50, 55)), [0, 0, 0], 'the paper around a room stays dark');
    assert.ok(lampAt(inside, uprightPoint(51, 50, 55))[0] > 0.05);
  });

  test('of a room do not count its windows, whose glass is found between the bars and not on the wall', () => {
    const plan = { windows: [{ x: 50, y: 40, w: 4, h: 8, base: 60 }] };
    assert.equal(findLamps(plan).length, 1);
    assert.equal(findLamps(plan, true).length, 0);

    // Plaster (230) all around, a dark frame (60), and two panes (200) with a bar in between.
    const picture = ['##########', '#........#', '#.oo.oo..#', '#.oo.oo..#', '#........#', '##########'];
    const lights = picture.flatMap((row) => [...row].map((c) => ({ '#': 230, '.': 60, o: 200 })[c]));
    const glass = pickGlass(lights, 10, 6, [2, 2, 7, 4]);
    assert.deepEqual([...glass], lights.map((light) => (light === 200 ? 1 : 0)));
  });
});

describe('who is out', () => {
  test('somebody without hours is always there, null is at home, and the rest changes field by field', () => {
    const person = { id: 'a', job: 'hammer', hours: { night: null, evening: { job: 'rest' } } };
    assert.equal(atHour(person, 'day'), person);
    assert.equal(atHour(person, 'night'), null);
    assert.equal(atHour(person, 'evening').job, 'rest');
    assert.deepEqual(getHoursOut(person), ['morning', 'day', 'evening']);
    assert.deepEqual(whoIsOut([person], 'night'), []);
  });

  test('every townsperson can be met, and no town is ever empty', () => {
    for (const person of getAllTownsfolk()) {
      assert.ok(getHoursOut(person).length >= 2, person.id);
      for (const hour of Object.keys(person.hours ?? {})) assert.ok(HOURS.includes(hour), person.id);
    }
    for (const { id } of WORLD_CITIES) {
      const workers = TOWN_SCENES[id].life?.workers ?? [];
      for (const hour of HOURS) assert.ok(whoIsOut([...TOWNSFOLK[id], ...workers], hour).length >= 3, `${id}, ${hour}`);
    }
  });

  test('people reach the places they have at other hours, and nobody talks to somebody who is asleep', () => {
    for (const { id } of WORLD_CITIES) {
      const layout = CITY_LAYOUTS[id];
      const workers = TOWN_SCENES[id].life?.workers ?? [];
      for (const hour of HOURS) {
        for (const { route } of whoIsOut(TOWNSFOLK[id], hour)) {
          route.forEach((stop, i) => assert.ok(findPath(layout, stop, route[(i + 1) % route.length])));
        }
        const out = whoIsOut(workers, hour);
        for (const worker of out) {
          const [x, y] = worker.route?.[0] ?? [worker.x, worker.y];
          const ground = nearestGround(layout, x, y);
          assert.ok(Math.hypot(ground.x - x, ground.y - y) < 2.5, `${id}: ${worker.id}, ${hour}`);
          if (worker.with) assert.ok(out.some((other) => other.id === worker.with), `${id}: ${worker.id}, ${hour}`);
        }
      }
    }
  });

  test('every room is one of the painted scenes that know the hours', () => {
    for (const { id } of Object.values(SHOP_INTERIORS)) assert.equal(getHoursOf(id).from, 'indoors');
  });
});
