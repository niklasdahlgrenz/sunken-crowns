// Where the card opponents sit: each in one place, in a town or in one of its areas, and wherever the game lists them
// it finds them there.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findWay } from '../src/data/areas.js';
import { CITY_LAYOUTS, findPath, isWalkable, nearestDoorstep } from '../src/data/cityLayouts.js';
import { getCityScenes, getCitySpots, getWaitingOpponents } from '../src/data/cityScenes.js';
import { TRIAD_CHALLENGERS } from '../src/data/triad.js';
import { loadAllTownScenes } from '../src/data/townScenes.js';
import { WORLD_CITIES } from '../src/data/worldData.js';
import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');
const { TriadController } = await import('../src/triadUI.js');

const TOWN_SCENES = await loadAllTownScenes();
const SCENES = WORLD_CITIES.flatMap((city) => getCityScenes(city.id).map((scene) => ({ scene, city })));
const SEATS = SCENES.flatMap(({ scene, city }) => scene.spots.filter((spot) => spot.challengerId).map((spot) => ({ spot, scene, city })));
const challenger = (id) => TRIAD_CHALLENGERS.find((ch) => ch.id === id);
const IN_AREAS = { nando_pier: 'solis_docks', valerius_table: 'stormwall_causeway' };

function begin(...chapters) {
  installStorage();
  const camp = new CampaignState();
  camp.startNewGame(1);
  chapters.forEach((id) => camp.completeChapter(id));
  return camp;
}

test('every card opponent has exactly one seat, in the city the match is counted for', () => {
  assert.deepEqual(SEATS.map(({ spot }) => spot.challengerId).sort(), TRIAD_CHALLENGERS.map(({ id }) => id).sort());
  for (const { spot, city } of SEATS) assert.equal(challenger(spot.challengerId).cityId, city.id, spot.id);
  assert.deepEqual(Object.fromEntries(SEATS.filter(({ scene, city }) => scene !== city).map(({ spot, scene }) => [spot.challengerId, scene.id])), IN_AREAS);
});

test('and Tala can walk up to each of them, at every hour', () => {
  for (const { spot, scene } of SEATS) {
    const layout = CITY_LAYOUTS[scene.id];
    const moves = Object.values(TOWN_SCENES[scene.id].life?.regulars?.[spot.id]?.hours ?? {});
    for (const { x, y } of [spot.talkSpot ?? spot, ...moves.map((change) => ({ ...spot, ...change }))]) {
      const door = nearestDoorstep(layout, x, y);
      assert.ok(isWalkable(layout, door.x, door.y), spot.id);
      assert.deepEqual(findPath(layout, layout.spawn, door).at(-1), door, spot.id);
    }
  }
});

test('nobody has to be waited for longer than before, because the way to a seat opens with the opponent', () => {
  const story = [1, 4, 2, 5, 3, 6, 7, 8, 9, 10];
  for (let done = 0; done <= story.length; done++) {
    const camp = begin(...story.slice(0, done));
    for (const { spot, scene, city } of SEATS) {
      const isThere = camp.isCityUnlocked(city.id) && (!spot.isHiddenUntil || spot.isHiddenUntil(camp));
      if (isThere) assert.ok(findWay(city.id, scene.id, camp), `${spot.id} after ${done} chapters`);
    }
    assert.equal(getWaitingOpponents('solis_docks', camp).length, 1);
    assert.equal(getWaitingOpponents('stormwall_causeway', camp).length, done >= 8 ? 1 : 0, 'Valerius sits down after the siege');
  }
});

test('the deck hall knows who is hidden behind the story, in an area as well as in a town', () => {
  const isKnown = (camp, id) => new TriadController({ game: { campaign: camp } }).isChallengerKnown(challenger(id));
  assert.equal(isKnown(begin(), 'nando_pier'), false, 'Port Solis is still far away');
  assert.equal(isKnown(begin(1), 'nando_pier'), true);
  const beforeTheSiege = begin(1, 4, 2, 5, 3, 6, 7);
  assert.equal(isKnown(beforeTheSiege, 'valerius_table'), false);
  beforeTheSiege.completeChapter(8);
  assert.equal(isKnown(beforeTheSiege, 'valerius_table'), true);
  const hall = new TriadController({ game: { campaign: beforeTheSiege }, getPortraitUrl: () => '' });
  assert.match(hall.buildLedgerRowHTML(challenger('valerius_table')), /Vault Causeway, Stormwall Bastion/);
  assert.match(hall.buildLedgerRowHTML(challenger('astrid_table')), /· Port Solis</);
  // Nobody else changed: what the spot says is what the hall says.
  const camp = begin(1, 4, 2);
  for (const { spot, city } of SEATS) {
    const ch = challenger(spot.challengerId);
    const isThere = camp.isCityUnlocked(city.id) && (!ch.isUnlocked || ch.isUnlocked(camp)) && (!spot.isHiddenUntil || spot.isHiddenUntil(camp));
    assert.equal(isKnown(camp, ch.id), isThere, ch.id);
  }
});

test('a card hidden in an area is named by the place, once the way there is open', () => {
  const sourcesOf = (camp, cardId) => new TriadController({ game: { campaign: camp } }).listCardSources(cardId).join('\n');
  const { name } = SCENES.find(({ scene }) => scene.id === 'observatory_steps').scene;
  assert.doesNotMatch(sourcesOf(begin(1, 4, 2), 'corsair_flagship'), new RegExp(name));
  assert.match(sourcesOf(begin(1, 4, 2, 5, 3), 'corsair_flagship'), new RegExp(`Hidden discovery in ${name}`));
});

test('an opponent waits only until beaten, and only when there is something to play for', () => {
  const camp = begin(1);
  assert.deepEqual(getWaitingOpponents('solis_docks', camp).map(({ name }) => name), ['Nando']);
  camp.recordTriadMatch('nando_pier', 'loss', { cityId: 'port_solis' });
  assert.equal(getWaitingOpponents('solis_docks', camp).length, 1);
  camp.recordTriadMatch('nando_pier', 'win', { cityId: 'port_solis' });
  assert.deepEqual(getWaitingOpponents('solis_docks', camp), []);
  const lucian = getCitySpots('watchtower_outpost').find(({ challengerId }) => challengerId === 'lucian_table');
  assert.ok(lucian.challengerRequires);
  assert.ok(!getWaitingOpponents('watchtower_outpost', camp).includes(lucian), 'Lucian plays only after Chapter II');
  camp.completeChapter(2);
  assert.ok(getWaitingOpponents('watchtower_outpost', camp).includes(lucian));
});
