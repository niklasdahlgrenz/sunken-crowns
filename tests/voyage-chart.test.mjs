// The chart of a voyage: src/voyageChart.js. Whatever the seed and the paper, every stop lies on it and can be told from the others.

import assert from 'node:assert/strict';
import test from 'node:test';
import { findWayBehind, getWayTo, layOutChart, renderInk, renderTrail } from '../src/voyageChart.js';
import { createPreviewRun } from '../src/voyage/preview.js';
import { listNextStops } from '../src/voyage/route.js';
import { choose, sailTo, startRun } from '../src/voyage/run.js';

const PAPERS = [{ width: 1206, height: 452 }, { width: 1500, height: 610 }, { width: 344, height: 400 }];
const CREW = ['tala', 'kaelen', 'astrid', 'lucian', 'elowen'];
const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 3);
const openAt = (query) => createPreviewRun(new URLSearchParams(query));
const onChart = (seed, region, column) => ({ ...openAt(`seed=${seed}&region=${region}&column=${column}&step=prepare`), step: 'chart', stop: null });

test('every stop lies on the paper, and no two seals touch', () => {
  for (const seed of SEEDS) {
    for (const size of PAPERS) {
      const { stops, ship, seal } = layOutChart(openAt(`seed=${seed}&region=${seed % 3}&step=chart`), size);
      for (const { x, y } of [...stops, ship]) {
        assert.ok(x > seal * 0.4 && x < size.width - seal * 0.4 && y > seal * 0.4 && y < size.height - seal * 0.4, `seed ${seed}: ${x}, ${y}`);
      }
      for (const [i, a] of stops.entries()) {
        for (const b of stops.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > seal, `seed ${seed}, ${size.width} wide`);
      }
    }
  }
});

test('one can sail to exactly the stops the rules name, and there is ink to each of them', () => {
  for (const seed of SEEDS) {
    const started = startRun({ seed, wind: 0, crew: CREW });
    const first = choose(started, null);
    for (const run of [first, onChart(seed, 1, 0), onChart(seed, 2, 2)]) {
      const chart = layOutChart(run, PAPERS[0]);
      const next = chart.stops.filter(({ state }) => state === 'next').map(({ lane }) => lane);
      assert.deepEqual(next.sort(), listNextStops(run).map(({ lane }) => lane).sort());
      for (const lane of next) {
        const way = getWayTo(chart, run, lane);
        assert.equal(way.state, 'next');
        assert.notEqual(sailTo(run, lane), run);
      }
    }
  }
});

test('the way behind the ship ends where the ship is', () => {
  for (const seed of SEEDS) {
    for (let column = 0; column < 6; column++) {
      const run = onChart(seed, 1, column);
      const way = findWayBehind(run);
      assert.deepEqual(way.at(-1), { column: run.column, lane: run.lane });
      assert.equal(way.length, run.column + 1);
    }
  }
});

test('the same chart is drawn the same way every time', () => {
  const run = openAt('seed=7&step=chart');
  assert.deepEqual(layOutChart(run, PAPERS[0]), layOutChart(run, PAPERS[0]));
  const ink = renderInk(layOutChart(run, PAPERS[0]), PAPERS[0], true);
  assert.doesNotMatch(ink, /NaN|undefined/);
});

test('a trail is told region by region', () => {
  assert.equal(renderTrail('obfkob').match(/<span>/g).length, 2);
  assert.equal(renderTrail('obfkob').match(/<svg/g).length, 6);
});
