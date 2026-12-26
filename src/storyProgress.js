// How far the side stories have come, and what that means for a town: which step is next, who stands where because of it,
// who has something to say about it. Everything here is a plain question about a campaign, or a plain step forward in it;
// nothing knows about the screen. The stories themselves are in data/stories.js.
//
// A story leaves one record in the save, campaign.world.stories[id]:
//   step      the id of the step that is open, or of the last one
//   chosen    the ids of all options the player picked
//   journey   campaign.world.travelCount when the last step ended
//   done      true once the last scene is over and the rewards are paid
//   told      true if the scene of the step was played and only what it `needs` is missing
//   result    'won' or 'notWon', if the duel of the step is over and the rest of its scene is still to be heard
// There is no record before the first scene was played to its end. A scene writes nothing until then, so whoever closes
// the page or walks away in the middle of one finds the same step open again, and nothing is ever half paid.
//
// campaign.world.latestStory is the id of the story whose record was written last, or null once the main quest has gone on.

import { AREAS, getCityAreas, findWay } from './data/areas.js';
import { getCitySpots } from './data/cityScenes.js';
import { ALL_INTERIORS, getShopInterior } from './data/interiors.js';
import { atHour } from './data/routines.js';
import { CAST } from './data/stories/cast.js';
import { STORIES, getStory } from './data/stories.js';
import { TOWN_SCENES } from './data/townScenes.js';
import { getAllTownsfolk } from './data/townsfolk.js';
import { WORLD_CITIES, formatRewards } from './data/worldData.js';

const ROOMS = Object.fromEntries(Object.values(ALL_INTERIORS).map((room) => [room.id, room]));
const ALL_SPOTS = WORLD_CITIES.flatMap(({ id }) => getCitySpots(id));
const RESULTS = ['won', 'notWon'];

const isPlainRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const fits = (options) => (entry) => !entry.when || options.includes(entry.when);
const findChoice = (step) => step.scene?.find((beat) => beat.options);

// =========================================================================
// PLACES
// =========================================================================
/** The city that a city, an area or a room belongs to. */
export const getCityOf = (sceneId) => AREAS[sceneId]?.cityId ?? ROOMS[sceneId]?.cityId ?? sceneId;

/** The painting a step plays in, or null for one that only `needs` something. */
export function getStepScene(story, step) {
  if (!step.at) return null;
  return step.at.roomId ? getShopInterior(step.at.roomId).id : (step.at.sceneId ?? story.cityId);
}

/** The painting on whose street the door of a room is. */
function getStreetOf(room) {
  const hasDoor = (scene) => scene.spots.some(({ id }) => id === room.returnSpotId);
  return getCityAreas(room.cityId).find(hasDoor)?.id ?? room.cityId;
}

/**
 * What to use in a scene in order to get to another one of the same city: { to } for the path to that scene, { roomId } for a
 * door, { isExit } for the way out of a room, or null if it is here, in another city or cannot be reached yet.
 */
export function findStoryWay(fromId, toId, campaign) {
  if (fromId === toId || getCityOf(fromId) !== getCityOf(toId)) return null;
  if (ROOMS[fromId]) return { isExit: true };
  const room = ROOMS[toId];
  const street = room ? getStreetOf(room) : toId;
  if (street === fromId) return { roomId: room.shopId ?? room.id };
  const way = findWay(fromId, street, campaign);
  return way && { to: way[0] };
}

// =========================================================================
// WHICH STORIES ARE OPEN
// =========================================================================
const getRecord = (story, campaign) => campaign.world.stories?.[story.id] ?? null;

/**
 * An open story as { story, step, chosen, journey, told, result, isBegun }, or null if it is over or has not come yet.
 */
export function getProgress(story, campaign) {
  const record = getRecord(story, campaign);
  if (record?.done || (!record && !story.opensWhen(campaign))) return null;
  const { chosen = [], journey = 0, told = false, result = null } = record ?? {};
  const step = record ? story.steps.find(({ id }) => id === record.step) : story.steps[0];
  return { story, step, chosen, journey, told, result, isBegun: record !== null };
}

export const getOpenStories = (campaign) => STORIES.map((story) => getProgress(story, campaign)).filter(Boolean);

