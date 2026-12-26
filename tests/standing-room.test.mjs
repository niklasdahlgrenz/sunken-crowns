// Where Tala and her companions stand in the scenes of the side stories: beside the others, never in front of them.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groundDistance, isWalkable } from '../src/data/cityLayouts.js';
import { findPlaceAside, findPlaceNear, findPlaceToTalk, getOverlap } from '../src/town/standingRoom.js';

const TALL = 11; // percent of the painting's height

/** A square of ground, `wide` percent across, without anything in it. */
function createSight(wide = 60, getCover = () => 0) {
  const [left, right, top, bottom] = [50 - wide / 2, 50 + wide / 2, 70 - wide / 4, 70 + wide / 4];
  return { layout: { ground: [[[left, top], [right, top], [right, bottom], [left, bottom]]], holes: [], spawn: { x: 50, y: 70 } }, headOf: ({ y }) => y - TALL, getCover };
}

test('two people hide each other only if one stands in front of the other', () => {
  const { headOf } = createSight();
  assert.ok(getOverlap({ x: 50, y: 70 }, { x: 50.4, y: 71 }, headOf) > 0.7);
  assert.equal(getOverlap({ x: 50, y: 70 }, { x: 55, y: 70 }, headOf), 0);
  assert.equal(getOverlap({ x: 50, y: 50 }, { x: 50, y: 70 }, headOf), 0);
});

test('Tala stands an arm’s length away, on the side she comes from', () => {
  const sight = createSight();
  const target = { x: 50, y: 70 };
  const spot = findPlaceToTalk({ x: 40, y: 72 }, target, [], [], sight);
  assert.ok(spot.x < 45 && spot.x > 40, JSON.stringify(spot));
  assert.ok(findPlaceToTalk({ x: 60, y: 72 }, target, [], [], sight).x > 55);
});

test('she goes around if somebody else is there, and does not stand behind a wall', () => {
  const target = { x: 50, y: 70 };
  const sight = createSight();
  const friend = { x: 44, y: 70.4 };
  const spot = findPlaceToTalk({ x: 40, y: 72 }, target, [friend], [], sight);
  for (const other of [target, friend]) assert.ok(getOverlap(spot, other, sight.headOf) < 0.15, JSON.stringify(spot));
  const isBehindWall = ({ x }) => (x < 47 ? 1 : 0);
  assert.ok(findPlaceToTalk({ x: 40, y: 72 }, target, [], [], createSight(60, isBehindWall)).x > 47);
});

test('whoever only looks at something stays where she is, or takes a step aside', () => {
  const sight = createSight();
  const player = { x: 50, y: 70 };
  assert.deepEqual(findPlaceNear(player, [], [], sight), player);
  const spot = findPlaceNear(player, [{ x: 50, y: 69 }], [], sight);
  assert.ok(getOverlap(spot, { x: 50, y: 69 }, sight.headOf) < 0.2);
  assert.ok(groundDistance(spot.x, spot.y, player.x, player.y) < 8);
});

test('companions keep out of the middle, and step out of the picture where there is no room', () => {
  const speakers = [{ x: 44, y: 70 }, { x: 50, y: 70 }, { x: 56, y: 70 }];
  const sight = createSight();
  const place = findPlaceAside({ x: 50, y: 72 }, speakers, [], sight);
  assert.ok(place.x < 43 || place.x > 57 || place.y - TALL >= 70 || place.y <= 70 - TALL, JSON.stringify(place));
  assert.ok(isWalkable(sight.layout, place.x, place.y));
  assert.equal(findPlaceAside({ x: 50, y: 72 }, speakers, [], createSight(13)), null);
});

test('what the painting hides is only looked up for a few places, as that takes long in a large town', () => {
  let asked = 0;
  const sight = createSight(60, () => {
    asked++;
    return 0;
  });
  const speakers = [{ x: 44, y: 70 }, { x: 50, y: 70 }];
  findPlaceToTalk({ x: 40, y: 72 }, speakers[1], [speakers[0]], [], sight);
  findPlaceAside({ x: 36, y: 72 }, speakers, [], sight);
  assert.ok(asked < 20, `${asked} places`);
});
