// The pictures in assets/towns belong to the outlines in src/data/towns.

import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';

import { loadAllTownScenes } from '../src/data/townScenes.js';
import { asList, continued, toPercent, toSheet } from '../src/town/sheet.js';
import { stampOf } from '../tools/stamp.js';

const TOWN_SCENES = await loadAllTownScenes();

const folder = new URL('../assets/towns/', import.meta.url);

for (const [cityId, plan] of Object.entries(TOWN_SCENES)) {
  test(`${cityId} was cut along its present outlines`, async () => {
    const { stamp, sheet, size, pieces } = JSON.parse(await readFile(new URL(`${cityId}.json`, folder), 'utf8'));
    assert.equal(stamp, stampOf(plan), `run: node tools/cut-town.mjs ${cityId}`);
    assert.equal(pieces.length, plan.things.length);
    pieces.forEach(([x, y, w, h, sheetX, sheetY], i) => {
      const name = plan.things[i].name ?? i;
      assert.ok(w > 2 && h > 2, `${name} is empty`);
      assert.ok(x >= 0 && y >= 0 && x + w <= size[0] && y + h <= size[1], `${name} leaves the picture of all pieces`);
      assert.ok(sheetX >= 0 && sheetY >= 0 && sheetX + w <= sheet[0] && sheetY + h <= sheet[1], `${name} leaves the sheet`);
    });
    for (const part of ['pieces', 'land', 'sky']) await access(new URL(`${cityId}_${part}.webp`, folder));
  });
}

test('outlines go on in the mirrored margin where they reach the edge of the painting', () => {
  const [inside, mirrored, ...more] = continued([[[-5, 10], [20, 10], [20, 30], [-5, 30]]]);
  assert.equal(more.length, 0);
  assert.deepEqual([Math.min(...inside.map((p) => p[0])), Math.max(...inside.map((p) => p[0]))], [0, 20]);
  assert.deepEqual([Math.min(...mirrored.map((p) => p[0])), Math.max(...mirrored.map((p) => p[0])) + 0], [-20, 0]);
  assert.equal(continued([[[30, 30], [40, 30], [40, 40]]]).length, 1);
  assert.equal(continued([[[-3, 90], [10, 90], [10, 104], [-3, 104]]]).length, 4, 'a corner is mirrored both ways');
});

test('the sheet and the painting share their places', () => {
  assert.deepEqual(toSheet([-8, 108]), [0, 100]);
  assert.equal(toPercent(1559, 1559), 108);
  assert.deepEqual(asList([[1, 2], [3, 4], [5, 6]]).length, 1);
});
