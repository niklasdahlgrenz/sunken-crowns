import { HURRY, LATE, getPlaceKey } from '../cityWalkEngine.js';
import { findPath, groundDistance } from '../data/cityLayouts.js';
import { PEOPLE_SIZE, getPeopleFactor } from './figureModel.js';
import { UP, groundPoint, toPainting } from './perspective.js';

// How people come and go while the player watches: through a door, up a stair or over the edge of the picture, and on foot
// all the way. Nobody appears or fades in the middle of the street. The hours (data/routines.js) and the stories
// (storyProgress.js) say what somebody does now and where; Comings, below, sees to it that they get there.
//
// A town names these ways in its scene, as `life.ways`: { name: [[x, y], [x, y]] }, the last step on the ground, and the
// spot behind it where nobody can see them any more: in the dark of a doorway, where they fade, or so far beyond the edge
// that not even a hat is left in the picture. Everybody takes the way that is closest on foot, or the one that their
// `home` names. An area without such ways has its paths, see findWayOut().

const PACE = 7.4; // percent per second, of somebody on the way home
const RUN = 12; // and of children
const THROUGH = 0.55; // seconds that the step through a door takes
const NEXT = 0.45; // seconds between one who sets off and the next
const LAST = 2.6; // seconds until the last one has set off
const EDGE = 8; // percent: a path that ends this close to the edge of the picture leads over it
const GATE = 2.5; // and any other one through a gate, so many percent further up

/** How long a path is on foot. */
export function lengthOf(path, { x, y }) {
  let length = 0;
  for (const point of path) {
    length += groundDistance(x, y, point.x, point.y);
    ({ x, y } = point);
  }
  return length;
}

/**
 * The way that somebody takes from (or to) a place: { at, into, path, length }. `path` leads from the place to `at`,
 * around `people` who stand there.
 */
export function findWay(layout, ways, home, place, people) {
  const names = ways[home] ? [home] : Object.keys(ways);
  const all = names.map((name) => {
    const [at, into] = ways[name].map(([x, y]) => ({ x, y }));
    return { at, into, straight: groundDistance(place.x, place.y, at.x, at.y) };
  }).sort((a, b) => a.straight - b.straight);
  let best = null;
  for (const { at, into, straight } of all) {
    if (best && straight >= best.length) break; // finding a path takes time, and this one cannot be shorter
    const path = findPath(layout, place, at, people);
    const length = lengthOf(path, place);
    if (!best || length < best.length) best = { at, into, path, length };
  }
  return best;
}

/** Whether a way leads out of the picture, and not into a house. */
export const isOverEdge = ({ into }) => into.x < 0 || into.x > 100 || into.y > 100;

/** Whether nothing can be seen of somebody who stands there, from hat to boots. */
function isOutOfSight({ x, y }, sizes) {
  const size = PEOPLE_SIZE * getPeopleFactor(sizes, y);
  const [across, , depth] = groundPoint(x, y);
  const [, hat] = toPainting([across, UP[1] * size, depth + UP[2] * size]);
  const [left, right] = [-0.4, 0.4].map((side) => toPainting([across + side * size, 0, depth])[0]);
  return hat > 100 || right < 0 || left > 100;
}

/** The spot behind the end of a path: beyond the nearest edge of the picture, or in the dark of a gate. */
export function findWayOut({ x, y }, sizes) {
  const [[distance, right, down]] = [[x, -1, 0], [100 - x, 1, 0], [100 - y, 0, 1]].sort(([a], [b]) => a - b);
  if (distance > EDGE) return { x, y: y - GATE };
  const spot = { x, y };
  while (!isOutOfSight(spot, sizes)) Object.assign(spot, { x: spot.x + right, y: spot.y + down });
  return spot;
}

/** When the one who sets off as number `i` does so, in seconds. */
export const getDelay = (i) => Math.min(LAST, i * NEXT) + Math.random() * NEXT;

