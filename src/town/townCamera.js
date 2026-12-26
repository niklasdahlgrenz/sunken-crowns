import { dampSpring } from '../cityWalkEngine.js';
import { DEPTH_STRETCH, groundDistance } from '../data/cityLayouts.js';
import { ASPECT } from './perspective.js';

// Where the camera of a living town looks: along with Tala, close in a conversation or at a door, and from far back, so
// that the whole painting stands there like a model, on arrival and whenever she rests for a while.
//
// A shot is { x, y, zoom, line }: the painted spot to follow, how close the camera is (1 is the usual view), and how
// far down the screen that spot is shown (0..1).

const VIEW_SHARE = 0.58; // how much of the painting's height is in view
const MIN_WIDTH = 0.36; // a narrow window still shows this much of its width
const WHOLE = 0.985; // the widest frame, so that the view never leaves the painting
const SOFT_EDGE = 6; // percent of the painting on which the camera slows down before the edge
const PLAYER_LINE = 0.6;
const LOOK_AHEAD = 0.16; // seconds of her way that the camera is ahead of Tala
const REST_AFTER = 5; // seconds
const FIRST_SIGHT = 2.6; // seconds until the camera leaves the wide view of an arrival
const JUMP = 5; // whoever is suddenly this far away did not walk there

// How fast the camera settles, see dampSpring: it arrives after about 5 / pace seconds.
const PACE = { follow: 5, land: 2.1, wake: 4.4, watch: 1.5, rest: 0.62 };

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const blend = (rate, dt) => 1 - Math.exp(-rate * dt);

/** What a stage of this size shows at zoom 1, as shares of the painting, and the zoom that shows the most. */
export function fitView(width, height) {
  const aspect = width / height / ASPECT;
  const high = Math.min(Math.max(VIEW_SHARE, MIN_WIDTH / aspect), WHOLE / aspect, WHOLE);
  const wide = high * aspect;
  return { wide, high, widest: Math.max(wide, high) / WHOLE };
}

/** Keeps a value between two edges and slows it down before it gets there. */
function settleBetween(value, low, high) {
  const middle = (low + high) / 2;
  const reach = Math.max(0, (high - low) / 2);
  const soft = Math.min(SOFT_EDGE, reach);
  const away = Math.abs(value - middle);
  if (soft === 0 || away >= reach + soft) return middle + Math.sign(value - middle) * reach;
  if (away <= reach - soft) return value;
  return middle + Math.sign(value - middle) * (away - (away - reach + soft) ** 2 / (4 * soft));
}

/**
 * The part of the painting that a shot shows, never beyond its edge: its middle in percent, its size in shares.
 * `covered`: how much of the stage's height a window hides at the bottom; there the edge may come into the picture.
 */
export function frameOf({ x, y, zoom, line = PLAYER_LINE, covered = 0 }, view) {
  const near = Math.max(zoom, view.widest);
  const [wide, high] = [view.wide / near, view.high / near];
  return {
    wide,
    high,
    x: settleBetween(x, wide * 50, 100 - wide * 50),
    y: settleBetween(y + (0.5 - line) * high * 100, high * 50, 100 - (0.5 - covered) * high * 100),
  };
}

export class TownCamera {
  /** `near` and `far`: the zoom while Tala walks at the front and at the back; `wide`: 1 shows the whole town. */
  constructor({ near = 1, far = 1.1, wide = 1 } = {}) {
    this.look = { near, far, wide };
    this.view = fitView(ASPECT, 1);
    this.shot = { x: 50, y: 58, zoom: 1, line: PLAYER_LINE, covered: 0 };
    this.speed = { x: 0, y: 0, zoom: 0, line: 0, covered: 0 };
    this.lead = { x: 0, y: 0 };
    this.mode = 'follow'; // or 'arrive' or 'rest', the two wide views
    this.pace = PACE.follow;
    this.idle = 0;
    this.clock = 0;
    this.restsFor = Infinity; // seconds, of the wide view 'rest'
  }

  get isWide() {
    return this.mode !== 'follow';
  }

  arrive() {
    this.mode = 'arrive';
    this.clock = 0;
  }

