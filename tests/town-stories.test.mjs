// The stories and the hours in one town: a story says what somebody does now and where, the hour says when they sleep, and
// as long as Tala watches everybody gets there on foot.

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { installStorage } from './helpers/browserless.mjs';
import { enterTown, findPerson, listSeen, wait } from './helpers/town.mjs';
import { Townsperson } from '../src/cityWalkEngine.js';
import { AREAS } from '../src/data/areas.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { CITY_LAYOUTS, groundDistance, isWalkable, nearestGround } from '../src/data/cityLayouts.js';
import { atHour } from '../src/data/routines.js';
import { STORIES } from '../src/data/stories.js';
import { HOURS } from '../src/data/townHours.js';
import { loadAllTownScenes } from '../src/data/townScenes.js';
import { TOWNSFOLK } from '../src/data/townsfolk.js';
import { WORLD_CITIES } from '../src/data/worldData.js';
import { findWayOut, isOverEdge } from '../src/town/comings.js';
import { finishScene, getStaging, getStoryScene, openStoryAt } from '../src/storyProgress.js';

const TOWN_SCENES = await loadAllTownScenes();

installStorage();
const { CampaignState } = await import('../src/state.js');

const PORT = 'port_solis';
const LAMP = TOWN_SCENES[PORT].windows.filter(({ x, y }) => isOnRound(x, y)).at(-1); // far from where he comes in

/** Whether the lamplighter of the port lights this lamp. */
function isOnRound(x, y) {
  const { hours, route } = TOWNSFOLK[PORT].find(({ id }) => id === 'tf_wick');
  const stops = hours?.evening?.route ?? route;
  return stops.some(({ lights = [] }) => lights.some((spot) => Math.hypot(spot[0] - x, spot[1] - y) < 0.05));
}

/** What no story of the game does yet. It is over as soon as a campaign says so. */
const TEST_STORY = {
  id: 'st_test', cityId: PORT, title: 'A Test', hook: 'A test.', opensWhen: () => false, steps: [{ id: 'only', objective: 'A test.' }], rewards: {},
  changes: [
    { when: 'dark', windows: [LAMP], off: true },
    { when: 'again', windows: [LAMP], off: true },
    { when: 'again', windows: [{ ...LAMP, glow: 1.5 }] },
    ...Object.values(AREAS).map(({ id }) => ({
      when: 'visit', sceneId: id, hours: ['evening'], people: { visitor: { cast: 'wick_o', ...CITY_LAYOUTS[id].spawn } },
    })),
  ],
};
before(() => STORIES.push(TEST_STORY));
after(() => STORIES.splice(STORIES.indexOf(TEST_STORY), 1));

/** A campaign that has seen every town, at an hour of the day. */
function travelAt(hour) {
  const campaign = new CampaignState();
  campaign.persist = false;
  campaign.completedChapters = CHAPTERS.map(({ id }) => id);
  campaign.world.visitedCities = WORLD_CITIES.map(({ id }) => id);
  campaign.world.hour = hour;
  return campaign;
}

const endStory = (campaign, id, ...chosen) => {
  campaign.world.stories = { ...campaign.world.stories, [id]: { step: 'end', chosen, journey: campaign.world.travelCount, done: true } };
};

/** Watches a town until everybody has got where they are going, and fails if anybody jumps, pops up or fades in the street. */
function watch(town, label, seconds = 60) {
  const seen = new Map(listSeen(town).map((figure) => [figure, { x: figure.x, y: figure.y }]));
  const doors = Object.values(town.getWays()).flat();
  const isAtWay = ({ x, y }) => doors.some((door) => groundDistance(x, y, ...door) < 3) || !isInPicture({ x, y });
  wait(town, seconds, () => {
    const now = new Set(listSeen(town));
    for (const figure of now) {
      const last = seen.get(figure);
      if (last) assert.ok(groundDistance(figure.x, figure.y, last.x, last.y) < 1.2, `${label}: ${figure.id ?? figure.spriteKey} jumps`);
      else assert.ok(isAtWay(figure), `${label}: ${figure.id} turns up at ${figure.x.toFixed(1)}, ${figure.y.toFixed(1)}`);
      seen.set(figure, { x: figure.x, y: figure.y });
    }
    for (const [figure, last] of seen) {
      if (now.has(figure)) continue;
      assert.ok(isAtWay(last), `${label}: ${figure.id} is gone at ${last.x.toFixed(1)}, ${last.y.toFixed(1)}`);
      seen.delete(figure);
    }
    return town.comings.passages.length === 0 && town.listFigures().every(({ errand }) => !errand);
  });
  assert.equal(town.comings.passages.length, 0, `${label}: everybody is through`);
}

