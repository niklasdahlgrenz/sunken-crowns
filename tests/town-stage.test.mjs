// The living towns: the space behind a painting, the joints of the figures, and what is placed in each town.

import test from 'node:test';
import assert from 'node:assert/strict';

import { LAND_CELLS, UPRIGHT_CELLS } from '../src/town/layers.js';
import { groundPoint, heightAlong, skyPoint, toPainting, uprightPoint } from '../src/town/perspective.js';
import { TownStage } from '../src/town/townStage.js';
import { FIGURE_RIGS, SPRITE_RIGS, getRig } from '../src/data/figureRigs.js';
import { loadAllTownScenes } from '../src/data/townScenes.js';
import { CITY_LAYOUTS, findPath, isWalkable, nearestGround } from '../src/data/cityLayouts.js';
import { CAST, FIGURES } from '../src/data/spriteCast.js';
import { TOWNSFOLK } from '../src/data/townsfolk.js';

const TOWN_SCENES = await loadAllTownScenes();

const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `${a} is not ${b}`));

test('every place in space lies behind the spot where it was painted', () => {
  for (const [x, y] of [[0, 0], [12, 30], [50, 50], [88, 96], [104, 100]]) {
    near(toPainting(groundPoint(x, y)), [x, y]);
    near(toPainting(uprightPoint(x, y, 70)), [x, y]);
    near(toPainting(skyPoint(x, y)), [x, y]);
  }
  assert.ok(groundPoint(50, 90)[2] > groundPoint(50, 30)[2], 'further down is nearer');
  assert.ok(uprightPoint(50, 20, 60)[1] > 0, 'a roof is above the ground');
  assert.equal(heightAlong([[0, 10], [10, 20]], 5), 15);
  assert.equal(heightAlong([[0, 10], [10, 20]], 50), 20);
});

test('the mesh of the ground is fine enough to show every spot of the painting where it lies', () => {
  const cell = 116 / LAND_CELLS;
  const cross = (a, b, p) => (b[0] - a[0]) * (p[2] - a[2]) - (b[2] - a[2]) * (p[0] - a[0]);
  for (let x = 1; x < 100; x += 3.7) {
    for (let y = 45; y < 100; y += 1.3) {
      const [left, top] = [x, y].map((v) => Math.floor((v + 8) / cell) * cell - 8);
      const spot = groundPoint(x, y);
      const corners = [[left, top + cell], [left + cell, top], [left, top], [left + cell, top + cell]].map((at) => ({ at, point: groundPoint(...at) }));
      const [a, b] = corners;
      const isUpper = Math.sign(cross(a.point, b.point, spot)) === Math.sign(cross(a.point, b.point, corners[2].point));
      const c = corners[isUpper ? 2 : 3];
      const area = cross(a.point, b.point, c.point);
      const shares = [cross(b.point, c.point, spot) / area, cross(c.point, a.point, spot) / area, cross(a.point, b.point, spot) / area];
      const shown = [0, 1].map((i) => shares[0] * a.at[i] + shares[1] * b.at[i] + shares[2] * c.at[i]);
      assert.ok(Math.hypot(shown[0] - x, shown[1] - y) < 0.05, `at ${x},${y} the ground shows ${shown}`);
    }
  }
});

test('tall things show every spot of the painting where it lies', () => {
  for (const [top, base] of [[-8, 90], [0, 60], [20, 75], [55, 70]]) {
    const cell = (base - top) / UPRIGHT_CELLS;
    for (let k = 0; k < UPRIGHT_CELLS; k++) {
      const [above, below] = [uprightPoint(30, top + k * cell, base), uprightPoint(30, top + (k + 1) * cell, base)];
      const shown = toPainting(above.map((v, i) => (v + below[i]) / 2));
      assert.ok(Math.abs(shown[1] - (top + (k + 0.5) * cell)) < 0.06, `from ${top} to ${base}: ${shown} in cell ${k}`);
    }
  }
});

