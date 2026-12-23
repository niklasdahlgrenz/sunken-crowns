// The living towns: the space behind a painting, the joints of the figures, and what is placed in each town.

import test from 'node:test';
import assert from 'node:assert/strict';

import { groundPoint, heightAlong, skyPoint, toPainting, uprightPoint } from '../src/town/perspective.js';
import { FIGURE_RIGS, SPRITE_RIGS, getRig } from '../src/data/figureRigs.js';
import { TOWN_SCENES } from '../src/data/townScenes.js';
import { CITY_LAYOUTS, findPath, isWalkable, nearestGround } from '../src/data/cityLayouts.js';
import { CAST, FIGURES } from '../src/data/spriteCast.js';
import { TOWNSFOLK } from '../src/data/townsfolk.js';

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

test('people and things of a living town stand where they can', () => {
  for (const [cityId, plan] of Object.entries(TOWN_SCENES)) {
    const layout = CITY_LAYOUTS[cityId];
    const { workers, children, dress } = plan.life;
    for (const key of [...workers.map((w) => w.spriteKey), ...children.spriteKeys, ...Object.values(dress)]) assert.ok(CAST[key], key);
    for (const id of Object.keys(dress)) assert.ok(TOWNSFOLK[cityId].some((person) => person.id === id), id);
    for (const { id, x, y } of workers) {
      const ground = nearestGround(layout, x, y);
      assert.ok(Math.hypot(ground.x - x, ground.y - y) < 2.5, `${id} stands off the ground`);
    }
    children.route.forEach(([x, y], i) => {
      assert.ok(isWalkable(layout, x, y), `${cityId}: children run through ${x}, ${y}`);
      const [nextX, nextY] = children.route[(i + 1) % children.route.length];
      assert.ok(findPath(layout, { x, y }, { x: nextX, y: nextY }).length > 0);
    });
    for (const { base, shape } of plan.things) assert.ok(base > 0 && shape.length > 3);
  }
});