  /** Steps back to show the whole town for some seconds: something goes on that is larger than Tala. */
  watch(seconds, pace = PACE.watch) {
    Object.assign(this, { mode: 'rest', pace, clock: 0, idle: 0, restsFor: seconds });
  }

  /** The player did something: whatever wide view there is ends at once. */
  wake() {
    this.idle = 0;
    this.leaveWideView(PACE.wake);
  }

  leaveWideView(pace) {
    if (!this.isWide) return;
    this.mode = 'follow';
    this.pace = pace;
  }

  /**
   * One step of time; a step of a second or more is a cut. `close` is a shot somebody else asks for, with a pace of its
   * own. `isIdle`: nothing is going on; `isQuiet`: nobody speaks either; `isReady`: the player can see the town;
   * `isCalm`: no travelling, because the player asked for reduced motion.
   */
  update(dt, player, { close = null, isIdle = false, isQuiet = false, isReady = true, isCalm = false } = {}) {
    const last = this.lastPlace ?? player;
    const isJump = groundDistance(last.x, last.y, player.x, player.y) > JUMP;
    this.lastPlace = { x: player.x, y: player.y };
    if (isJump || close || player.moving) this.wake();
    this.watchClock(dt, { isIdle, isQuiet, isReady, isCalm });

    const goal = close ?? (this.isWide && !isCalm ? this.getWideShot() : this.getWalkingShot(player, dt));
    if (close) this.pace = close.pace;
    else if (this.mode === 'follow') this.pace += (PACE.follow - this.pace) * blend(1.1, dt);
    if (isJump || dt >= 1) this.cut(goal);
    else this.glide(goal, dt);
  }

  watchClock(dt, { isIdle, isQuiet, isReady, isCalm }) {
    if (this.mode === 'arrive') {
      if (isReady) this.clock += dt;
      if (this.clock > FIRST_SIGHT) this.leaveWideView(PACE.land);
    } else if (this.mode === 'rest') {
      this.clock += dt;
      if (this.clock > this.restsFor) this.leaveWideView(PACE.land);
    } else {
      this.idle = isIdle ? this.idle + dt : 0;
      if (this.idle < REST_AFTER || !isQuiet || isCalm) return;
      this.watch(Infinity, PACE.rest);
    }
  }

  /** The whole town. The eye wanders a little, so that near and far slide past each other as in a paper theatre. */
  getWideShot() {
    const zoom = this.view.widest * this.look.wide;
    // What a narrow or a very wide window cannot show at once passes by slowly.
    const aside = (size) => Math.max(9, 50 - (size / zoom) * 50 + SOFT_EDGE);
    const time = this.clock * 0.14;
    return {
      x: 50 + Math.sin(time) * aside(this.view.wide),
      y: 58 + Math.sin(time * 0.77) * (aside(this.view.high) - 5),
      zoom,
      line: PLAYER_LINE,
    };
  }

  getWalkingShot({ x, y, vx, vy, moving }, dt) {
    // Following takes 2 / pace seconds; what the camera is ahead of her comes on top of that.
    const ahead = moving ? 2 / PACE.follow + LOOK_AHEAD : 0;
    const share = blend(2.2, dt);
    this.lead.x += (vx * ahead - this.lead.x) * share;
    this.lead.y += ((vy / DEPTH_STRETCH) * ahead - this.lead.y) * share;
    const { near, far } = this.look;
    const zoom = far + (near - far) * clamp((y - 32) / 48, 0, 1);
    return { x: x + this.lead.x, y: y + this.lead.y, zoom, line: PLAYER_LINE };
  }

  cut(goal) {
    for (const key of Object.keys(this.shot)) {
      this.shot[key] = goal[key] ?? 0;
      this.speed[key] = 0;
    }
  }

  /** Zoom changes by shares, not by amounts, so that coming closer looks equally fast all the way. */
  glide(goal, dt) {
    const { shot, speed, pace } = this;
    for (const key of ['x', 'y', 'line', 'covered']) {
      [shot[key], speed[key]] = dampSpring(shot[key], speed[key], goal[key] ?? 0, pace, dt);
    }
    const [zoom, zoomSpeed] = dampSpring(Math.log(shot.zoom), speed.zoom, Math.log(goal.zoom), pace, dt);
    shot.zoom = Math.exp(zoom);
    speed.zoom = zoomSpeed;
  }
}
