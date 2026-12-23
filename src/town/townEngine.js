import { WORLD_SHOPS } from '../data/worldData.js';
import { CityWalkEngine, Figure, Trail } from '../cityWalkEngine.js';
import { findPath, groundDistance, nearestGround } from '../data/cityLayouts.js';
import { getRig } from '../data/figureRigs.js';
import { CAST } from '../data/spriteCast.js';
import { TOWN_SCENES } from '../data/townScenes.js';
import { prefersReducedMotion } from '../settings.js';
import { sfx } from '../sfx.js';
import { DepthOrder } from './depthOrder.js';
import { FigureModel, Puppet, getPeopleFactor } from './figureModel.js';
import { Glimpse } from './glimpse.js';
import { loadCut } from './layers.js';
import { UP, groundPoint, toPainting } from './perspective.js';
import { TownAir } from './townAir.js';
import { TownCamera, fitView, frameOf } from './townCamera.js';
import { TownLife } from './townLife.js';
import { TownOverlay } from './townOverlay.js';
import { TownStage } from './townStage.js';

// A living town. Walking, paths, companions, chats and errands are those of CityWalkEngine; this class shows them in
// depth, with figures that really walk, and directs the camera for conversations and doors.

const PEOPLE_SIZE = 5.4; // the height of a figure's picture, in units of space
const PACE = { walk: 14.5, click: 16, sprint: 22.5 };
const LABEL_REACH = 13; // names appear from this close
const DOOR_REACH = 20;
const TALK_DISTANCE = 6.4;
const TALK_ZOOM = [1, 1.75];
const DOOR_SECONDS = 0.75;
const LAST_FIGURE = 2.5; // seconds; whoever is not drawn by then may appear later
const POINTER_REST = 2.5; // seconds without a mouse movement until the wide view hides the controls again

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
    this.overlay = new TownOverlay(canvas.parentElement, {
      onPickPin: (targetId) => {
        if (this.paused || this.isHeld()) return;
        const found = this.targets.find((t) => t.id === targetId);
        if (found) {
          this.camera.wake();
          this.approach(found);
        }
      },
    });
    loadCut(canvas.dataset.city).then((cut) => {
      this.cut = cut;
      this.resize();
    }, () => {});
    this.models = new Map(); // sprite image -> FigureModel
    this.puppets = new Map(); // Figure -> Puppet
    this.scripted = null; // { kind: 'talk' | 'door', target, ... } while the camera has something to show
    this.camera = new TownCamera(this.plan.camera);
    this.depth = new DepthOrder(this.plan.things);
    canvas.classList.add('living-town');
    return null;
  }

  get life() {
    this.townLife ??= new TownLife(this.plan.life, this.layout, this.plan.people);
    return this.townLife;
  }

  bindEvents() {
    super.bindEvents();
    const { signal } = this.listeners;
    // Whatever the player does ends the wide view, also a click on a button.
    for (const input of ['keydown', 'pointerdown', 'wheel']) {
      window.addEventListener(input, () => this.camera.wake(), { capture: true, passive: true, signal });
    }
    window.addEventListener('pointermove', () => (this.pointerRest = 0), { passive: true, signal });
    this.enterTown();
  }

  /** The first sight of a town is the whole of it, with its name. Coming back from a menu or a battle is no arrival. */
  enterTown() {
    const { memory, camera, overlay } = this;
    const { travelCount } = this.game.campaign.world;
    if (memory.journey !== travelCount) camera.arrive();
    memory.journey = travelCount;
    this.pointerRest = Infinity;
    const { clientWidth: width, clientHeight: height } = this.canvas.parentElement;
    camera.view = fitView(Math.max(1, width), Math.max(1, height));
    this.moveCamera(1);
    overlay.showPainting(this.layout.image, frameOf(camera.shot, camera.view));
    overlay.setSilent(camera.isWide);
  }

  destroy() {
    super.destroy();
    this.glimpse?.dispose();
    this.overlay.remove();
    for (const puppet of this.puppets.values()) puppet.dispose();
    for (const model of this.models.values()) model.dispose();
    this.stage?.dispose();
  }

  pause() {
    super.pause();
    this.camera.wake();
    this.overlay.hideTitle();
    this.overlay.setSilent(false);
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
    this.endScene();
  }

  endScene() {
    if (this.scripted?.kind === 'talk') this.trail = this.scripted.trail; // companions go on from where they stand
    this.scripted = null;
  }

  /** People stand still while they listen, and while Tala walks through a door. */
  isHeld() {
    return super.isHeld() || !!this.scripted;
  }

  refresh() {
    for (const person of this.people) person.spriteKey = this.plan.life?.dress?.[person.id] ?? person.data.spriteKey;
    super.refresh();
    this.pace = PACE;
    this.actors.push(...this.life.figures);
    this.game.spriteBank?.ensureReady?.(this.actors.map((a) => a.spriteKey).filter(Boolean));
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
    if (!this.cut) return;
    if (!this.stage) this.openStage();
    const view = `${width}x${height}@${window.devicePixelRatio}`;
    if (view === this.view) return;
    this.view = view;
    this.stage.resize(width, height);
    this.overlay.resize(width, height);
    this.arrangeSigns();
    this.moveCamera(1);
    this.render();
  }

  openStage() {
    try {
      this.stage = new TownStage(this.canvas, this.cut, this.plan);
    } catch (err) {
      console.warn('TownStage WebGL init failed:', err);
      this.stage = null;
      return;
    }
    this.stage.shot = this.camera.shot;
    this.air = new TownAir(this.stage);
    this.life.settle(this.stage);
    this.marks = { hover: this.stage.createRing(), near: this.stage.createRing(), door: this.stage.createRing() };
    this.rippleRings = this.ripples.map(() => this.stage.createRing());
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault(), { signal: this.listeners.signal });
  }

  /** Nothing hangs in the air here: townOverlay.js writes what is close, and has to know where the buttons are. */
  arrangeSigns() {
    const stage = this.canvas.getBoundingClientRect();
    const lids = [...this.header.querySelectorAll('button, .event-pill, .city-sub-meta')];
    const bar = this.canvas.parentElement.querySelector('.city-controls-bar');
    this.overlay.keepClearOf([...lids, bar].map((element) => element.getBoundingClientRect()).filter(({ width }) => width > 0)
      .map(({ left, top, width, height }) => ({ left: left - stage.left, top: top - stage.top, width, height })));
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
  /** The shot that a conversation, a door or a chat asks for, or null while the camera simply follows. */
  getCloseShot() {
    const { player, scripted } = this;
    if (scripted?.kind === 'talk') return scripted.shot;
    if (scripted?.kind === 'door') return { x: scripted.target.x, y: scripted.target.y - 1, zoom: 2.5, line: 0.6, pace: 4.6 };
    const { partner } = this;
    if (!partner || player.moving) return null;
    return { x: (player.x + partner.x) / 2, y: (player.y + partner.y) / 2, zoom: 1.28, line: 0.6, pace: 3 };
  }

  /** Who is chatting with Tala right now, as long as she stays close. */
  get partner() {
    const { x, y } = this.player;
    return this.people.find((person) => person.talkLeft > 0 && person.speech && groundDistance(person.x, person.y, x, y) < 14);
  }

  moveCamera(dt) {
    const { player, camera } = this;
    if (this.stage) camera.view = this.stage.view;
    const isIdle = !this.isHeld() && !this.walk && !player.moving && this.keys.size === 0 && !document.querySelector('dialog[open]');
    camera.update(dt, player, {
      close: this.getCloseShot(),
      isIdle,
      isQuiet: !this.actors.some((actor) => actor.speech),
      isReady: this.isInSight(),
      isCalm: prefersReducedMotion(),
    });
  }

  /** True as soon as the player can see the town: everybody is there and no curtain or cutscene covers it. */
  isInSight() {
    const { cutscene } = this.game.ui;
    return !!this.isComplete && !cutscene.isCurtainMoving && !cutscene.active;
  }

  /** The painting that covers the stage goes once everybody stands on it, and the name of the town comes and goes. */
  updateArrival(dt) {
    const { camera, overlay, city } = this;
    if (!this.isComplete) {
      this.waited = (this.waited ?? 0) + dt;
      const isEverybodyThere = this.actors.every((actor) => !(actor instanceof Figure) || this.puppets.has(actor));
      if (!isEverybodyThere && this.waited < LAST_FIGURE) return;
      this.isComplete = true;
      overlay.fadePainting();
    }
    const isArriving = camera.mode === 'arrive';
    if (isArriving && !overlay.title && this.isInSight()) overlay.showTitle({ name: city.name, line: city.subtitle, ...this.plan.title });
    if (!isArriving) overlay.hideTitle();
    this.pointerRest += dt;
    overlay.setSilent(camera.isWide && this.pointerRest > POINTER_REST && !prefersReducedMotion());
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
      const size = isFigure ? this.sizeOf(target) : 0;
      const [half, height] = isFigure ? [size * 0.3 * unit, size * 0.95 * unit] : [2.6 * unit, 4.4 * unit];
      if (Math.abs(px - foot.x) > half || py > foot.y + unit || py < foot.y - height) continue;
      const rank = target.y + (isFigure ? 100 : 0);
      if (rank > bestRank) [best, bestRank] = [target, rank];
    }
    return best;
  }

  // =========================================================================
  // CONVERSATIONS AND DOORS
  // =========================================================================
  /** Nobody speaks up while the whole town is in view. */
  updateVoices(dt) {
    if (!this.camera.isWide) super.updateVoices(dt);
  }

  interact(target) {
    if (this.scripted) return;
    if (target.kind === 'npc') this.converse(target);
    else if (
      target.kind === 'beacon' &&
      (target.data.kind === 'shop' || target.data.kind === 'inn' || target.data.kind === 'exit') &&
      !target.locked
    ) {
      this.enterDoor(target);
    } else super.interact(target);
  }

  /** A chat in passing. If Tala stands too close she takes a step back, and companions do not stand in between. */
  talkTo(person) {
    super.talkTo(person);
    const { player, layout } = this;
    if (!this.partner) return;
    const isTooClose = Math.abs(player.x - person.x) < TALK_DISTANCE * 0.55;
    const spot = isTooClose ? this.getTalkSpot(person) : { x: player.x, y: player.y };
    this.walk = isTooClose ? { path: findPath(layout, player, spot), target: null } : null;
    const facing = person.x > spot.x ? 'right' : 'left';
    this.chat = { target: person, facing, trail: Trail.leadingTo(layout, spot, facing), ways: new Map(), walk: this.walk };
  }

  /** The chat is over as soon as nobody speaks any more or Tala goes her own way. */
  updateChat() {
    if (!this.chat) return;
    const { player, partner } = this;
    if (partner && this.keys.size === 0 && (!this.walk || this.walk === this.chat.walk)) {
      if (!player.moving) player.lookAt(partner.x);
      return;
    }
    this.trail = this.chat.trail; // companions go on from where they stand
    this.chat = null;
  }

  /** The camera moves in, both turn to each other, and the face changes with every line. */
  converse(target) {
    const { ui, campaign } = this.game;
    this.keys.clear();
    this.walk = null;
    this.hush();
    sfx.select();
    const { name, role, spriteKey } = target.data;
    const lines = splitLine(target.data.getDialogue(campaign)).map((line) => ({
      speaker: name, title: role, spriteKey, line, mood: getMood(line),
    }));
    this.game.dialogueActive = true;
    ui.playDialogue(lines, () => {
      this.game.dialogueActive = false;
      if (this.isDestroyed) return;
      this.onInteractSpot(target.data, { fromConverse: true });
      if (!this.paused) this.endScene(); // nothing opened
    });
    this.scripted = this.stageTalk(target);
  }

  /** Gives everybody a place for a conversation: Tala beside the other, her companions behind her back. */
  stageTalk(target) {
    const { layout, player } = this;
    const spot = this.getTalkSpot(target);
    const facing = target.x > spot.x ? 'right' : 'left';
    const trail = Trail.leadingTo(layout, spot, facing);
    const ways = new Map([[player, this.goAround(target, spot)]]);
    target.look(facing === 'right' ? 'left' : 'right');
    return { kind: 'talk', target, facing, trail, ways, shot: this.getTalkShot(spot, target) };
  }

  /**
   * Where Tala stands to talk: an arm's length to the side, where neither hides the other and nothing hides her.
   * The side she comes from is best, and a little in front or behind does no harm.
   */
  getTalkSpot(target) {
    const { player, layout, depth } = this;
    const { x, y } = target;
    if (target.data?.talkSpot) return nearestGround(layout, target.data.talkSpot.x, target.data.talkSpot.y);
    const ownSide = player.x < x ? -1 : 1;
    const others = this.actors.filter((actor) => actor.kind === 'npc' || actor.kind === 'person');
    let best = null;
    let lowest = Infinity;
    for (const side of [ownSide, -ownSide]) {
      for (const [away, down] of [[1, 0.6], [1, -1.6], [1, 2.6], [1.3, 0.6], [1.3, -2.6], [1.3, 3.6], [0.8, 4.4], [0.8, -4]]) {
        const spot = nearestGround(layout, x + side * TALK_DISTANCE * away, y + down);
        const across = (spot.x - x) * side;
        if (across < TALK_DISTANCE * 0.62) continue;
        const crowd = others.filter((actor) => groundDistance(actor.x, actor.y, spot.x, spot.y) < 3.4).length;
        const cost = Math.abs(spot.y - y - 0.6) + Math.abs(across - TALK_DISTANCE) + crowd * 4 + (side === ownSide ? 0 : 5)
          + depth.coverAt(spot.x, spot.y, this.headOf(spot)) * 9;
        if (cost < lowest) [best, lowest] = [spot, cost];
      }
    }
    return best ?? { x: player.x, y: player.y };
  }

  /** The y of the top of the head of somebody who stands at a spot. */
  headOf({ x, y }) {
    const [px, , pz] = groundPoint(x, y);
    const size = this.sizeOf({ y });
    return toPainting([px, UP[1] * size, pz + UP[2] * size])[1];
  }

  /** The way to the other side of somebody leads past the front, not through the middle. */
  goAround({ x, y }, spot) {
    const { player, layout } = this;
    const isOtherSide = (player.x - x) * (spot.x - x) < 0;
    const front = isOtherSide ? nearestGround(layout, x, y + 5) : null;
    return front ? [...findPath(layout, player, front), ...findPath(layout, front, spot)] : findPath(layout, player, spot);
  }

  /** Both of them, as large as fits between the header and the text of the conversation. */
  getTalkShot(spot, target) {
    const { view } = this.stage;
    const stage = this.canvas.getBoundingClientRect();
    const text = this.game.ui.elDialogue.getBoundingClientRect();
    const top = 0.1;
    const bottom = text.height > 0 ? clamp((text.top - stage.top) / stage.height, 0.3, 0.9) : 0.75;
    const feet = Math.max(spot.y, target.y);
    const tall = feet - Math.min(this.headOf(spot), this.headOf(target));
    const wide = Math.abs(spot.x - target.x) + 12;
    const zoom = Math.min(((bottom - top) * 0.62 * view.high * 100) / tall, (0.8 * view.wide * 100) / wide);
    const near = clamp(zoom, ...TALK_ZOOM);
    const share = (tall / 100 / view.high) * near; // of the stage's height
    const line = Math.min(bottom - 0.03, (top + bottom) / 2 + share / 2);
    const covered = text.width > stage.width * 0.85 ? 1 - bottom : 0; // on a phone the text hides the whole lower part
    return { x: (spot.x + target.x) / 2, y: feet, zoom: near, line, covered, pace: 3.1 };
  }

  /** The last steps to the place of the conversation, while the camera moves in. */
  walkInTalk(figure, dt) {
    const { target, facing, ways } = this.gathering;
    const way = ways.get(figure);
    const [fromX, fromY] = [figure.x, figure.y];
    let left = PACE.walk * dt;
    while (way.length > 0 && left > 0) {
      const [goal] = way;
      const length = groundDistance(figure.x, figure.y, goal.x, goal.y);
      const share = Math.min(1, left / Math.max(length, 0.001));
      figure.x += (goal.x - figure.x) * share;
      figure.y += (goal.y - figure.y) * share;
      left -= length;
      if (share === 1) way.shift();
    }
    figure.animate(dt, figure.x - fromX, figure.y - fromY);
    if (way.length > 0) return;
    if (figure === this.player) figure.lookAt(target.x);
    else figure.look(facing);
  }

  updateTalk(dt) {
    if (this.scripted?.kind === 'talk') this.walkInTalk(this.player, dt);
  }

  /** The conversation or chat that is going on. */
  get gathering() {
    return this.scripted?.kind === 'talk' ? this.scripted : this.chat;
  }

  /** While somebody talks with Tala, companions wait behind her, out of the picture's middle. */
  moveCompanion(companion, gap, dt) {
    const { gathering } = this;
    if (!gathering) return super.moveCompanion(companion, gap, dt);
    const { trail, ways } = gathering;
    if (!ways.has(companion)) ways.set(companion, findPath(this.layout, companion, trail.sample(trail.points[0], gap)));
    Object.assign(companion, { vx: 0, vy: 0 });
    return this.walkInTalk(companion, dt);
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
      this.endScene();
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
    this.updateChat();
    // Whoever stands still for a while gets to see the whole town, so nobody starts to talk just then.
    const isQuiet = !this.isHeld() && !this.camera.isWide && this.camera.idle < 3.5 && !this.actors.some((actor) => actor.speech);
    this.life.update(dt, this.player, this.companions, this.air, isQuiet);
    this.air.glints = this.targets.filter((t) => t.kind === 'secret');
    this.air.update(dt);
    this.player.shownAs = Math.min(1, (this.player.shownAs ?? 1) + (this.scripted ? 0 : dt * 2.4));
    this.updateArrival(dt);
    this.frameSeconds = dt;
  }

  render() {
    if (!this.stage) return;
    const now = performance.now();
    const frameTime = this.paused ? 0 : now - (this.renderedAt ?? now);
    this.renderedAt = now;
    const dt = this.paused ? 0 : (this.frameSeconds ?? 0);
    this.hasBuiltModel = false;
    this.poseFigure(this.player, dt); // she is there before anybody else
    for (const actor of this.actors) if (actor instanceof Figure && actor !== this.player) this.poseFigure(actor, dt);
    this.placeMarks();
    this.stage.render(dt, frameTime);
    this.writeLabels();
  }

  /** The puppet of a figure, made as soon as its picture has been cut out of the sheet. */
  getPuppet(figure) {
    const image = this.game.spriteBank[figure.spriteKey]?.right.idle0.image;
    let puppet = this.puppets.get(figure);
    if (puppet?.image === image && puppet.load === figure.load) return puppet;
    if (!image || image.width < 2) return null;
    const { load } = figure; // a worker with a basket has a sheet of their own
    let model = this.models.get(load ?? image);
    if (!model) {
      if (this.hasBuiltModel) return puppet ?? null; // one per frame, or a town would open with a long pause
      this.hasBuiltModel = true;
      model = new FigureModel(image, getRig(figure.spriteKey, CAST[figure.spriteKey].figure), this.stage.anisotropy, load);
      this.models.set(load ?? image, model);
    }
    puppet?.dispose();
    puppet = new Puppet(model, this.sizeOf(figure), this.stage.light);
    Object.assign(puppet, { image, load });
    puppet.shadow.renderOrder = 3.5;
    Glimpse.keepOut(puppet);
    if (figure === this.player) {
      this.glimpse?.dispose();
      this.glimpse = new Glimpse(puppet, this.stage.scene);
    }
    this.stage.scene.add(puppet.shadow, puppet.body);
    this.puppets.set(figure, puppet);
    return puppet;
  }

  poseFigure(figure, dt) {
    const puppet = this.getPuppet(figure);
    if (!puppet) return;
    puppet.follow(figure, dt, this.sizeOf(figure));
    const { uGlow } = puppet.uniforms;
    uGlow.value = approach(uGlow.value, this.isLit(figure) ? 0.09 : 0, Math.min(1, dt * 10));
    puppet.body.renderOrder = this.depth.of(figure.x, figure.y, figure.isInFront);
    if (figure === this.player) this.glimpse.follow();
  }

  /** The height of a figure's picture in units of space. */
  sizeOf(figure) {
    return PEOPLE_SIZE * (figure.scale ?? 1) * getPeopleFactor(this.plan.people, figure.y);
  }

  // =========================================================================
  // MARKS AND WORDS
  // =========================================================================
  placeMarks() {
    const { hover, near, door } = this.marks;
    const isPointing = this.hover && !this.hovered && !this.isHeld() && this.pointerRest < POINTER_REST;
    if (isPointing) hover.set(this.hover.x, this.hover.y, 1.1, TEAL, 0.42);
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

  aboveHead(figure) {
    const [x, , z] = groundPoint(figure.x, figure.y);
    const height = figure instanceof Figure ? this.sizeOf(figure) * 0.98 : 4.6;
    return this.stage.toScreen([x, UP[1] * height, z + UP[2] * height]);
  }

  writeLabels() {
    const target = this.paused ? null : this.findLabelled();
    let label = null;
    if (target && !target.speech) {
      const { x, y } = this.aboveHead(target);
      const { name, role } = target.data;
      const line = role || target.data.hint;
      const isRepeated = target.tag?.text?.toLowerCase() === line?.toLowerCase();
      const tag = target.kind === 'secret' || isRepeated ? null : target.tag;
      label = { key: `${target.id} ${tag?.text}`, name, role: line, tag, x, y: y - 8 };
    }
    let prompt = null;
    if (this.near && !this.paused && !this.isHeld()) {
      const { x, y } = this.stage.toScreen(groundPoint(this.player.x, this.player.y));
      prompt = { button: 'E', text: this.getPromptFor(this.near), x, y: y + 14 };
    }
    const voices = [];
    if (!this.paused) {
      for (const actor of this.actors) {
        if (!actor.speech) continue;
        const { x, y } = this.aboveHead(actor);
        voices.push({ name: actor.name, speech: actor.speech, x, y: y - 10 });
      }
    }
    const pins = [];
    if (!this.paused && !this.isHeld() && !this.camera.isWide) {
      for (const item of this.targets) {
        if (item === target || item.speech) continue;
        const pin = this.describePin(item);
        if (!pin) continue;
        const pos = this.aboveHead(item);
        if (pos.x < -40 || pos.x > this.stage.width + 40 || pos.y < -40 || pos.y > this.stage.height + 40) continue;
        pins.push({ ...pin, id: item.id, x: pos.x, y: pos.y + (item.kind === 'beacon' ? 14 : -4) });
      }
    }
    this.overlay.update(label, prompt, voices, this.frameSeconds ?? 0, pins);
  }

  /** Compact storybook waypoint badge for shops, bounties, battles, cups, exits, and actionable NPCs. */
  describePin(item) {
    if (item.kind === 'person' || item.kind === 'secret') return null;
    if (item.kind === 'npc') {
      if (item.data?.opensShopId) return { icon: '🃏', label: 'Shop', title: item.data.name, tone: 'shop' };
      if (item.data?.opensInnCityId) return { icon: '🛏', label: 'Rest', title: item.data.name, tone: 'shop' };
      if (!item.tag) return null;
      const text = item.tag.text.replace(/^[!✓]\s*/, '');
      const tone = item.tag.text.startsWith('!') ? 'urgent' : item.tag.text.includes('DUEL') ? 'duel' : 'done';
      return { icon: item.tag.text.startsWith('!') ? '!' : '', label: text, title: item.data.name, tone };
    }
    const { data, locked, tag } = item;
    if (data.kind === 'shop') {
      const shop = WORLD_SHOPS[data.shopId];
      const short = { card: 'Cards', equipment: 'Smithy', specialty: 'Curios', secret: 'Secret' }[shop?.kind] || 'Shop';
      return {
        icon: locked ? '🔒' : item.icon || '⚒',
        label: locked ? 'Locked' : short,
        title: data.name,
        tone: locked ? 'locked' : shop?.kind === 'secret' ? 'secret' : 'shop',
      };
    }
    if (data.kind === 'board') {
      const urgent = tag?.text?.startsWith('!');
      return {
        icon: '📜',
        label: urgent ? tag.text.replace(/^!\s*/, '') : 'Bounties',
        title: data.name,
        tone: urgent ? 'urgent' : 'board',
      };
    }
    if (data.kind === 'battle') {
      const isFresh = !locked && tag?.text === '⚔ BATTLE';
      return {
        icon: locked ? '🔒' : '⚔',
        label: locked ? 'Locked' : isFresh ? 'Battle' : 'Replay',
        title: data.name,
        tone: locked ? 'locked' : isFresh ? 'battle' : 'done',
      };
    }
    if (data.kind === 'tournament') {
      return {
        icon: locked ? '🔒' : '🏆',
        label: locked ? 'Locked' : 'Cup',
        title: data.name,
        tone: locked ? 'locked' : 'cup',
      };
    }
    if (data.kind === 'inn') {
      return {
        icon: locked ? '🔒' : '🛏',
        label: locked ? 'Locked' : 'Inn',
        title: data.name,
        tone: locked ? 'locked' : 'shop',
      };
    }
    if (data.kind === 'exit') return { icon: '🚪', label: 'Exit', title: `Leave to ${data.name}`, tone: 'exit' };
    if (data.kind === 'examine') return { icon: data.icon || '✦', label: '', title: `Examine ${data.name}`, tone: 'examine' };
    return null;
  }

  getPromptFor({ kind, data }) {
    if (kind === 'secret') return 'Look closer';
    if (kind === 'person' || kind === 'npc') return 'Talk';
    return { shop: 'Enter', inn: 'Enter', battle: 'March', board: 'Read', exit: 'Leave', examine: 'Examine' }[data.kind] || 'Join';
  }
}
