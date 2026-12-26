// The side stories: is every one of them written in the format of data/stories.js, can each be played to its end with every
// choice, and does the engine keep its promises: rewards once, nothing half done, nobody out of reach, every save repaired?

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { installStorage } from './helpers/browserless.mjs';
import { AREAS, getCityAreas } from '../src/data/areas.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { CITY_LAYOUTS, groundDistance, nearestGround } from '../src/data/cityLayouts.js';
import { getCitySpots } from '../src/data/cityScenes.js';
import { CONTRACTS } from '../src/data/contracts.js';
import { ALL_INTERIORS, getShopInterior } from '../src/data/interiors.js';
import { ITEMS } from '../src/data/items.js';
import { HERO_DEFS } from '../src/data/roster.js';
import { CONSUMABLES } from '../src/data/runes.js';
import { STORIES, getStory } from '../src/data/stories.js';
import { CAST } from '../src/data/stories/cast.js';
import { CAST as FIGURES } from '../src/data/spriteCast.js';
import { HOURS } from '../src/data/townHours.js';
import { TOWNSFOLK } from '../src/data/townsfolk.js';
import { loadAllTownScenes } from '../src/data/townScenes.js';
import { TRIAD_CARDS, TRIAD_CHALLENGERS } from '../src/data/triad.js';
import { QUESTS, WORLD_CITIES } from '../src/data/worldData.js';
import {
  decorate, findStoryWay, finishScene, getBanterEchoes, getChanges, getCityOf, getEchoes, getFinishedStories, getGuests, getMissing, getObjective, getOpenStories,
  getProgress, getSceneNow, getStaging, getStoriesBehind, getStoriesIn, getStoriesOnStreet, getStoryAhead, getStoryMarks, getStoryRewards, getStoryScene, getWait, hearEcho, isEchoHeard,
  findStepPlace, openStoryAt, placePerson, repairEchoes, repairLatestStory, repairStories,
} from '../src/storyProgress.js';

const TOWN_SCENES = await loadAllTownScenes();

installStorage();
const { CampaignState } = await import('../src/state.js');

const MOODS = ['neutral', 'happy', 'fierce', 'surprised', 'thoughtful', 'sad'];
const JOBS = ['hammer', 'wave', 'sweep', 'guard', 'chat', 'haggle', 'study', 'pray', 'rest'];
const TALK_REACH = 8; // as in cityWalkEngine.js
const ELBOW_ROOM = 2.4; // percent: closer than that, one figure hides the other

const SCENE_IDS = [...WORLD_CITIES.map(({ id }) => id), ...Object.keys(AREAS), ...Object.values(ALL_INTERIORS).map(({ id }) => id)];
const ROOMS = Object.fromEntries(Object.values(ALL_INTERIORS).map((room) => [room.id, room]));

/** Everybody who belongs to a painting, by id. */
function getResidents(sceneId) {
  const { workers = [], children } = TOWN_SCENES[sceneId]?.life ?? {};
  const scene = ROOMS[sceneId] ?? AREAS[sceneId] ?? WORLD_CITIES.find(({ id }) => id === sceneId);
  const spots = scene.spots.filter(({ kind }) => kind === 'npc');
  const young = (children?.spriteKeys ?? []).slice(0, 2).map((spriteKey, i) => ({ id: `child_${i}`, spriteKey, route: children.route }));
  return new Map([...(TOWNSFOLK[sceneId] ?? []), ...workers, ...young, ...spots].map((person) => [person.id, person]));
}

const getSceneId = (story, step) => (step.at?.roomId ? getShopInterior(step.at.roomId)?.id : (step.at?.sceneId ?? story.cityId));
const getOptions = (step) => step.scene?.find((beat) => beat.options)?.options ?? {};
const eachStep = (check) => STORIES.forEach((story) => story.steps.forEach((step) => check(step, story, `${story.id}/${step.id}`)));

/** A campaign that has seen everything, so that every story is open. */
function createVeteran() {
  const camp = new CampaignState();
  camp.persist = false;
  camp.completedChapters = CHAPTERS.map(({ id }) => id);
  camp.unlockedHeroes = Object.keys(HERO_DEFS);
  camp.world.visitedCities = WORLD_CITIES.map(({ id }) => id);
  camp.world.contracts = Object.fromEntries(CONTRACTS.map(({ id }) => [id, { clears: 1, veteranClears: 0, bestTurns: 5 }]));
  camp.world.discoveredSecrets = WORLD_CITIES.flatMap(({ id }) => camp.getCitySecrets(id).map((secret) => secret.id));
  camp.world.keyItems = ['mist_hollow_chart'];
  camp.commit();
  camp.popNotifications();
  return camp;
}

/** Every way through a story, as lists of options. */
function listWays(story) {
  const walk = (index, chosen) => {
    const step = story.steps[index];
    if (!step) return [chosen];
    if (step.when && !chosen.includes(step.when)) return walk(index + 1, chosen);
    const options = Object.keys(getOptions(step));
    return options.length === 0 ? walk(index + 1, chosen) : options.flatMap((option) => walk(index + 1, [...chosen, option]));
  };
  return walk(0, []);
}

/** Does whatever the open step of a story asks for. `onStep` is called as soon as the step can be played. */
function playStep(camp, story, way, onStep = () => {}) {
  const before = getProgress(story, camp);
  const { step } = before;
  camp.world.travelCount += getWait(before, camp)?.journeys ?? 0;
  if (step.hours) camp.passTime(step.hours[0]);
  assert.equal(getWait(before, camp), null, `${story.id}/${step.id} can be played now`);
  onStep(step);
  if (step.needs?.duel && getStoryScene(before).before.length === 0) camp.recordTriadMatch(step.needs.duel, 'lose');
  if (step.scene) {
    const { before: lines, choice, after } = getStoryScene(getProgress(story, camp));
    const option = choice?.find(({ id }) => way.includes(id))?.id ?? null;
    assert.ok(lines.length + after(option).length > 0, `${story.id}/${step.id} says something`);
    assert.ok(finishScene(camp, story.id, step.id, option), `${story.id}/${step.id} goes on`);
  }
  if (step.needs?.contract) camp.completeContract(step.needs.contract);
}

