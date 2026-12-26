// The days of the people in the towns: where everybody is at every hour, how they come and go, and the lamplighters.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { installStorage } from './helpers/browserless.mjs';
import { enterTown, findPerson, wait } from './helpers/town.mjs';
import { AREAS } from '../src/data/areas.js';
import { CITY_LAYOUTS, findPath, groundDistance, isWalkable, nearestGround } from '../src/data/cityLayouts.js';
import { atHour, whoIsOut } from '../src/data/routines.js';
import { CAST } from '../src/data/spriteCast.js';
import { HOURS } from '../src/data/townHours.js';
import { loadAllTownScenes } from '../src/data/townScenes.js';
import { TOWNSFOLK } from '../src/data/townsfolk.js';
import { WORLD_CITIES } from '../src/data/worldData.js';
import { Passage, findWay, isOverEdge } from '../src/town/comings.js';
import { PEOPLE_SIZE, getPeopleFactor } from '../src/town/figureModel.js';
import { LampRound, findLamp, isRound, readStops } from '../src/town/lampRound.js';
import { UP, groundPoint, toPainting } from '../src/town/perspective.js';
import { TownLife } from '../src/town/townLife.js';

const TOWN_SCENES = await loadAllTownScenes();

installStorage();
const { CampaignState } = await import('../src/state.js');

/** A new game at an hour of the day. */
const beginAt = (hour) => {
  const campaign = new CampaignState();
  campaign.persist = false;
  campaign.world.hour = hour;
  return campaign;
};

const SCENES = [...WORLD_CITIES, ...Object.values(AREAS)]; // the towns and the areas around them
const GAP = 3.2; // how far apart two people stand at least; what lies behind counts less, as on the painting
const PASSING = 2; // the same where somebody only passes: even there they pause for a moment
const gapOf = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 0.6);
const lifeOf = (id) => TOWN_SCENES[id].life ?? {};
const getPeople = (id) => [...(TOWNSFOLK[id] ?? []), ...(lifeOf(id).workers ?? [])];
const getChildren = (id, hour) => {
  const { children } = lifeOf(id);
  return children && atHour({ hours: { night: null }, ...children }, hour);
};
const getPlaces = ({ x, y, route = [{ x, y }] }) => readStops(route);
/** Where a quest giver or card player stands at an hour. */
const getPost = (id, spot, hour) => ({ ...spot, ...lifeOf(id).regulars?.[spot.id]?.hours[hour] });
const forEveryHour = (visit) => {
  for (const city of SCENES) for (const hour of HOURS) visit(city, hour, CITY_LAYOUTS[city.id], `${city.id}, ${hour}`);
};