/** The painting in which a story goes on right now: whoever says that it is too early may wait somewhere else. */
export function getSceneNow(progress, campaign) {
  const { story, step } = progress;
  return (step.waiting?.sceneId && getWait(progress, campaign) && step.waiting.sceneId) || getStepScene(story, step);
}

export const getFinishedStories = (campaign) => STORIES.filter((story) => getRecord(story, campaign)?.done);

/** What a step still waits for, { journeys, hours }, or null as soon as it can be played. */
export function getWait({ step, journey, result }, campaign) {
  if (result) return null; // the duel is over, and the rest is said right away
  const journeys = Math.max(0, (step.afterJourneys ?? 0) - (campaign.world.travelCount - journey));
  const hours = step.hours && !step.hours.includes(campaign.world.hour) ? step.hours : null;
  return journeys > 0 || hours ? { journeys, hours } : null;
}

/** What Tala has to do now. As soon as she has made the journeys that a step asks for, nobody tells her to travel any more. */
export function getObjective({ step, journey }, campaign) {
  const isBack = campaign.world.travelCount - journey >= (step.afterJourneys ?? Infinity);
  return (isBack && step.onReturn) || step.objective;
}

/** True when there is something to see or to hear at the place of the step, now or at another hour. */
const hasScene = ({ step, told }) => Boolean(step.at) && (!told || Boolean(step.needs?.duel));

// =========================================================================
// PLAYING A SCENE
// =========================================================================
/** The scene of a duel in its two halves: what is said before the cards are dealt, and what is said when they lie. */
function splitAtDuel({ scene = [], needs }) {
  if (!needs?.duel) return [scene, []];
  const cut = scene.findIndex(({ when }) => RESULTS.includes(when));
  return cut < 0 ? [scene, []] : [scene.slice(0, cut), scene.slice(cut)];
}

/**
 * What is to be said now: { before, choice, after }. `before` are the lines up to the choice, `choice` its options as
 * [{ id, label }] or null, and after(option) the lines that follow the answer.
 */
export function getStoryScene(progress) {
  const { step, chosen, told, result } = progress;
  const [first, second] = splitAtDuel(step);
  const beats = result ? second : told ? [] : first;
  const known = result ? [...chosen, result] : chosen;
  const cut = beats.findIndex((beat) => beat.options);
  const lines = (part, options) => part.filter((beat) => !beat.options && fits(options)(beat));
  if (cut < 0) return { before: lines(beats, known), choice: null, after: () => [] };
  return {
    before: lines(beats.slice(0, cut), known),
    choice: Object.entries(beats[cut].options).map(([id, label]) => ({ id, label })),
    after: (option) => lines(beats.slice(cut), [...known, option]),
  };
}

/**
 * The scene was played to its end, with this answer if there was a choice. Opens the next step, or pays the rewards if it was
 * the last one. Returns what happened: { isDone, next, needs }, or null if the step was not open any more.
 */
export function finishScene(campaign, storyId, stepId, option = null) {
  const story = getStory(storyId);
  const progress = story && getProgress(story, campaign);
  if (!progress || progress.step.id !== stepId) return null;
  const options = findChoice(progress.step)?.options;
  const isChoiceDue = options && getStoryScene(progress).choice;
  if (isChoiceDue && !Object.hasOwn(options, option ?? '')) return null;
  return campaign.batch(() => {
    const record = keepRecord(campaign, progress);
    if (isChoiceDue) record.chosen.push(option);
    if (progress.step.endsAt) campaign.passTime(progress.step.endsAt);
    const outcome = progress.step.needs && !progress.result ? waitForNeeds(record, progress.step) : openNextStep(campaign, story);
    campaign.commit();
    return outcome;
  });
}

function keepRecord(campaign, { story, step, chosen, journey }) {
  campaign.world.stories ??= {};
  campaign.world.stories[story.id] ??= { step: step.id, chosen: [...chosen], journey, done: false };
  campaign.world.latestStory = story.id;
  return campaign.world.stories[story.id];
}

function waitForNeeds(record, { needs }) {
  record.told = true;
  return { isDone: false, next: null, needs };
}