/** Moves a figure along its `path` for one moment. `pace` in percent per second, at the size people have where it is. */
export function goAlong(figure, dt, pace, sizes) {
  let left = pace * getPeopleFactor(sizes, figure.y) * dt;
  while (figure.path.length > 0 && left > 0) {
    const [goal] = figure.path;
    const length = groundDistance(figure.x, figure.y, goal.x, goal.y);
    const share = left < length ? left / length : 1; // also where a path has the same point twice
    figure.x += (goal.x - figure.x) * share;
    figure.y += (goal.y - figure.y) * share;
    left -= length;
    if (share === 1) figure.path.shift();
  }
}

/** Somebody on the way into the town or out of it. `figure.shownAs` says how much of them can be seen. */
export class Passage {
  /**
   * `getWay` returns a way as findWay() does. It is asked as soon as somebody sets off, so that the paths of a whole town
   * are not looked for in one frame. Whoever comes starts in the doorway, whoever leaves where they are.
   */
  constructor(figure, getWay, { isLeaving = false, delay = 0, pace = PACE, sizes = null } = {}) {
    Object.assign(this, { figure, getWay, isLeaving, delay, pace, sizes, age: 0 });
    // Whatever somebody was doing, they do it no longer.
    Object.assign(figure, { path: [], arm: 0, held: 0, nod: 0, bend: 0 });
    if (!isLeaving) figure.shownAs = 0;
  }

  setOff() {
    const { figure, isLeaving } = this;
    this.way = this.getWay();
    const { at, into, path } = this.way;
    this.hasDoor = !isOverEdge(this.way);
    figure.isInFront = undefined;
    if (isLeaving) {
      figure.path = this.hasDoor ? [...path] : [...path, into];
      return;
    }
    Object.assign(figure, this.hasDoor ? into : { ...into, path: [at], shownAs: 1 });
    figure.lookAt(at.x);
  }

  /** One moment. True as soon as they are through: gone, or standing on the first step inside the town. */
  update(dt) {
    const { figure, isLeaving } = this;
    this.delay -= dt;
    if (this.delay > 0) {
      figure.animate(dt, 0, 0);
      return false;
    }
    if (!this.way) this.setOff();
    const { way } = this;
    if (figure.path.length > 0) {
      figure.shownAs = Math.min(1, (figure.shownAs ?? 1) + dt * 2); // of somebody who turned back in a doorway
      const [fromX, fromY] = [figure.x, figure.y];
      goAlong(figure, dt, figure.errand?.isLate ? LATE : this.pace, this.sizes);
      figure.animate(dt, figure.x - fromX, figure.y - fromY);
      return figure.path.length === 0 && !this.hasDoor;
    }
    this.start ??= { x: figure.x, y: figure.y };
    // The step through the door. The doorway belongs to a house, but whoever stands in it is not behind the house.
    const [from, to] = isLeaving ? [this.start, way.into] : [way.into, way.at];
    const seconds = Math.max(THROUGH, groundDistance(from.x, from.y, to.x, to.y) / this.pace);
    this.age = Math.min(1, this.age + dt / seconds);
    const [x, y] = [from.x + (to.x - from.x) * this.age, from.y + (to.y - from.y) * this.age];
    figure.isInFront = this.age < 1;
    figure.shownAs = isLeaving ? 1 - this.age : this.age;
    figure.animate(dt, x - figure.x, y - figure.y);
    Object.assign(figure, { x, y });
    return this.age === 1;
  }
}

/** What a figure takes over from another one of the same person: with other work somebody is another figure. */
const pickPose = ({ x, y, facing, shownFacing, flipX, shownAs, path }) => ({ x, y, facing, shownFacing, flipX, shownAs, path });

/**
 * Who is in a town, and who is on the way in or out. Whenever the hour or a story may have changed something, settle()
 * everybody between open() and close(): whoever does the same as before goes on with it, whoever has another place walks
 * there, whoever is new comes in, and whoever is no longer among them leaves.
 */
export class Comings {
  /** `getWays()` returns the ways of the town, `getStanding()` the people to walk around; `sizes`: see getPeopleFactor(). */
  constructor({ layout, sizes = null, getWays, getStanding }) {
    Object.assign(this, { layout, sizes, getWays, getStanding });
    this.figures = new Map(); // id -> who is in the town
    this.passages = [];
  }