describe('everybody has a place', () => {
  test('on ground that carries them, at every hour', () => {
    forEveryHour(({ id }, hour, layout, when) => {
      for (const person of whoIsOut(getPeople(id), hour)) {
        // Whoever stands at an anvil or a counter may lean over the edge of the ground a little; nobody else.
        const reach = person.route ? 0.8 : 2.5;
        for (const { x, y } of getPlaces(person)) {
          const ground = isWalkable(layout, x, y) ? { x, y } : nearestGround(layout, x, y);
          assert.ok(Math.hypot(ground.x - x, ground.y - y) < reach, `${when}: ${person.id} at ${x}, ${y}, ground at ${ground.x}, ${ground.y}`);
        }
      }
      const { route = [] } = getChildren(id, hour) ?? {};
      for (const [x, y] of route) assert.ok(isWalkable(layout, x, y), `${when}: children at ${x}, ${y}`);
    });
  });

  test('of their own: nobody stands in somebody else, whoever is there', () => {
    const crowded = [];
    forEveryHour((city, hour, layout, when) => {
      const posts = city.spots.filter(({ kind }) => kind === 'npc');
      const regulars = posts.flatMap((spot) => {
        const now = getPost(city.id, spot, hour);
        return now.x === spot.x && now.y === spot.y ? [spot] : [spot, now]; // on the flat stage they stay
      });
      const out = whoIsOut(getPeople(city.id), hour);
      const places = [
        ...regulars.map(({ id, x, y }) => ({ id, x, y })),
        ...out.flatMap((person) => getPlaces(person).map(({ x, y, wait }) => ({ id: person.id, x, y, isPassing: person.route?.length > 2 && wait === undefined && !Array.isArray(person.route[0]) }))),
      ];
      places.forEach((a, i) => places.slice(i + 1).forEach((b) => {
        const isSuccessor = AREAS[city.id] && gapOf(a, b) === 0 && [a, b].every(({ id }) => posts.some((spot) => spot.id === id)); // one goes, the other comes
        if (a.id !== b.id && !isSuccessor && gapOf(a, b) < (a.isPassing || b.isPassing ? PASSING : GAP)) crowded.push(`${when}: ${a.id} (${a.x}, ${a.y}) and ${b.id} (${b.x}, ${b.y}): ${gapOf(a, b).toFixed(1)}`);
      }));
    });
    assert.deepEqual(crowded, []);
  });

  test('and strollers keep clear of what there is to find or to enter, at the other hours as well', () => {
    const hiding = [];
    forEveryHour((city, hour, layout, when) => {
      const places = [...city.spots, ...(city.secrets ?? [city.secretSpot, ...city.extraSecrets])];
      for (const { id, route } of whoIsOut(TOWNSFOLK[city.id], hour)) {
        for (const { x, y, wait } of route) {
          for (const place of places) if (wait > 0 && gapOf({ x, y }, place) < GAP) hiding.push(`${when}: ${id} at ${x}, ${y} hides ${place.id}`);
        }
      }
    });
    assert.deepEqual(hiding, []);
  });

  test('and nobody walks through somebody who stands, unless the ground is too narrow for two', () => {
    const through = [];
    forEveryHour((city, hour, layout, when) => {
      const people = whoIsOut(getPeople(city.id), hour);
      const standing = [
        ...city.spots.filter(({ kind }) => kind === 'npc').map((spot) => getPost(city.id, spot, hour)),
        ...people.flatMap((person) => getPlaces(person).filter(({ wait }) => wait > 0 || !(person.route?.length > 1)).map(({ x, y }) => ({ id: person.id, x, y }))),
      ];
      for (const person of people) {
        const stops = getPlaces(person);
        stops.forEach((from, i) => {
          const to = stops[(i + 1) % stops.length];
          const others = standing.filter(({ id, x, y }) => id !== person.id && [from, to].every((end) => groundDistance(x, y, end.x, end.y) > 2.2));
          let at = from;
          for (const goal of findPath(layout, from, to, others)) {
            for (let share = 0; share <= 1; share += 0.05) {
              const [x, y] = [at.x + (goal.x - at.x) * share, at.y + (goal.y - at.y) * share];
              for (const other of others) if (groundDistance(x, y, other.x, other.y) < 1) through.push(`${when}: ${person.id}, ${other.id}`);
            }
            at = goal;
          }
        });
      }
    });
    // On top of the wall there is room for one.
    assert.deepEqual([...new Set(through)], ['morning', 'day', 'evening'].map((hour) => `watchtower_outpost, ${hour}: tf_garrick, wt_ansel`));
  });

  test('whoever sets off sees who stands there just then', () => {
    const { life } = TOWN_SCENES.port_solis;
    const isAround = ({ path, x, y }, other) => [{ x, y }, ...path].every((spot) => groundDistance(spot.x, spot.y, other.x, other.y) > 1.2);
    const solis = enterTown('port_solis', beginAt('day'));
    Object.assign(solis.player, { x: 33.4, y: 50.8 });
    const pell = findPerson(solis, 'tf_pell');
    pell.setOff();
    assert.ok(pell.path.length > 2 && isAround(pell, solis.player), JSON.stringify(pell.path));

    const crate = { x: 72, y: 87 };
    const layout = CITY_LAYOUTS.port_solis;
    const town = new TownLife({ ...life, workers: [{ ...life.workers[0], route: [[66, 90], [78, 84]] }] }, layout);
    town.gather({ findPlace: (plan) => plan, settle: (plan, Kind) => new Kind(plan, { layout, getStanding: () => [crate] }) });
    const [worker] = town.workers;
    worker.leave();
    assert.ok(worker.path.length > 1 && isAround(worker, crate), JSON.stringify(worker.path));
  });

  test('and nobody is there twice, or looks like somebody else', () => {
    forEveryHour((city, hour, layout, when) => {
      const { dress = {} } = lifeOf(city.id);
      const people = whoIsOut(getPeople(city.id), hour);
      const looks = [
        ...people.map(({ id, spriteKey }) => dress[id] ?? spriteKey),
        ...city.spots.filter(({ kind }) => kind === 'npc').map(({ spriteKey }) => spriteKey),
        ...(getChildren(city.id, hour)?.spriteKeys ?? []),
      ];
      const twice = looks.filter((key, i) => looks.indexOf(key) !== i);
      // Dorian and other rivals have one spot for every chapter; the engine shows one of them.
      assert.deepEqual(twice.filter((key) => people.some((person) => (dress[person.id] ?? person.spriteKey) === key)), [], when);
      assert.ok(people.every(({ spriteKey }) => CAST[spriteKey]), when);
    });
  });
});

