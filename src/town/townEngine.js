import { CityWalkEngine, Figure } from '../cityWalkEngine.js';
import { groundDistance, nearestGround } from '../data/cityLayouts.js';
import { getRig } from '../data/figureRigs.js';
import { CAST } from '../data/spriteCast.js';
import { TOWN_SCENES } from '../data/townScenes.js';
import { sfx } from '../sfx.js';
import { FigureModel, Puppet } from './figureModel.js';
import { UP, groundPoint } from './perspective.js';
import { TownAir } from './townAir.js';
import { TownLife } from './townLife.js';
import { TownOverlay } from './townOverlay.js';
import { TownStage } from './townStage.js';

// A living town. Walking, paths, companions, chats and errands are those of CityWalkEngine; this class shows them in
// depth, with figures that really walk, and directs the camera for conversations and doors.

const PEOPLE_SIZE = 5.4; // the height of a figure's picture, in units of space
const PACE = { walk: 14.5, click: 16, sprint: 22.5 };
const STEP_LENGTH = 2.8;
const LABEL_REACH = 13; // names appear from this close
const DOOR_REACH = 20;
const TALK_DISTANCE = 6;
const DOOR_SECONDS = 0.75;
const RUNNING = 19; // percent per second

const GOLD = [1, 0.85, 0.45];
const TEAL = [0.45, 0.95, 0.88];

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const approach = (from, to, rate) => from + (to - from) * rate;

/** Splits what somebody says into beats of one or two sentences, without the quotation marks. */
export function splitLine(text) {
  const sentences = text.replace(/[“”]/g, '').match(/[^.!?…]+(?:[.!?…]+|$)\s*/g) || [text];
  const beats = [];
  for (const sentence of sentences) {
    const last = beats.at(-1);
    if (last && (last + sentence).length < 74) beats[beats.length - 1] = last + sentence;
    else beats.push(sentence);
  }
  return beats.map((beat) => beat.trim()).filter(Boolean);
}

/** The face that goes with a line. */
export function getMood(line) {
  if (/\?!|!\?|what\?/i.test(line)) return 'surprised';
  if (/imperial|empire|lancer|march|hold the|fight|anchor hums/i.test(line)) return 'fierce';
  if (/\?|…|maybe|remember|by the way/i.test(line)) return 'thoughtful';
  if (line.includes('!')) return 'happy';
  return 'neutral';
}

export class TownEngine extends CityWalkEngine {
  // CityWalkEngine calls refresh() and resize() while it is being constructed, so all state is set up here.
  openContext(canvas) {
    this.plan = TOWN_SCENES[canvas.dataset.city];
    this.overlay = new TownOverlay(canvas.parentElement);
    this.plate = new Image();
    this.plate.src = this.plan.plate;
    this.plate.decode().then(() => this.resize(), () => {});
    this.models = new Map(); // sprite image -> FigureModel
    this.puppets = new Map(); // Figure -> Puppet
    this.scripted = null; // { kind: 'talk' | 'door', target, ... } while the camera has something to show
    this.shot = null;
    canvas.classList.add('living-town');
    return null;
  }

  get life() {
    this.townLife ??= new TownLife(this.plan.life, this.layout);
    return this.townLife;
  }

  destroy() {
    super.destroy();
    this.overlay.remove();
    for (const puppet of this.puppets.values()) puppet.dispose();
    for (const model of this.models.values()) model.dispose();
    this.stage?.dispose();
  }

  pause() {
    super.pause();
    this.overlay.clear();
  }

  resume() {
    super.resume();
    if (this.isDestroyed || !this.scripted) return;
    if (this.scripted.kind === 'door') {
      this.player.y = this.scripted.target.door.y;
      this.player.shownAs = 0;
      this.stage.indoors = 0;
      sfx.footstep();
    }
    this.scripted = null;
  }

  /** People stand still while they listen, and while Tala walks through a door. */
  isHeld() {
    return super.isHeld() || !!this.scripted;
  }