const isInPicture = ({ x, y }) => x >= 0 && x <= 100 && y <= 100;

function turnTo(town, hour) {
  town.game.campaign.passTime(hour);
  town.refresh();
}

describe('the people of a story', () => {
  test('come into town and go home with the hour, on foot like everybody else', () => {
    const campaign = travelAt('night');
    endStory(campaign, 'st_other_wick', 'brother');
    const town = enterTown(PORT, campaign);
    assert.equal(findPerson(town, 'wick'), undefined, 'he is asleep');
    turnTo(town, 'morning');
    assert.equal(findPerson(town, 'wick'), undefined, 'he is still on his way');
    watch(town, 'morning');
    const wick = findPerson(town, 'wick');
    assert.ok(wick);
    turnTo(town, 'evening');
    watch(town, 'evening');
    assert.equal(findPerson(town, 'wick'), wick, 'he has walked over to his evening round');
    turnTo(town, 'night');
    assert.equal(findPerson(town, 'wick'), undefined, 'nobody talks to somebody who goes home');
    assert.ok(listSeen(town).includes(wick), 'but he can still be seen');
    watch(town, 'night');
    assert.ok(!listSeen(town).includes(wick));
  });

  test('stay up as long as a story waits for them, however late it is', () => {
    const sleepers = STORIES.flatMap((story) => story.steps.map((step) => ({ story, step }))).filter(({ story, step }) => {
      if (!step.at?.person || step.at.roomId || (step.hours && !step.hours.includes('night'))) return false;
      const people = [...(TOWNSFOLK[step.at.sceneId ?? story.cityId] ?? []), ...(TOWN_SCENES[step.at.sceneId ?? story.cityId].life?.workers ?? [])];
      const person = people.find(({ id }) => id === step.at.person);
      return person && !atHour(person, 'night');
    });
    assert.ok(sleepers.length >= 3, `${sleepers.length}`);
    for (const { story, step } of sleepers) {
      const label = `${story.id}/${step.id}`;
      const campaign = travelAt('evening');
      const { sceneId } = openStoryAt(campaign, story.id, step.id, step.when ? [step.when] : []);
      campaign.world.hour = 'evening';
      const town = enterTown(sceneId, campaign);
      const person = findPerson(town, step.at.person);
      assert.ok(person, label);
      turnTo(town, 'night');
      assert.equal(findPerson(town, step.at.person), person, `${label}: still there, and still to be spoken to`);
      wait(town, 20);
      const place = getStaging(sceneId, campaign).get(step.at.person);
      assert.equal(findPerson(town, step.at.person), person, label);
      if (place.x !== undefined) assert.ok(groundDistance(person.x, person.y, place.x, place.y) < 0.5, label);
    }
  });

  test('are never in two places: Lola Sabel is at her fire in the evening, unless a story needs her on the terraces', () => {
    const FIRE = 'banaue_camp';
    const isAt = (sceneId, id, campaign) => Boolean(findPerson(enterTown(sceneId, campaign), id));
    for (const hour of HOURS) {
      const campaign = travelAt(hour);
      assert.equal(isAt(FIRE, 'spot_camp_voyage', campaign), hour === 'evening' || hour === 'night', hour);
      assert.notEqual(isAt(FIRE, 'spot_camp_voyage', campaign), isAt('banaue_aerie', 'tf_sabel', campaign), hour);
      for (const { id } of STORIES.find((story) => story.id === 'st_crooked_stripe').steps) {
        openStoryAt(campaign, 'st_crooked_stripe', id);
        campaign.world.hour = hour;
        assert.ok(!(isAt(FIRE, 'spot_camp_voyage', campaign) && isAt('banaue_aerie', 'tf_sabel', campaign)), `${id}, ${hour}`);
      }
    }
    const campaign = travelAt('day');
    const camp = enterTown(FIRE, campaign);
    turnTo(camp, 'evening'); // as the fire where everybody rests does it
    watch(camp, 'evening');
    assert.ok(findPerson(camp, 'spot_camp_voyage'), 'she has come up the path');
    turnTo(camp, 'morning');
    watch(camp, 'morning');
    assert.equal(findPerson(camp, 'spot_camp_voyage'), undefined);
  });

  test('walk to their new places when a scene is over, without waiting for the hour', () => {
    const campaign = travelAt('evening');
    openStoryAt(campaign, 'st_other_wick', 'letter');
    const town = enterTown('observatory_quarter', campaign);
    const wick = findPerson(town, 'wick');
    const { x, y } = wick;
    campaign.world.stories = { st_other_wick: { step: 'wrong_wick', chosen: [], journey: 0, done: false } };
    town.refresh();
    assert.ok(groundDistance(wick.x, wick.y, x, y) < 0.01, 'not in one jump');
    watch(town, 'after the letter');
  });

  test('whoever strolls goes on to where there is room, or stays', () => {
    const others = [];
    const stroller = new Townsperson({ id: 'tf', spriteKey: 'teo', route: [[20, 80], [40, 80], [60, 80]].map(([x, y]) => ({ x, y, wait: 1 })) },
      { layout: { ground: [[[0, 50], [100, 50], [100, 100], [0, 100]]], holes: [], spawn: { x: 20, y: 80 } }, getStanding: () => [stroller, ...others] });
    const setOff = () => {
      stroller.setOff();
      return stroller.stop;
    };
    assert.equal(setOff(), 1);
    others.push({ x: 60, y: 80 });
    assert.equal(setOff(), 0, 'past the one that is taken');
    others.push({ x: 41, y: 80 });
    assert.equal(setOff(), 0, 'nowhere to go');
    stroller.setOff({ isAsked: true });
    assert.equal(stroller.stop, 1, 'but not if he stands between two who talk');
    stroller.stop = 0;
    others.push({ x: 20.5, y: 80 });
    assert.equal(setOff(), 1, 'the most room, when all are taken');
  });

  test('nobody pauses where a story has put somebody else', () => {
    const campaign = travelAt('day');
    const { sceneId } = openStoryAt(campaign, 'st_dented_moon', 'scholar');
    campaign.world.hour = 'day';
    const town = enterTown(sceneId, campaign);
    const thessaly = findPerson(town, 'tf_thessaly');
    let crowded = 0;
    wait(town, 90, () => {
      const isIn = (other) => other !== thessaly && !other.moving && Math.hypot(other.x - thessaly.x, (other.y - thessaly.y) * 0.6) < 2;
      if (town.people.some(isIn)) crowded++;
    });
    assert.equal(crowded, 0);
  });
});

