import * as THREE from 'three';
import { prefersReducedMotion, settings } from './settings.js';

// The isometric camera. It frames the whole island between the HUD panels, turns in quarter steps, leans toward the
// acting unit, and carries the big gestures: the opening sweep, the slow orbit, screen shake and impact punches.

const VIEW_HEIGHT = 10.4; // world units visible vertically at zoom 1
const DEFAULT_YAW = Math.PI / 4;
const QUARTER_TURN = Math.PI / 2;
const DISTANCE = 22;
const HUD_INSETS = { top: 80, bottom: 62, side: 24 }; // CSS pixels taken by the turn strip and the command dock
const PHONE_INSETS = { top: 160, bottom: 230, side: 12 }; // the same on a phone held upright, where the panels stand in towers
const PHONE_WIDTH = 560; // as in styles/battle.css
const UNIT_HEIGHT = 1.3; // sprite plus HP bar
const CHEST_HEIGHT = 0.6;

const FIT_RANGE = [0.4, 1.2]; // how small a huge island may get, and how large a tiny one
const MAGNIFY_RANGE = [0.8, 2]; // what the player can zoom, relative to the fitted view
const LEAN = 0.25; // share of the way the view moves toward the acting unit while the whole island is in frame
const LEAN_MARGIN = 0.3; // how far that may push the island past the edge of the free space, in world units
const PAN_SPEED = 5.4; // world units per second

const SWEEP = { yaw: -0.6, magnify: 0.45, pace: 1.7, hurriedPace: 5 };
const SHAKE = { offset: 0.34, roll: 0.012, decay: 1.7 };
const PUNCH_DECAY = 9;

const { clamp, lerp, smoothstep, euclideanModulo } = THREE.MathUtils;

/** Critically damped spring: eases in and out, never overshoots and does not depend on the frame rate. */
class Spring {
  constructor(value, pace) {
    this.pace = pace;
    this.snap(value);
  }

  snap(value) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  update(dt) {
    const offset = this.value - this.target;
    const drift = (this.velocity + this.pace * offset) * dt;
    const decay = Math.exp(-this.pace * dt);
    this.velocity = (this.velocity - this.pace * drift) * decay;
    this.value = this.target + (offset + drift) * decay;
  }
}

const motionAllowed = () => settings.get('screenShake') && !prefersReducedMotion();
const wobble = (time, seed) => Math.sin(time * 61 + seed) * 0.6 + Math.sin(time * 83 + seed * 2.3) * 0.4;

