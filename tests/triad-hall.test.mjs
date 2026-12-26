// What the deck hall tells a player who builds a hand for a table: which tables will have the hand, and the way back.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TRIAD_CHALLENGERS, TRIAD_TOURNAMENTS, getTightestCap } from '../src/data/triad.js';
import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');
const { TriadController } = await import('../src/triadUI.js');

function openHall() {
  const campaign = new CampaignState();
  campaign.startNewGame(1);
  return { campaign, hall: new TriadController({ game: { campaign } }) };
}

const TABLES = [...TRIAD_CHALLENGERS, ...TRIAD_TOURNAMENTS];

test('the hall names the tightest cap that a hand fits, for every weight a hand can have', () => {
  const { hall } = openHall();
  for (let stars = 5; stars <= 25; stars++) {
    const caps = TABLES.map(({ maxStars }) => maxStars).filter((cap) => cap >= stars);
    const text = hall.describeDeckEligibility(stars);
    if (caps.length === 0) {
      assert.equal(getTightestCap(stars), null);
      assert.match(text, /^Open Format tables only/);
    } else {
      assert.equal(getTightestCap(stars), Math.min(...caps));
      assert.ok(text.startsWith(`Qualifies for ★${Math.min(...caps)}+ `), `★${stars}: ${text}`);
    }
  }
});

test('a hand is built for a table in this town, and the way back ends with the journey', () => {
  const { campaign, hall } = openHall();
  hall.targetTable = { label: 'Old Tomas', maxStars: 8, cityId: 'banaue_aerie', returnModal: {} };
  hall.forgetDistantTable();
  assert.equal(hall.targetTable.label, 'Old Tomas');
  campaign.completeChapter(1);
  campaign.travelToCity('port_solis');
  hall.forgetDistantTable();
  assert.equal(hall.targetTable, null);
});