/** Plays the scene of a step as the player does who picks the first answer, and calls `watch()` after each moment. */
function playScene(town, storyId, watch = () => {}) {
  const { campaign } = town.game;
  const target = town.targets.find(({ story }) => story?.story.id === storyId);
  const mark = target.story;
  const { before, choice, after } = getStoryScene(mark);
  const option = choice?.[0].id ?? null;
  const beats = [...before, ...after(option)];
  town.game.dialogueActive = true;
  town.beginStory(mark, target, new Set(beats.map(({ spriteKey }) => spriteKey)));
  for (const beat of beats) {
    town.playBeat(beat);
    wait(town, 3, () => watch(beat));
  }
  finishScene(campaign, storyId, mark.step.id, option);
  town.game.dialogueActive = false;
  town.endStory();
  town.refresh();
}

describe('scenes', () => {
  test('nobody jumps while people come and go in the middle of one, and afterward everybody goes back to what they do', () => {
    const lively = STORIES.flatMap((story) => story.steps.map((step) => ({ story, step })))
      .filter(({ step }) => step.arrives || step.scene?.some(({ goes }) => goes));
    assert.ok(lively.length >= 5, `${lively.length}`);
    for (const { story, step } of lively) {
      const label = `${story.id}/${step.id}`;
      const campaign = travelAt('day');
      const { sceneId } = openStoryAt(campaign, story.id, step.id, step.when ? [step.when] : []);
      const town = enterTown(sceneId, campaign);
      const people = () => town.listFigures().filter(({ leap, climb }) => !leap && !climb);
      let last = new Map();
      const check = () => {
        const now = new Map(people().map((figure) => [figure, { x: figure.x, y: figure.y }]));
        for (const [figure, { x, y }] of now) {
          const before = last.get(figure);
          if (before) assert.ok(groundDistance(x, y, before.x, before.y) < 1.2, `${label}: ${figure.id} jumps`);
        }
        last = now;
      };
      wait(town, 2, check);
      playScene(town, story.id, check);
      last = new Map(); // whoever was up in a tree is down again
      wait(town, 60, check);
      assert.equal(town.comings.passages.length, 0, label);
      for (const { id, errand, attends, aloft, shownAs = 1 } of town.listFigures()) {
        assert.ok(!errand && !attends && !aloft && shownAs === 1, `${label}: ${id} is where he belongs`);
      }
    }
  });

  test('Tala walks along with whoever a story has called to another place, and hears it there', () => {
    const campaign = travelAt('evening');
    openStoryAt(campaign, 'st_other_wick', 'letter');
    const town = enterTown('observatory_quarter', campaign);
    const wick = findPerson(town, 'wick');
    const goal = town.getGoal(wick);
    Object.assign(wick, nearestGround(town.layout, goal.x - 40, goal.y + 10));
    wick.setOut({ isHurrying: true });
    const told = [];
    town.onStory = (mark, target) => told.push(groundDistance(target.x, target.y, goal.x, goal.y));
    town.approach(wick);
    assert.deepEqual(told, [], 'he has no time to stop');
    wait(town, 30, () => told.length > 0);
    assert.equal(told.length, 1);
    assert.ok(told[0] <= 11, `${told[0]}`);
    assert.ok(groundDistance(town.player.x, town.player.y, goal.x, goal.y) < 12, 'and she has come along');
  });

  test('whoever is still far away when a scene begins without him runs there, seen all the way', () => {
    const campaign = travelAt('evening');
    openStoryAt(campaign, 'st_big_one', 'first_ledge');
    const town = enterTown('watchtower_outpost', campaign);
    const senna = findPerson(town, 'wt_senna');
    const { x, y } = senna;
    Object.assign(senna, nearestGround(town.layout, 78, 65));
    senna.setOut({ isHurrying: true });
    const far = groundDistance(senna.x, senna.y, x, y);
    let last = { x: senna.x, y: senna.y };
    let seconds = 0;
    let isThere = false;
    playScene(town, 'st_big_one', () => {
      if (!isThere) {
        assert.ok(groundDistance(senna.x, senna.y, last.x, last.y) < 1.2 && senna.shownAs !== 0);
        last = { x: senna.x, y: senna.y };
        seconds += 1 / 30;
        isThere = groundDistance(senna.x, senna.y, x, y) < 0.5;
      }
    });
    assert.ok(isThere && seconds < far / 11, `${far.toFixed()} percent in ${seconds.toFixed(1)} s`);
  });

  test('children do not play tag in front of people who talk, nor stand inside each other to listen', () => {
    const campaign = travelAt('day');
    openStoryAt(campaign, 'st_one_goat', 'weight');
    const town = enterTown('banaue_aerie', campaign);
    const [first, second] = [findPerson(town, 'child_0'), findPerson(town, 'child_1')];
    let closest = Infinity;
    playScene(town, 'st_one_goat', () => {
      if (!first.moving && !second.moving) closest = Math.min(closest, groundDistance(first.x, first.y, second.x, second.y));
    });
    assert.ok(closest > 1, `${closest}`);
  });
});