  refresh() {
    for (const person of this.people) person.spriteKey = this.plan.life.dress[person.id] ?? person.data.spriteKey;
    super.refresh();
    this.pace = PACE;
    this.actors.push(...this.life.figures);
    for (const actor of this.actors) if (actor instanceof Figure && actor.stepLength > STEP_LENGTH) actor.stepLength = STEP_LENGTH;
    for (const [figure, puppet] of this.puppets) {
      if (this.actors.includes(figure)) continue;
      puppet.dispose();
      this.puppets.delete(figure);
    }
  }

  // =========================================================================
  // STAGE
  // =========================================================================
  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas.parentElement;
    if (this.isDestroyed || width < 10 || height < 10) return;
    if (!this.painting.naturalWidth || !this.plate.naturalWidth) return;
    if (!this.stage) this.openStage();
    const view = `${width}x${height}@${window.devicePixelRatio}`;
    if (view === this.view) return;
    this.view = view;
    this.stage.resize(width, height);
    this.overlay.resize(width);
    this.moveCamera(1);
    this.render();
  }

  openStage() {
    this.stage = new TownStage(this.canvas, this.painting, this.plate, this.plan);
    this.air = new TownAir(this.stage);
    this.life.settle(this.stage);
    this.marks = { hover: this.stage.createRing(), near: this.stage.createRing(), door: this.stage.createRing() };
    this.rippleRings = this.ripples.map(() => this.stage.createRing());
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault(), { signal: this.listeners.signal });
  }

  arrangeSigns() {
    // Nothing hangs in the air here: townOverlay.js writes what is close.
  }

  raiseDust(figure) {
    this.air?.raiseDust(figure.x, figure.y, figure.facing);
  }

  updateGhosts() {
    // Legs show the running well enough.
  }

  // =========================================================================
  // CAMERA
  // =========================================================================
  /** What the camera should frame at this moment: { x, y, zoom }. */
  getWantedShot() {
    const { player, scripted } = this;
    if (scripted?.kind === 'talk') {
      const { target } = scripted;
      return { x: (player.x + target.x) / 2, y: (player.y + target.y) / 2 + 3, zoom: 1.62 };
    }
    if (scripted?.kind === 'door') return { x: scripted.target.x, y: scripted.target.y - 1, zoom: 2.5 };
    const listener = this.people.find((person) => person.talkLeft > 0 && person.speech);
    if (listener && groundDistance(listener.x, listener.y, player.x, player.y) < 14) {
      return { x: (player.x + listener.x) / 2, y: (player.y + listener.y) / 2, zoom: 1.28 };
    }
    // The camera looks a little ahead of whoever walks.
    const ahead = player.moving ? (player.facing === 'right' ? 3.4 : -3.4) : 0;
    this.ahead = approach(this.ahead ?? 0, ahead, 0.025);
    return { x: player.x + this.ahead, y: player.y, zoom: 1 };
  }

  moveCamera(dt) {
    if (!this.stage) return;
    const ease = Math.min(1, dt * 5);
    const { shot } = this.stage;
    const wanted = this.getWantedShot();
    const rate = this.scripted ? ease * 0.8 : ease;
    for (const key of ['x', 'y']) shot[key] = approach(shot[key], wanted[key], rate);
    shot.zoom = approach(shot.zoom, wanted.zoom, rate * 0.72);
  }

  // =========================================================================
  // POINTER
  // =========================================================================
  updateHover() {
    if (!this.pointer || !this.stage) return;
    const { x, y } = this.pointer;
    this.hovered = this.pickTarget(x, y);
    this.canvas.style.cursor = this.hovered ? 'pointer' : 'crosshair';
    const ground = this.stage.toGround(x, y);
    this.hover = nearestGround(this.layout, ground.x, ground.y);
  }

  pickTarget(px, py) {
    let best = null;
    let bestRank = -Infinity;
    for (const target of this.targets) {
      const foot = this.stage.toScreen(groundPoint(target.x, target.y), (this.foot ??= {}));
      const unit = this.stage.scaleAt(target.x, target.y);
      const isFigure = target instanceof Figure;
      const [half, height] = isFigure ? [PEOPLE_SIZE * 0.3 * unit, PEOPLE_SIZE * 0.95 * unit] : [2.6 * unit, 4.4 * unit];
      if (Math.abs(px - foot.x) > half || py > foot.y + unit || py < foot.y - height) continue;
      const rank = target.y + (isFigure ? 100 : 0);
      if (rank > bestRank) [best, bestRank] = [target, rank];
    }
    return best;
  }

  // =========================================================================
  // CONVERSATIONS AND DOORS
  // =========================================================================
  interact(target) {
    if (this.scripted) return;
    if (target.kind === 'npc') this.converse(target);
    else if (target.kind === 'beacon' && target.data.kind === 'shop' && !target.locked) this.enterDoor(target);
    else super.interact(target);
  }

  /** The camera moves in, both turn to each other, and the face changes with every line. */
  converse(target) {
    const { ui, campaign } = this.game;
    this.keys.clear();
    this.walk = null;
    this.hush();
    this.player.lookAt(target.x);
    target.lookAt(this.player.x);
    this.scripted = { kind: 'talk', target, spot: this.getTalkSpot(target) };
    sfx.select();
    const { name, role, spriteKey } = target.data;
    const lines = splitLine(target.data.getDialogue(campaign)).map((line) => ({
      speaker: name, title: role, spriteKey, line, mood: getMood(line),
    }));
    this.game.dialogueActive = true;
    ui.playDialogue(lines, () => {
      this.game.dialogueActive = false;
      if (this.isDestroyed) return;
      this.onInteractSpot(target.data);
      if (!this.paused) this.scripted = null; // nothing opened
    });
  }

  /** Where Tala stands to talk: an arm's length to the side, so that neither hides the other. */
  getTalkSpot({ x, y }) {
    const { player } = this;
    const sides = player.x < x ? [-1, 1] : [1, -1];
    for (const side of sides) {
      const spot = nearestGround(this.layout, x + side * TALK_DISTANCE, y + 0.6);
      if (Math.abs(spot.x - x) > TALK_DISTANCE * 0.7 && Math.abs(spot.y - y) < 4) return spot;
    }
    return { x: player.x, y: player.y };
  }

  /** Takes the last steps to the talking spot while the camera moves in. */
  updateTalk(dt) {
    const { scripted, player } = this;
    if (scripted?.kind !== 'talk') return;
    const { spot, target } = scripted;
    const distance = groundDistance(player.x, player.y, spot.x, spot.y);
    if (distance < 0.05) {
      player.lookAt(target.x);
      return;
    }
    const share = Math.min(1, (PACE.walk * dt) / distance);
    const [dx, dy] = [(spot.x - player.x) * share, (spot.y - player.y) * share];
    player.x += dx;
    player.y += dy;
    player.animate(dt, dx, dy);
  }

  /** Tala walks in, the view closes in on the door, and the shop opens behind the curtain. */
  enterDoor(target) {
    this.keys.clear();
    this.walk = null;
    this.hush();
    this.player.lookAt(target.x);
    this.scripted = { kind: 'door', target, age: 0, from: { x: this.player.x, y: this.player.y } };
    sfx.select();
  }

  updateDoor(dt) {
    const { scripted, player } = this;
    if (scripted?.kind !== 'door' || scripted.isOpen) return;
    scripted.age += dt / DOOR_SECONDS;
    const share = Math.min(1, scripted.age);
    const { from, target } = scripted;
    const step = { x: approach(from.x, target.x, share) - player.x, y: approach(from.y, target.y, share) - player.y };
    player.x += step.x;
    player.y += step.y;
    player.animate(dt, step.x, step.y);
    player.shownAs = 1 - clamp((share - 0.55) / 0.45, 0, 1);
    if (share < 1) return;
    scripted.isOpen = true;
    const open = () => {
      if (this.isDestroyed) return;
      this.stage.indoors = 1;
      player.x = target.door.x;
      this.onInteractSpot(target.data);
      if (this.paused) return;
      this.stage.indoors = 0;
      player.shownAs = 1;
      this.scripted = null;
    };
    const { cutscene } = this.game.ui;
    if (cutscene.isCurtainMoving) open();
    else cutscene.playScreenTransition(target.data.name, open);
  }

  // =========================================================================
  // ONE MOMENT
  // =========================================================================
  update(dt) {
    super.update(dt);
    if (!this.stage) return;
    this.updateDoor(dt);
    this.updateTalk(dt);
    const isQuiet = !this.isHeld() && !this.actors.some((actor) => actor.speech);
    this.life.update(dt, this.player, this.companions, this.air, isQuiet);
    this.air.glints = this.targets.filter((t) => t.kind === 'secret');
    this.air.update(dt);
    this.player.shownAs = Math.min(1, (this.player.shownAs ?? 1) + (this.scripted ? 0 : dt * 2.4));
    this.frameSeconds = dt;
  }

  render() {
    if (!this.stage) return;
    const now = performance.now();
    const frameTime = this.paused ? 0 : now - (this.renderedAt ?? now);
    this.renderedAt = now;
    const dt = this.paused ? 0 : (this.frameSeconds ?? 0);
    for (const actor of this.actors) if (actor instanceof Figure) this.poseFigure(actor, dt);
    this.placeMarks();
    this.stage.render(dt, frameTime);
    this.writeLabels();
  }

  /** The puppet of a figure, made as soon as its picture has been cut out of the sheet. */
  getPuppet(figure) {
    const image = this.game.spriteBank[figure.spriteKey]?.right.idle0.image;
    let puppet = this.puppets.get(figure);
    if (puppet?.image === image) return puppet;
    if (!image || image.width < 2) return null;
    puppet?.dispose();
    let model = this.models.get(image);
    if (!model) {
      model = new FigureModel(image, getRig(figure.spriteKey, CAST[figure.spriteKey].figure), this.stage.anisotropy);
      this.models.set(image, model);
    }
    puppet = new Puppet(model, PEOPLE_SIZE * figure.scale, this.stage.light);
    Object.assign(puppet, { image, turn: figure.facing === 'right' ? 1 : -1, stride: 0 });
    puppet.shadow.renderOrder = 3.5;
    this.stage.scene.add(puppet.shadow, puppet.body);
    this.puppets.set(figure, puppet);
    return puppet;
  }

  poseFigure(figure, dt) {
    const puppet = this.getPuppet(figure);
    if (!puppet) return;
    const { uniforms: u, body, shadow } = puppet;
    const speed = figure === this.player ? this.getSpeed(dt) : 0;
    const pace = figure.moving ? (speed > RUNNING ? 1.32 : 1) : 0;
    u.uWalk.value = approach(u.uWalk.value, pace, Math.min(1, dt * 9));
    if (figure.stride > puppet.stride) u.uPhase.value += (figure.stride - puppet.stride) * Math.PI;
    puppet.stride = figure.stride;
    puppet.turn = approach(puppet.turn, figure.facing === 'right' ? 1 : -1, Math.min(1, dt * 15));
    u.uTurn.value = Math.abs(puppet.turn) < 0.08 ? 0.08 : puppet.turn;
    u.uLean.value = approach(u.uLean.value, u.uWalk.value > 1.1 ? 0.13 : 0.035 * u.uWalk.value, Math.min(1, dt * 8));
    u.uHop.value = Math.sin((figure.greetingLeft / 0.38) * Math.PI) * 0.1;
    u.uNod.value = (figure.nod ?? 0) + Math.sin(u.uPhase.value * 2 - 0.6) * 0.012 * u.uWalk.value;
    u.uArm.value = approach(u.uArm.value, figure.arm ?? 0, Math.min(1, dt * 26));
    u.uGlow.value = approach(u.uGlow.value, this.isLit(figure) ? 0.09 : 0, Math.min(1, dt * 10));
    u.uFade.value = figure.shownAs ?? 1;
    body.position.set(...groundPoint(figure.x, figure.y));
    shadow.position.copy(body.position);
    body.renderOrder = figure.isInFront ? figure.y + 20 : figure.y;
  }

  /** How fast Tala walks, in percent of the painting per second. */
  getSpeed(dt) {
    const { x, y } = this.player;
    const last = this.lastPlace ?? { x, y };
    this.lastPlace = { x, y };
    const speed = dt > 0 ? groundDistance(x, y, last.x, last.y) / dt : 0;
    this.speed = approach(this.speed ?? 0, speed, 0.2);
    return this.speed;
  }

  // =========================================================================
  // MARKS AND WORDS
  // =========================================================================
  placeMarks() {
    const { hover, near, door } = this.marks;
    if (this.hover && !this.hovered && !this.isHeld()) hover.set(this.hover.x, this.hover.y, 1.1, TEAL, 0.42);
    else hover.hide();
    const target = this.isHeld() ? null : this.near;
    if (target instanceof Figure) near.set(target.x, target.y, 2.1, GOLD, 0.6, 0.35);
    else near.hide();
    const entry = this.isHeld() ? null : this.findDoor();
    if (entry) {
      const distance = groundDistance(entry.door.x, entry.door.y, this.player.x, this.player.y);
      door.set(entry.door.x, entry.door.y, 1.9, GOLD, clamp((DOOR_REACH - distance) / 8, 0, 1) * 0.6, 0.6);
    } else {
      door.hide();
    }
    this.ripples.forEach(({ x, y, age, color }, i) => {
      if (age >= 1) this.rippleRings[i].hide();
      else this.rippleRings[i].set(x, y, 0.7 + age * 2, color === '#ffe066' ? GOLD : TEAL, (1 - age) * 0.8);
    });
  }

  /** The nearest door or signpost within sight. */
  findDoor() {
    const { x, y } = this.player;
    let nearest = null;
    let shortest = DOOR_REACH;
    for (const target of this.targets) {
      if (target.kind !== 'beacon') continue;
      const distance = groundDistance(target.door.x, target.door.y, x, y);
      if (distance < shortest) [nearest, shortest] = [target, distance];
    }
    return nearest;
  }

  /** Whose name is written right now: what the mouse points at, or else what [E] would use. */
  findLabelled() {
    if (this.isHeld()) return null;
    if (this.hovered) return this.hovered;
    const { near } = this;
    return near && this.distanceTo(near) < LABEL_REACH ? near : null;
  }

  aboveHead(figure, result) {
    const [x, , z] = groundPoint(figure.x, figure.y);
    const height = figure instanceof Figure ? PEOPLE_SIZE * figure.scale * 0.98 : 4.6;
    return this.stage.toScreen([x, UP[1] * height, z + UP[2] * height], result);
  }

  writeLabels() {
    const target = this.paused ? null : this.findLabelled();
    let label = null;
    if (target && !target.speech) {
      const { x, y } = this.aboveHead(target, {});
      const { name, role } = target.data;
      const line = role || target.data.hint;
      const isRepeated = target.tag?.text?.toLowerCase() === line?.toLowerCase();
      const tag = target.kind === 'secret' || isRepeated ? null : target.tag;
      label = { key: `${target.id} ${tag?.text}`, name, role: line, tag, x, y: y - 8 };
    }
    let prompt = null;
    if (this.near && !this.paused && !this.isHeld()) {
      const { x, y } = this.stage.toScreen(groundPoint(this.player.x, this.player.y), {});
      prompt = { text: this.getPromptFor(this.near), x, y: y + 16 };
    }
    const voices = [];
    if (!this.paused) {
      for (const actor of this.actors) {
        if (!actor.speech) continue;
        const { x, y } = this.aboveHead(actor, {});
        voices.push({ name: actor.name, speech: actor.speech, x, y: y - 6 });
      }
    }
    const isTalkedOver = label && voices.some((v) => Math.abs(v.x - label.x) < 230 && Math.abs(v.y - label.y) < 100);
    this.overlay.update(isTalkedOver ? null : label, prompt, voices);
  }

  getPromptFor({ kind, data }) {
    if (kind === 'secret') return 'E  Look closer';
    if (kind === 'person' || kind === 'npc') return 'E  Talk';
    return { shop: 'E  Enter', battle: 'E  March', board: 'E  Read' }[data.kind] || 'E  Join';
  }
}