test('rigs belong to painted figures and stay on their picture', () => {
  for (const [figure, rig] of Object.entries(FIGURE_RIGS)) {
    assert.ok(FIGURES[figure], figure);
    assert.equal(rig.legs.length, 2, figure);
    assert.ok(rig.sways.length <= 4, figure);
    for (const { cut, foot } of rig.legs) {
      assert.ok(foot[1] > rig.hip + 10, figure);
      for (const [x, y] of cut) assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, figure);
    }
  }
  for (const key of Object.keys(SPRITE_RIGS)) assert.ok(CAST[key] && getRig(key, CAST[key].figure), key);
});

test('the picture is drawn after a change of its resolution, which empties the canvas', () => {
  const steps = [];
  const stage = {
    light: { uTime: { value: 0 } }, daylight: { update() {} }, shot: { x: 50, y: 50, zoom: 1 }, speed: { step: 0 },
    updateFlare() {}, aim() {}, toScreen: () => ({ x: 0, y: 0 }), lens: { render: () => steps.push('draw') }, watchSpeed: () => steps.push('resolution'),
  };
  TownStage.prototype.render.call(stage, 1 / 60, 1 / 60);
  assert.deepEqual(steps, ['resolution', 'draw']);
});

test('people and things of a living town stand where they can', () => {
  for (const [cityId, plan] of Object.entries(TOWN_SCENES)) {
    const layout = CITY_LAYOUTS[cityId];
    const { workers = [], children = { spriteKeys: [], route: [] }, dress = {} } = plan.life ?? {};
    const looks = [...workers.map((w) => w.spriteKey), ...children.spriteKeys];
    for (const key of [...looks, ...Object.values(dress)]) assert.ok(CAST[key], key);
    assert.equal(new Set(looks).size, looks.length, `${cityId}: two of the people at work or play look the same`);
    for (const id of Object.keys(dress)) assert.ok(TOWNSFOLK[cityId].some((person) => person.id === id), id);
    for (const { id, x, y, route = [[x, y]], with: friend } of workers) {
      for (const [stopX, stopY] of route) {
        const ground = nearestGround(layout, stopX, stopY);
        assert.ok(Math.hypot(ground.x - stopX, ground.y - stopY) < 2.5, `${cityId}: ${id} stands off the ground`);
      }
      if (friend) assert.ok(workers.some((worker) => worker.id === friend), `${cityId}: ${id} talks to nobody`);
    }
    children.route.forEach(([x, y], i) => {
      assert.ok(isWalkable(layout, x, y), `${cityId}: children run through ${x}, ${y}`);
      const [nextX, nextY] = children.route[(i + 1) % children.route.length];
      assert.ok(findPath(layout, { x, y }, { x: nextX, y: nextY }).length > 0);
    });
    for (const { name, base, shape } of plan.things) {
      const outlines = Array.isArray(shape[0][0]) ? shape : [shape]; // one, or a list of them
      assert.ok(Number.isFinite(base) && outlines.every((outline) => outline.length > 2), `${cityId}: ${name}`);
    }
  }
});

test('a stage changes its resolution before it draws a frame, because that empties the canvas', () => {
  const done = [];
  const stage = Object.assign(Object.create(TownStage.prototype), {
    speed: { step: 0, slow: 1, time: 1490, frames: 20 }, // too slow for a while already
    light: { uTime: { value: 0 } }, daylight: { update() {} }, shot: { x: 50, y: 80, zoom: 1 }, width: 800, height: 450,
    updateFlare() {}, aim() {}, toScreen: () => ({ x: 400, y: 225 }), resize: () => done.push('resize'), lens: { render: () => done.push('draw') },
  });
  stage.render(0.08, 80);
  assert.equal(stage.speed.step, 1);
  assert.deepEqual(done, ['resize', 'draw']);
});