function openNextStep(campaign, story) {
  const record = getRecord(story, campaign);
  const later = story.steps.slice(story.steps.findIndex(({ id }) => id === record.step) + 1);
  const next = later.find(fits(record.chosen)) ?? null;
  record.journey = campaign.world.travelCount;
  delete record.told;
  delete record.result;
  if (next) {
    record.step = next.id;
    campaign.pushNote(`📖 ${story.title}: ${next.objective}`, 'quest');
  } else {
    payStory(campaign, story, record);
  }
  return { isDone: record.done, next, needs: null };
}

export const getStoryRewards = ({ rewards }, campaign) => (typeof rewards === 'function' ? rewards(campaign) : rewards);

function payStory(campaign, story, record) {
  if (record.done) return;
  record.done = true;
  const rewards = getStoryRewards(story, campaign);
  campaign.pushNote(`📖 Story Complete: ${story.title}! (${formatRewards(rewards)})`, 'quest');
  campaign.grantRewards(rewards);
}

/** The stories that go on as soon as this contract is won. */
export function getStoriesBehind(contractId, campaign) {
  return getOpenStories(campaign).filter(({ step, told }) => step.needs?.contract === contractId && (!step.scene || told));
}

/** The campaign tells every contract that was won. */
export function noteContractWon(campaign, contractId) {
  for (const { story } of getStoriesBehind(contractId, campaign)) {
    keepRecord(campaign, getProgress(story, campaign));
    openNextStep(campaign, story);
  }
}

/** The campaign tells every duel that was played to its end; `outcome` is 'win', 'lose' or 'draw'. */
export function noteDuelPlayed(campaign, challengerId, outcome) {
  for (const progress of getOpenStories(campaign)) {
    const { story, step, told, result } = progress;
    if (step.needs?.duel !== challengerId || result || getWait(progress, campaign)) continue;
    if (outcome !== 'win' && !step.needs.anyResult) continue;
    const [first, second] = splitAtDuel(step);
    if (first.length > 0 && !told) continue;
    const record = keepRecord(campaign, progress);
    if (second.length > 0) record.result = outcome === 'win' ? 'won' : 'notWon';
    else openNextStep(campaign, story);
  }
}

// =========================================================================
// WHO STANDS WHERE
// =========================================================================
const STANDING = { route: null, job: 'rest', with: null, load: null }; // whoever is put somewhere leaves his work behind
const AWAY_FROM_HIS_SPOT = { talkSpot: undefined, isInFront: undefined, greeting: undefined }; // and his counter, with what he says there

const asPlace = (place) => (Array.isArray(place) ? { x: place[0], y: place[1] } : place);

/** What stories have changed in a scene, as it is at this hour: the finished ones, and with `isBefore` all the others. */
export function getChanges(sceneId, campaign) {
  const { hour, travelCount } = campaign.world;
  return STORIES.flatMap((story) => {
    const { chosen = [], journey = 0, done = false } = getRecord(story, campaign) ?? {};
    return (story.changes ?? [])
      .filter((change) => (change.sceneId ?? story.cityId) === sceneId && Boolean(change.isBefore) !== done && fits(chosen)(change))
      .filter(({ hours, afterJourneys = 0 }) => (!hours || hours.includes(hour)) && travelCount - journey >= afterJourneys)
      .map((change) => ({ ...change, storyId: story.id }));
  });
}

/** Where the open step of a story has people in a scene right now: { storyId, people, asked }, or null if it has no say there. */
function getCall(progress, sceneId, campaign) {
  const { story, step } = progress;
  if (!hasScene(progress)) return null;
  const isHere = getStepScene(story, step) === sceneId;
  if (getWait(progress, campaign)) {
    const { people, hours } = step.waiting ?? {};
    const isNow = isHere && people && (!hours || hours.includes(campaign.world.hour));
    return isNow ? { storyId: story.id, people, isWaiting: true } : null;
  }
  const people = isHere ? step.people : step.elsewhere?.[sceneId];
  return isHere || people ? { storyId: story.id, people, asked: isHere ? step.at.person : null } : null;
}

/**
 * Where stories have put people in a scene: a Map of id -> null for somebody who is away, or a place and whatever else is
 * different about him, see `people` of the changes in data/stories.js. `isCalled` marks somebody who is there although he
 * would be asleep at this hour. `playing` is the id of a story whose scene goes on right now: its places win over all others.
 */