describe('nobody who is needed is ever missing', () => {
  test('quest givers and card players are moved, never taken away, and stand where Tala can reach them', () => {
    for (const { id, spots } of SCENES) {
      const layout = CITY_LAYOUTS[id];
      for (const [spotId, { hours }] of Object.entries(lifeOf(id).regulars ?? {})) {
        assert.equal(spots.find((spot) => spot.id === spotId)?.kind, 'npc', `${id}: ${spotId}`);
        for (const [hour, change] of Object.entries(hours)) {
          assert.ok(HOURS.includes(hour) && change, `${id}: ${spotId}, ${hour}`);
          if (change.x === undefined) continue;
          assert.ok(isWalkable(layout, change.x, change.y), `${id}: ${spotId}, ${hour}`);
          assert.ok(findPath(layout, layout.spawn, change).length > 0, `${id}: ${spotId}, ${hour}`);
        }
      }
    }
  });

  test('who talks to somebody finds them, and three people at least have a day of their own, or one in an area', () => {
    for (const { id } of SCENES) {
      const people = getPeople(id);
      for (const hour of HOURS) {
        const out = whoIsOut(people, hour);
        for (const person of out) if (person.with) assert.ok(out.some((other) => other.id === person.with), `${id}: ${person.id}, ${hour}`);
      }
      if (AREAS[id]) {
        const everybody = [...people, ...Object.values(lifeOf(id).regulars ?? {})];
        assert.ok(everybody.some(({ hours = {} }) => Object.values(hours).some((change) => change === null || change.x !== undefined || change.route)), id);
        continue;
      }
      const isElsewhere = ({ hours = {} }) => Object.values(hours).some((change) => change && (change.route || change.x !== undefined || change.lines));
      assert.ok(people.filter(isElsewhere).length >= 3, id);
    }
  });

  test('what they say fits into a bubble', () => {
    for (const { life = {} } of SCENES.map(({ id }) => TOWN_SCENES[id])) {
      const said = [...(life.workers ?? []), life.children ?? {}].flatMap((person) => [person, ...Object.values(person.hours ?? {})]).filter(Boolean)
        .flatMap(({ lines = [], shouts = [], call, bye }) => [...lines, ...shouts, call, bye]).filter(Boolean);
      const greetings = Object.values(life.regulars ?? {}).flatMap(({ hours }) => Object.values(hours).map(({ greeting }) => greeting)).filter(Boolean);
      for (const line of [...said, ...greetings]) assert.ok(line.length <= 110 && !/['"]/.test(line), line);
    }
  });
});

describe('coming and going', () => {
  test('every town has ways out: a step on the ground, and one behind it that nobody can walk to', () => {
    for (const { id } of SCENES) {
      const { ways = {} } = lifeOf(id);
      const isLeft = getPeople(id).some(({ hours = {} }) => Object.values(hours).includes(null));
      assert.ok(Object.keys(ways).length >= (AREAS[id] ? Number(isLeft) : 3), id);
      for (const [name, [[x, y], [beyondX, beyondY]]] of Object.entries(ways)) {
        assert.ok(isWalkable(CITY_LAYOUTS[id], x, y), `${id}: ${name}`);
        assert.ok(!isWalkable(CITY_LAYOUTS[id], beyondX, beyondY), `${id}: ${name}`);
        const isEdge = isOverEdge({ into: { x: beyondX, y: beyondY } });
        assert.ok(isEdge || groundDistance(x, y, beyondX, beyondY) < 6, `${id}: ${name}`);
        // Whoever goes over the edge does not fade: they have to be out of the picture from hat to boots.
        if (!isEdge) continue;
        const size = PEOPLE_SIZE * getPeopleFactor(TOWN_SCENES[id].people, beyondY);
        const [groundX, , groundZ] = groundPoint(beyondX, beyondY);
        const [, hat] = toPainting([groundX, UP[1] * size, groundZ + UP[2] * size]);
        const [from, to] = [-0.4, 0.4].map((half) => toPainting([groundX + size * half, 0, groundZ])[0]);
        assert.ok(hat > 100 || to < 0 || from > 100, `${id}: ${name} ends in the picture, hat at ${hat}, from ${from} to ${to}`);
      }
      for (const { id: personId, home } of getPeople(id)) assert.ok(!home || ways[home], `${id}: ${personId}`);
    }
  });

  test('everybody can reach one from wherever they are, within half a minute', () => {
    const FAR = 7.4 * 30;
    forEveryHour(({ id }, hour, layout, when) => {
      const { ways } = lifeOf(id);
      if (!ways) return; // an area that nobody leaves
      const everybody = [...whoIsOut(getPeople(id), hour), { id: 'children', ...getChildren(id, hour) }];
      for (const person of everybody) {
        if (person.id === 'children' && !person.route) continue;
        for (const place of getPlaces(person)) {
          const way = findWay(layout, ways, person.home, place);
          assert.ok(way.path.length > 0 && way.length < FAR, `${when}: ${person.id} needs ${way.length}`);
          const end = way.path.at(-1);
          assert.ok(groundDistance(end.x, end.y, way.at.x, way.at.y) < 0.6, `${when}: ${person.id}`);
        }
      }
    });
  });

  const createFigure = (x, y) => ({ x, y, path: [], shownAs: 1, lookAt() {}, animate(dt, dx, dy) { this.moved = Math.hypot(dx, dy); } });
  const layout = CITY_LAYOUTS.port_solis;
  const { ways } = lifeOf('port_solis');

  test('whoever leaves can be seen until they are in the door, and gets there without a jump', () => {
    const figure = createFigure(28, 57);
    const way = findWay(layout, ways, undefined, figure);
    assert.deepEqual([way.at.x, way.at.y], ways.inn[0]);
    const passage = new Passage(figure, () => way, { isLeaving: true, delay: 0.5 });
    let steps = 0;
    while (!passage.update(1 / 30)) {
      assert.ok(figure.moved < 1.2, `a step of ${figure.moved}`);
      if (figure.shownAs < 1) assert.ok(groundDistance(figure.x, figure.y, way.at.x, way.at.y) < 4, 'faded in the street');
      assert.ok(++steps < 1000);
    }
    assert.equal(figure.shownAs, 0);
    assert.ok(Math.abs(figure.x - way.into.x) + Math.abs(figure.y - way.into.y) < 1e-6);
  });

  test('over the edge of the picture they walk without fading, out and in', () => {
    const figure = createFigure(24, 92);
    const way = findWay(layout, ways, 'market', figure);
    const leaving = new Passage(figure, () => way, { isLeaving: true });
    while (!leaving.update(1 / 30)) assert.equal(figure.shownAs, 1);
    assert.ok(groundDistance(figure.x, figure.y, ...ways.market[1]) < 0.01);
    const coming = new Passage(figure, () => way, {});
    assert.equal(figure.shownAs, 0, 'nobody is seen before they set off');
    while (!coming.update(1 / 30)) assert.equal(figure.shownAs, 1);
    assert.deepEqual([figure.x, figure.y], ways.market[0]);
  });

  test('whoever turns back on the way in is fully there again on the way out', () => {
    const figure = Object.assign(createFigure(22, 60), { shownAs: 0.3 });
    const passage = new Passage(figure, () => findWay(layout, ways, 'market', figure), { isLeaving: true });
    for (let t = 0; t < 1; t += 1 / 30) passage.update(1 / 30);
    assert.equal(figure.shownAs, 1);
  });

  test('a quest giver whose hour changes twice on the way ends up where the last hour has them', () => {
    const campaign = beginAt('night');
    const town = enterTown('banaue_aerie', campaign);
    const tomas = findPerson(town, 'spot_tomas');
    campaign.passTime('morning');
    town.refresh();
    wait(town, 4);
    assert.ok(groundDistance(tomas.x, tomas.y, 24, 74) > 1, 'he is on his way');
    campaign.passTime('day');
    town.refresh();
    wait(town, 30);
    assert.equal(findPerson(town, 'spot_tomas'), tomas);
    assert.ok(groundDistance(tomas.x, tomas.y, 24, 74) < 0.5, `${tomas.x}, ${tomas.y}`);
  });

  test('Tala does not walk up to somebody who has gone home', () => {
    const campaign = beginAt('evening');
    const town = enterTown('port_solis', campaign);
    const [person] = town.people.filter(({ plan }) => plan.hours?.night === null);
    town.walk = { path: [], target: person };
    town.refresh();
    assert.equal(town.walk.target, person, 'still there');
    campaign.passTime('night');
    town.refresh();
    assert.equal(town.walk, null);
  });

  test('whoever comes steps out of the door, and one with a home comes from there', () => {
    const figure = createFigure(50, 60);
    const way = findWay(layout, ways, 'ship', { x: 50, y: 60 });
    const passage = new Passage(figure, () => way, {});
    assert.equal(figure.shownAs, 0);
    passage.update(1e-6);
    assert.ok(groundDistance(figure.x, figure.y, ...ways.ship[1]) < 0.01);
    while (!passage.update(1 / 30));
    assert.deepEqual([figure.x, figure.y, figure.shownAs], [...ways.ship[0], 1]);
  });
});

describe('the lamplighters', () => {
  const rounds = WORLD_CITIES.flatMap(({ id }) => {
    const lighters = whoIsOut(getPeople(id), 'evening').filter(({ route }) => isRound(route));
    return lighters.map((person) => ({ id, person, stops: readStops(person.route) }));
  });

  test('there is one in every town with lamps on posts or walls, only in the evening', () => {
    assert.deepEqual(rounds.map(({ id }) => id), ['port_solis', 'observatory_quarter', 'mist_hollow', 'stormwall_bastion']);
    for (const { id } of WORLD_CITIES) {
      for (const hour of ['morning', 'day', 'night']) assert.ok(!whoIsOut(getPeople(id), hour).some(({ route }) => isRound(route)), id);
    }
  });

  test('each lamp of a round is one of the scene, close to its stop, and is lit once', () => {
    for (const { id, stops } of rounds) {
      const lit = [];
      for (const { x, y, lights = [] } of stops) {
        for (const spot of lights) {
          const lamp = findLamp(TOWN_SCENES[id].windows, spot);
          assert.ok(Math.hypot(lamp.x - spot[0], lamp.y - spot[1]) < 0.05, `${id}: ${spot}`);
          assert.ok(['lantern', 'hearth'].includes(lamp.kind), `${id}: ${spot}`);
          assert.ok(Math.abs(lamp.x - x) < 12, `${id}: ${spot} is too far from ${x}, ${y}`);
          assert.ok(!lit.includes(lamp), `${id}: ${spot} twice`);
          // Out, its glass is dulled and nothing around it: a lamp has to say how large that is.
          const [glassX, glassY, w, h] = lamp.glass ?? [lamp.x, lamp.y, lamp.w, lamp.h];
          assert.ok(w > 0 && h > 0, `${id}: the glass of ${spot}`);
          if (lamp.on) assert.ok(TOWN_SCENES[id].things.some(({ name, float }) => name === lamp.on && float), `${id}: ${lamp.on}`);
          assert.ok(Math.abs(glassX - lamp.x) < 0.3 && Math.abs(glassY - lamp.y) < 0.6, `${id}: the glass of ${spot}`);
          lit.push(lamp);
        }
      }
    }
  });

  const windows = [{ x: 10, y: 10 }, { x: 20, y: 10 }, { x: 30, y: 10 }];
  const route = [[10, 50, { lights: [[10, 10]] }], [20, 50, { lights: [[20, 10], [30, 10]] }]];
  const follow = (done) => {
    const shares = new Map(windows.map((lamp) => [lamp, 1]));
    const figure = { x: 10, y: 50, path: [], moving: false, lookAt() {} };
    const round = new LampRound(figure, route, windows, (lamp, share) => shares.set(lamp, share), done);
    const wait = (seconds) => { for (let t = 0; t < seconds; t += 0.05) round.update(0.05); };
    return { figure, round, wait, getShares: () => windows.map((lamp) => shares.get(lamp)) };
  };

  test('the lamps go out, and catch one by one where somebody stands below them', () => {
    const { figure, round, wait, getShares } = follow(null);
    assert.deepEqual(getShares(), [1, 1, 1]);
    figure.moving = true;
    wait(1.2);
    assert.deepEqual(getShares(), [0, 0, 0], 'nobody has come to stand yet');
    figure.moving = false;
    wait(3);
    assert.deepEqual(getShares(), [1, 0, 0]);
    assert.equal(round.done, 1);
    figure.x = 20;
    wait(0.8);
    assert.ok(getShares()[1] > 0 && getShares()[2] === 0, 'one after the other');
    wait(3);
    assert.deepEqual(getShares(), [1, 1, 1]);
  });

  test('nothing burns before the lamplighter has come into town', () => {
    const { figure, wait, getShares } = follow(null);
    figure.shownAs = 0; // already at the first stop, but still to come in, see comings.js
    wait(4);
    assert.deepEqual(getShares(), [0, 0, 0]);
    figure.shownAs = 1;
    wait(4);
    assert.deepEqual(getShares(), [1, 0, 0]);
  });

  test('a visit to a shop does not begin the round anew, another evening does', () => {
    const campaign = beginAt('evening');
    const enter = (hour) => {
      campaign.world.hour = hour;
      return enterTown('port_solis', campaign);
    };
    const first = enter('evening');
    assert.ok(first.lampRound.waiting.size > 0);
    first.memory.lamps.port_solis.done = first.lampRound.stops.length; // all of it, while Tala was there
    assert.equal(enter('evening').lampRound.waiting.size, 0);
    enter('night');
    assert.ok(enter('evening').lampRound.waiting.size > 0);
  });

  test('a round that was begun goes on, and when the evening is over nothing stays dark', () => {
    const { round, wait, getShares } = follow(1);
    assert.deepEqual(getShares(), [1, 0, 0]);
    round.finish();
    wait(4);
    assert.deepEqual(getShares(), [1, 1, 1]);
    assert.ok(round.isOver);
    assert.deepEqual(follow(2).getShares(), [1, 1, 1], 'all of it done');
  });
});
