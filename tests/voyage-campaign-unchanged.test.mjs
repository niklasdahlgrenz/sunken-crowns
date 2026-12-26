// The voyage hooks into the battle rules, the campaign must not notice. Battles of ten chapters were written down with
// rules that have none of its hooks; here they are played again and have to give the same lines, event by event.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

import { RECORDED_BATTLES, playRecordedBattle } from './fixtures/campaign-battles/play.mjs';

const readRecording = (file) =>
  readFileSync(new URL(`./fixtures/campaign-battles/${file}.txt`, import.meta.url), 'utf8').trimEnd().split(/\r?\n/);

describe('the campaign without a tale', () => {
  for (const setup of RECORDED_BATTLES) {
    test(`${setup.file} is fought as before`, () => {
      const recorded = readRecording(setup.file);
      const played = playRecordedBattle(setup);
      const line = played.findIndex((text, i) => text !== recorded[i]);
      if (line >= 0) {
        // The first difference says it all; everything after it follows from it.
        assert.equal(played.slice(Math.max(0, line - 4), line + 1).join('\n'), recorded.slice(Math.max(0, line - 4), line + 1).join('\n'));
      }
      assert.equal(played.length, recorded.length);
    });
  }
});