export class CameraRig {
  constructor() {
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    this.pitch = 0.58;
    this.yaw = DEFAULT_YAW; // the angle on screen right now, sweep included
    this.zoom = 1;
    this.width = 1;
    this.height = 1;
    this.insets = HUD_INSETS;
    this.fitZoom = 1;
    this.sides = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, width: 13, height: 9 })); // see frame()
    this.limits = { x: 0, z: 0 };

    this.turn = new Spring(DEFAULT_YAW, 9);
    this.magnify = new Spring(1, 12);
    this.dramaZoom = new Spring(0, 7.2); // smooth cinematic micro-zoom on crits, finishers & Master Arts
    this.sweep = new Spring(0, SWEEP.pace); // 1 at the start of the opening sweep, 0 when it is over
    this.sweepPoint = new THREE.Vector3();
    this.towardCamera = new THREE.Vector3(0, 0, 1); // moving along it changes depth, not the place on screen
    this.orbitSpeed = 0; // radians per second

    this.focus = new THREE.Vector3(); // offset of the view from the middle of the island, on the ground plane
    this.targetFocus = new THREE.Vector3();
    this.subject = null; // the point the view follows until the player pans away
    this.trauma = 0;
    this.punchAmount = 0;
    this.clock = 0;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.insets = width <= PHONE_WIDTH && height > width ? PHONE_INSETS : HUD_INSETS;
    this.fit();
  }

  /** Fits an island of any size between the HUD panels, from all four sides, and sets how far the view may pan. */
  frame(world) {
    this.limits = { x: (world.w - 1) / 2, z: (world.d - 1) / 2 };
    this.sides = [0, 1, 2, 3].map((turns) => this.measure(world, DEFAULT_YAW + turns * QUARTER_TURN));
    this.fit();
  }

  /** The box the island and its units cover on screen from one angle, in world units around the map centre. */
  measure(world, yaw) {
    let [left, right, bottom, top] = [Infinity, -Infinity, Infinity, -Infinity];
    const include = (x, y, z) => {
      const point = this.toPlane({ x, y, z }, yaw);
      left = Math.min(left, point.x);
      right = Math.max(right, point.x);
      bottom = Math.min(bottom, point.y);
      top = Math.max(top, point.y);
    };
    for (let gz = 0; gz < world.d; gz++) {
      for (let gx = 0; gx < world.w; gx++) {
        const cell = world.getCell(gx, gz);
        if (!cell) continue;
        const { x, y, z } = world.gridToWorld(gx, gz, cell.h);
        for (const dx of [-0.5, 0.5]) for (const dz of [-0.5, 0.5]) include(x + dx, y, z + dz);
        if (world.isWalkable(gx, gz)) include(x, y + UNIT_HEIGHT, z);
      }
    }
    return { x: (left + right) / 2, y: (bottom + top) / 2, width: right - left, height: top - bottom };
  }

  fit() {
    const free = this.getFreeSpace(1);
    const zooms = this.sides.map((side) => Math.min(free.width / side.width, free.height / side.height));
    this.fitZoom = clamp(Math.min(...zooms), ...FIT_RANGE);
    this.aim();
  }

  /** Size of the area between the HUD panels at a zoom level, in world units. */
  getFreeSpace(zoom) {
    const unitsPerPixel = VIEW_HEIGHT / (this.height * zoom);
    return {
      width: (this.width - this.insets.side * 2) * unitsPerPixel,
      height: (this.height - this.insets.top - this.insets.bottom) * unitsPerPixel,
    };
  }

  /** World point -> position on the picture plane (x right, y up) of a camera at `yaw` over the map centre. */
  toPlane({ x, y, z }, yaw) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    return {
      x: x * cos - z * sin,
      y: y * Math.cos(this.pitch) - (x * sin + z * cos) * Math.sin(this.pitch),
    };
  }

  /** The reverse: which ground point (height 0) shows up at a position on the picture plane. */
  toGround(x, y, yaw) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const depth = -y / Math.sin(this.pitch);
    return new THREE.Vector3(x * cos + depth * sin, 0, depth * cos - x * sin);
  }

  /** Back to the standard isometric angle, centred on the island. */
  reset() {
    this.turn.snap(DEFAULT_YAW);
    this.magnify.snap(1);
    this.dramaZoom.snap(0);
    this.sweep.snap(0);
    this.orbitSpeed = 0;
    this.subject = null;
    this.targetFocus.set(0, 0, 0);
    this.focus.copy(this.targetFocus);
    this.trauma = 0;
    this.punchAmount = 0;
  }

  /** Opens a battle close to `point`, then pulls back until the whole island is in view. */
  establish(point) {
    if (prefersReducedMotion()) return;
    this.sweep.snap(1);
    this.sweep.target = 0;
    this.sweep.pace = SWEEP.pace;
    this.sweepPoint.copy(point);
  }

  /** Leans toward a point; the closer the player has zoomed in, the more the view follows it. */
  focusOn(point) {
    this.subject = point.clone();
    this.sweep.pace = SWEEP.hurriedPace;
    this.aim();
  }

  /** Works out where the followed point asks the view to rest, without pushing the island out of frame. */
  aim() {
    if (!this.subject) return;
    const yaw = this.turn.target;
    const magnification = this.magnify.target;
    const island = this.getIslandBox(yaw);
    const free = this.getFreeSpace(this.fitZoom * magnification);
    const lean = clamp(LEAN + (magnification - 1) * 1.6, 0, 1);
    const slackX = Math.abs(free.width - island.width) / 2 + LEAN_MARGIN;
    const slackY = Math.abs(free.height - island.height) / 2 + LEAN_MARGIN;
    const subject = this.toPlane(this.subject, yaw);
    this.targetFocus.copy(
      this.toGround(
        clamp((subject.x - island.x) * lean, -slackX, slackX),
        clamp((subject.y + CHEST_HEIGHT - island.y) * lean, -slackY, slackY),
        yaw
      )
    );
  }

  /** Slides the view across the island. `right` and `back` are -1..1, relative to the current angle. */
  pan(right, back, dt) {
    const step = (PAN_SPEED * dt) / Math.max(1, this.magnify.value);
    const cos = Math.cos(this.yaw);
    const sin = Math.sin(this.yaw);
    this.slideTo(
      this.targetFocus.x + (right * cos + back * sin) * step,
      this.targetFocus.z + (back * cos - right * sin) * step
    );
  }

  /** Keeps the ground under a finger that moved by so many CSS pixels. */
  drag(right, down) {
    const unitsPerPixel = VIEW_HEIGHT / (this.height * this.zoom);
    const way = this.toGround(-right * unitsPerPixel, down * unitsPerPixel, this.yaw);
    this.slideTo(this.focus.x + way.x, this.focus.z + way.z);
    this.focus.copy(this.targetFocus);
  }

  slideTo(x, z) {
    const { limits } = this;
    this.subject = null;
    this.targetFocus.set(clamp(x, -limits.x, limits.x), 0, clamp(z, -limits.z, limits.z));
  }

  rotate(quarterTurns) {
    this.turn.target += quarterTurns * QUARTER_TURN;
    this.aim();
  }

  zoomBy(amount) {
    this.magnify.target = clamp(this.magnify.target * Math.exp(amount), ...MAGNIFY_RANGE);
    this.aim();
  }

  /** Adds trauma (0..1). The shake grows with its square, so small hits only tremble and heavy ones rattle. */
  shake(trauma) {
    if (motionAllowed()) this.trauma = Math.min(1, this.trauma + trauma);
  }

  /** A quick push into the picture that springs back. `strength` is a share of the zoom. */
  punch(strength) {
    if (motionAllowed()) this.punchAmount = Math.max(this.punchAmount, strength);
  }

  /** Smooth cinematic lens push-in that springs back gracefully after dramatic combat moments. */
  dramaPush(strength = 0.085) {
    if (!motionAllowed()) return;
    this.dramaZoom.value = Math.max(this.dramaZoom.value, strength);
    this.dramaZoom.target = 0;
  }

  /** How far a world-space offset points to the right on screen. */
  screenRightness(offset) {
    return offset.x * Math.cos(this.yaw) - offset.z * Math.sin(this.yaw);
  }

  /** CSS pixel position of a world point. */
  toScreen(position) {
    const { x, y } = position.clone().project(this.camera);
    return { x: (x * 0.5 + 0.5) * this.width, y: (-y * 0.5 + 0.5) * this.height };
  }

  /** The island's box on screen, blended between the two quarter turns the view is passing through. */
  getIslandBox(yaw) {
    const turns = (yaw - DEFAULT_YAW) / QUARTER_TURN;
    const from = this.sides[euclideanModulo(Math.floor(turns), 4)];
    const to = this.sides[euclideanModulo(Math.floor(turns) + 1, 4)];
    const blend = smoothstep(turns - Math.floor(turns), 0, 1);
    const mix = (key) => lerp(from[key], to[key], blend);
    return { x: mix('x'), y: mix('y'), width: mix('width'), height: mix('height') };
  }

  update(dt) {
    this.clock += dt;
    this.turn.target += this.orbitSpeed * dt;
    this.turn.update(dt);
    this.magnify.update(dt);
    this.dramaZoom.update(dt);
    this.sweep.update(dt);
    this.trauma = Math.max(0, this.trauma - SHAKE.decay * dt);
    this.punchAmount *= Math.exp(-PUNCH_DECAY * dt);
    this.focus.lerp(this.targetFocus, 1 - Math.exp(-4.5 * dt));

    const sweep = this.sweep.value;
    this.yaw = this.turn.value + SWEEP.yaw * sweep;
    this.zoom =
      this.fitZoom *
      this.magnify.value *
      (1 + SWEEP.magnify * sweep) *
      (1 + this.punchAmount + this.dramaZoom.value);

    const island = this.getIslandBox(this.yaw);
    const lookAt = this.toGround(island.x, island.y, this.yaw).add(this.focus);
    if (sweep > 0.001) {
      const start = this.toPlane(this.sweepPoint, this.yaw);
      lookAt.lerp(this.toGround(start.x, start.y + CHEST_HEIGHT, this.yaw), sweep);
    }
    const { camera, towardCamera } = this;
    const level = Math.cos(this.pitch);
    towardCamera.set(Math.sin(this.yaw) * level, Math.sin(this.pitch), Math.cos(this.yaw) * level);
    camera.position.copy(lookAt).addScaledVector(towardCamera, DISTANCE);
    camera.lookAt(lookAt);

    // The HUD insets and the shake move the frame, not the camera, so depth and clipping never change.
    const shake = this.trauma * this.trauma;
    const halfHeight = VIEW_HEIGHT / 2;
    const halfWidth = halfHeight * (this.width / this.height);
    const insetShift = ((this.insets.top - this.insets.bottom) / 2) * (VIEW_HEIGHT / (this.height * this.zoom));
    const shiftX = wobble(this.clock, 0) * shake * SHAKE.offset;
    const shiftY = wobble(this.clock, 5) * shake * SHAKE.offset + insetShift;
    camera.rotateZ(wobble(this.clock, 9) * shake * SHAKE.roll);
    camera.left = shiftX - halfWidth;
    camera.right = shiftX + halfWidth;
    camera.top = shiftY + halfHeight;
    camera.bottom = shiftY - halfHeight;
    camera.zoom = this.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(); // so toScreen() is exact in the same frame
  }
}