  /**
   * `isWatched`: the player sees it, or else everybody is where they belong at once. `isNewHour`: a town changes its day,
   * one after the other and at their own pace; for a story they hurry. `isCalled(id)`: a story is waiting for somebody.
   */
  open({ isWatched, isNewHour, isCalled }) {
    Object.assign(this, { isWatched, isNewHour, isCalled, expected: new Set(), count: 0 });
    if (!isWatched) this.passages = [];
  }

  /** The figure for a plan, of the class `Kind` (see Resident), or null as long as somebody is on the way into the town. */
  settle(plan, Kind) {
    const { id, spriteKey } = plan;
    this.expected.add(id);
    const passage = this.passages.find(({ figure }) => figure.id === id);
    const before = passage?.figure ?? this.figures.get(id);
    const isSame = before?.constructor === Kind && before.spriteKey === spriteKey;
    if (isSame && !passage?.isLeaving && before.placeKey === getPlaceKey(plan)) {
      before.learn(plan);
      return passage ? null : before;
    }
    if (!this.isWatched) return this.admit(new Kind(plan, this));

    const isHurrying = !this.isNewHour || this.isCalled(id);
    const delay = isHurrying ? 0 : getDelay(this.count++);
    if (isSame) before.take(plan);
    const figure = isSame ? before : new Kind(plan, this);
    if (before && !isSame) Object.assign(figure, pickPose(before));
    if (before && (!passage || passage.isLeaving)) { // whoever is on the way out turns back
      this.passages = this.passages.filter((other) => other !== passage);
      figure.setOut({ delay, isHurrying });
      return this.admit(figure);
    }
    figure.setOut({ isHurrying });
    if (passage) passage.figure = figure;
    else this.send(figure, { delay, isHurrying });
    return null;
  }

  admit(figure) {
    this.figures.set(figure.id, figure);
    return figure;
  }

  /** Into the town, to where the figure's errand begins, or out of it. */
  send(figure, { isLeaving = false, delay, isHurrying = false }) {
    const { layout, sizes, passages } = this;
    const getWay = () => findWay(layout, this.getWays(), figure.plan.home, isLeaving ? figure : figure.errand, this.getStanding());
    const pace = figure.isChild ? RUN : isHurrying ? HURRY : PACE;
    passages.push(new Passage(figure, getWay, { isLeaving, delay, pace, sizes }));
  }

  /** `company`: the sprites of those who walk with Tala now. Whoever has just joined her does not walk away as well. */
  close(company = []) {
    const isGone = ({ id }) => !this.expected.has(id);
    const comers = this.passages.filter(({ isLeaving, figure }) => !isLeaving && isGone(figure));
    const seen = [...this.figures.values(), ...comers.filter(({ way }) => way).map(({ figure }) => figure)];
    const leavers = seen.filter((figure) => isGone(figure) && !company.includes(figure.spriteKey));
    for (const id of [...this.figures.keys()]) if (!this.expected.has(id)) this.figures.delete(id);
    this.passages = this.passages.filter((passage) => !comers.includes(passage));
    if (!this.isWatched) return;
    leavers.forEach((figure, i) => this.send(figure, { isLeaving: true, delay: this.isNewHour ? getDelay(i) : 0 }));
    const speaker = this.isNewHour && leavers.find(({ plan }) => plan.bye);
    if (speaker) speaker.say(speaker.plan.bye);
  }

  /**
   * One moment. Returns the passages of those who are through. Nobody sets off before `isDrawn(figure)`: they would turn up in
   * the middle of the way. And nobody comes in as long as somebody with the same face is on the way out.
   */
  update(dt, isDrawn) {
    const isDouble = ({ way, isLeaving, figure }) =>
      !way && !isLeaving && this.passages.some((other) => other.isLeaving && other.figure.spriteKey === figure.spriteKey);
    const through = this.passages.filter((passage) => isDrawn(passage.figure) && !isDouble(passage) && passage.update(dt));
    this.passages = this.passages.filter((passage) => !through.includes(passage));
    for (const { isLeaving, figure } of through) if (!isLeaving) this.admit(figure);
    return through;
  }
}
