// The light of the four hours on the sky map: the numbers of data/mapHours.js, and what they do to the painted colors.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAP_HOURS, MAP_LAMPS, MAP_SKY } from '../src/data/mapHours.js';
import { HOURS } from '../src/data/townHours.js';
import { WORLD_CITIES } from '../src/data/worldData.js';
import { lightSky, skyColorAt } from '../src/world/skyMap.js';

const HEIGHTS = [0, 0.2, 0.4, 0.59, 0.8, 1];
// As they are painted by day.
const DEEP_BLUE = [0.24, 0.48, 0.72];
const SHADE = [0.72, 0.74, 0.8];
const CLOUD = [0.99, 0.96, 0.9];

const lightOf = ([r, g, b]) => r * 0.3 + g * 0.55 + b * 0.15;

test('the day is the painting itself, and the three other hours have a light', () => {
  assert.deepEqual(Object.keys(MAP_HOURS).sort(), HOURS.filter((hour) => hour !== 'day').sort());
});

test('all colors stay colors', () => {
  for (const [hour, light] of Object.entries(MAP_HOURS)) {
    for (const height of HEIGHTS) {
      for (const paint of [DEEP_BLUE, SHADE, CLOUD, [0, 0, 0], [1, 1, 1]]) {
        for (const v of lightSky(paint, height, light)) assert.ok(v >= 0 && v <= 1.09, `${hour} at ${height}: ${v}`);
      }
    }
  }
});

test('at every hour the clouds keep their lit side, their shaded side and the air behind them', () => {
  for (const [hour, light] of Object.entries(MAP_HOURS)) {
    for (const height of [0, 0.2, 1]) {
      const [air, shade, cloud] = [DEEP_BLUE, SHADE, CLOUD].map((paint) => lightOf(lightSky(paint, height, light)));
      assert.ok(cloud > shade + 0.03 && shade > air + 0.03, `${hour} at ${height}: ${[air, shade, cloud].map((v) => v.toFixed(2))}`);
    }
  }
});

test('the night is dark and blue, the evening is warm, and neither is a filter over everything', () => {
  for (const height of HEIGHTS) {
    const [evening, night] = ['evening', 'night'].map((hour) => lightSky(CLOUD, height, MAP_HOURS[hour]));
    assert.ok(lightOf(night) < lightOf(evening) * 0.75, `at ${height}`);
    assert.ok(night[2] > night[0], `a night cloud at ${height} is not blue`);
    assert.ok(evening[0] > evening[2], `an evening cloud at ${height} is not warm`);
  }
  // One filter would multiply the red, the green and the blue of air and clouds by the same three factors.
  for (const [hour, light] of Object.entries(MAP_HOURS)) {
    const [air, cloud] = [DEEP_BLUE, CLOUD].map((paint) => lightSky(paint, 0, light).map((v, i) => v / paint[i]));
    const apart = Math.max(...air.map((v, i) => Math.abs(v - cloud[i])));
    assert.ok(apart > 0.2, `${hour}: air and clouds change by the same factors, ${apart.toFixed(2)}`);
  }
});

test('the sky has no step where it meets the sea of clouds', () => {
  for (const { sky } of Object.values(MAP_HOURS)) {
    for (const color of sky) {
      for (let y = 0; y < 1; y += 0.01) {
        const [here, below] = [skyColorAt(color, y), skyColorAt(color, y + 0.01)];
        here.forEach((v, i) => assert.ok(Math.abs(v - below[i]) < 0.04, `a step at ${y.toFixed(2)}`));
      }
    }
  }
});

test('lamps burn in every town after dark, inside its picture, and stars and moon are for the night', () => {
  for (const { id } of WORLD_CITIES) assert.ok(MAP_LAMPS[id]?.length > 0, `${id} is dark`);
  for (const [name, lamps] of Object.entries({ ...MAP_LAMPS, sky: MAP_SKY.lamps })) {
    for (const [x, y, reach] of lamps) assert.ok(x > 0 && x < 100 && y > 0 && y < 100 && reach > 0 && reach <= 15, `${name}: ${x}, ${y}`);
  }
  const { morning, evening, night } = MAP_HOURS;
  assert.ok(morning.lamps === 0 && evening.lamps > 0 && night.lamps > evening.lamps);
  assert.ok(morning.stars === 0 && evening.stars < night.stars);
  assert.ok(!morning.moon && !evening.moon && night.moon);
});
