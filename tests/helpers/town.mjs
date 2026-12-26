// A living town without a browser: everybody in it lives by the hour and the stories as in the game, only nothing is drawn.
// Call installStorage() before the CampaignState that is played here.

import { Figure, Trail, getMemory } from '../../src/cityWalkEngine.js';
import { CITY_LAYOUTS } from '../../src/data/cityLayouts.js';
import { getWalkScene } from '../../src/data/cityScenes.js';
import { ALL_INTERIORS } from '../../src/data/interiors.js';
import { loadAllTownScenes } from '../../src/data/townScenes.js';
import { Comings } from '../../src/town/comings.js';
import { DepthOrder } from '../../src/town/depthOrder.js';
import { TownEngine } from '../../src/town/townEngine.js';
import { TownStage } from '../../src/town/townStage.js';

const TOWN_SCENES = await loadAllTownScenes();

const FRAME = 1 / 30;

/** The lamps of the real stage, without their light. `shown`: how brightly each of them burns, by its place. */
function createStage(plan, windows) {
  const shown = new Map();
  const stage = Object.assign(Object.create(TownStage.prototype), {
    plan, room: null, kindled: new Map(), glows: [], shown, view: { wide: 0.5, high: 0.5 },
    daylight: { turnTo() {}, now: { birds: 0, lamplight: 1 } },
    hangLamps() {
      this.lampSwitch = { set: ({ x, y }, share) => shown.set(`${x},${y}`, share) };
      for (const lamp of this.painted) this.lampSwitch.set(lamp, this.getShare(lamp));
    },
    flareUp() {},
  });
  stage.arrangeLamps(windows);
  stage.hangLamps();
  return stage;
}

const findScene = (sceneId) => Object.values(ALL_INTERIORS).find(({ id }) => id === sceneId) ?? getWalkScene(sceneId);

/** Tala comes into a city, an area or a room at the hour of her campaign, and stands `at` a place on its ground. */
export function enterTown(sceneId, campaign, at = CITY_LAYOUTS[sceneId].spawn) {
  const plan = TOWN_SCENES[sceneId];
  const layout = CITY_LAYOUTS[sceneId];
  const { x, y } = at;
  const player = new Figure('tala', x, y, { name: 'Tala' });
  const town = Object.assign(Object.create(TownEngine.prototype), {
    plan, layout, player, depth: new DepthOrder(plan.things), city: findScene(sceneId), memory: getMemory(campaign), trail: Trail.leadingTo(layout, player, 'right'),
    game: { campaign, dialogueActive: false, ui: { cutscene: {}, elDialogue: { classList: { toggle() {} } } } },
    canvas: { parentElement: {}, style: {} }, toldToTravel: new Set(), storyCast: null, hasArrived: true, scripted: null, stage: null, lampRound: null,
    companions: [], people: [], targets: [], actors: [], secrets: [], ripples: [], dust: [], keys: new Set(), companionGaps: [8.5, 16],
    hour: null, walk: null, near: null, hovered: null, banterIn: 99, chatterIn: 99, onStory() {}, onChat() {}, onInteractSpot() {},
    puppets: Object.assign(new Map(), { has: () => true }),
    camera: { isWide: true, idle: 0, update() {}, watch() {}, wake() {} },
    air: { update() {}, inviteBirds() {}, raiseDust() {}, strike() {} },
    awaited: [], arrangeSigns() {}, updateArrival() {}, getGroupShot: () => ({}),
  });
  town.comings = new Comings({ layout, sizes: plan.people, getWays: () => town.getWays(), getStanding: () => town.getStanding() });
  town.refresh();
  town.stage = createStage(plan, town.listWindows());
  town.startLampRound(false);
  return town;
}

/** Lets some seconds pass. `watch()` is called after each moment, and ends the waiting as soon as it returns true. */
export function wait(town, seconds, watch = () => false) {
  for (let passed = 0; passed < seconds; passed += FRAME) {
    town.update(FRAME);
    if (watch(town)) return true;
  }
  return false;
}

/** What the town shows for somebody, or undefined while they are not in it. */
export const findPerson = (town, id) => town.targets.find((target) => target.id === id);

/** Everybody who can be seen: those in the town, and those on the way in or out. */
export const listSeen = (town) => town.actors.filter((actor) => actor instanceof Figure && actor.shownAs !== 0);