function playToEnd(camp, story, way, onStep) {
  for (let guard = 0; getProgress(story, camp); guard++) {
    assert.ok(guard <= story.steps.length, `${story.id} never ends with ${way}`);
    playStep(camp, story, way, onStep);
  }
}

// =========================================================================
// THE WRITTEN STORIES
// =========================================================================
test('every story has the fields of the format and no others', () => {
  const allow = (thing, fields, label) => {
    for (const key of Object.keys(thing)) assert.ok(fields.includes(key), `${label}: unknown field “${key}”`);
  };
  const storyIds = STORIES.map(({ id }) => id);
  assert.equal(new Set(storyIds).size, storyIds.length);
  for (const story of STORIES) {
    allow(story, ['id', 'cityId', 'title', 'hook', 'opensWhen', 'steps', 'rewards', 'keepsake', 'changes', 'echoes'], story.id);
    assert.equal(getStory(story.id), story);
    assert.ok(WORLD_CITIES.some(({ id }) => id === story.cityId), story.id);
    for (const key of ['title', 'hook']) assert.ok(story[key]?.length > 3, `${story.id} has a ${key}`);
    assert.ok(story.keepsake === undefined || story.keepsake.length > 3, `${story.id}: an empty keepsake`);
    const stepIds = story.steps.map(({ id }) => id);
    assert.equal(new Set(stepIds).size, stepIds.length, `${story.id} names a step twice`);
    for (const change of story.changes ?? []) {
      allow(change, ['when', 'hours', 'sceneId', 'afterJourneys', 'isBefore', 'people', 'shouts', 'call', 'windows', 'flocks', 'birds', 'spots', 'off'], `${story.id} changes`);
      assert.ok(!change.isBefore || !(change.when || change.afterJourneys), `${story.id}: nobody has chosen anything before the end`);
    }
    for (const echo of story.echoes ?? []) allow(echo, ['who', 'banter', 'sceneId', 'when', 'text'], `${story.id} echoes`);
  }
  eachStep((step, story, label) => {
    allow(step, ['id', 'objective', 'onReturn', 'at', 'when', 'hours', 'afterJourneys', 'waiting', 'people', 'arrives', 'elsewhere', 'needs', 'endsAt', 'shows', 'carries', 'scene'], label);
    if (step.shows) assert.ok(step.shows.top < step.shows.y, `${label}: what it shows has a top above its foot`);
    assert.ok(!step.endsAt || (HOURS.includes(step.endsAt) && step.scene), `${label}: ends at ${step.endsAt}`);
    allow(step.waiting ?? {}, ['who', 'text', 'people', 'hours', 'sceneId'], `${label} waiting`);
    for (const id of Object.keys(step.arrives ?? {})) {
      const { spriteKey } = CAST[step.people?.[id]?.cast] ?? getResidents(getSceneId(story, step)).get(id) ?? {};
      assert.ok(step.scene.some((beat) => beat.spriteKey === spriteKey), `${label}: ${id} comes up when he says something, and he never does`);
    }
    assert.ok(step.objective?.length > 10, `${label} has an objective`);
    assert.equal(Boolean(step.onReturn), Boolean(step.afterJourneys), `${label}: what to do after the journeys`);
    assert.ok(step.scene || step.needs, `${label} has something to do`);
    assert.ok(!step.scene || step.at, `${label} has a place`);
    for (const hour of step.hours ?? []) assert.ok(HOURS.includes(hour), `${label}: ${hour}`);
    if (step.hours || step.afterJourneys) assert.ok(CAST[step.waiting?.who] && step.waiting.text, `${label}: somebody says what is missing`);
  });
});