export function getStaging(sceneId, campaign, playing = null) {
  const staging = new Map();
  const lines = new Map(); // id -> { storyId: what this story lets him say }
  for (const { storyId, people = {}, call = {}, hours } of getChanges(sceneId, campaign)) {
    for (const [id, words] of Object.entries(call)) staging.set(id, { ...staging.get(id), call: words });
    for (const [id, change] of Object.entries(people)) {
      const { lines: words, ...rest } = change ?? {};
      staging.set(id, change && { ...staging.get(id), ...rest, ...(hours && { isCalled: true }) });
      if (words) lines.set(id, { ...lines.get(id), [storyId]: words });
    }
  }
  for (const [id, words] of lines) {
    if (staging.get(id)) staging.get(id).lines = Object.values(words).flat();
  }
  // Whoever is only waiting makes room for a scene that can be played, and everybody for the one that is played right now.
  const getRank = ({ storyId, isWaiting }) => (storyId === playing ? 2 : isWaiting ? 0 : 1);
  const calls = getOpenStories(campaign).map((progress) => getCall(progress, sceneId, campaign)).filter(Boolean);
  calls.sort((a, b) => getRank(a) - getRank(b));
  for (const { people = {}, isWaiting } of calls) {
    for (const [id, place] of Object.entries(people)) {
      const { lines: words } = staging.get(id) ?? {};
      // Whoever has a part in a scene stands and waits; whatever else he does now is done later.
      staging.set(id, place && { ...STANDING, ...asPlace(place), ...(words && { lines: words }), ...(!isWaiting && { isCalled: true }) });
    }
  }
  for (const { asked } of calls) if (asked) staging.set(asked, { ...staging.get(asked), isCalled: true });
  return staging;
}

/** One kind of a scene's things ('shouts', 'windows', 'flocks' or 'birds') with what stories have added or taken away. */
export function decorate(things, kind, changes) {
  const isSame = (a) => (b) => (typeof a === 'string' ? a === b : a.x === b.x && a.y === b.y);
  return changes.reduce((list, { off, [kind]: changed = [] }) => {
    if (off) return list.filter((thing) => !changed.some(isSame(thing)));
    return [...list, ...changed];
  }, [things ?? []].flat());
}

/** People of a scene who are somewhere else in the same city because a story has put them there, or needs them there. */
export function getMissing(sceneId, campaign) {
  const cityId = getCityOf(sceneId);
  const rooms = Object.values(ROOMS).filter((room) => room.cityId === cityId);
  const others = [cityId, ...getCityAreas(cityId).map(({ id }) => id), ...rooms.map(({ id }) => id)].filter((id) => id !== sceneId);
  const isPlaced = ([who, place]) => place && (place.x !== undefined || place.route || place.isCalled) && !/^child_/.test(who);
  const away = others.flatMap((id) => [...getStaging(id, campaign)].filter(isPlaced));
  return new Set(away.map(([who]) => who));
}

/** Whoever deals cards, sells, joins or gives quests: no story can send him away, or something would be out of reach. */
const isBusy = (person) =>
  Boolean(person.challengerId || person.questId || person.recruitHeroId || person.opensShopId || person.opensInnCityId);

/**
 * Somebody of a scene at this hour, where a story has put him, or null if he is not out. `place` is his entry in the map of
 * getStaging(), and `isAway` says that he is in the list of getMissing().
 */
export function placePerson(person, hour, place, isAway = false) {
  if ((isAway && !place) || (place === null && !isBusy(person))) return null;
  const { hours, ...always } = person;
  const usual = atHour(person, hour) ?? (place?.isCalled ? always : null);
  if (!usual || !place) return usual;
  const { isCalled, cast, lines, ...changed } = place;
  const isMoved = changed.x !== undefined || changed.route;
  return { ...usual, ...(isMoved && { ...STANDING, ...AWAY_FROM_HIS_SPOT }), ...changed, ...(lines && { storyLines: lines }) };
}

/**
 * People a story brings into a scene who do not belong to it: [{ id, name, role, spriteKey, x, y, … }]. Those who are spots
 * elsewhere (kind 'npc') bring their cards and quests along.
 */
export function getGuests(staging, isAtHome) {
  return [...staging]
    .filter(([id, place]) => place && (place.x !== undefined || place.route) && !isAtHome(id))
    .map(([id, place]) => {
      const { speaker, title, spriteKey } = CAST[place.cast] ?? {};
      const known = findPerson(id) ?? { name: speaker, role: title, spriteKey, lines: [] };
      return { ...placePerson({ ...known, hours: undefined }, null, place), id };
    });
}