describe('lamps that stories change', () => {
  const key = `${LAMP.x},${LAMP.y}`;
  const enter = (hour, ...chosen) => {
    const campaign = travelAt(hour);
    if (chosen.length > 0) endStory(campaign, TEST_STORY.id, ...chosen);
    return enterTown(PORT, campaign);
  };

  test('the lamplighter lights the lamps of his round', () => {
    const town = enter('day');
    turnTo(town, 'evening');
    wait(town, 3);
    assert.equal(town.stage.shown.get(key), 0, 'out until he comes');
    wait(town, 150);
    assert.equal(town.stage.shown.get(key), 1);
  });

  test('but not one that a story has put out, neither that evening nor after a visit to a shop', () => {
    const town = enter('day', 'dark');
    turnTo(town, 'evening');
    wait(town, 150, () => assert.equal(town.stage.shown.get(key), 0));
    const again = enterTown(PORT, town.game.campaign);
    wait(again, 60, () => assert.equal(again.stage.shown.get(key), 0));
    const others = [...again.stage.shown].filter(([lamp]) => lamp !== key);
    assert.ok(others.some(([, share]) => share === 1), 'all the others are his');
    turnTo(again, 'night');
    wait(again, 20, () => assert.equal(again.stage.shown.get(key), 0));
  });

  test('and he lights it again as soon as the story does', () => {
    const town = enter('day', 'again');
    turnTo(town, 'evening');
    wait(town, 3);
    assert.equal(town.stage.shown.get(key), 0);
    wait(town, 150);
    assert.equal(town.stage.shown.get(key), 1);
  });

  test('a story that ends while Tala is there puts a lamp out, or lights it, under her eyes', () => {
    const town = enter('night');
    assert.equal(town.stage.shown.get(key), 1);
    endStory(town.game.campaign, TEST_STORY.id, 'dark');
    town.refresh();
    wait(town, 5);
    assert.equal(town.stage.shown.get(key), 0);
    endStory(town.game.campaign, TEST_STORY.id, 'again');
    town.refresh();
    wait(town, 5);
    assert.equal(town.stage.shown.get(key), 1);
  });
});

