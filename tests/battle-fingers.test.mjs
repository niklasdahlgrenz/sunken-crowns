import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bindFingers } from '../src/battle/fingers.js';

/** A canvas and a camera that write down what they are told. */
function openBoard({ isListening = true } = {}) {
  const canvas = new EventTarget();
  const moves = [];
  const zooms = [];
  bindFingers(canvas, { drag: (...way) => moves.push(way), zoomBy: (amount) => zooms.push(amount) }, () => isListening);
  const point = (type, pointerId, clientX, clientY, pointerType = 'touch') =>
    canvas.dispatchEvent(Object.assign(new Event(type), { pointerId, pointerType, clientX, clientY }));
  return { moves, zooms, point };
}

describe('fingers on the battlefield', () => {
  it('slides the island with one finger, once it has moved further than a tap does', () => {
    const { moves, zooms, point } = openBoard();
    point('pointerdown', 1, 100, 100);
    point('pointermove', 1, 104, 103);
    assert.deepEqual(moves, []);
    point('pointermove', 1, 120, 100);
    point('pointermove', 1, 123, 98);
    assert.deepEqual(moves, [[20, 0], [3, -2]]);
    point('pointerup', 1, 123, 98);
    point('pointermove', 1, 200, 200);
    assert.equal(moves.length, 2, 'a finger that is gone moves nothing');
    assert.deepEqual(zooms, []);
  });

  it('brings the island closer when two fingers part, and keeps it in place between them', () => {
    const { moves, zooms, point } = openBoard();
    point('pointerdown', 1, 100, 100);
    point('pointerdown', 2, 200, 100);
    point('pointermove', 1, 50, 100);
    point('pointermove', 2, 250, 100);
    const total = zooms.reduce((sum, amount) => sum + amount, 0);
    assert.ok(Math.abs(Math.exp(total) - 2) < 1e-9, 'twice as far apart is twice as large');
    assert.deepEqual(moves.reduce(([x, y], [dx, dy]) => [x + dx, y + dy], [0, 0]), [0, 0]);
  });

  it('leaves the mouse alone, and the fingers too while somebody talks', () => {
    const mouse = openBoard();
    mouse.point('pointerdown', 1, 100, 100, 'mouse');
    mouse.point('pointermove', 1, 180, 100, 'mouse');
    const talk = openBoard({ isListening: false });
    talk.point('pointerdown', 1, 100, 100);
    talk.point('pointermove', 1, 180, 100);
    assert.deepEqual([mouse.moves, talk.moves], [[], []]);
  });
});