/** Somebody with an id that exists once in the world. */
const findPerson = (id) =>
  getAllTownsfolk().find((person) => person.id === id) ?? ALL_SPOTS.find((spot) => spot.id === id && spot.kind === 'npc');

// =========================================================================
// WHERE A STORY GOES ON
// =========================================================================
/**
 * The marks of a scene, one for each open story that goes on in it: { story, step, wait, person, spriteKey, x, y, look }.
 * `person` is the id of whoever has to be spoken to. While the step waits for its hour, `spriteKey` is that of the one who
 * says so; if nobody of them is out, the mark hangs over the place, which is why x and y are always there when they are known.
 */
export function getStoryMarks(sceneId, campaign) {
  return getOpenStories(campaign)
    .filter((progress) => hasScene(progress) && getSceneNow(progress, campaign) === sceneId)
    .map((progress) => {
      const { step } = progress;
      const wait = getWait(progress, campaign);
      const { person = null, look = null } = step.at;
      const place = person ? asPlace((wait && step.waiting?.people?.[person]) || step.people?.[person] || {}) : step.at;
      return {
        ...progress, wait, person, look, x: place.x, y: place.y,
        spriteKey: wait && step.waiting ? CAST[step.waiting.who]?.spriteKey : null,
      };
    })
    .sort((a, b) => Boolean(a.wait) - Boolean(b.wait));
}

/** The open stories that go on somewhere in a city; those that need a journey first are left out. */
export function getStoriesIn(cityId, campaign) {
  return getOpenStories(campaign).filter((progress) => {
    const sceneId = getSceneNow(progress, campaign);
    return sceneId && hasScene(progress) && getCityOf(sceneId) === cityId && !(getWait(progress, campaign)?.journeys > 0);
  });
}

/** The same for one painting: its own streets and the rooms behind their doors. */
export function getStoriesOnStreet(sceneId, campaign) {
  return getStoriesIn(getCityOf(sceneId), campaign).filter((progress) => {
    const stepScene = getSceneNow(progress, campaign);
    return stepScene === sceneId || (ROOMS[stepScene] && getStreetOf(ROOMS[stepScene]) === sceneId);
  });
}

/** The story that was touched last, if its next step is a scene to travel to; null while it waits for a battle or a duel. */
export function getStoryAhead(campaign) {
  const story = getStory(campaign.world.latestStory);
  const progress = story && getProgress(story, campaign);
  return progress?.isBegun && progress.step.at && (!progress.told || progress.result) ? progress : null;
}

// =========================================================================
// WHAT PEOPLE SAY AFTERWARD
// =========================================================================
const getEchoKey = (story, { who, banter, when }) => [story.id, who ?? banter, when ?? 'any'].join(':');
const isWithin = (sceneId, placeId) => sceneId === placeId || getCityOf(sceneId) === placeId;

/** Ids like those of strollers and spots exist once in the world; 'child_0' and the names of workers may not. */
const isOnlyOne = (personId) => /^(tf|spot|int)_/.test(personId);

function collectEchoes(campaign, isMeant) {
  return getFinishedStories(campaign).flatMap((story) =>
    (story.echoes ?? [])
      .filter((echo) => fits(getRecord(story, campaign).chosen)(echo) && isMeant(echo, story))
      .map((echo) => ({ key: getEchoKey(story, echo), text: echo.text })),
  );
}

/** What somebody in a scene has to say about finished stories: [{ key, text }]. */
export const getEchoes = (personId, sceneId, campaign) =>
  collectEchoes(campaign, ({ who, sceneId: place }, story) =>
    who === personId && (place ? isWithin(sceneId, place) : isOnlyOne(personId) || isWithin(sceneId, story.cityId)));

/** What companions have to say about them on a walk through this scene: [{ key, text, heroId }]. */
export function getBanterEchoes(sceneId, campaign) {
  return campaign.unlockedHeroes.flatMap((heroId) =>
    collectEchoes(campaign, ({ banter, sceneId: place }, story) => banter === heroId && isWithin(sceneId, place ?? story.cityId))
      .map((echo) => ({ ...echo, heroId })));
}

export const isEchoHeard = ({ key }, campaign) => (campaign.world.storyEchoes ?? []).includes(key);