describe('stories in the areas', () => {
  test('where no ways are named, every path leads out of sight, and begins on the ground', () => {
    for (const { id } of Object.values(AREAS)) {
      const town = enterTown(id, travelAt('day'));
      town.life.ways = null; // the named ones are checked in town-days.test.mjs
      for (const [name, [at, into]] of Object.entries(town.getWays())) {
        const label = `${id}: ${name}`;
        assert.ok(isWalkable(CITY_LAYOUTS[id], ...at), label);
        const [step] = [{ x: at[0], y: at[1] }];
        const way = { at: step, into: { x: into[0], y: into[1] } };
        if (isOverEdge(way)) assert.deepEqual(way.into, findWayOut(step, TOWN_SCENES[id].people), label);
      }
    }
  });

  test('somebody whom a story brings there comes in by a way, and leaves by one', () => {
    for (const { id } of Object.values(AREAS)) {
      const campaign = travelAt('day');
      endStory(campaign, TEST_STORY.id, 'visit');
      const town = enterTown(id, campaign);
      assert.equal(findPerson(town, 'visitor'), undefined, id);
      turnTo(town, 'evening');
      watch(town, `${id}, evening`);
      const visitor = findPerson(town, 'visitor');
      const { x, y } = CITY_LAYOUTS[id].spawn;
      assert.ok(visitor && groundDistance(visitor.x, visitor.y, x, y) < 0.5, id);
      turnTo(town, 'night');
      watch(town, `${id}, night`);
      assert.ok(!listSeen(town).includes(visitor), id);
    }
  });
});