test('everybody who speaks is in the cast, with a figure, a known mood and typographic quotes', () => {
  const check = (text, label) => assert.ok(!/["'`]|\.\.\./.test(text), `${label}: straight quotes or three dots in “${text}”`);
  for (const [key, { spriteKey }] of Object.entries(CAST)) assert.ok(FIGURES[spriteKey], `${key} has a figure`);
  eachStep((step, story, label) => {
    check(step.objective, label);
    if (step.waiting) check(step.waiting.text, label);
    for (const beat of step.scene ?? []) {
      if (beat.options) continue;
      assert.ok(CAST[beat.who], `${label}: who is “${beat.who}”?`);
      assert.ok(MOODS.includes(beat.mood), `${label}: ${beat.mood}`);
      assert.ok(beat.line.length > 0 && beat.line.length <= 260, `${label}: “${beat.line}” fits into the box`);
      check(beat.line, label);
    }
  });
  for (const { id, title, hook, keepsake, echoes = [], changes = [] } of STORIES) {
    for (const text of [title, hook, keepsake, ...echoes.map((echo) => echo.text)]) check(text, id);
    for (const { shouts = [], call = {}, people = {} } of changes) {
      const lines = Object.values(people).flatMap((person) => [...(person?.lines ?? []), person?.call ?? '']);
      for (const text of [...shouts, ...Object.values(call), ...lines]) check(text, id);
    }
  }
});

test('every choice has two to four short options, and each of them is answered and known by name only once', () => {
  for (const story of STORIES) {
    const known = [];
    for (const step of story.steps) {
      const choices = (step.scene ?? []).filter((beat) => beat.options);
      assert.ok(choices.length <= 1, `${story.id}/${step.id}`);
      const options = Object.entries(getOptions(step));
      if (choices.length > 0) assert.ok(options.length >= 2 && options.length <= 4, `${story.id}/${step.id}`);
      const cut = step.scene?.findIndex((beat) => beat.options) ?? -1;
      for (const [option, label] of options) {
        assert.ok(label.length < 32, `“${label}” is too long for a button`);
        assert.ok(step.scene.slice(cut + 1).some(({ when }) => !when || when === option), `${story.id}: nobody answers “${label}”`);
        assert.ok(!known.includes(option) && !['won', 'notWon', 'any'].includes(option), `${story.id}: option ${option}`);
        known.push(option);
      }
      const results = step.needs?.duel ? ['won', 'notWon'] : [];
      for (const { when } of [step, ...(step.scene ?? [])]) assert.ok(!when || [...known, ...results].includes(when), `${story.id}/${step.id}: ${when}`);
    }
    for (const { when } of [...(story.changes ?? []), ...(story.echoes ?? [])]) assert.ok(!when || known.includes(when), `${story.id}: ${when}`);
  }
});

test('every person, room, contract, table, item and card of a story exists', () => {
  const isSomewhere = (id, cityId) => SCENE_IDS.some((sceneId) => (/^(tf|spot|int)_/.test(id) || getCityOf(sceneId) === cityId) && getResidents(sceneId).has(id));
  const checkPeople = (people = {}, sceneId, label) => {
    const isBrought = (id) => STORIES.some(({ changes = [], steps }) => [...changes, ...steps].some((entry) => entry.people?.[id]?.cast || entry.people?.[id]?.spriteKey));
    for (const [id, place] of Object.entries(people)) {
      if (!isBrought(id)) assert.ok(isSomewhere(id, getCityOf(sceneId)), `${label}: nobody knows “${id}”`);
      if (!place || Array.isArray(place)) continue;
      if (place.cast) assert.ok(CAST[place.cast], `${label}: ${place.cast}`);
      if (place.spriteKey) assert.ok(FIGURES[place.spriteKey], `${label}: ${place.spriteKey}`);
      if (place.job) assert.ok(JOBS.includes(place.job), `${label}: ${place.job}`);
      if (place.facing) assert.ok(['left', 'right'].includes(place.facing), label);
    }
  };
  eachStep((step, story, label) => {
    const { at, needs } = step;
    if (at?.roomId) assert.ok(getShopInterior(at.roomId), `${label}: room ${at.roomId}`);
    const sceneId = getSceneId(story, step);
    assert.ok(SCENE_IDS.includes(sceneId), `${label}: ${sceneId}`);
    if (at && !at.person) assert.ok(at.look && at.x >= 0 && at.y >= 0, `${label}: a place has a name`);
    if (at?.person) assert.ok(getResidents(sceneId).has(at.person) || step.people?.[at.person]?.cast, `${label}: ${at.person} is not in ${sceneId}`);
    if (needs?.contract) assert.ok(CONTRACTS.some(({ id }) => id === needs.contract), label);
    if (needs?.duel) assert.ok(TRIAD_CHALLENGERS.some(({ id }) => id === needs.duel), label);
    checkPeople(step.people, sceneId, label);
    checkPeople(step.waiting?.people, sceneId, `${label} waiting`);
    for (const { goes } of step.scene ?? []) checkPeople(goes, sceneId, `${label} in the middle`);
    for (const [elsewhere, people] of Object.entries(step.elsewhere ?? {})) {
      assert.ok(SCENE_IDS.includes(elsewhere) && elsewhere !== sceneId, `${label}: ${elsewhere}`);
      checkPeople(people, elsewhere, `${label} elsewhere`);
    }
  });
  const camp = createVeteran();
  for (const story of STORIES) {
    const { gold, rep, item, card, consumables = {}, ...others } = getStoryRewards(story, camp);
    assert.ok(gold > 0 && rep > 0, story.id);
    assert.deepEqual(Object.keys(others).filter((key) => key !== 'shards'), [], story.id);
    if (item) assert.ok(ITEMS[item], `${story.id}: ${item}`);
    if (card) assert.ok(TRIAD_CARDS[card], `${story.id}: ${card}`);
    for (const id of Object.keys(consumables)) assert.ok(CONSUMABLES[id], `${story.id}: ${id}`);
    for (const change of story.changes ?? []) {
      const sceneId = change.sceneId ?? story.cityId;
      assert.ok(SCENE_IDS.includes(sceneId), `${story.id}: ${sceneId}`);
      checkPeople(change.people, sceneId, `${story.id} changes`);
    }
    const keys = (story.echoes ?? []).map(({ who, banter, when }) => `${who ?? banter}:${when}`);
    assert.equal(new Set(keys).size, keys.length, `${story.id}: two echoes that a save cannot tell apart`);
    for (const { who, banter, sceneId } of story.echoes ?? []) {
      if (banter) assert.ok(HERO_DEFS[banter], `${story.id}: ${banter}`);
      else checkPeople({ [who]: null }, sceneId ?? story.cityId, `${story.id} echoes`);
    }
  }
});

test('what a change takes away was really there', () => {
  for (const { id, cityId, changes = [] } of STORIES) {
    for (const { off, sceneId = cityId, windows = [], flocks = [], shouts = [] } of changes) {
      if (!off) continue;
      const { life = {}, windows: lights = [] } = TOWN_SCENES[sceneId];
      const isAt = ({ x, y }) => (thing) => thing.x === x && thing.y === y;
      for (const thing of windows) assert.ok(lights.some(isAt(thing)), `${id}: no window at ${thing.x}, ${thing.y}`);
      for (const thing of flocks) assert.ok(life.flocks.some(isAt(thing)), `${id}: no birds at ${thing.x}, ${thing.y}`);
      for (const text of shouts) assert.ok(life.children.shouts.includes(text), `${id}: nobody shouts “${text}”`);
    }
  }
});

test('everybody stands on the ground, within reach of Tala and not inside somebody else', () => {
  const problems = [];
  const checkPlace = ({ x, y }, sceneId, label) => {
    const layout = CITY_LAYOUTS[sceneId];
    const ground = nearestGround(layout, x, y);
    const gap = groundDistance(ground.x, ground.y, x, y);
    if (gap > 2.5) problems.push(`${label}: ${x}, ${y} is ${gap.toFixed(1)} beside the ground`);
  };
  const checkPeople = (people = {}, sceneId, label) => {
    const places = Object.entries(people)
      .filter(([, place]) => place && (Array.isArray(place) || place.x !== undefined))
      .map(([id, place]) => ({ id, ...(Array.isArray(place) ? { x: place[0], y: place[1] } : place) }));
    places.forEach((place, i) => {
      checkPlace(place, sceneId, `${label} ${place.id}`);
      for (const other of places.slice(i + 1)) {
        const gap = groundDistance(place.x, place.y, other.x, other.y);
        if (gap < ELBOW_ROOM) problems.push(`${label}: ${place.id} and ${other.id} are only ${gap.toFixed(1)} apart`);
      }
    });
    for (const [id, place] of Object.entries(people)) {
      for (const stop of place?.route ?? []) checkPlace(Array.isArray(stop) ? { x: stop[0], y: stop[1] } : stop, sceneId, `${label} ${id} on the way`);
    }
  };
  eachStep((step, story, label) => {
    const sceneId = getSceneId(story, step);
    checkPeople(step.people, sceneId, label);
    checkPeople(step.waiting?.people, sceneId, `${label} waiting`);
    checkPeople({ ...step.people, ...step.arrives }, sceneId, `${label} later`);
    const later = { ...step.people, ...step.arrives };
    for (const { goes } of step.scene ?? []) {
      if (!goes) continue;
      for (const [id, { feet, drop, y }] of Object.entries(goes)) {
        if (feet !== undefined && !(feet < y)) problems.push(`${label}: ${id} would climb into the ground`);
        if (drop !== undefined && !(drop > 0 && y + drop < 100)) problems.push(`${label}: ${id} would jump out of the picture`);
      }
      checkPeople(Object.assign(later, goes), sceneId, `${label} in the middle`);
    }
    for (const [elsewhere, people] of Object.entries(step.elsewhere ?? {})) checkPeople(people, elsewhere, `${label} elsewhere`);
    if (!step.at || step.at.person) return;
    const near = nearestGround(CITY_LAYOUTS[sceneId], step.at.x, step.at.y);
    if (groundDistance(near.x, near.y, step.at.x, step.at.y) > TALK_REACH) problems.push(`${label}: nobody gets near ${step.at.x}, ${step.at.y}`);
  });
  for (const { id, cityId, changes = [] } of STORIES) {
    for (const { people, sceneId = cityId, spots = [] } of changes) {
      checkPeople(people, sceneId, `${id} changes`);
      for (const spot of spots) checkPlace(spot, sceneId, `${id} ${spot.id}`);
    }
  }
  assert.deepEqual(problems, []);
});

// =========================================================================
// PLAYING THEM
// =========================================================================
test('no story is open in a new game, and all of them are in time', () => {
  const fresh = new CampaignState();
  fresh.persist = false;
  assert.deepEqual(getOpenStories(fresh), []);
  assert.deepEqual(fresh.world.stories, {});
  assert.equal(getOpenStories(createVeteran()).length, STORIES.length);
});

test('every story can be played to its end with every choice, and pays exactly once', () => {
  for (const story of STORIES) {
    for (const way of listWays(story)) {
      const camp = createVeteran();
      const paid = [];
      const grant = camp.grantRewards.bind(camp);
      const rewards = getStoryRewards(story, camp);
      camp.grantRewards = (sum) => {
        if (sum.gold === rewards.gold && sum.rep === rewards.rep) paid.push(sum);
        return grant(sum);
      };
      playToEnd(camp, story, way);
      assert.deepEqual(camp.world.stories[story.id].chosen, way, story.id);
      assert.ok(camp.world.stories[story.id].done);
      assert.equal(paid.length, 1, `${story.id} pays once`);
      const last = story.steps.at(-1).id;
      assert.equal(finishScene(camp, story.id, last, way.at(-1)), null, 'a finished story cannot be finished again');
      for (const { id } of CONTRACTS.slice(0, 3)) camp.completeContract(id);
      assert.equal(paid.length, 1);
      assert.deepEqual(getFinishedStories(camp), [story]);
      assert.deepEqual(repairStories(JSON.parse(JSON.stringify(camp.world.stories))), camp.world.stories, 'the save keeps it as it is');
    }
  }
});

test('a scene leaves no trace until it was played to its end', () => {
  const camp = createVeteran();
  const story = getStory('st_one_goat');
  const before = JSON.stringify(camp.world);
  const scene = getStoryScene(getProgress(story, camp));
  assert.equal(scene.choice, null);
  assert.equal(JSON.stringify(camp.world), before);
  assert.equal(finishScene(camp, story.id, 'machine'), null, 'only the open step can end');
  assert.equal(finishScene(camp, 'st_nowhere', 'machine'), null);
  assert.equal(JSON.stringify(camp.world), before);
});

test('a choice must be made, and only one of its own options counts', () => {
  const camp = createVeteran();
  openStoryAt(camp, 'st_one_goat', 'knees');
  assert.equal(finishScene(camp, 'st_one_goat', 'knees'), null);
  assert.equal(finishScene(camp, 'st_one_goat', 'knees', 'straight'), null);
  assert.equal(finishScene(camp, 'st_one_goat', 'knees', 'constructor'), null);
  const { before, choice, after } = getStoryScene(getProgress(getStory('st_one_goat'), camp));
  assert.equal(before.length, 11);
  assert.deepEqual(choice.map(({ id }) => id), ['lift', 'birds']);
  assert.deepEqual([after('lift').length, after('birds').length], [3, 5]);
  assert.equal(finishScene(camp, 'st_one_goat', 'knees', 'birds').next.id, 'railing');
});

test('a step waits for its hour and its journeys, and counts them from the last step', () => {
  const camp = createVeteran();
  const story = getStory('st_crooked_stripe');
  openStoryAt(camp, story.id, 'last_width');
  camp.world.hour = 'day';
  finishScene(camp, story.id, 'last_width', 'crooked');
  const wait = () => getWait(getProgress(story, camp), camp);
  assert.deepEqual(wait(), { journeys: 1, hours: ['evening'] });
  assert.equal(getStoriesIn('banaue_aerie', camp).some((p) => p.story === story), false, 'no mark calls her as long as she has to travel');
  camp.travelToCity('port_solis');
  camp.world.hour = 'day';
  assert.deepEqual(wait(), { journeys: 0, hours: ['evening'] });
  camp.passTime('evening');
  assert.equal(wait(), null);
});

test('a contract counts only after the scene that asks for it', () => {
  const eachWay = STORIES.flatMap((story) => story.steps.filter(({ needs }) => needs?.contract).map((step) => ({ story, step })));
  assert.ok(eachWay.length > 0);
  for (const { story, step } of eachWay) {
    const camp = createVeteran();
    const at = story.steps.indexOf(step);
    openStoryAt(camp, story.id, step.id, step.when ? [step.when] : []);
    if (step.scene) {
      camp.completeContract(step.needs.contract);
      assert.equal(camp.world.stories[story.id].step, step.id);
      finishScene(camp, story.id, step.id);
      assert.equal(camp.world.stories[story.id].told, true);
    }
    camp.completeContract(CONTRACTS.find(({ id }) => id !== step.needs.contract).id);
    assert.equal(camp.world.stories[story.id].step, step.id, 'another contract does not count');
    camp.completeContract(step.needs.contract);
    assert.ok(story.steps.findIndex(({ id }) => id === camp.world.stories[story.id].step) > at);
    assert.equal(camp.world.stories[story.id].told, undefined);
  }
});

test('a duel as a step listens for the end of the normal duel, and then the rest of the scene is told', () => {
  for (const [outcome, first] of [['win', 'I have lost.'], ['lose', 'I have not lost.'], ['draw', 'I have not lost.']]) {
    const camp = createVeteran();
    const story = getStory('st_free_day');
    openStoryAt(camp, story.id, 'cards');
    assert.equal(getStoryScene(getProgress(story, camp)).before.length, 0, 'nothing is said before the cards are dealt');
    camp.recordTriadMatch('tomas_fisher', outcome);
    assert.equal(getProgress(story, camp).result, null);
    camp.recordTriadMatch('aldric_table', outcome);
    camp.recordTriadMatch('aldric_table', 'win');
    const { before } = getStoryScene(getProgress(story, camp));
    assert.ok(before[0].line.startsWith(first), before[0].line);
    assert.equal(before.length, 5);
    assert.equal(finishScene(camp, story.id, 'cards').next.id, 'oswin');
  }
});

// =========================================================================
// WHO STANDS WHERE
// =========================================================================
test('nothing gets out of reach: whoever trades, plays or gives quests is always somewhere in his city', () => {
  for (const story of STORIES) {
    for (const way of listWays(story)) {
      const camp = createVeteran();
      const checkEverybody = (label) => {
        const cities = new Set([story.cityId, ...story.steps.map((step) => getCityOf(getSceneId(story, step)))]);
        for (const cityId of cities) {
          const rooms = Object.values(ROOMS).filter((room) => room.cityId === cityId);
          const scenes = [cityId, ...getCityAreas(cityId).map(({ id }) => id), ...rooms.map(({ id }) => id)];
          const seen = new Map();
          for (const sceneId of scenes) {
            const staging = getStaging(sceneId, camp);
            const missing = getMissing(sceneId, camp);
            const residents = getResidents(sceneId);
            const present = [...residents.values()].map((person) => placePerson(person, camp.world.hour, staging.get(person.id), missing.has(person.id)));
            for (const person of [...present, ...getGuests(staging, (id) => residents.has(id))]) {
              if (person && !/^child_/.test(person.id)) seen.set(person.id, [...(seen.get(person.id) ?? []), person]);
            }
          }
          for (const spot of [...getCitySpots(cityId), ...rooms.flatMap(({ spots }) => spots)]) {
            const isWanted = spot.kind === 'npc' && (spot.challengerId || spot.questId || spot.recruitHeroId || spot.opensShopId || spot.opensInnCityId);
            if (!isWanted) continue;
            const found = seen.get(spot.id) ?? [];
            assert.equal(found.length, 1, `${label}: ${spot.id} is in ${found.length} places at ${camp.world.hour}`);
            for (const field of ['challengerId', 'questId', 'recruitHeroId', 'opensShopId', 'getDialogue']) assert.equal(found[0][field], spot[field], label);
          }
          for (const [id, places] of seen) assert.equal(places.length, 1, `${label}: ${id} is in ${places.length} places`);
        }
      };
      playToEnd(camp, story, way, (step) => {
        checkEverybody(`${story.id}/${step.id}`);
        for (const hour of step.hours ? HOURS : []) {
          camp.world.hour = hour; // too early or too late for it
          checkEverybody(`${story.id}/${step.id} waits`);
        }
        if (step.hours) [camp.world.hour] = step.hours;
      });
      camp.world.travelCount += 9;
      for (const hour of HOURS) {
        camp.passTime(hour);
        checkEverybody(`${story.id} (${way}) is over`);
      }
    }
  }
});

test('whoever has to be spoken to is there at the hour of the step', () => {
  for (const story of STORIES) {
    for (const way of listWays(story)) {
      const camp = createVeteran();
      playToEnd(camp, story, way, (step) => {
        if (!step.at?.person) return;
        for (const hour of step.hours ?? HOURS) {
          camp.passTime(hour);
          const sceneId = getSceneId(story, step);
          const residents = getResidents(sceneId);
          const staging = getStaging(sceneId, camp);
          const isHere = residents.has(step.at.person)
            ? placePerson(residents.get(step.at.person), hour, staging.get(step.at.person), getMissing(sceneId, camp).has(step.at.person))
            : getGuests(staging, (id) => residents.has(id)).some(({ id }) => id === step.at.person);
          assert.ok(isHere, `${story.id}/${step.id}: ${step.at.person} is missing at ${hour}`);
          assert.ok(getStoryMarks(sceneId, camp).some((mark) => mark.story === story && mark.person === step.at.person));
        }
        if (step.hours) camp.passTime(step.hours[0]);
      });
    }
  }
});

test('while no story is open or over, every town is as it always was', () => {
  const camp = new CampaignState();
  camp.persist = false;
  for (const hour of HOURS) {
    camp.world.hour = hour;
    for (const sceneId of SCENE_IDS) {
      assert.equal(getStaging(sceneId, camp).size, 0, `${sceneId}: nobody has moved`);
      assert.equal(getMissing(sceneId, camp).size, 0, `${sceneId}: nobody is missing`);
      assert.deepEqual(getStoryMarks(sceneId, camp), []);
      for (const change of getChanges(sceneId, camp)) assert.ok(change.isBefore && !change.people, `${sceneId}: ${JSON.stringify(change)}`);
    }
  }
});

test('people take their places only while the step can be played', () => {
  const camp = createVeteran();
  openStoryAt(camp, 'st_one_goat', 'lift', ['lift']);
  assert.equal(camp.world.hour, 'morning');
  assert.equal(getStaging('banaue_aerie', camp).get('tf_amihan').x, 86.6);
  camp.passTime('day');
  assert.equal(getStaging('banaue_aerie', camp).get('tf_amihan'), undefined);
  const [mark] = getStoryMarks('banaue_aerie', camp).filter(({ story }) => story.id === 'st_one_goat');
  assert.deepEqual([mark.wait.hours, mark.spriteKey, mark.x], [['morning'], 'amihan', 89.4]);
});

test('until a step can be played, people are where its waiting line says they are', () => {
  const camp = createVeteran();
  const story = getStory('st_free_day');
  openStoryAt(camp, story.id, 'letter');
  const oswin = () => placePerson(getResidents('mist_hollow').get('tf_oswin'), camp.world.hour, getStaging('mist_hollow', camp).get('tf_oswin'));
  assert.ok(oswin());
  finishScene(camp, story.id, 'letter', 'home');
  assert.equal(getWait(getProgress(story, camp), camp).journeys, 2);
  assert.equal(oswin(), null, 'he has gone home');
  assert.equal(getStaging('mist_hollow', camp).get('spot_aldric').y, 94, 'and somebody keeps his cushion warm');
});

test('a night that people spend together ends in the morning', () => {
  const camp = createVeteran();
  openStoryAt(camp, 'st_empty_cots', 'night_watch', ['sleep']);
  assert.equal(camp.world.hour, 'night');
  finishScene(camp, 'st_empty_cots', 'night_watch');
  assert.equal(camp.world.hour, 'morning');
});

test('nobody sends Tala traveling when she is back from the journey', () => {
  const camp = createVeteran();
  const story = getStory('st_empty_cots');
  openStoryAt(camp, story.id, 'night_watch', ['sleep']);
  finishScene(camp, story.id, 'night_watch');
  const objective = () => getObjective(getProgress(story, camp), camp);
  assert.match(objective(), /^Travel somewhere/);
  camp.world.travelCount += 1;
  assert.doesNotMatch(objective(), /travel/i);
});

test('the bounty board knows which notice a story waits for', () => {
  const camp = createVeteran();
  const getIds = () => getStoriesBehind('ctr_canyon_reavers', camp).map(({ story }) => story.id);
  assert.deepEqual(getIds(), []);
  openStoryAt(camp, 'st_empty_cots', 'toll_gate', ['guests']);
  assert.deepEqual(getIds(), ['st_empty_cots']);
  camp.completeContract('ctr_canyon_reavers');
  assert.deepEqual(getIds(), []);
});

test('whoever waits outside the painting of a step has the mark until its hour has come', () => {
  const camp = createVeteran();
  openStoryAt(camp, 'st_one_bed', 'blackberry', ['door']);
  const inn = getShopInterior('stormwall_inn').id;
  const find = (sceneId) => getStoryMarks(sceneId, camp).find(({ story }) => story.id === 'st_one_bed');
  const isBehindDoor = () => getSceneNow(getProgress(getStory('st_one_bed'), camp), camp) === inn;
  camp.passTime('day');
  assert.equal(find('stormwall_bastion').spriteKey, 'inquisitor_vespera');
  assert.ok(!find(inn) && !isBehindDoor());
  camp.passTime('evening');
  assert.ok(find(inn) && isBehindDoor() && !find('stormwall_bastion'));
});

test('whoever comes from another town for a scene is not in both', () => {
  const camp = createVeteran();
  openStoryAt(camp, 'st_other_wick', 'brothers', ['brother']);
  assert.equal(getStaging('observatory_quarter', camp).get('wick'), null);
  assert.ok(getStaging('port_solis', camp).get('wick').x);
  camp.passTime('morning');
  assert.equal(getStaging('observatory_quarter', camp).get('wick'), undefined, 'by day he has not left yet');
});

test('a town can look different until a story is over', () => {
  const camp = createVeteran();
  const isLit = () => decorate(TOWN_SCENES.stormwall_bastion.windows, 'windows', getChanges('stormwall_bastion', camp)).some(({ x, y }) => x === 97 && y === 24.6);
  assert.equal(isLit(), false, 'nobody sleeps under the roof');
  openStoryAt(camp, 'st_one_bed', 'the_list');
  assert.equal(isLit(), false);
  openStoryAt(camp, 'st_one_bed', 'end', ['door']);
  assert.equal(isLit(), true);
  openStoryAt(camp, 'st_one_bed', 'end', ['letters']);
  assert.equal(isLit(), false);
  camp.world.travelCount += 8;
  assert.equal(isLit(), true, 'the bed was spoken for, till spring');
});

test('Old Tomas keeps his card table and his quests in the crown of the tree', () => {
  const camp = createVeteran();
  openStoryAt(camp, 'st_one_goat', 'end', ['lift']);
  const tomas = getCitySpots('banaue_aerie').find(({ id }) => id === 'spot_tomas');
  const at = (hour) => {
    camp.passTime(hour);
    return placePerson(tomas, hour, getStaging('banaue_aerie', camp).get('spot_tomas'));
  };
  assert.deepEqual([at('morning').x, at('day').x, at('night').x], [89.4, 24, 24]);
  assert.deepEqual([at('morning').challengerId, at('morning').questId], ['tomas_fisher', 'sq_runaway_kite']);
  assert.ok(at('day').storyLines[0].startsWith('From up there'));
});

test('things of a scene are added and taken away', () => {
  assert.deepEqual(decorate(['a', 'b'], 'shouts', [{ shouts: ['a'], off: true }, { shouts: ['c'] }]), ['b', 'c']);
  assert.deepEqual(decorate(undefined, 'birds', [{ people: {} }]), []);
  assert.deepEqual(decorate({ x: 1, y: 2 }, 'birds', []), [{ x: 1, y: 2 }]);
});

// =========================================================================
// MARKS AND ECHOES
// =========================================================================
test('the way to a step leads through paths, doors and out of rooms', () => {
  const camp = createVeteran();
  assert.equal(findStoryWay('banaue_aerie', 'banaue_aerie', camp), null);
  assert.equal(findStoryWay('banaue_aerie', 'port_solis', camp), null);
  const inn = getShopInterior('solis_inn').id;
  assert.ok(findStoryWay('port_solis', inn, camp).roomId);
  assert.deepEqual(findStoryWay(inn, 'port_solis', camp), { isExit: true });
  for (const [areaId, { cityId }] of Object.entries(AREAS)) {
    assert.ok(findStoryWay(cityId, areaId, camp).to);
    assert.ok(findStoryWay(areaId, cityId, camp).to);
  }
  for (const room of Object.values(ROOMS)) assert.ok(findStoryWay(room.cityId, room.id, camp)?.roomId || findStoryWay(room.cityId, room.id, camp)?.to, room.id);
});

test('the maps know in which town and on which street a story goes on', () => {
  const camp = createVeteran();
  openStoryAt(camp, 'st_other_wick', 'old_things', []);
  const isIn = (list) => list.some(({ story }) => story.id === 'st_other_wick');
  assert.ok(isIn(getStoriesIn('port_solis', camp)));
  assert.ok(!isIn(getStoriesIn('observatory_quarter', camp)));
  assert.ok(isIn(getStoriesOnStreet('port_solis', camp)), 'the room belongs to the street of its door');
});

test('echoes are heard by the right people, new ones are remembered, and companions know only their own', () => {
  const camp = createVeteran();
  openStoryAt(camp, 'st_one_goat', 'end', ['birds']);
  const [echo, ...rest] = getEchoes('tf_amihan', 'banaue_aerie', camp);
  assert.ok(echo.text.includes('Pumpkin'));
  assert.deepEqual(rest, []);
  assert.equal(isEchoHeard(echo, camp), false);
  hearEcho(echo, camp);
  hearEcho(echo, camp);
  assert.deepEqual(camp.world.storyEchoes, ['st_one_goat:tf_amihan:birds']);
  assert.deepEqual(repairEchoes([...camp.world.storyEchoes, 'st_one_goat:nobody:any', 7]), camp.world.storyEchoes);
  openStoryAt(camp, 'st_other_wick', 'end', ['brother']);
  assert.deepEqual(getBanterEchoes('port_solis', camp).map(({ heroId }) => heroId), ['corvus']);
  assert.deepEqual(getBanterEchoes('banaue_aerie', camp), []);
  camp.unlockedHeroes = ['tala'];
  assert.deepEqual(getBanterEchoes('port_solis', camp), []);
});

test('every echo can really be heard somewhere', () => {
  for (const story of STORIES) {
    for (const way of listWays(story)) {
      const camp = createVeteran();
      openStoryAt(camp, story.id, 'end', way);
      // A hero who stands in a city never walks through it with Tala, see gatherCompanions() in cityWalkEngine.js.
      const canWalkAlong = (heroId, sceneId) => !getCitySpots(getCityOf(sceneId)).some((spot) =>
        spot.kind === 'npc' && spot.spriteKey === HERO_DEFS[heroId].spriteKey && (!spot.isHiddenUntil || spot.isHiddenUntil(camp)));
      for (const echo of (story.echoes ?? []).filter(({ when }) => !when || way.includes(when))) {
        const isHeard = SCENE_IDS.some((sceneId) =>
          echo.banter
            ? canWalkAlong(echo.banter, sceneId) && getBanterEchoes(sceneId, camp).some(({ text }) => text === echo.text)
            : (getResidents(sceneId).has(echo.who) || getStaging(sceneId, camp).get(echo.who)) && getEchoes(echo.who, sceneId, camp).some(({ text }) => text === echo.text));
        assert.ok(isHeard, `${story.id}: “${echo.text}”`);
      }
    }
  }
});

test('whoever has something new to say about a story walks along, but never pushes anybody out in the middle of a visit', async () => {
  const { CityWalkEngine } = await import('../src/cityWalkEngine.js');
  const camp = createVeteran();
  openStoryAt(camp, 'st_crooked_stripe', 'end', ['straight']);
  const gather = (companions, lastVisit) => {
    const engine = {
      game: { campaign: camp }, city: { id: 'banaue_aerie' }, memory: { places: { banaue_aerie: { companions: lastVisit } } },
      companions, player: {}, trail: { place() {} }, createCompanion: (id) => ({ id }),
    };
    CityWalkEngine.prototype.gatherCompanions.call(engine);
    return engine.companions.map(({ id }) => id);
  };
  assert.deepEqual(gather([], ['lucian', 'corvus']), ['elowen', 'lucian']);
  assert.deepEqual(gather([{ id: 'lucian' }, { id: 'corvus' }], []), ['lucian', 'corvus']);
  hearEcho(getBanterEchoes('banaue_aerie', camp)[0], camp);
  assert.deepEqual(gather([], ['lucian', 'corvus']), ['lucian', 'corvus'], 'the news is no news any more');
});

test('the chip at the top speaks of the story touched last, until it waits for something else or the main quest goes on', () => {
  const camp = createVeteran();
  const getAhead = () => getStoryAhead(camp)?.story.id ?? null;
  assert.equal(getAhead(), null);
  eachStep((step, { id, steps }) => {
    if (step === steps[0]) return;
    openStoryAt(camp, id, step.id, step.when ? [step.when] : []);
    assert.equal(getAhead(), step.at ? id : null, `${id}/${step.id}`);
    if (!step.needs || !step.at) return;
    camp.world.stories[id].told = true;
    assert.equal(getAhead(), null, `${id}/${step.id} waits for a battle or a duel`);
  });
  openStoryAt(camp, 'st_crooked_stripe', 'end');
  assert.equal(getAhead(), null, 'a finished story');

  const [first] = getStory('st_one_goat').steps;
  const option = Object.keys(getOptions(first))[0] ?? null;
  camp.world.stories = {};
  openStoryAt(camp, 'st_crooked_stripe', 'corn');
  assert.equal(getAhead(), 'st_crooked_stripe');
  finishScene(camp, 'st_one_goat', first.id, option);
  assert.equal(camp.world.latestStory, 'st_one_goat');

  const isMain = (id) => QUESTS[id].kind === 'main';
  camp.world.completedQuests = camp.world.completedQuests.filter((id) => !isMain(id));
  camp.world.activeQuests = [Object.keys(QUESTS).find(isMain)];
  camp.commit();
  assert.equal(camp.world.latestStory, null, 'the main quest was touched last');
});

// =========================================================================
// SAVES
// =========================================================================
test('old, broken and foreign saves are repaired', () => {
  for (const raw of [undefined, null, [], 'x', 7, { st_unknown: { step: 'a' } }, { st_one_goat: null }, { st_one_goat: [] }]) {
    assert.deepEqual(repairStories(raw), {});
  }
  const repair = (record) => repairStories({ st_crooked_stripe: record }).st_crooked_stripe;
  assert.equal(repair({ step: 'nowhere', chosen: [], journey: 1, done: false }), undefined, 'an unknown step starts again');
  assert.equal(repair({ step: 'two_stripes', chosen: ['straight'], journey: 1, done: false }), undefined, 'a step of the other branch');
  assert.equal(repair({ step: 'two_stripes', chosen: [], journey: 1, done: false }), undefined, 'an answer is missing');
  assert.deepEqual(repair({ step: 'corn', chosen: ['lift', 5, 'x'], journey: -3, done: 'yes', told: true, result: 'won' }), {
    step: 'corn', chosen: [], journey: 0, done: false,
  });
  assert.deepEqual(repair({ step: 'two_stripes', chosen: ['crooked', 'straight', 'crooked'], journey: 2.7, done: false }), {
    step: 'two_stripes', chosen: ['crooked'], journey: 2, done: false,
  });
  assert.equal(repair({ step: 'gone', chosen: ['straight'], done: true }).done, true, 'a finished story never pays again');
  const early = repairStories({ st_crooked_stripe: { step: 'corn', chosen: [], journey: 99, done: false } }, 4);
  assert.equal(early.st_crooked_stripe.journey, 4, 'no step has ended on a journey that is still to come');
});

test('a save keeps an open story, and a new cycle starts them all anew', () => {
  const camp = createVeteran();
  camp.persist = true;
  openStoryAt(camp, 'st_crooked_stripe', 'corn');
  hearEcho({ key: 'st_one_goat:tf_bantay:any' }, camp);
  camp.save(2);
  const again = new CampaignState();
  again.load(2);
  assert.equal(again.world.stories.st_crooked_stripe.step, 'corn');
  assert.deepEqual(again.world.storyEchoes, ['st_one_goat:tf_bantay:any']);
  assert.equal(again.world.latestStory, 'st_crooked_stripe');
  again.startNewGamePlus();
  assert.deepEqual([again.world.stories, again.world.storyEchoes, again.world.latestStory], [{}, [], null]);
  for (const raw of [undefined, 7, 'st_unknown', 'st_one_goat', 'toString']) assert.equal(repairLatestStory(raw, camp.world.stories), null, 'an old or a broken save');
});

test('a preview opens at every step, beside whoever or whatever goes on with the story', () => {
  for (const story of STORIES) {
    for (const step of story.steps.filter(({ at }) => at)) {
      const camp = createVeteran();
      const opened = openStoryAt(camp, story.id, step.id, step.when ? [step.when] : []);
      const where = `${story.id}, ${step.id}`;
      assert.equal(opened.step, step, where);
      const { x, y } = findStepPlace(story, step) ?? {};
      if (!step.at.roomId) assert.ok(x > 0 && x < 100 && y > 0 && y < 100, `${where}: Tala has a place to start from`);
    }
  }
  assert.equal(openStoryAt(createVeteran(), 'st_unknown', 'x'), null);
});