export function hearEcho({ key }, campaign) {
  if (isEchoHeard({ key }, campaign)) return;
  (campaign.world.storyEchoes ??= []).push(key);
  campaign.save();
}

// =========================================================================
// SAVES
// =========================================================================
/**
 * An old, broken or foreign save: only records that a story could really have written stay. No step can have ended on a journey
 * that is still to come: the next one would wait for it.
 */
export function repairStories(raw, travelCount = Infinity) {
  const records = {};
  for (const story of STORIES) {
    const record = repairRecord(story, isPlainRecord(raw) ? raw[story.id] : null, travelCount);
    if (record) records[story.id] = record;
  }
  return records;
}

export function repairEchoes(raw) {
  const known = STORIES.flatMap((story) => (story.echoes ?? []).map((echo) => getEchoKey(story, echo)));
  return Array.isArray(raw) ? known.filter((key) => raw.includes(key)) : [];
}

/** `stories` are the records that were repaired. */
export const repairLatestStory = (raw, stories) => (typeof raw === 'string' && Object.hasOwn(stories, raw) ? raw : null);

function repairRecord(story, saved, travelCount) {
  if (!isPlainRecord(saved)) return null;
  const answers = Array.isArray(saved.chosen) ? saved.chosen : [];
  // One answer to each question, in the order of the questions.
  const chosen = story.steps.flatMap((step) => {
    const options = Object.keys(findChoice(step)?.options ?? {});
    return answers.filter((id) => options.includes(id)).slice(0, 1);
  });
  const journey = Number.isFinite(saved.journey) && saved.journey >= 0 ? Math.min(travelCount, Math.floor(saved.journey)) : 0;
  const at = story.steps.findIndex(({ id }) => id === saved.step);
  if (saved.done === true) return { step: story.steps.at(Math.max(at, -1)).id, chosen, journey, done: true };
  if (at < 0 || !couldReach(story, at, chosen)) return null; // it starts again, and nothing is lost: rewards come at the end
  const step = story.steps[at];
  return {
    step: step.id, chosen, journey, done: false,
    ...(saved.told === true && step.needs && step.scene && { told: true }),
    ...(RESULTS.includes(saved.result) && step.needs?.duel && { result: saved.result }),
  };
}

/** Every question before this step has its answer, and the step belongs to those answers. */
function couldReach(story, at, chosen) {
  const isAnswered = (step) => {
    const choice = findChoice(step);
    return !choice || !fits(chosen)(step) || Object.keys(choice.options).some((id) => chosen.includes(id));
  };
  return fits(chosen)(story.steps[at]) && story.steps.slice(0, at).every(isAnswered);
}

// =========================================================================
// PREVIEWS
// =========================================================================
/** Where a step is played, { x, y }, or null: whoever has to be spoken to may stand where he always does. */
export function findStepPlace(story, { at, people = {} }) {
  if (!at?.person) return at ?? null;
  if (people[at.person]) return asPlace(people[at.person]);
  const sceneId = at.sceneId ?? story.cityId;
  const workers = TOWN_SCENES[sceneId]?.life?.workers ?? [];
  const spots = AREAS[sceneId]?.spots ?? getCitySpots(sceneId);
  const person = [findPerson(at.person), ...workers, ...spots].find((one) => one?.id === at.person);
  return person ? asPlace(person.route?.[0] ?? person) : null;
}

/** Puts a story at one of its steps, as if everything before had happened, or at its end with the step 'end'. */
export function openStoryAt(campaign, storyId, stepId, chosen = []) {
  const story = getStory(storyId);
  if (!story) return null;
  const { world } = campaign;
  const step = story.steps.find(({ id }) => id === stepId) ?? (stepId === 'end' ? story.steps.at(-1) : story.steps[0]);
  const isNew = step === story.steps[0] && story.opensWhen(campaign); // then the log still shows its hook
  if (!isNew) {
    world.stories = { ...world.stories, [storyId]: { step: step.id, chosen, journey: world.travelCount, done: stepId === 'end' } };
    world.latestStory = storyId;
  }
  world.travelCount += step.afterJourneys ?? 0;
  if (step.hours) world.hour = step.hours[0];
  return { story, step, sceneId: getStepScene(story, step) ?? story.cityId };
}
