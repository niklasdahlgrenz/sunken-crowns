// Sunken Crowns — Open-World Sky-Archipelago Explorer: living city scenes, the world map, and every modal on top
//
// render() may be called after any change. It keeps the walkable city running and only replaces the parts of the page
// whose content differs, so lists keep their scroll position and the keyboard focus stays where it was.

import {
  WORLD_CITIES,
  WORLD_SHOPS,
  QUESTS,
  ACHIEVEMENTS,
  REPUTATION_RANKS,
  getReputationRank,
} from './data/worldData.js';
import {
  TRIAD_CARDS,
  TRIAD_CARD_ORDER,
  TRIAD_CHALLENGERS,
  BOOSTER_PACKS,
  TRIAD_TOURNAMENTS,
  getDeckFormatLabel,
  getDeckStars,
  getTournamentRound,
  isDeckLegalForCap,
} from './data/triad.js';
import { ITEMS, getItemTypeMeta, getUpgradedItemStats, getUpgradeCost } from './data/items.js';
import { renderConsumableIcon, renderItemBadge, renderItemSvg } from './data/itemIcons.js';
import { ENEMY_ARCHETYPES, HERO_DEFS, HERO_ORDER, SKILLS } from './data/roster.js';
import { CAPTAIN_AURAS } from './data/skillTrees.js';
import { AETHER_RUNES, ARENA_MILESTONES, CONSUMABLES } from './data/runes.js';
import { CHAPTERS } from './data/chapters.js';
import { BOND_PAIR_LIST, getBondProgress } from './data/bonds.js';
import { VETERAN_LEVELS, VETERAN_REWARD_MULT, getCityContracts, getContract } from './data/contracts.js';
import { CUTSCENE_ORDER, STORY_CUTSCENES } from './data/cutscenes.js';
import { CityWalkEngine, getMemory } from './cityWalkEngine.js';
import { findWay, getCityAreas, getPaths } from './data/areas.js';
import { CITY_LAYOUTS, nearestDoorstep } from './data/cityLayouts.js';
import { getCityScenes, getCitySpots, getWaitingOpponents, getWalkScene } from './data/cityScenes.js';
import { HOURS, HOUR_LOOKS, getHourLook, getNextHour } from './data/townHours.js';
import { getHoursBetween, getHoursOf } from './town/hourLight.js';
import { getShopInterior } from './data/interiors.js';
import { TOWNSFOLK } from './data/townsfolk.js';
import { loadTownScene } from './data/townScenes.js';
import { getPlaceOfSounds } from './data/surroundings.js';
import { SkyMap, flyShip } from './world/skyMap.js';
import { prefersReducedMotion } from './settings.js';
import { sfx } from './sfx.js';
import { surroundings } from './surroundings.js';
import { music } from './music.js';
import { StoryUI } from './storyUI.js';
import { getCityOf, getFinishedStories, getObjective, getOpenStories, getStepScene, getStoriesBehind, getStoriesIn, getStoriesOnStreet, getStoryAhead, getWait } from './storyProgress.js';
import { voice } from './voice.js';
import { buildMapCardHTML, buildMapFireHTML } from './voyageSign.js';

const MAX_UPGRADE_LEVEL = 3;
const GEAR_SLOTS = ['weapon', 'armor', 'accessory'];
const MAX_VISIBLE_NOTICES = 3;
const FLIGHT = 2.6; // seconds from one island to another
const FLIGHT_HOUR = 1.1; // and for every further hour that passes on the way
const SCROLL_KEYS = { ArrowDown: 0.2, ArrowUp: -0.2, PageDown: 0.85, PageUp: -0.85 }; // how far a list moves, in its own height

// Sky-lanes drawn between the islands of the world map.
const SKY_LANES = [
  ['banaue_aerie', 'port_solis'],
  ['port_solis', 'watchtower_outpost'],
  ['watchtower_outpost', 'observatory_quarter'],
  ['port_solis', 'mist_hollow'],
  ['observatory_quarter', 'mist_hollow'],
  ['watchtower_outpost', 'stormwall_bastion'],
  ['observatory_quarter', 'stormwall_bastion'],
];

// =========================================================================
// SMALL HELPERS
// =========================================================================
function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const buildStars = (count, max) => '★'.repeat(count) + '☆'.repeat(Math.max(0, max - count));
const getChallenger = (id) => TRIAD_CHALLENGERS.find((c) => c.id === id);
const getCity = (id) => WORLD_CITIES.find((c) => c.id === id);

const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

/** An hour of the day, wherever there is no town with a name of its own for it. */
const buildHourLabel = (hour) => `${HOUR_LOOKS[hour].icon} ${HOUR_LOOKS[hour].name}`;

/** Entries with the same key together, in order of appearance: [{ entry, count }]. */
function groupBy(list, getKey) {
  const groups = new Map();
  for (const entry of list) {
    const key = getKey(entry);
    if (!groups.has(key)) groups.set(key, { entry, count: 0 });
    groups.get(key).count += 1;
  }
  return [...groups.values()];
}

const STAT_LABELS = [
  ['atk', 'ATK'], ['mag', 'MAG'], ['def', 'DEF'], ['res', 'RES'],
  ['maxHp', 'HP'], ['maxMp', 'MP'], ['spd', 'SPD'], ['mov', 'MOV'], ['crit', '% CRIT'],
];

/** ['+4 ATK', '+6% CRIT']: the stats an item or a blessing adds. */
function listStats(stats) {
  return STAT_LABELS.filter(([key]) => stats[key]).map(([key, label]) => `+${stats[key]}${key === 'crit' ? '' : ' '}${label}`);
}

function buildStatChips(stats) {
  return listStats(stats).map((text) => `<span class="stat-chip">${text}</span>`).join('');
}

/** Pills for any mix of rewards that a battle, quest, cup or secret pays. */
function buildRewardChips({ gold, shards, rep, item, items = item ? [item] : [], consumables = null, card, unlockCardMod, heroBlessing }) {
  const chips = [];
  if (gold) chips.push(`<span class="gold-pill">🪙 ${gold} G</span>`);
  if (shards) chips.push(`<span class="loot-pill rarity-rare">💎 ${plural(shards, 'Shard')}</span>`);
  if (rep) chips.push(`<span class="loot-pill">★ ${rep} Rep</span>`);
  for (const id of items) {
    chips.push(
      `<span class="loot-pill rarity-${ITEMS[id].rarity}">${renderItemSvg(ITEMS[id], 'item-svg-inline')} ${esc(ITEMS[id].name)}</span>`
    );
  }
  if (consumables && typeof consumables === 'object') {
    for (const [cid, qty] of Object.entries(consumables)) {
      if (CONSUMABLES[cid] && qty > 0) {
        chips.push(
          `<span class="loot-pill rarity-${CONSUMABLES[cid].rarity || 'rare'}">${renderConsumableIcon(CONSUMABLES[cid], 'item-svg-inline')} ${qty > 1 ? `${qty}× ` : ''}${esc(CONSUMABLES[cid].name)}</span>`
        );
      }
    }
  }
  if (card) chips.push(`<span class="loot-pill rarity-epic">🃏 ${esc(TRIAD_CARDS[card].name)}</span>`);
  if (unlockCardMod) chips.push('<span class="loot-pill rarity-epic">✦ Card-Mod Forge unlocked</span>');
  if (heroBlessing) {
    const { heroId, ...stats } = heroBlessing;
    chips.push(`<span class="loot-pill rarity-epic">✦ ${esc(HERO_DEFS[heroId].name)} ${listStats(stats).join(' · ')}</span>`);
  }
  return chips.join('');
}

/** Why duels, or contracts, pay more in this city right now. Empty when the world event is about something else. */
function buildEventNote(camp, subject) {
  const { cityId, bonusType, desc } = camp.getActiveWorldEvent();
  const isAbout = bonusType === 'contract_boost' ? 'contracts' : 'duels';
  return cityId === camp.world.currentCityId && isAbout === subject ? `<p class="event-note">✦ ${esc(desc)}</p>` : '';
}

/** Where a city's own painting hangs on its plan, in percent: across from its areas. */
const getCityOnPlan = (areas) => ({ x: 50, y: areas.every(({ plan }) => plan.y > 50) ? 26 : 72 });

const isVisibleSpot = (spot, camp) => !spot.isHiddenUntil || spot.isHiddenUntil(camp);

/** Battles, duels and secrets of a city as { done, total }. What the player cannot know about yet is not counted. */
function getCityProgress(camp, cityId) {
  const spots = getCitySpots(cityId).filter((spot) => isVisibleSpot(spot, camp));
  const chapters = spots.filter((spot) => spot.kind === 'battle').map((spot) => spot.chapterId);
  const contracts = getCityContracts(cityId);
  const duels = spots.filter((spot) => spot.challengerId).map((spot) => spot.challengerId);
  const secrets = camp.getCitySecrets(cityId);
  return {
    battles: {
      done:
        chapters.filter((id) => camp.completedChapters.includes(id)).length +
        contracts.filter((c) => camp.isContractCleared(c.id)).length,
      total: chapters.length + contracts.length,
    },
    duels: { done: duels.filter((id) => camp.triad.beatenChallengers.includes(id)).length, total: duels.length },
    secrets: {
      done: secrets.filter((s) => camp.world.discoveredSecrets.includes(s.id)).length,
      total: secrets.length,
    },
  };
}

// =========================================================================
// KEEPING THE READER'S PLACE
// =========================================================================
const shownHTML = new WeakMap(); // element -> the HTML it was last given

/** A selector that finds the same control again after its part of the page was replaced. */
function getControlSelector(element) {
  if (element.id) return `#${element.id}`;
  return [...element.attributes]
    .filter(({ name }) => name.startsWith('data-'))
    .map(({ name, value }) => `[${name}="${CSS.escape(value)}"]`)
    .join('');
}

function swapHTML(host, html) {
  if (shownHTML.get(host) === html) return;
  shownHTML.set(host, html);
  const focused = host.contains(document.activeElement) ? getControlSelector(document.activeElement) : '';
  host.innerHTML = html;
  if (focused) host.querySelector(focused)?.focus({ preventScroll: true });
}

// =========================================================================
// BUTTONS: what a click does, by the button's id or by its data attribute (whose value is passed on)
// =========================================================================
const CLICKS = {
  'btn-city-quest-chip': (ui) => {
    ui.openModal('quests', { tab: 'quests' });
    ui.showTaleInLog();
  },
  'btn-open-quests': (ui) => ui.openModal('quests', { tab: 'quests' }),
  'btn-open-feats': (ui) => ui.openModal('quests', { tab: 'feats' }),
  'btn-open-chronicle': (ui) => ui.openModal('chronicle'),
  'btn-open-saves': (ui) => ui.openModal('saves'),
  'btn-rest-city': (ui) => ui.restAtCurrentCity(),
  'btn-modal-rest-city': (ui) => ui.restAtCurrentCity(),
  'btn-inn-rest': (ui) => ui.restAtCurrentCity(),
  'btn-enter-arena': (ui) => ui.enterSkyArena(),
  voyage: (ui, where) => ui.visitVoyage(where),
  'btn-start-ngplus': (ui) => ui.startNewGamePlus(),
  'btn-open-cup': (ui) => ui.openModal('tournament', { tournamentId: ui.game.campaign.getTournamentRun().tournament.id }),
  'btn-goto-map': (ui) => ui.openMap(),
  'btn-exit-interior': (ui) => ui.exitInterior({ withTransition: true }),
  'btn-city-plan': (ui) => ui.openModal('plan'),
  'btn-event-map': (ui) => ui.openMap(ui.game.campaign.getActiveWorldEvent().cityId),
  'btn-enter-current-city': (ui) => ui.enterCity(),
  'btn-close-world-modal': (ui) => ui.closeModal(),
  'btn-secret-ok': (ui) => ui.closeModal(),
  'btn-pack-ok': (ui) => ui.closeModal(),
  closeModal: (ui) => ui.closeModal(),
  restUntil: (ui, hour) => ui.restAtCurrentCity(hour),
  watchScene: (ui, sceneId) => ui.watchScene(sceneId),
  watchBond: (ui, spec) => ui.watchBondFromChronicle(spec),
  watchEnding: (ui) => ui.watchEndingFromChronicle(),
  walkTo: (ui, sceneId) => ui.strollTo(sceneId),
  mapCity: (ui, cityId) => ui.selectIsland(cityId),
  travelTo: (ui, cityId) => ui.travelTo(cityId),
  showIsland: (ui, cityId) => ui.openMap(cityId),
  recruitHero: (ui, heroId) => ui.recruitHero(heroId),
  acceptQuest: (ui, questId) => ui.acceptQuest(questId),
  duelNpc: (ui, challengerId) => ui.startDuel(challengerId),
  pickLoadout: (ui, slotIdx) => ui.selectTriadLoadout(Number(slotIdx)),
  editDeckFor: (ui, targetKey) => ui.openDeckBuilderForTable(targetKey),
  shopTab: (ui, tab) => ui.switchList({ tab }),
  logTab: (ui, tab) => ui.switchList({ tab }),
  featFilter: (ui, filter) => ui.switchList({ filter }),
  buyItem: (ui, itemId) => ui.buyItem(itemId),
  buyEquip: (ui, itemId, button) => ui.buyItem(itemId, button.dataset.equipHero),
  sellShopItem: (ui, invIdx) => ui.sellShopItem(Number(invIdx)),
  sellBulkCommon: (ui) => ui.sellBulkCommon(),
  buyConsumable: (ui, cid) => ui.buyConsumable(cid),
  craftRune: (ui, rid) => ui.craftRune(rid),
  setCaptain: (ui, heroId) => ui.setCaptain(heroId),
  openPartyPrep: (ui) => ui.openPartyPrep(),
  buyCard: (ui, cardId) => ui.buyCard(cardId),
  buyPack: (ui, packId) => ui.buyPack(packId),
  buyKey: (ui, shopId) => ui.buyKeyItem(shopId),
  upgradeItem: (ui, itemId) => ui.upgradeItem(itemId),
  startBounty: (ui, chapterId) => ui.startBattle(Number(chapterId)),
  launchChapter: (ui, chapterId) => ui.launchChapterBattle(Number(chapterId)),
  openContract: (ui, contractId) => ui.openContract(contractId),
  toggleHero: (ui, heroId) => ui.toggleHero(heroId),
  toggleVeteran: (ui) => ui.updateModal({ veteran: !ui.modal.data.veteran }),
  startContract: (ui, contractId) => ui.startContract(contractId),
  enterTourney: (ui, tournamentId) => ui.enterTournament(tournamentId),
  playTourneyRound: (ui) => ui.continueTournament(),
  saveSlot: (ui, slot) => ui.saveToSlot(Number(slot)),
  loadSlot: (ui, slot) => ui.loadSlot(Number(slot)),
  delSlot: (ui, slot) => ui.deleteSlot(Number(slot)),
};

export class WorldExplorerUI {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;

    this.mode = 'city'; // 'city' | 'map' | 'triad_match' | 'party' | 'items' | 'deck' | 'voyage'
    this.activeInteriorId = null; // shopId while walking inside a painted shop/inn interior
    this.selectedMapCityId = 'banaue_aerie';
    this.modal = null; // { kind, data, parent }; buildModalHTML() lists the kinds
    this.walkEngine = null;
    this.walkEpoch = 0;

    this.frame = null; // the explorer's own element inside the camp body
    this.shownModal = null; // the modal that is in the page right now
    this.focusBeforeModal = '';
    this.waitingNotices = [];
    this.returnFromHotkey = null;
    this.skyMap = new SkyMap();
    this.flight = null; // { land } while the airship crosses the map; land() ends it early
    this.stories = new StoryUI(this);
    window.addEventListener('keydown', (e) => this.handleKey(e));
    surroundings.follow(() => this.getWhereabouts());
  }

  /** Where the company can be heard, for src/surroundings.js: { place, hour, indoors }, or null outside of the towns. */
  getWhereabouts() {
    if (this.game.screen !== 'camp' || this.mode === 'voyage' || this.ui.cutscene?.isFullscreenActive) return null;
    const { currentCityId, hour } = this.game.campaign.world;
    if (this.mode === 'map') return { place: 'sky', hour, indoors: false };
    const place = getPlaceOfSounds(this.game.campaign.getCurrentScene().id, currentCityId);
    return { place, hour, indoors: this.mode === 'triad_match' || Boolean(this.activeInteriorId) };
  }

  destroyWalkEngine() {
    this.stories.breakOff();
    this.walkEpoch += 1;
    this.walkEngine?.destroy();
    this.walkEngine = null;
    // A WebGL2 canvas whose context was force-lost cannot be reused after a battle or tab switch:
    // discard the stale city frame so returning to the city always builds a fresh canvas and living stage.
    if (this.frame?.dataset.scene?.startsWith('city:')) {
      this.frame.remove();
      this.frame = null;
      this.shownModal = null;
    }
  }

  getPortrait(spriteKey, mood) {
    return this.ui.getPortraitUrl(spriteKey, mood);
  }

  // Launch directly into Open-World City Exploration!
  openWorld(initialMode = 'city') {
    this.ui.hideAllModals();
    this.ui.elTitle.classList.remove('show');
    this.ui.elHud.classList.remove('show');
    this.ui.elCamp.classList.add('show');
    this.mode = initialMode;
    this.activeInteriorId = null;
    this.modal = null;
    this.ui.triad.targetTable = null; // it may belong to another save
    this.selectedMapCityId = this.game.campaign.world.currentCityId;
    this.render();
  }

  getActiveSceneCity(camp = this.game.campaign) {
    const scene = getWalkScene(camp.getCurrentScene().id);
    if (this.mode !== 'city' || !this.activeInteriorId) return scene;
    const interior = getShopInterior(this.activeInteriorId);
    if (interior && interior.cityId === camp.world.currentCityId) return interior;
    this.activeInteriorId = null;
    return scene;
  }

  // =========================================================================
  // MAIN SHELL RENDERER
  // =========================================================================
  render() {
    const camp = this.game.campaign;
    if (this.mode === 'city') {
      const sceneCity = this.getActiveSceneCity(camp);
      this.game.spriteBank?.ensureReady?.([
        ...camp.unlockedHeroes,
        ...(sceneCity?.spots || []).map((s) => s.spriteKey).filter(Boolean),
        ...(sceneCity?.spots || []).map((s) => s.shopId && WORLD_SHOPS[s.shopId]?.spriteKey).filter(Boolean),
        ...TRIAD_CHALLENGERS.filter((c) => c.cityId === sceneCity?.id).map((c) => c.spriteKey).filter(Boolean),
        ...(TOWNSFOLK[sceneCity?.id] || []).map((p) => p.spriteKey).filter(Boolean),
        ...getOpenStories(camp)
          .filter(({ story, step }) => getStepScene(story, step) === sceneCity?.id)
          .flatMap(({ step }) => (step.scene ?? []).map((beat) => beat.spriteKey).filter(Boolean)),
      ]);
      this.readyWorkers(sceneCity.id).catch(() => {}); // startWalking() says so if the scene cannot be loaded
    } else {
      this.game.spriteBank?.ensureReady?.(camp.unlockedHeroes);
    }
    this.renderShell(camp);
    if (this.mode === 'city' || this.mode === 'map') {
      this.renderExplorer(camp);
    } else {
      this.activeInteriorId = null;
      this.destroyWalkEngine();
      if (this.mode === 'party') {
        this.ui.renderCampParty();
      } else if (this.mode === 'items') {
        this.ui.items.render(this.ui.elCampBody);
      } else if (this.mode === 'deck') {
        this.ui.triad.view = 'hall';
        this.ui.triad.render(this.ui.elCampBody);
      } else if (this.mode === 'voyage') {
        this.ui.voyage.render(this.ui.elCampBody);
      } else {
        this.ui.elCampBody.innerHTML = '<div id="world-triad-host"></div>';
      }
    }
    if (this.mode !== 'triad_match') this.notify(camp.popNotifications());
  }

  /** The pictures of those who work and play in a town, as soon as it is known who they are. */
  async readyWorkers(sceneId) {
    const { workers = [], children } = (await loadTownScene(sceneId))?.life ?? {};
    this.game.spriteBank?.ensureReady?.([...workers.map(({ spriteKey }) => spriteKey).filter(Boolean), ...(children?.spriteKeys ?? [])]);
  }

  /** Music, the readouts of the slim top bar, badge counts and active tabs. */
  renderShell(camp) {
    const city = camp.getCurrentCity();
    const { gold, world } = camp;
    const { current: rank } = getReputationRank(world.reputation);
    music.setHour(world.hour);
    surroundings.look();
    if (this.shownMode !== this.mode) this.ui.elCampBody.scrollTop = 0; // another page is read from its top
    this.shownMode = this.mode;
    if (this.mode !== 'triad_match' && this.mode !== 'voyage') {
      const { music: ownTrack } = this.getActiveSceneCity(camp) ?? {};
      music.play(this.mode === 'map' ? 'map' : ownTrack ?? `city:${city.id}`, { preserveJukebox: true });
    }
    this.ui.elCamp.classList.toggle('mode-city', this.mode === 'city');
    this.ui.elCamp.classList.toggle('mode-map', this.mode === 'map');
    this.ui.elCamp.classList.toggle('mode-voyage', this.mode === 'voyage');
    this.ui.elCampGold.textContent = `${gold} G`;
    if (this.ui.elCampCityName) this.ui.elCampCityName.textContent = camp.getCurrentScene().name;
    this.ui.elCampProgress.textContent = `💎 ${world.shards} · 🃏 ${camp.getUniqueTriadCardCount()}/${TRIAD_CARD_ORDER.length}`;
    this.ui.elCampProgress.title = `${city.name} · ${rank.title} (${world.reputation} Rep) · ${plural(world.shards, 'Shard')}`;
    const questBadge = document.getElementById('badge-quests');
    if (questBadge) {
      const count = world.activeQuests.length + getOpenStories(camp).filter(({ isBegun }) => isBegun).length;
      questBadge.textContent = String(count);
      questBadge.hidden = count === 0;
    }
    const featsBtn = document.getElementById('btn-open-feats');
    if (featsBtn) featsBtn.title = `Feats (${world.achievements.length}/${ACHIEVEMENTS.length}) · ${rank.title} (${world.reputation} Rep)`;
    const savesBtn = document.getElementById('btn-open-saves');
    if (savesBtn) savesBtn.title = `Save & Load Journal (Active: Slot ${camp.activeSlot})`;
    const activeTab = this.mode === 'triad_match' ? 'deck' : this.mode;
    document.querySelectorAll('[data-camp-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.campTab === activeTab);
    });
  }

  renderExplorer(camp) {
    const city = camp.getCurrentCity();
    const isOtherAdventure = this.shownWorld !== camp.world;
    if (isOtherAdventure) {
      this.waitingNotices = [];
      this.activeInteriorId = null;
    }
    const sceneCity = this.getActiveSceneCity(camp);
    const scene = this.mode === 'city' ? `city:${sceneCity.id}` : 'map';
    if (isOtherAdventure || !this.frame?.isConnected || this.frame.dataset.scene !== scene) this.buildFrame(scene, sceneCity);
    this.shownWorld = camp.world;
    if (this.mode === 'map') {
      swapHTML(this.getPart('map'), this.buildMapHTML(camp));
      if (!this.flight) this.lightMap(camp.world.hour).then(() => this.prepareNextHour());
    } else {
      swapHTML(this.getPart('city'), sceneCity.isInterior ? this.buildInteriorHeaderHTML(sceneCity, city) : this.buildCityHeaderHTML(camp, city));
      if (this.walkEngine) this.walkEngine.refresh();
      else this.startWalking(sceneCity);
    }
    this.renderModal();
  }

  getPart(name) {
    return this.frame.querySelector(`[data-part="${name}"]`);
  }

  buildFrame(scene, city) {
    this.destroyWalkEngine();
    this.shownModal = null;
    this.frame = document.createElement('div');
    this.frame.className = 'world-explorer-wrap';
    this.frame.dataset.scene = scene;
    this.frame.innerHTML = `
      ${this.mode === 'map' ? '<div class="overworld-layout" data-part="map"></div>' : this.buildCityStageHTML(city)}
      <div class="world-modal-host" data-part="modal"></div>
    `;
    this.frame.addEventListener('click', (e) => this.handleClick(e));
    this.ui.elCampBody.replaceChildren(this.frame);
  }

  startWalking(city) {
    const canvas = this.frame.querySelector('#city-walk-canvas');
    if (canvas.dataset.city) return; // its engine is on the way
    const epoch = ++this.walkEpoch;
    canvas.dataset.city = city.id;
    // Until then: the painting, or the dark of the evening it does not know.
    const isPaintedHour = this.game.campaign.world.hour === getHoursOf(city.id).painted;
    if (isPaintedHour) canvas.style.backgroundImage = `url("${CITY_LAYOUTS[city.id].image}")`;
    else canvas.style.backgroundColor = `rgb(${CITY_LAYOUTS[city.id].shade})`;
    const arriving = Promise.all([loadTownScene(city.id), this.canLive() ? import('./town/townEngine.js') : {}]).catch((err) => {
      console.warn('Living town could not be loaded, the stage stays flat:', err);
      return [null, {}];
    });
    arriving.then(([scene, { TownEngine }]) => {
      if (epoch !== this.walkEpoch || !canvas.isConnected) return; // left or restarted before it arrived
      const start = (Engine, stage, extra) => {
        this.createWalkEngine(Engine, stage, city, extra);
        if (this.modal || this.ui.openDialogCount > 0 || this.ui.cutscene?.isFullscreenActive) this.walkEngine.pause({ render: false });
      };
      if (!scene || !TownEngine) {
        start(CityWalkEngine, canvas);
        return;
      }
      const onFallback = (err) => {
        if (epoch !== this.walkEpoch || !canvas.isConnected) return;
        console.warn('Living town renderer unavailable, falling back to 2D stage:', err);
        this.hasWebGL2 = false;
        this.stories.breakOff();
        this.walkEngine?.destroy();
        this.walkEngine = null;
        const fresh = canvas.cloneNode(false);
        delete fresh.dataset.city;
        canvas.replaceWith(fresh);
        start(CityWalkEngine, fresh);
      };
      try {
        start(TownEngine, canvas, { onFallback });
      } catch (err) {
        onFallback(err);
      }
    });
  }

  /** Whether this browser can draw a living town. Without WebGL 2 it stays flat. */
  canLive() {
    if (this.hasWebGL2 === undefined) {
      const context = document.createElement('canvas').getContext('webgl2');
      this.hasWebGL2 = !!context;
      context?.getExtension('WEBGL_lose_context')?.loseContext(); // browsers allow only a few at a time
    }
    return this.hasWebGL2;
  }

  createWalkEngine(Engine, canvas, city, extra = {}) {
    this.walkEngine = new Engine({
      canvas,
      header: this.getPart('city'),
      game: this.game,
      city,
      onInteractSpot: (spot, opts) => this.handleSpotInteraction(spot, opts),
      onInteractSecret: (secret) => this.handleSecretDiscovery(secret),
      onChat: (person) => {
        if (this.game.campaign.meetTownsfolk(person.id)) this.render();
      },
      onOpenMap: () => this.openMap(),
      onStory: (mark, target, goOn) => this.stories.start(mark, target, goOn),
      onArrival: (engine) => this.stories.resume(engine),
      ...extra,
    });
  }

  // =========================================================================
  // INTERACTIVE WALKABLE HD-2D CITY SCENE VIEW
  // =========================================================================
  buildCityStageHTML(city) {
    const help = 'Walk with the arrow keys or W A S D, press E to talk or enter, M for the world map.';
    return `
      <div class="city-scene-stage walkable-stage" style="background:${city.skyGradient};">
        <canvas id="city-walk-canvas" class="city-walk-canvas" tabindex="0" role="img"
          aria-label="${esc(city.name)}. ${help}"></canvas>
        <div class="city-header-overlay" data-part="city"></div>
        <div class="city-controls-bar">
          <span><b>WASD</b> Walk</span>
          <span><b>Shift</b> Sprint</span>
          <span><b>E / Click</b> Interact</span>
          <span><b>M</b> Sky Map</span>
        </div>
      </div>
    `;
  }

  /** A story that Tala is in the middle of and that goes on in this city: here it comes before every quest. */
  findTaleHere(camp, cityId) {
    const isHere = ({ story, step, isBegun }) => isBegun && getCityOf(getStepScene(story, step) ?? story.cityId) === cityId;
    const [tale] = getOpenStories(camp)
      .filter((progress) => isHere(progress) && !(getWait(progress, camp)?.journeys > 0))
      .sort((a, b) => Boolean(getWait(a, camp)) - Boolean(getWait(b, camp)));
    return tale;
  }

  /** The story the chip at the top speaks of: one that goes on here, or else the one that a journey would carry on. */
  findTale(camp) {
    return this.findTaleHere(camp, camp.world.currentCityId) ?? getStoryAhead(camp);
  }

  buildCityHeaderHTML(camp, city) {
    const evt = camp.getActiveWorldEvent();
    const { done, total } = getCityProgress(camp, city.id).secrets;
    const secrets = done === total ? 'All Secrets' : plural(total - done, 'Secret');
    const news = esc(`${evt.title}: ${evt.desc}`);
    const mainQuest = camp.world.activeQuests.map((id) => QUESTS[id]).find((q) => q?.kind === 'main');
    const tale = this.findTale(camp);
    const goalText = tale
      ? getObjective(tale, camp)
      : mainQuest
        ? `${mainQuest.title}: ${mainQuest.objectiveText}`
        : `Explore all ${WORLD_CITIES.length} islands & conquer the Mythic Trial`;
    const run = camp.getTournamentRun();
    const rest = camp.getRestInfo(city.id);
    const restPrice = rest.cost > 0 ? `${rest.cost} G` : 'Free';
    const sceneId = camp.getCurrentScene().id; // an area may have a name of its own for an hour
    const hour = getHourLook(sceneId, camp.world.hour);
    const later = esc(getHourLook(sceneId, getNextHour(camp.world.hour)).name);
    const restBtn = rest.needed
      ? `<button class="hud-pill-btn rest-pill needs-rest" id="btn-rest-city" ${rest.canAfford ? '' : 'disabled'}
           title="Restore full HP & MP for your entire company at ${esc(rest.name)}. Then it is ${later}">
           ⛺ Rest · ${restPrice}
         </button>`
      : `<button class="hud-pill-btn rest-pill" id="btn-rest-city"
           title="Your company is at full HP & MP. Sit down at ${esc(rest.name)} until it is ${later}">
           ⛺ Wait
         </button>`;
    return `
      <div class="city-header-left">
        <button class="city-quest-chip" id="btn-city-quest-chip" title="${esc(goalText)} — click to open Quest Log">
          <span class="wh-kicker">${tale ? 'STORY' : mainQuest ? 'QUEST' : 'ROAM'}</span>
          <span class="wh-goal">${esc(goalText)}</span>
        </button>
        <span class="city-sub-meta" title="Triad Regional Rules: ${esc(city.regionRules)}">🃏 ${esc(city.regionRules)} · ✦ ${secrets}</span>
        <span class="city-hour" title="Time passes when you travel, win a battle or rest">${hour.icon} ${esc(hour.name)}</span>
      </div>
      <div class="city-header-right">
        ${
          run
            ? `<button class="hud-pill-btn cup-pill" id="btn-open-cup" title="Continue active tournament run">
                 🏆 Rd ${run.round + 1}
               </button>`
            : ''
        }
        ${
          evt.cityId === city.id
            ? `<div class="event-pill active-here" title="${news}">✦ EVENT<span>: ${esc(evt.title)}</span></div>`
            : `<button class="event-pill" id="btn-event-map" title="${news}">✦ ${esc(evt.title)} ▸</button>`
        }
        ${restBtn}
        ${
          getCityAreas(city.id).length > 0
            ? '<button class="hud-pill-btn" id="btn-city-plan" title="See the parts of this city">🧭 Around town</button>'
            : ''
        }
        <button class="hud-pill-btn" id="btn-goto-map" title="Open Sky World Map (M)">🗺 Map</button>
      </div>
    `;
  }

  // =========================================================================
  // AREAS OF A CITY
  // =========================================================================
  /** Tala comes in where the path from the last painting ends. */
  enterScene(sceneId) {
    const camp = this.game.campaign;
    const path = getPaths(camp.getCurrentScene().id).find(({ to }) => to === sceneId);
    if (!camp.walkToScene(sceneId)) return;
    if (path) this.placeTala(sceneId, path.arriveAt);
    this.activeInteriorId = null;
    this.modal = null;
    this.render();
  }

  /** Where Tala stands when a painting opens the next time: on the ground closest to a spot, looking into the picture. */
  placeTala(sceneId, { x, y }) {
    const { places } = getMemory(this.game.campaign);
    const doorstep = nearestDoorstep(CITY_LAYOUTS[sceneId], x, y);
    const companions = this.walkEngine?.companions.map(({ id }) => id); // the same two come along
    places[sceneId] = { ...places[sceneId], ...(companions && { companions }), ...doorstep, facing: doorstep.x < 50 ? 'right' : 'left' };
  }

  /** From the city plan: straight to a part of the city she has been to. */
  strollTo(sceneId) {
    sfx.select();
    this.ui.cutscene.playScreenTransition(getWalkScene(sceneId).name, () => this.enterScene(sceneId));
  }

  /** The city as a handful of framed pictures, with the ways between them. */
  buildPlanHTML() {
    const camp = this.game.campaign;
    const city = camp.getCurrentCity();
    const scenes = getCityScenes(city.id);
    const cityOnPlan = getCityOnPlan(getCityAreas(city.id));
    const placeOf = (sceneId) => scenes.find(({ id }) => id === sceneId).plan ?? cityOnPlan;
    const ways = scenes.flatMap(({ id }) => getPaths(id).filter(({ to }) => id < to).map(({ to, when }) => {
      const [a, b] = [placeOf(id), placeOf(to)];
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" ${!when || when(camp) ? 'class="open"' : ''} />`;
    }));
    return `
      <div class="modal-kicker">🧭 Around town</div>
      <h2 class="npc-dialog-name" id="world-modal-title">${esc(city.name)}</h2>
      <div class="city-plan">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${ways.join('')}</svg>
        ${scenes.map((scene) => this.buildPlanCardHTML(camp, scene, placeOf(scene.id))).join('')}
      </div>
    `;
  }

  buildPlanCardHTML(camp, scene, { x, y }) {
    const { currentCityId, visitedAreas, discoveredSecrets } = camp.world;
    const isHere = scene.id === camp.getCurrentScene().id;
    const isKnown = scene.id === currentCityId || visitedAreas.includes(scene.id);
    const secrets = camp.getSceneSecrets(scene.id);
    const found = secrets.filter(({ id }) => discoveredSecrets.includes(id)).length;
    const summary = isKnown ? (scene.summary ?? scene.subtitle) : 'You have not been there yet. Follow the path on foot.';
    const mark = isHere ? 'You are here' : isKnown && secrets.length > 0 ? `✦ ${found} / ${secrets.length} secrets` : '';
    const [tale] = getStoriesOnStreet(scene.id, camp);
    const opponents = findWay(currentCityId, scene.id, camp) ? getWaitingOpponents(scene.id, camp) : [];
    const names = opponents.length > 2 ? `${opponents.length} card opponents` : opponents.map(({ name }) => name).join(' · ');
    return `
      <button class="plan-card ${isHere ? 'here' : ''} ${isKnown ? '' : 'unknown'}" style="left:${x}%; top:${y}%"
        data-walk-to="${scene.id}" ${isHere || !isKnown ? 'disabled' : ''}>
        <span class="plan-picture" style="background-image:url('${CITY_LAYOUTS[scene.id].image}')"></span>
        <strong>${esc(scene.name)}</strong>
        <small>${esc(summary)}</small>
        ${mark ? `<em>${mark}</em>` : ''}
        ${names ? `<em class="plan-duel" title="Triad matches you have not won yet">🃏 ${esc(names)}</em>` : ''}
        ${tale ? `<em class="plan-story">📖 ${esc(tale.story.title)}</em>` : ''}
      </button>
    `;
  }

  buildInteriorHeaderHTML(interior, city) {
    const keeper =
      WORLD_SHOPS[interior.shopId]?.keeper ||
      interior.spots.find((s) => s.kind === 'npc')?.name ||
      'the keeper';
    const action = interior.innCityId ? 'rest your company' : 'browse';
    return `
      <div class="city-header-left">
        <div class="city-quest-chip" title="${esc(interior.subtitle)}">
          <span class="wh-kicker">INDOORS</span>
          <span class="wh-goal">${esc(interior.name)}</span>
        </div>
        <span class="city-sub-meta">Talk to ${esc(keeper)} to ${action} · Examine curios around the room</span>
      </div>
      <div class="city-header-right">
        <button class="hud-pill-btn" id="btn-exit-interior" title="Step back outside into ${esc(city.name)}">🚪 Step Outside</button>
        <button class="hud-pill-btn" id="btn-goto-map" title="Open Sky World Map (M)">🗺 Map</button>
      </div>
    `;
  }

  enterInterior(shopId) {
    const interior = getShopInterior(shopId);
    if (!interior) return false;
    this.modal = null;
    this.activeInteriorId = shopId;
    if (this.walkEngine?.memory) delete this.walkEngine.memory.places[interior.id];
    this.render();
    return true;
  }

  exitInterior({ withTransition = false } = {}) {
    this.stories.breakOff();
    const interior = this.activeInteriorId ? getShopInterior(this.activeInteriorId) : null;
    if (!interior) return;
    const leave = () => {
      const outside = this.game.campaign.getCurrentScene();
      const returnSpot = outside.spots.find((s) => s.id === interior.returnSpotId);
      if (returnSpot) this.placeTala(outside.id, returnSpot);
      this.activeInteriorId = null;
      this.modal = null;
      this.render();
    };
    if (withTransition && !this.ui.cutscene.isCurtainMoving) {
      sfx.select();
      this.ui.cutscene.playScreenTransition(this.game.campaign.getCurrentScene().name, leave);
    } else {
      leave();
    }
  }

  enterCity() {
    sfx.select();
    this.mode = 'city';
    this.activeInteriorId = null;
    this.render();
  }

  /** `until`: one of HOURS, for an inn or a fire; left out, a short rest of one hour. A fire costs nothing. */
  restAtCurrentCity(until = null) {
    this.stories.breakOff();
    const camp = this.game.campaign;
    const wasTired = camp.needsRest();
    const fire = this.modal?.kind === 'fire' ? this.modal.data.place : null;
    const res = camp.restAtCity(camp.world.currentCityId, { until: until ?? getNextHour(camp.world.hour), free: Boolean(fire) });
    if (fire && res.ok) res.innName = fire.name;
    if (!res.ok) {
      sfx.error();
      this.ui.showToast(res.reason);
      return;
    }
    sfx.heal();
    const fee = res.cost > 0 ? ` (−${res.cost} G)` : ' (Free)';
    const hour = getHourLook(camp.getCurrentScene().id, camp.world.hour);
    const place = res.innName.replace(/^(A|The) /, (article) => article.toLowerCase());
    this.ui.showToast(
      wasTired
        ? `⛺ Rested at ${place}${fee} — full HP & MP restored!`
        : `${hour.icon} A quiet while at ${place}. Now it is ${hour.name}.`
    );
    if (until) this.modal = null; // back into the room, to see the light change
    const restLine = voice.pickCompanyReaction(camp.unlockedHeroes, 'rest');
    if (restLine) this.ui.showVoiceBark(restLine, { mood: 'happy' });
    this.render();
  }

  /** A fire or a bench outdoors, where everybody may rest for free. */
  restAt(place) {
    this.openModal('fire', { place });
  }

  hasNpcAction(spot, camp = this.game.campaign) {
    const { activeQuests, completedQuests } = camp.world;
    const quest = QUESTS[spot.questId];
    const hasQuest = Boolean(quest && (!completedQuests.includes(quest.id) || activeQuests.includes(quest.id)));
    const isRecruit = Boolean(
      spot.recruitHeroId &&
        !camp.unlockedHeroes.includes(spot.recruitHeroId) &&
        (!spot.recruitRequires || spot.recruitRequires(camp))
    );
    const hasDuel = Boolean(getChallenger(spot.challengerId));
    return isRecruit || hasDuel || hasQuest;
  }

  handleSpotInteraction(spot, options = {}) {
    if (spot.isUnlocked && !spot.isUnlocked(this.game.campaign)) {
      sfx.error();
      this.ui.showToast(spot.lockText || 'This area is not yet accessible!');
      return;
    }
    if (spot.kind === 'battle') {
      this.startBattle(spot.chapterId);
    } else if (spot.kind === 'path') {
      this.enterScene(spot.to);
    } else if (spot.kind === 'exit') {
      this.exitInterior();
    } else if (spot.kind === 'rest') {
      this.restAt(spot);
    } else if (spot.kind === 'shop') {
      if (spot.questId) this.game.campaign.acceptQuest(spot.questId);
      if (!options.openShopMenu && getShopInterior(spot.shopId)) {
        this.enterInterior(spot.shopId);
      } else {
        this.openModal('shop', { shopId: spot.shopId, tab: 'buy' });
      }
    } else if (spot.kind === 'inn') {
      if (getShopInterior(spot.interiorId)) {
        this.enterInterior(spot.interiorId);
      } else {
        this.restAtCurrentCity();
      }
    } else if (spot.kind === 'npc' && spot.opensShopId) {
      this.openModal('shop', { shopId: spot.opensShopId, tab: 'buy' });
    } else if (spot.kind === 'npc' && spot.opensInnCityId) {
      this.openModal('inn', { cityId: spot.opensInnCityId, spot });
    } else if (spot.kind === 'npc' && spot.opensVoyage) {
      this.visitVoyage();
    } else if (spot.kind === 'tournament') {
      this.openModal('tournament', { tournamentId: spot.tournamentId });
    } else if (spot.kind === 'npc' && options.fromConverse && !this.hasNpcAction(spot)) {
      // In living 3D towns, TownEngine.converse() already delivered the full portrait conversation in-world!
      return;
    } else {
      this.openModal(spot.kind, { spot, fromConverse: Boolean(options.fromConverse) });
    }
  }

  startBattle(chapterId) {
    const camp = this.game.campaign;
    const ch = camp.getChapter(chapterId);
    const cap = ch.maxParty || ch.heroSpawns.length;
    const deployPool = [...new Set([...camp.unlockedHeroes, ...(ch.unlocksOnStart || [])])];
    // Open the tactical squad briefing without prematurely mutating unlockedHeroes if the player cancels.
    if (deployPool.length > cap || (ch.isBounty && deployPool.length >= 4)) {
      const isDebut = !camp.completedChapters.includes(ch.id);
      const debutIds = isDebut ? (ch.newlyRecruited || []).map((r) => r.id) : [];
      const spawnOrder = ch.heroSpawns.map((s) => s.id);
      const preferred = ['tala', ...debutIds, ...(camp.world.battleParty || []), ...spawnOrder, ...deployPool];
      const party = [...new Set(preferred)].filter((id) => deployPool.includes(id)).slice(0, cap);
      this.openModal('deploy', { chapterId: ch.id, party });
      return;
    }
    this.launchChapterBattle(chapterId);
  }

  launchChapterBattle(chapterId) {
    const party = this.modal?.kind === 'deploy' ? this.modal.data.party : null;
    sfx.select();
    const { title } = this.game.campaign.getChapter(chapterId);
    this.ui.cutscene.playScreenTransition(`Marching to ${title}`, () =>
      this.game.startChapter(chapterId, party ? { party } : {})
    );
  }

  handleSecretDiscovery(secret) {
    const camp = this.game.campaign;
    const sec = camp.discoverSecret(camp.world.currentCityId, secret.id);
    if (sec) {
      this.openModal('secret', { sec }, 'secret');
      const secLine = voice.pickCompanyReaction(camp.unlockedHeroes, 'secret');
      if (secLine) this.ui.showVoiceBark(secLine, { mood: 'happy' });
    }
  }

  // =========================================================================
  // INTERACTIVE SKY-ARCHIPELAGO OVERWORLD MAP
  // =========================================================================
  buildMapHTML(camp) {
    const evt = camp.getActiveWorldEvent();
    const airship = (kind) => `
          <span class="map-airship ${kind}"><img src="./assets/map/sky_airship.png" alt="" draggable="false" data-lit="airship" /></span>`;
    const selected = getCity(this.selectedMapCityId);
    const lanes = SKY_LANES.map(([fromId, toId]) => {
      const { x: x1, y: y1 } = getCity(fromId).mapPos;
      const { x: x2, y: y2 } = getCity(toId).mapPos;
      const isOpen = camp.isCityUnlocked(fromId) && camp.isCityUnlocked(toId);
      return `<line x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%" ${isOpen ? 'class="open"' : ''} />`;
    }).join('');

    return `
      <div class="overworld-canvas">
        <img src="./assets/world_map_sky.jpg" alt="" class="world-map-art-bg" draggable="false" data-lit="sky" />
        <div class="map-living-sky" aria-hidden="true">
          <span class="map-sky-cloud cloud-a"></span>
          <span class="map-sky-cloud cloud-b"></span>
          <span class="map-sky-cloud cloud-c"></span>
          <svg class="map-sky-decor" viewBox="0 0 1000 560" preserveAspectRatio="none">
            <g class="map-sky-birds flock-a">
              <path d="M0,6 Q4,0 8,6 Q12,0 16,6" />
              <path d="M22,12 Q25,7 28,12 Q31,7 34,12" />
              <path d="M12,18 Q15,14 18,18 Q21,14 24,18" />
            </g>
            <g class="map-sky-birds flock-b">
              <path d="M0,5 Q3,0 6,5 Q9,0 12,5" />
              <path d="M16,10 Q19,6 22,10 Q25,6 28,10" />
            </g>
          </svg>
          ${airship('ship-main')}${airship('ship-far')}
        </div>
        <svg class="map-routes-svg" width="100%" height="100%" aria-hidden="true">${lanes}</svg>
        <div class="map-compass">N ✦</div>
        <div class="map-legend">
          <span>Sky-Archipelago</span>
          <span class="ml-key"><i class="ml-dot open"></i>Available</span>
          <span class="ml-key"><i class="ml-dot visited"></i>Visited</span>
          <span class="ml-key"><i class="ml-dot locked"></i>Locked</span>
        </div>
        <div class="map-hour" title="Time passes when you travel, win a battle or rest">${buildHourLabel(camp.world.hour)}</div>
        ${airship('ship-flight')}
        ${WORLD_CITIES.map((city) => this.buildIslandHTML(camp, city, city === selected, evt)).join('')}
        ${buildMapFireHTML(this.ui)}
      </div>
      <aside class="map-detail-panel">
        ${camp.isCityUnlocked(selected.id) ? this.buildIslandDetailHTML(camp, selected) : this.buildLockedIslandHTML(selected)}
        ${this.buildReputationHTML(camp)}
      </aside>
    `;
  }

  buildIslandHTML(camp, city, isSelected, evt) {
    const isOpen = camp.isCityUnlocked(city.id);
    const isHere = camp.world.currentCityId === city.id;
    const isVisited = isHere || (camp.world.visitedCities || ['banaue_aerie']).includes(city.id);
    const hasEvent = isOpen && evt.cityId === city.id;
    const hasQuest =
      isOpen &&
      (camp.world.activeQuests || []).some((qid) => QUESTS[qid]?.cityId === city.id);
    const hasBattle =
      isOpen &&
      (getCitySpots(city.id).some(
        (s) =>
          s.kind === 'battle' &&
          (!s.isHiddenUntil || s.isHiddenUntil(camp)) &&
          (!s.isUnlocked || s.isUnlocked(camp)) &&
          !camp.completedChapters.includes(s.chapterId)
      ) ||
        getCityContracts(city.id).some((c) => camp.isContractUnlocked(c.id) && !camp.isContractCleared(c.id)));
    const stateClass = !isOpen ? 'locked' : isVisited ? 'unlocked visited' : 'unlocked available';
    const label = isOpen ? esc(city.name) : city.isSecretCity ? '??? (Shrouded Isle)' : esc(city.name);
    const badges = [];
    if (!isOpen) badges.push('<span class="map-status-tag tag-locked">🔒<span class="tag-word"> LOCKED</span></span>');
    else if (!isVisited) badges.push('<span class="map-status-tag tag-open">✦<span class="tag-word"> NEW</span></span>');
    if (hasEvent) badges.push('<span class="map-status-tag tag-event">✦<span class="tag-word"> EVENT</span></span>');
    if (hasQuest) badges.push('<span class="map-status-tag tag-quest">!<span class="tag-word"> QUEST</span></span>');
    if (hasBattle) badges.push('<span class="map-status-tag tag-battle">⚔<span class="tag-word"> BATTLE</span></span>');
    if (isOpen && getStoriesIn(city.id, camp).length > 0) badges.push('<span class="map-status-tag tag-story" title="A story goes on here">📖<span class="tag-word"> STORY</span></span>');
    const landmarkSrc = `./assets/map/landmark_${city.id}.png`;
    return `
      <button class="map-island-node ${stateClass} ${isHere ? 'current' : ''} ${isSelected ? 'selected' : ''}"
        style="left:${city.mapPos.x}%; top:${city.mapPos.y}%;" data-map-city="${city.id}" aria-pressed="${isSelected}">
        ${badges.length ? `<span class="map-badge-row">${badges.join('')}</span>` : ''}
        <span class="island-landmark-wrap">
          <img class="island-landmark-img" src="${landmarkSrc}" alt="" draggable="false" data-lit="${city.id}" />
          ${
            isHere
              ? `<span class="map-here-crest" title="Tala’s company is here">
                   <img class="map-tala-pin" src="${this.getPortrait('tala')}" alt="You are here" />
                 </span>`
              : !isOpen
                ? '<span class="map-lock-sigil" aria-hidden="true">🔒</span>'
                : ''
          }
        </span>
        <span class="island-caption">
          <strong>${isOpen && isVisited ? '<span class="cap-visited" title="Visited">✓ </span>' : ''}${label}</strong>
          ${isOpen ? this.buildIslandCounters(camp, city.id) : '<span class="island-locked-sub">Shrouded</span>'}
        </span>
      </button>
    `;
  }

  /** The small line below an island's name: what is left to do there. */
  buildIslandCounters(camp, cityId) {
    const { battles, duels, secrets } = getCityProgress(camp, cityId);
    const left = [
      ['⚔', battles, 'battle'],
      ['🃏', duels, 'duel'],
      ['✦', secrets, 'secret'],
    ].filter(([, { done, total }]) => done < total);
    if (left.length === 0) return '<span class="island-left">✓ All done</span>';
    return `<span class="island-left">${left
      .map(([icon, { done, total }, word]) => `<span title="${plural(total - done, word)} left">${icon} ${total - done}</span>`)
      .join('')}</span>`;
  }

  buildIslandDetailHTML(camp, city) {
    const evt = camp.getActiveWorldEvent();
    const { battles, duels, secrets } = getCityProgress(camp, city.id);
    const cups = TRIAD_TOURNAMENTS.filter((t) => t.cityId === city.id && (!t.isUnlocked || t.isUnlocked(camp)));
    const cupsWon = cups.filter((t) => camp.world.tournamentsWon.includes(t.id)).length;
    const rows = [
      ['⚔ Battles', battles.done, battles.total, 'won'],
      ['🃏 Triad Duels', duels.done, duels.total, 'won'],
      ['🏆 Cups', cupsWon, cups.length, 'won'],
      ['✦ Hidden Secrets', secrets.done, secrets.total, 'found'],
    ].filter(([, , total]) => total > 0);
    const buildRow = ([label, done, total, word]) => {
      const [state, mark] = done === total ? ['complete', '✓ '] : ['', ''];
      return `<div class="${state}"><span>${label}</span><b>${mark}${done} / ${total} ${word}</b></div>`;
    };
    return `
      <div class="panel-heading">Selected Island</div>
      <h2 class="md-title">${esc(city.name)}</h2>
      <div class="md-sub">${esc(city.subtitle)}</div>
      <p class="md-desc">${esc(city.description)}</p>
      ${evt.cityId === city.id ? `<p class="event-note"><b>✦ ${esc(evt.title)}</b>${esc(evt.desc)}</p>` : ''}
      ${getStoriesIn(city.id, camp)
        .map((tale) => `<p class="event-note"><b>📖 ${esc(tale.story.title)}</b>${esc(tale.isBegun ? getObjective(tale, camp) : tale.story.hook)}</p>`)
        .join('')}
      <div class="md-stats">
        <div><span>Regional Rules</span><b>${esc(city.regionRules)}</b></div>
        ${rows.map(buildRow).join('')}
      </div>
      <div class="md-actions">
        ${
          camp.world.currentCityId === city.id
            ? `<button class="btn-primary" id="btn-enter-current-city">🏘 Enter ${esc(city.name)}</button>`
            : `<button class="btn-primary" data-travel-to="${city.id}">⛵ Fly to ${esc(city.name)}</button>`
        }
      </div>
    `;
  }

  buildLockedIslandHTML(city) {
    return `
      <div class="panel-heading">Locked Destination</div>
      <h2 class="md-title">${city.isSecretCity ? '??? Secret Floating Isle' : esc(city.name)}</h2>
      <div class="md-sub">Shrouded in Sky-Mist</div>
      <p class="md-desc"><b>How to Unlock:</b> ${esc(city.unlockHint)}</p>
      <div class="empty-note">Complete quests, win Triad matches, or hunt down secret charts to open this sky-route!</div>
    `;
  }

  buildReputationHTML(camp) {
    const { reputation } = camp.world;
    const { current, next } = getReputationRank(reputation);
    const share = next ? (reputation - current.minRep) / (next.minRep - current.minRep) : 1;
    return `
      <div class="rep-card">
        <div class="panel-heading">Reputation · ${esc(current.title)}</div>
        <div class="rep-perk">${esc(current.perk)}</div>
        <div class="rep-meter">
          <div class="exp-track"><div class="exp-fill" style="width:${Math.round(share * 100)}%"></div></div>
          <span class="exp-label">${reputation}${next ? ` / ${next.minRep}` : ' MAX'}</span>
        </div>
      </div>
      ${this.buildArenaCardHTML(camp)}
      ${buildMapCardHTML(this.ui)}
    `;
  }

  buildArenaCardHTML(camp) {
    const unlocked = camp.completedChapters.includes(3);
    const best = camp.world.arenaBestWave || 0;
    const ng = camp.world.ngPlusCount || 0;
    const claimed = camp.world.arenaMilestonesClaimed || [];
    const nextMs = ARENA_MILESTONES.find((m) => !claimed.includes(m.wave));
    const milestoneLine = unlocked
      ? nextMs
        ? `<div class="arena-milestone">🎯 Next Milestone (Wave ${nextMs.wave} · <b>${esc(nextMs.title)}</b>): ${esc(nextMs.summary)}</div>`
        : `<div class="arena-milestone done">★ All ${ARENA_MILESTONES.length} Arena Milestones Claimed!</div>`
      : '';
    return `
      <div class="arena-card ${unlocked ? 'unlocked' : 'locked'}">
        <div class="panel-heading">⚔ Sky-Arena Gauntlet ${ng ? `· NG+${ng}` : ''}</div>
        <div class="arena-sub">${
          unlocked
            ? best > 0
              ? `Best Record: <b>Wave ${best}</b> · Escalating tactical waves &amp; Shards!`
              : 'Escalating tactical trials atop the clouds — endless waves, bosses &amp; Shards!'
            : 'Unlocks after clearing Chapter III (Crown Citadel).'
        }</div>
        ${milestoneLine}
        ${
          unlocked
            ? `<button class="btn-primary btn-sm" id="btn-enter-arena">⚔ Enter Wave 1</button>`
            : ''
        }
      </div>
    `;
  }

  openPartyPrep() {
    sfx.select();
    this.modal = null;
    this.mode = 'party';
    this.render();
    this.ui.showToast('🛡 Adjust Skills, Runes, Card Junctions & Gear, then return to deploy!');
  }

  enterSkyArena() {
    if (!this.game.campaign.completedChapters.includes(3)) return;
    sfx.select();
    this.ui.cutscene.playScreenTransition('SKY-ARENA · WAVE 1', () => this.game.startArenaWave(1));
  }

  async startNewGamePlus() {
    const camp = this.game.campaign;
    if (!camp.canStartNewGamePlus()) return;
    const ok = await this.ui.confirm({
      title: 'Begin New Game+?',
      text:
        'Start a Veteran New Game+ cycle carrying over your Triple Triad card album, Hero Bonds, Feats, Gold, and Arena records while resetting story chapters with tougher foes (+2 Lv.)?',
      confirmLabel: '✦ Begin New Game+',
    });
    if (!ok) return;
    camp.startNewGamePlus(camp.activeSlot);
    this.closeModal();
    this.mode = 'city';
    this.render();
    this.ui.showToast(`✦ New Game+ Cycle ${camp.world.ngPlusCount} started! Cards, Bonds & Gold preserved.`);
  }

  /** Sits down by Lola Sabel's fire. Her tales are loaded with the first visit. */
  async visitVoyage(where) {
    const { mode } = this;
    try {
      await this.game.loadVoyage();
    } catch (err) {
      console.warn('The Endless Sky could not be loaded:', err);
      this.ui.showToast('The wind carried the tale away. Check your connection and sit down again.');
      return;
    }
    if (this.game.screen === 'camp' && this.mode === mode) this.ui.voyage.visit(where); // unless the player went elsewhere meanwhile
  }

  openMap(cityId = this.game.campaign.world.currentCityId) {
    this.stories.breakOff();
    sfx.select();
    this.mode = 'map';
    this.activeInteriorId = null;
    this.modal = null;
    this.selectedMapCityId = cityId;
    music.play('map');
    this.render();
  }

  selectIsland(cityId) {
    sfx.select();
    if (this.selectedMapCityId === cityId) return;
    this.selectedMapCityId = cityId;
    // Update active pin & inspector panel in place so drifting airships, clouds & birds never reset their CSS animations.
    if (this.mode === 'map' && this.frame?.isConnected) {
      const camp = this.game.campaign;
      const selected = getCity(cityId);
      const panel = this.frame.querySelector('.map-detail-panel');
      if (selected && panel) {
        this.frame.querySelectorAll('.map-island-node').forEach((node) => {
          const isSel = node.dataset.mapCity === cityId;
          node.classList.toggle('selected', isSel);
          node.setAttribute('aria-pressed', String(isSel));
        });
        panel.innerHTML = `
          ${camp.isCityUnlocked(selected.id) ? this.buildIslandDetailHTML(camp, selected) : this.buildLockedIslandHTML(selected)}
          ${this.buildReputationHTML(camp)}
        `;
        shownHTML.delete(this.getPart('map'));
        return;
      }
    }
    this.render();
  }

  /** The light of an hour on the map, at once or within some seconds. */
  async lightMap(hour, seconds = 0) {
    const map = this.frame.querySelector('.overworld-canvas');
    if (!map) return;
    try {
      await this.skyMap.show(map, hour, seconds);
    } catch (err) {
      console.warn('The sky map stays as it was painted:', err);
      map.dataset.hour = 'day';
    }
  }

  /** The next journey will need the light of the next hour. */
  prepareNextHour() {
    const map = this.frame.querySelector('.overworld-canvas');
    if (map?.dataset.hour && !this.flight && !prefersReducedMotion()) this.skyMap.prepare(map, getNextHour(map.dataset.hour));
  }

  async travelTo(cityId) {
    const camp = this.game.campaign;
    const { currentCityId, hour } = camp.world;
    if (this.flight || !camp.travelToCity(cityId)) return;
    sfx.hawk();
    const { name } = camp.getCurrentCity();
    music.play(`city:${cityId}`);
    await this.flyAcross(currentCityId, cityId, hour);
    if (this.game.screen !== 'camp' || this.mode !== 'map') return; // somebody was quicker than the airship
    this.ui.cutscene.playScreenTransition(`Sailing to ${name}`, () => {
      this.ui.showToast(`⛵ Arrived at ${name}!`);
      const arriveLine = voice.pickCityArrival(cityId, camp.unlockedHeroes);
      if (arriveLine) this.ui.showVoiceBark(arriveLine, { mood: 'happy', durationMs: 3800 });
      this.mode = 'city';
      this.activeInteriorId = null;
      this.render();
    });
  }

  /** A journey takes an hour: the airship crosses the map while the light changes. A click or a key lands it at once. */
  async flyAcross(fromId, toId, hourBefore) {
    const map = this.frame.querySelector('.overworld-canvas');
    if (!map || fromId === toId || prefersReducedMotion()) return;
    const { hour } = this.game.campaign.world;
    const hours = getHoursBetween(hourBefore, hour);
    const seconds = FLIGHT + FLIGHT_HOUR * Math.max(0, hours.length - 1);
    const flight = {};
    const landed = new Promise((land) => (flight.land = land));
    this.flight = flight;
    music.setHour(hour);
    flyShip(map, getCity(fromId).mapPos, getCity(toId).mapPos, seconds).then(flight.land);
    this.turnLight(map, hours, seconds / hours.length, flight);
    await landed;
    this.flight = null;
  }

  /** Lets the hours of a flight pass over the map, one after the other. */
  async turnLight(map, hours, seconds, flight) {
    for (const hour of hours) {
      if (this.flight !== flight) return;
      await this.lightMap(hour, seconds);
      await wait(seconds / 2);
      map.querySelector('.map-hour').innerHTML = buildHourLabel(hour); // when the sky looks like it
      await wait(seconds / 2);
    }
  }

  async watchScene(sceneId) {
    this.closeModal();
    await this.ui.cutscene.playCutscene(sceneId);
    if (this.game.screen === 'camp') this.openModal('chronicle');
  }

  async watchBondFromChronicle(spec) {
    const [pairId, rank] = String(spec || '').split(':');
    if (!pairId || !rank) return;
    this.closeModal();
    await this.ui.playBondScene(pairId, rank, { fromChronicle: true });
  }

  async watchEndingFromChronicle() {
    this.closeModal();
    await this.ui.cutscene.playEndingSequence(this.game.campaign);
    if (this.game.screen === 'camp') this.openModal('chronicle');
  }

  // =========================================================================
  // MODALS: one at a time; a modal opened from another one returns to it
  // =========================================================================
  openModal(kind, data = {}, sound = 'open') {
    this.stories.breakOff();
    sfx[sound]();
    if (!this.modal) this.focusBeforeModal = getControlSelector(document.activeElement);
    // Topbar journal modals replace each other instead of infinitely stacking on repeated clicks.
    const isTopLevelJournal = ['quests', 'chronicle', 'saves'].includes(kind);
    const parent = isTopLevelJournal ? null : this.modal?.kind === kind ? this.modal.parent : this.modal;
    const modalRef = { kind, data, parent };
    this.modal = modalRef;
    this.render();
    const key =
      (kind === 'shop' && WORLD_SHOPS[data.shopId]?.spriteKey) ||
      ((kind === 'npc' || kind === 'inn') && data.spot?.spriteKey) ||
      (kind === 'tournament' && data.spot?.spriteKey);
    if (key && this.game.spriteBank?.ensureReady) {
      this.game.spriteBank.ensureReady([key]).then(() => {
        if (this.modal === modalRef) this.renderModal();
      });
    }
  }

  updateModal(changes) {
    sfx.select();
    Object.assign(this.modal.data, changes);
    this.render();
  }

  /** Another tab or filter shows a different list, which starts at its top. */
  switchList(changes) {
    this.updateModal(changes);
    this.frame.querySelectorAll('.modal-scroll').forEach((list) => (list.scrollTop = 0));
  }

  closeModal() {
    if (!this.modal) return;
    sfx.close();
    this.modal = this.modal.parent || null;
    this.render();
  }

  renderModal() {
    const host = this.getPart('modal');
    const previous = this.shownModal;
    if (previous) previous.scroll = [...host.querySelectorAll('.modal-scroll')].map((list) => list.scrollTop);
    swapHTML(host, this.modal ? this.buildModalHTML(this.modal) : '');
    this.shownModal = this.modal;
    if (!this.modal) {
      this.walkEngine?.resume();
      if (previous) this.returnFocus();
      return;
    }
    this.walkEngine?.pause();
    host.querySelectorAll('.modal-scroll').forEach((list, i) => (list.scrollTop = this.modal.scroll?.[i] || 0));
    const box = host.querySelector('.world-modal-box');
    if (!box.contains(document.activeElement)) box.focus({ preventScroll: true });
  }

  /** The log opens at the story the chip speaks of: there may be a dozen other quests above it. */
  showTaleInLog() {
    const tale = this.findTale(this.game.campaign);
    if (tale) this.frame.querySelector(`[data-story="${tale.story.id}"]`)?.scrollIntoView({ block: 'center' });
  }

  returnFocus() {
    const opener = this.focusBeforeModal && this.ui.elCamp.querySelector(this.focusBeforeModal);
    (opener || this.frame.querySelector('#city-walk-canvas'))?.focus({ preventScroll: true });
  }

  buildModalHTML({ kind, data }) {
    const builders = {
      npc: () => this.buildNpcHTML(data.spot, data),
      shop: () => this.buildShopHTML(WORLD_SHOPS[data.shopId], data.tab),
      inn: () => this.buildInnHTML(data.cityId, data.spot),
      fire: () => this.buildFireHTML(data.place),
      plan: () => this.buildPlanHTML(),
      secret: () => this.buildSecretHTML(data.sec),
      story: () => this.buildStoryEndHTML(data),
      pack: () => this.buildPackHTML(data),
      board: () => this.buildBoardHTML(),
      deploy: () => this.buildDeployHTML(this.game.campaign.getChapter(data.chapterId), data),
      contract: () => this.buildContractHTML(getContract(data.contractId), data),
      tournament: () => this.buildTournamentHTML(TRIAD_TOURNAMENTS.find((t) => t.id === data.tournamentId), data.news),
      quests: () => this.buildLogHTML(data.tab || 'quests', data.filter || 'all'),
      saves: () => this.buildSavesHTML(),
      chronicle: () => this.buildChronicleHTML(),
    };
    return `
      <div class="world-modal-backdrop" id="world-modal-backdrop">
        <div class="world-modal-box kind-${kind}" role="dialog" aria-modal="true"
          aria-labelledby="world-modal-title" tabindex="-1">
          <button class="modal-close-x" id="btn-close-world-modal" title="Close (Esc)" aria-label="Close">✕</button>
          ${builders[kind]()}
        </div>
      </div>
    `;
  }

  // =========================================================================
  // INPUT
  // =========================================================================
  handleClick(e) {
    if (this.flight) {
      this.flight.land();
      return;
    }
    const button = e.target.closest('button');
    if (!button) {
      if (e.target.id === 'world-modal-backdrop') this.closeModal();
      return;
    }
    const name = button.id in CLICKS ? button.id : Object.keys(button.dataset).find((key) => key in CLICKS);
    if (name) CLICKS[name](this, button.dataset[name], button);
  }

  /** Keys of the map, open-world tabs, and modals. The walking city listens for itself. */
  handleKey(e) {
    const isCamp = this.game.screen === 'camp' && !this.game.dialogueActive && !['triad_match', 'voyage'].includes(this.mode);
    if (
      !isCamp ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.closest?.('dialog') ||
      this.ui.openDialogCount > 0 ||
      this.ui.cutscene?.isCurtainMoving
    ) {
      return;
    }
    if (this.flight) {
      this.flight.land();
      return;
    }
    const tag = e.target?.tagName;
    const isTypingField = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    if (this.modal && this.frame?.isConnected) {
      this.handleModalKey(e);
      return;
    }
    if (e.repeat || isTypingField) return;
    const k = e.key.toLowerCase();
    if (k === 'i') {
      e.preventDefault();
      sfx.select();
      if (this.mode === 'items') {
        const prev = this.returnFromHotkey;
        this.returnFromHotkey = null;
        this.mode = prev?.mode || 'city';
        this.activeInteriorId = this.mode === 'city' ? prev?.interiorId || null : null;
      } else {
        this.returnFromHotkey = { mode: this.mode, interiorId: this.activeInteriorId };
        this.destroyWalkEngine();
        this.mode = 'items';
      }
      this.render();
      return;
    }
    if (k === 'm') {
      e.preventDefault();
      if (this.mode === 'map') {
        const prev = this.returnFromHotkey;
        this.returnFromHotkey = null;
        sfx.select();
        this.mode = prev?.mode || 'city';
        this.activeInteriorId = this.mode === 'city' ? prev?.interiorId || null : null;
        this.render();
      } else {
        this.returnFromHotkey = { mode: this.mode, interiorId: this.activeInteriorId };
        this.openMap();
      }
      return;
    }
    if (this.mode === 'map' && k === 'escape') {
      e.preventDefault();
      this.returnFromHotkey = null;
      this.enterCity();
    }
  }

  handleModalKey(e) {
    const box = this.frame.querySelector('.world-modal-box');
    if (e.key === 'Escape') {
      e.preventDefault();
      this.closeModal();
    } else if (Object.hasOwn(SCROLL_KEYS, e.key)) {
      const list = box.querySelector('.modal-scroll');
      if (!list || list.contains(e.target)) return; // the browser scrolls what has the focus in it
      e.preventDefault();
      list.scrollBy({ top: SCROLL_KEYS[e.key] * list.clientHeight });
    } else if (e.key === 'Tab') {
      const controls = [...box.querySelectorAll('button:not(:disabled), summary')];
      const last = controls.at(-1);
      const isLeaving = e.shiftKey ? [box, controls[0]].includes(e.target) : e.target === last;
      if (!isLeaving && box.contains(e.target)) return;
      e.preventDefault();
      (e.shiftKey ? last : controls[0]).focus();
    } else if (!e.repeat && ['e', 'enter', ' '].includes(e.key.toLowerCase()) && e.target === box) {
      const only = box.querySelector('[data-default]');
      if (!only) return;
      e.preventDefault();
      only.click();
    }
  }

  // =========================================================================
  // NOTICES: quests, feats, ranks and warnings, a few at a time and long enough to read
  // =========================================================================
  notify(notes) {
    this.waitingNotices.push(...notes);
    this.showNextNotice();
  }

  warn(text) {
    this.notify([{ kind: 'info', text: `⚠ ${text}` }]);
  }

  showNextNotice() {
    clearTimeout(this.noticeTimer);
    if (this.waitingNotices.length === 0 || !this.ui.elCamp.classList.contains('show')) return;
    if (!this.noticeList) {
      this.noticeList = document.createElement('div');
      this.noticeList.className = 'world-notices';
      this.noticeList.setAttribute('role', 'status');
      this.ui.elCamp.append(this.noticeList);
    }
    if (this.noticeList.childElementCount >= MAX_VISIBLE_NOTICES) return;
    this.showNotice(this.waitingNotices.shift());
    this.noticeTimer = setTimeout(() => this.showNextNotice(), 450);
  }

  showNotice({ kind, text }) {
    const [, icon, message] = text.match(/^([^\p{L}\p{N}\s]+)\s+(.*)$/su) || [null, '✦', text];
    const [, heading, rest] = message.match(/^([^:!.]{4,32}): (.*)$/s) || [null, '', message];
    const isWarning = icon.startsWith('⚠');
    const notice = document.createElement('button');
    notice.className = `world-notice kind-${isWarning ? 'warning' : kind}`;
    notice.title = 'Dismiss';
    notice.innerHTML = `
      <span class="wn-icon">${esc(icon)}</span>
      <span class="wn-text">${heading ? `<b>${esc(heading)}</b>` : ''}${esc(rest)}</span>
    `;
    let dismissed = false;
    let leaveTimer = null;
    let dismissTimer = null;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      clearTimeout(leaveTimer);
      clearTimeout(dismissTimer);
      notice.remove();
      this.showNextNotice();
    };
    const readingTime = 3000 + text.length * 50;
    notice.addEventListener('click', dismiss);
    leaveTimer = setTimeout(() => notice.classList.add('leaving'), readingTime);
    dismissTimer = setTimeout(dismiss, readingTime + 300);
    this.noticeList.append(notice);
    const sounds = { quest: 'quest', achievement: 'achievement', rank: 'levelUp', unlock: 'secret' };
    if (isWarning) sfx.error();
    else if (sounds[kind]) sfx[sounds[kind]]();
  }

  // =========================================================================
  // PEOPLE
  // =========================================================================
  buildNpcHTML(spot, { fromConverse = false } = {}) {
    const camp = this.game.campaign;
    const { activeQuests, completedQuests } = camp.world;
    const quest = QUESTS[spot.questId];
    const isQuestActive = quest && activeQuests.includes(quest.id);
    const isQuestNew = quest && !isQuestActive && !completedQuests.includes(quest.id);
    const isRecruit = spot.recruitHeroId && !camp.unlockedHeroes.includes(spot.recruitHeroId);
    const canRecruit = isRecruit && (!spot.recruitRequires || spot.recruitRequires(camp));
    const challenger = getChallenger(spot.challengerId);
    const canDuel = challenger && (!spot.challengerRequires || spot.challengerRequires(camp));
    const deckStars = getDeckStars(camp.triad.deck);
    const deckLegal = !challenger || isDeckLegalForCap(camp.triad.deck, challenger.maxStars);
    const isBeaten = challenger && camp.triad.beatenChallengers.includes(challenger.id);
    const mood = isBeaten || canRecruit ? 'happy' : 'neutral';
    return `
      <div class="npc-dialog-head">
        <img class="npc-dialog-portrait" src="${this.getPortrait(spot.spriteKey, mood)}" alt="" />
        <div>
          <div class="modal-kicker">${esc(spot.role)}</div>
          <h2 class="npc-dialog-name" id="world-modal-title">${esc(spot.name)}</h2>
        </div>
      </div>
      ${fromConverse ? '' : `<p class="npc-dialog-line">${esc(spot.getDialogue(camp))}</p>`}
      ${isQuestActive ? `<p class="npc-quest-line">📜 ${esc(quest.title)}: <b>${esc(quest.objectiveText)}</b></p>` : ''}
      ${challenger ? this.buildDuelHTML(camp, challenger, spot) : ''}
      <div class="npc-dialog-actions">
        ${
          canRecruit
            ? `<button class="btn-primary" data-default="1" data-recruit-hero="${spot.recruitHeroId}">
                 ⚔ Invite ${esc(HERO_DEFS[spot.recruitHeroId].name)} to Company
               </button>`
            : isRecruit
              ? `<button class="btn-ghost" disabled>🔒 ${esc(spot.recruitLockText)}</button>`
              : ''
        }
        ${
          isQuestNew
            ? `<button class="btn-secondary" data-accept-quest="${quest.id}">
                 📜 Accept Quest: ${esc(quest.title)}
               </button>`
            : ''
        }
        ${
          canDuel && deckLegal
            ? `<button class="btn-primary" data-duel-npc="${challenger.id}">🃏 Challenge to Aerie Triad</button>`
            : ''
        }
        ${
          canDuel && !deckLegal
            ? `<button class="btn-primary" data-edit-deck-for="npc:${spot.id}">🃏 Build ≤★${challenger.maxStars} Hand in Deck Hall</button>
               <button class="btn-ghost" disabled>⚖ Active Hand ★${deckStars} exceeds ★${challenger.maxStars} Cap</button>`
            : ''
        }
        ${
          challenger && !canDuel
            ? `<button class="btn-ghost" disabled>🔒 ${esc(spot.challengerLockText || 'Locked')}</button>`
            : ''
        }
      </div>
    `;
  }

  buildLoadoutStripHTML(camp, maxStars) {
    const slots = camp.triad.deckSlots || [];
    if (slots.length === 0) return '';
    const active = camp.triad.activeDeckSlot || 0;
    const pills = slots
      .map((slot, idx) => {
        const stars = getDeckStars(slot.cards);
        const legal = isDeckLegalForCap(slot.cards, maxStars);
        const mark = maxStars ? (legal ? ' ✓' : ' ⚠') : '';
        return `
          <button type="button" class="duel-loadout-pill ${idx === active ? 'active' : ''} ${legal ? '' : 'over'}"
            data-pick-loadout="${idx}" aria-pressed="${idx === active}">
            ${esc(slot.name)} <span>★${stars}${mark}</span>
          </button>
        `;
      })
      .join('');
    return `<div class="duel-loadout-bar" role="group" aria-label="Choose your hand">${pills}</div>`;
  }

  buildDuelHTML(camp, challenger, spot = null) {
    const isBeaten = camp.triad.beatenChallengers.includes(challenger.id);
    const pay = camp.getMatchRewards(challenger, 'win', !isBeaten, camp.world.currentCityId);
    const deckStars = getDeckStars(camp.triad.deck);
    const deckLegal = isDeckLegalForCap(camp.triad.deck, challenger.maxStars);
    const capPill = challenger.maxStars
      ? `<span class="loot-pill ${deckLegal ? '' : 'cap-warn'}">⚖ ${getDeckFormatLabel(challenger.maxStars)} · Your Hand ★${deckStars}</span>`
      : `<span class="loot-pill">★ Open · Your Hand ★${deckStars}</span>`;
    const deck = challenger.deck
      .map((cardId) => {
        const [state, mark] = camp.triad.ownedCards[cardId] > 0 ? ['owned', ''] : ['new', '✦ '];
        return `<span class="chall-card-chip ${state}">${mark}${esc(TRIAD_CARDS[cardId].name)}</span>`;
      })
      .join('');
    return `
      <div class="npc-duel-box">
        <div class="ndb-top">
          <strong>🃏 Aerie Triad Challenge · ${buildStars(challenger.rating, 4)}</strong>
          <span class="ndb-rules">${esc(challenger.rulesLabel)}</span>
        </div>
        <div class="ndb-rewards">${capPill}${buildRewardChips(pay)}<span class="loot-pill">🃏 Pick 1 card</span></div>
        ${buildEventNote(camp, 'duels')}
        <div class="chip-row">${deck}</div>
        ${this.buildLoadoutStripHTML(camp, challenger.maxStars)}
        ${
          !deckLegal
            ? `<p class="duel-cap-note">Your current hand weighs <b>★${deckStars}</b> (limit: <b>★${challenger.maxStars}</b>). Pick a lighter loadout above or edit your cards by hand in the Deck Hall.</p>`
            : spot
              ? `<div class="duel-edit-row"><button type="button" class="btn-ghost btn-xs" data-edit-deck-for="npc:${spot.id}">🛠 Adjust Hand in Deck Hall</button></div>`
              : ''
        }
      </div>
    `;
  }

  recruitHero(heroId) {
    if (!this.game.campaign.recruitHero(heroId)) return;
    sfx.levelUp();
    this.render();
  }

  acceptQuest(questId) {
    if (!this.game.campaign.acceptQuest(questId)) return;
    this.render();
  }

  // =========================================================================
  // WALKABLE INNS (REST & RECOVERY)
  // =========================================================================
  buildInnHTML(cityId, spot) {
    const camp = this.game.campaign;
    const rest = camp.getRestInfo(cityId);
    const feeLabel = rest.cost > 0 ? `${rest.cost} G` : 'Free';
    const rows = camp.unlockedHeroes.map((heroId) => {
      const def = HERO_DEFS[heroId];
      const v = camp.getHeroVitals(heroId);
      const hpPct = Math.round((v.hp / Math.max(1, v.maxHp)) * 100);
      const mpPct = Math.round((v.mp / Math.max(1, v.maxMp)) * 100);
      const tired = v.hp < v.maxHp || v.mp < v.maxMp;
      return `
        <div class="shop-row-card ${tired ? '' : 'rarity-common'}">
          <div class="sr-main">
            <div class="sr-title">${esc(def.name)} <span class="muted">${esc(def.role)}</span></div>
            <div class="sr-desc">
              <b>HP:</b> ${v.hp}/${v.maxHp} (${hpPct}%) · <b>MP:</b> ${v.mp}/${v.maxMp} (${mpPct}%)
            </div>
          </div>
          <span class="badge ${tired ? 'badge-open' : 'badge-clear'}">${tired ? 'Fatigued' : '✓ Rested'}</span>
        </div>`;
    });
    return `
      <div class="npc-dialog-head">
        <img class="npc-dialog-portrait" src="${this.getPortrait(spot.spriteKey, 'happy')}" alt="" />
        <div class="sr-main">
          <div class="modal-kicker">${esc(spot.role)} · ${esc(rest.name)}</div>
          <h2 class="npc-dialog-name" id="world-modal-title">${esc(spot.name)}</h2>
        </div>
        <div class="gold-readout">🪙 ${camp.gold} G</div>
      </div>
      <p class="npc-dialog-line">${esc(spot.getDialogue(camp))}</p>
      <div class="modal-scroll">
        <div class="shop-section-title">🛏 Company Condition</div>
        <div class="shop-rows">${rows.join('')}</div>
      </div>
      <div class="npc-dialog-actions">
        ${this.buildHourButtons(cityId, rest)}
        <button class="btn-secondary" data-close-modal="1">Stay by the Hearth</button>
      </div>
    `;
  }

  buildFireHTML(place) {
    const camp = this.game.campaign;
    const isTired = camp.needsRest();
    const aside = place.getAside?.(camp);
    return `
      <div class="modal-kicker">${esc(place.role)}</div>
      <h2 id="world-modal-title">${place.icon} ${esc(place.name)}</h2>
      <p>${isTired ? 'Everybody sits down. Nobody asks for money here.' : 'Nobody is tired, but nobody minds sitting down either.'}</p>
      ${aside ? `<p>${esc(aside)}</p>` : ''}
      <div class="npc-dialog-actions">
        ${this.buildHourButtons(camp.getCurrentScene().id, { needed: isTired, cost: 0, canAfford: true })}
        <button class="btn-secondary" data-close-modal="1">Move On</button>
      </div>
    `;
  }

  /** One button for each of the hours ahead. A company that is not tired may wait for the light it likes. */
  buildHourButtons(sceneId, rest) {
    const { hour } = this.game.campaign.world;
    const fee = !rest.needed || rest.cost === 0 ? 'Free' : `${rest.cost} G`;
    const isClosed = rest.needed && !rest.canAfford;
    return HOURS.filter((name) => name !== hour).map((name) => {
      const look = getHourLook(sceneId, name);
      const isMorning = name === 'morning' || (hour === 'morning' && name === 'day');
      return `
        <button class="${isMorning ? 'btn-primary' : 'btn-secondary'}" data-rest-until="${name}"
          ${isMorning ? 'data-default="1"' : ''} ${isClosed ? 'disabled' : ''}>
          ${look.icon} ${rest.needed ? 'Rest' : 'Stay'} Until ${esc(look.name)} (${fee})
        </button>`;
    }).join('');
  }

  // =========================================================================
  // SHOPS, PACKS, SUPPLIES & ANVIL
  // =========================================================================
  buildShopHTML(shop, tab) {
    const camp = this.game.campaign;
    const sellableCount = camp.inventory.filter((id) => ITEMS[id] && !ITEMS[id].isRelic).length;
    const activeTab =
      tab === 'anvil' && shop.hasUpgradeAnvil
        ? 'anvil'
        : tab === 'supplies'
          ? 'supplies'
          : tab === 'sell'
            ? 'sell'
            : 'buy';
    const suppliesLabel = shop.kind === 'card' ? '🧪 Travel Tonics' : '🎒 Pouch &amp; Runes';
    const tabs = `
      <div class="shop-modal-tabs">
        <button class="filter-pill ${activeTab === 'buy' ? 'active' : ''}" data-shop-tab="buy">🛒 Merchant Goods</button>
        <button class="filter-pill ${activeTab === 'supplies' ? 'active' : ''}" data-shop-tab="supplies">
          ${suppliesLabel}
        </button>
        <button class="filter-pill ${activeTab === 'sell' ? 'active' : ''}" data-shop-tab="sell">
          🪙 Sell Gear${sellableCount > 0 ? ` (${sellableCount})` : ''}
        </button>
        ${
          shop.hasUpgradeAnvil
            ? `<button class="filter-pill ${activeTab === 'anvil' ? 'active' : ''}" data-shop-tab="anvil">
                 ⚒ Upgrade Anvil (💎 ${plural(camp.world.shards, 'Shard')})
               </button>`
            : ''
        }
      </div>
    `;
    const body =
      activeTab === 'anvil'
        ? this.buildAnvilHTML(camp)
        : activeTab === 'supplies'
          ? this.buildSuppliesHTML(camp, shop)
          : activeTab === 'sell'
            ? this.buildSellGearHTML(camp)
            : this.buildGoodsHTML(camp, shop);
    return `
      <div class="npc-dialog-head">
        <img class="npc-dialog-portrait" src="${this.getPortrait(shop.spriteKey)}" alt="" />
        <div class="sr-main">
          <div class="modal-kicker">${esc(shop.kindLabel)} · ${esc(shop.keeper)}</div>
          <h2 class="npc-dialog-name" id="world-modal-title">${esc(shop.name)}</h2>
        </div>
        <div class="gold-readout">🪙 ${camp.gold} G</div>
      </div>
      <p class="npc-dialog-line">${esc(shop.greeting)}</p>
      ${tabs}
      <div class="modal-scroll">${body}</div>
    `;
  }

  buildSuppliesHTML(camp, shop = null) {
    const pouchRows = Object.values(CONSUMABLES).map((c) => {
      const unlocked = camp.isConsumableUnlocked(c.id);
      if (!unlocked) {
        return `
          <div class="shop-row-card locked-row">
            <div class="sr-icon-big">🔒</div>
            <div class="sr-main">
              <div class="sr-title">${esc(c.name)} <span class="badge">Tier ${c.tier || 2}</span></div>
              <div class="sr-desc">🔒 ${esc(c.unlockHint)}</div>
            </div>
            <button class="btn-buy" disabled>Locked</button>
          </div>`;
      }
      const owned = camp.world.consumables?.[c.id] || 0;
      const isFull = owned >= c.maxStack;
      const canBuy = !isFull && camp.gold >= c.price;
      return `
        <div class="shop-row-card rarity-${c.rarity || (c.revive ? 'epic' : 'rare')}">
          <div class="sr-icon-big">${renderConsumableIcon(c)}</div>
          <div class="sr-main">
            <div class="sr-title">${esc(c.name)} <span class="badge badge-open">In Pouch: ${owned}/${c.maxStack}</span></div>
            <div class="sr-desc">${esc(c.desc)}</div>
          </div>
          <button class="btn-buy" data-buy-consumable="${c.id}" ${canBuy ? '' : 'disabled'}>
            ${isFull ? '✓ Full' : `🪙 ${c.price} G · Buy`}
          </button>
        </div>`;
    });
    if (shop?.kind === 'card') {
      return `
        <div class="shop-section-title">🎒 Tactical Battle Pouch Consumables <span class="muted">(press [I] in battle or open 🎒 Items)</span></div>
        <div class="shop-rows">${pouchRows.join('')}</div>
      `;
    }
    const runeRows = Object.values(AETHER_RUNES).map((r) => {
      const unlocked = camp.isRuneUnlocked(r.id);
      if (!unlocked) {
        return `
          <div class="shop-row-card locked-row">
            <div class="sr-icon-big">🔒</div>
            <div class="sr-main">
              <div class="sr-title">${esc(r.name)} <span class="badge">Tier ${r.tier || 1}</span></div>
              <div class="sr-desc">🔒 ${esc(r.unlockHint)}</div>
            </div>
            <button class="btn-primary btn-sm" disabled>Locked</button>
          </div>`;
      }
      const owned = camp.world.ownedRunes?.[r.id] || 0;
      const canCraft = camp.gold >= r.cost.gold && camp.world.shards >= r.cost.shards;
      return `
        <div class="shop-row-card rarity-${r.tier >= 3 ? 'epic' : 'rare'}">
          <div class="sr-icon-big">${renderConsumableIcon(r)}</div>
          <div class="sr-main">
            <div class="sr-title">${esc(r.name)} ${owned > 0 ? `<span class="badge badge-clear">Owned ×${owned}</span>` : ''}</div>
            <div class="sr-desc"><b>⚔ Weapon:</b> ${esc(r.weaponPerk)} · <b>🛡 Armor:</b> ${esc(r.armorPerk)}</div>
          </div>
          <button class="btn-primary btn-sm" data-craft-rune="${r.id}" ${canCraft ? '' : 'disabled'}>
            ⚒ ${r.cost.gold} G · 💎 ${r.cost.shards}
          </button>
        </div>`;
    });
    return `
      <div class="shop-section-title">🎒 Tactical Battle Pouch Consumables <span class="muted">(press [I] in battle or open 🎒 Items)</span></div>
      <div class="shop-rows">${pouchRows.join('')}</div>
      <div class="shop-section-title">◈ Aether Rune Forge <span class="muted">(💎 ${plural(camp.world.shards, 'Shard')} · socket in Party → Runes)</span></div>
      <div class="shop-rows">${runeRows.join('')}</div>
    `;
  }

  buildGoodsHTML(camp, shop) {
    const sections = [
      ['🗝 Rare Secret Chart', shop.specialKeyItem ? [this.buildKeyItemRow(camp, shop)] : []],
      ['🎴 Triple Triad Booster Packs', (shop.packs || []).map((entry) => this.buildPackRow(camp, entry))],
      ['🃏 Single Triad Cards', (shop.cards || []).map((entry) => this.buildCardRow(camp, entry))],
      ['⚔ Equipment &amp; Relics', (shop.items || []).map((entry) => this.buildItemRow(camp, entry))],
    ];
    return sections
      .filter(([, rows]) => rows.length > 0)
      .map(([title, rows]) => `<div class="shop-section-title">${title}</div><div class="shop-rows">${rows.join('')}</div>`)
      .join('');
  }

  buildKeyItemRow(camp, shop) {
    const { id, name, desc, price } = shop.specialKeyItem;
    return `
      <div class="shop-row-card secret-row">
        <div class="sr-icon-big">${renderConsumableIcon({ id, icon: '🗺' })}</div>
        <div class="sr-main">
          <div class="sr-title">${esc(name)}</div>
          <div class="sr-desc">${esc(desc)}</div>
        </div>
        ${
          camp.world.keyItems.includes(id)
            ? '<span class="badge badge-clear">✓ Owned</span>'
            : `<button class="btn-primary btn-sm" data-buy-key="${shop.id}" ${camp.gold >= price ? '' : 'disabled'}>
                 🪙 ${price} G · Buy
               </button>`
        }
      </div>
    `;
  }

  buildPackRow(camp, { id, minRep }) {
    const pack = BOOSTER_PACKS[id];
    const isOpen = camp.world.reputation >= minRep;
    return `
      <div class="shop-row-card rarity-${pack.rarity} ${isOpen ? '' : 'locked-row'}">
        <div class="sr-main">
          <div class="sr-title">
            🎴 ${esc(pack.name)} <span class="rarity-tag rarity-${pack.rarity}">${plural(pack.count, 'Card')}</span>
          </div>
          <div class="sr-desc">${isOpen ? esc(pack.desc) : `🔒 Requires ${minRep} Reputation`}</div>
        </div>
        <button class="btn-primary btn-sm" data-buy-pack="${id}" ${isOpen && camp.gold >= pack.price ? '' : 'disabled'}>
          🪙 ${pack.price} G · Open Pack
        </button>
      </div>
    `;
  }

  buildCardRow(camp, { id, minRep }) {
    const card = TRIAD_CARDS[id];
    const isOpen = camp.world.reputation >= minRep;
    const isTaken = !camp.canGainCard(id);
    const ranks = card.ranks.map((rank) => (rank >= 10 ? 'A' : rank)).join('/');
    const desc = isOpen
      ? `${esc(card.flavor)} · ${isTaken ? '1 of 1 owned' : `Owned: ${camp.triad.ownedCards[id] || 0}`}`
      : `🔒 Requires ${minRep} Reputation`;
    return `
      <div class="shop-row-card ${isOpen ? '' : 'locked-row'}">
        <div class="sr-main">
          <div class="sr-title">🃏 ${esc(card.name)} ${card.unique ? '<span class="badge badge-open">★ UNIQUE</span>' : ''} <span class="muted">Lv.${card.level} · [${ranks}]</span></div>
          <div class="sr-desc">${desc}</div>
        </div>
        <button class="btn-buy" data-buy-card="${id}" ${isOpen && !isTaken && camp.gold >= card.price ? '' : 'disabled'}>
          ${isTaken ? '✓ Unique Owned' : `🪙 ${card.price} G · Buy`}
        </button>
      </div>
    `;
  }

  /** Equipment with its weapon or armor type, who can wear it, and who would profit most. */
  buildItemRow(camp, { id, minRep }) {
    const item = ITEMS[id];
    const isOpen = camp.world.reputation >= minRep;
    const buyState = isOpen && camp.gold >= item.price ? '' : 'disabled';
    const { label } = getItemTypeMeta(item);
    const typeClass = { armor: `type-armor-${item.itemType}`, weapon: 'type-weapon' }[item.slot] || 'type-acc';
    const { allEligible, upgradedFor } = camp.getItemUpgradeAdvice(id);
    const users =
      allEligible.length === HERO_ORDER.length
        ? 'All Heroes'
        : allEligible.map((heroId) => HERO_DEFS[heroId].name).join(', ');
    const desc = isOpen
      ? `${esc(item.desc)} · <b>Usable by:</b> ${esc(users)}`
      : `🔒 Requires ${minRep} Reputation`;
    const [best] = isOpen ? upgradedFor : [];
    return `
      <div class="shop-row-card rarity-${item.rarity} ${isOpen ? '' : 'locked-row'}">
        ${renderItemBadge(item, 'md')}
        <div class="sr-main">
          <div class="sr-title">
            <span>${esc(item.name)}</span>
            <span class="type-pill ${typeClass}">${renderItemSvg(item, 'item-svg-inline')} ${esc(label)}</span>
            ${best ? `<span class="upgrade-tag">▲ Upgrade for ${esc(best.name)}</span>` : ''}
          </div>
          <div class="sr-desc">${desc}</div>
          ${isOpen ? `<div class="chip-row">${buildStatChips(item.stats)}</div>` : ''}
        </div>
        <div class="shop-buy-col">
          <button class="btn-buy" data-buy-item="${id}" ${buyState}>🪙 ${item.price} G · Buy</button>
          ${
            best
              ? `<button class="btn-mini" data-buy-equip="${id}" data-equip-hero="${best.heroId}" ${buyState}>
                   Buy &amp; Equip
                 </button>`
              : ''
          }
        </div>
      </div>
    `;
  }

  /** Every weapon and armor the company wears or carries, with its next upgrade. */
  buildAnvilHTML(camp) {
    const worn = camp.unlockedHeroes.flatMap((heroId) => Object.values(camp.heroes[heroId].equip));
    const ids = [...new Set([...worn, ...camp.inventory])].filter((id) => ['weapon', 'armor'].includes(ITEMS[id]?.slot));
    const rows = ids.map((id) => {
      const level = camp.getItemUpgradeLevel(id);
      const { gold, shards } = getUpgradeCost(level);
      const isMax = level >= MAX_UPGRADE_LEVEL;
      const canPay = camp.gold >= gold && camp.world.shards >= shards;
      return `
        <div class="shop-row-card rarity-${ITEMS[id].rarity}">
          ${renderItemBadge(ITEMS[id], 'md')}
          <div class="sr-main">
            <div class="sr-title">
              ${esc(ITEMS[id].name)} ${level > 0 ? `<span class="badge badge-open">+${level}</span>` : ''}
            </div>
            <div class="chip-row">${buildStatChips(getUpgradedItemStats(id, level))}</div>
            ${
              isMax
                ? `<div class="sr-desc anvil-max">★ Masterwork Maximum (+${MAX_UPGRADE_LEVEL})</div>`
                : `<div class="sr-desc anvil-next">
                     Next (+${level + 1}): ${listStats(getUpgradedItemStats(id, level + 1)).join(' · ')}
                   </div>`
            }
          </div>
          ${
            isMax
              ? '<span class="badge badge-clear">MAX</span>'
              : `<button class="btn-primary btn-sm" data-upgrade-item="${id}" ${canPay ? '' : 'disabled'}>
                   ⚒ ${gold} G · 💎 ${shards}
                 </button>`
          }
        </div>
      `;
    });
    return `
      <div class="shop-section-title">⚒ Reinforce Weapons &amp; Armor</div>
      <div class="shop-rows">${rows.join('')}</div>
    `;
  }

  buildPackHTML({ title, subtitle, pack, results }) {
    const cards = results.map(({ cardId, isNew }) =>
      this.ui.triad.renderCardHTML(cardId, { owner: 'player', flipped: true, badgeText: isNew ? 'NEW!' : 'DUP' })
    );
    return `
      <div class="secret-discovery-box">
        <div class="modal-kicker">${pack ? '🎴 BOOSTER PACK OPENED 🎴' : '🏆 CUP PRIZE 🏆'}</div>
        <h2 class="res-title" id="world-modal-title">${esc(title || pack.name)}</h2>
        ${subtitle ? `<p class="muted">${esc(subtitle)}</p>` : ''}
        <div class="pack-reveal-row">${cards.join('')}</div>
        <div class="res-actions"><button class="btn-primary" id="btn-pack-ok" data-default>Collect Cards</button></div>
      </div>
    `;
  }

  buildSellGearHTML(camp) {
    const groups = new Map();
    camp.inventory.forEach((itemId, invIndex) => {
      const item = ITEMS[itemId];
      if (!item || item.isRelic) return;
      if (!groups.has(itemId)) groups.set(itemId, { itemId, item, count: 0, invIndex });
      const g = groups.get(itemId);
      g.count += 1;
      g.invIndex = invIndex;
    });
    const common = camp.getSellableCommonSummary();
    const bulkBar =
      common.count > 0
        ? `<div class="shop-sell-banner">
             <span>🪙 <b>${plural(common.count, 'spare Common item')}</b> ready to clear (skips upgrades, +1 gear &amp; Rare/Epic).</span>
             <button class="btn-primary btn-sm" data-sell-bulk-common="1">
               Sell All Common (+${common.totalGold} G)
             </button>
           </div>`
        : '';

    const rarityRank = { common: 0, rare: 1, epic: 2 };
    const rows = [...groups.values()]
      .sort((a, b) => (rarityRank[a.item.rarity] ?? 3) - (rarityRank[b.item.rarity] ?? 3) || a.item.price - b.item.price)
      .map(({ itemId, item, count, invIndex }) => {
        const level = camp.getItemUpgradeLevel(itemId);
        const sellGold = camp.getSellPrice(itemId);
        const { label } = getItemTypeMeta(item);
        const typeClass = { armor: `type-armor-${item.itemType}`, weapon: 'type-weapon' }[item.slot] || 'type-acc';
        const [best] = camp.getItemUpgradeAdvice(itemId).upgradedFor;
        return `
          <div class="shop-row-card rarity-${item.rarity}">
            ${renderItemBadge(item, 'md')}
            <div class="sr-main">
              <div class="sr-title">
                <span>${esc(item.name)}${level > 0 ? ` +${level}` : ''}${count > 1 ? ` ×${count}` : ''}</span>
                <span class="type-pill ${typeClass}">${renderItemSvg(item, 'item-svg-inline')} ${esc(label)}</span>
                ${best ? `<span class="upgrade-tag">▲ Upgrade for ${esc(best.name)}</span>` : ''}
              </div>
              <div class="chip-row">${buildStatChips(getUpgradedItemStats(itemId, level))}</div>
            </div>
            <button class="btn-buy" data-sell-shop-item="${invIndex}" title="Sell 1 spare copy for ${sellGold} G">
              🪙 Sell (+${sellGold} G)
            </button>
          </div>`;
      });

    if (rows.length === 0) {
      return `
        <div class="shop-section-title">🪙 Sell Spare Equipment</div>
        <div class="empty-note">Your satchel has no spare unequipped gear to sell right now. Equipped gear and Legendary Hero Relics are safely protected.</div>
      `;
    }
    return `
      <div class="shop-section-title">🪙 Sell Spare Equipment <span class="muted">(Equipped gear &amp; Hero Relics are protected)</span></div>
      ${bulkBar}
      <div class="shop-rows">${rows.join('')}</div>
    `;
  }

  async sellShopItem(invIndex) {
    const camp = this.game.campaign;
    const itemId = camp.inventory[invIndex];
    const item = ITEMS[itemId];
    if (!item) return;
    const level = camp.getItemUpgradeLevel(itemId);
    const sellGold = camp.getSellPrice(itemId);
    if (item.rarity !== 'common' || level > 0) {
      const ok = await this.ui.confirm({
        title: `Sell ${item.name}${level > 0 ? ` +${level}` : ''}?`,
        text: `Sell this ${item.rarity} piece for +${sellGold} G?`,
        confirmLabel: `🪙 Sell (+${sellGold} G)`,
        cancelLabel: 'Keep It',
      });
      if (!ok) return;
    }
    const res = camp.sellInventoryItem(invIndex);
    if (!res.ok) {
      sfx.error();
      this.ui.showToast(res.reason);
      return;
    }
    sfx.coin();
    this.ui.showToast(`🪙 Sold ${res.item.name} for +${res.goldGain} G!`);
    this.render();
  }

  sellBulkCommon() {
    const res = this.game.campaign.sellAllSpareCommon();
    if (!res.ok) {
      sfx.error();
      this.ui.showToast(res.reason);
      return;
    }
    sfx.coin();
    this.ui.showToast(`🪙 Sold ${plural(res.count, 'spare Common item')} for +${res.totalGold} G!`);
    this.render();
  }

  buyItem(itemId, wearerId = null) {
    const camp = this.game.campaign;
    if (!camp.buyItem(itemId)) return;
    const { name } = ITEMS[itemId];
    const equipped = wearerId && camp.equipItem(wearerId, camp.inventory.lastIndexOf(itemId));
    if (equipped) {
      sfx.equip();
      this.ui.showToast(`⚔ Bought & Equipped ${name} on ${HERO_DEFS[wearerId].name}!`);
    } else {
      sfx.buy();
      this.ui.showToast(`Purchased ${name}! Equip it in Party & Gear.`);
    }
    const shopLine = voice.pickCompanyReaction(camp.unlockedHeroes, 'shop', wearerId);
    if (shopLine) this.ui.showVoiceBark(shopLine, { mood: 'happy', durationMs: 3000 });
    this.render();
  }

  buyConsumable(cid) {
    const res = this.game.campaign.buyConsumable(cid, { enforceUnlock: true });
    if (!res.ok) {
      sfx.error();
      this.ui.showToast(res.reason);
      return;
    }
    sfx.buy();
    this.ui.showToast(`🎒 Packed ${CONSUMABLES[cid].name} (×${res.count} in Battle Pouch)!`);
    this.render();
  }

  craftRune(rid) {
    const res = this.game.campaign.craftRune(rid, { enforceUnlock: true });
    if (!res.ok) {
      sfx.error();
      this.ui.showToast(res.reason);
      return;
    }
    sfx.anvil();
    this.ui.showToast(`◈ Forged ${AETHER_RUNES[rid].name}! Socket it in Party → Runes.`);
    this.render();
  }

  setCaptain(heroId) {
    if (!this.game.campaign.setSquadCaptain(heroId)) return;
    sfx.select();
    const aura = CAPTAIN_AURAS[heroId];
    this.ui.showToast(`★ ${HERO_DEFS[heroId].name} appointed Squad Captain (${aura?.name || ''})!`);
    this.render();
  }

  buyCard(cardId) {
    const bought = this.game.campaign.buyCard(cardId);
    if (!bought) return;
    sfx.buy();
    this.ui.showToast(`Acquired ${bought.card.name}${bought.isNew ? ' (NEW!)' : ''}!`);
    this.render();
  }

  buyPack(packId) {
    const opened = this.game.campaign.buyBoosterPack(packId);
    if (opened) this.openModal('pack', opened, 'packOpen');
  }

  buyKeyItem(shopId) {
    if (!this.game.campaign.buyKeyItem(WORLD_SHOPS[shopId].specialKeyItem)) return;
    sfx.secret();
    this.render();
  }

  upgradeItem(itemId) {
    const level = this.game.campaign.upgradeItem(itemId);
    if (!level) return;
    sfx.anvil();
    this.ui.showToast(`⚒ Forged ${ITEMS[itemId].name} +${level}!`);
    const forgeLine = voice.pickCompanyReaction(this.game.campaign.unlockedHeroes, 'shop');
    if (forgeLine) this.ui.showVoiceBark(forgeLine, { mood: 'happy', durationMs: 3000 });
    this.render();
  }

  // =========================================================================
  // SECRETS
  // =========================================================================
  buildSecretHTML(sec) {
    return `
      <div class="secret-discovery-box">
        <div class="modal-kicker">✦ HIDDEN DISCOVERY ✦</div>
        <h2 class="res-title" id="world-modal-title">${esc(sec.discoveryTitle)}</h2>
        <p class="npc-dialog-line">${esc(sec.discoveryText)}</p>
        <div class="tr-claimed-summary">${buildRewardChips(sec.rewards)}</div>
        <div class="res-actions"><button class="btn-primary" id="btn-secret-ok" data-default>✦ Awesome!</button></div>
      </div>
    `;
  }

  /** The last page of a side story. */
  buildStoryEndHTML({ story, rewards }) {
    return `
      <div class="story-end">
        <div class="modal-kicker">📖 The end of a story</div>
        <h2 class="res-title" id="world-modal-title">${esc(story.title)}</h2>
        ${story.keepsake ? `<p class="story-hook">${esc(story.keepsake)}</p>` : ''}
        <div class="tr-claimed-summary">${buildRewardChips(rewards)}</div>
        <div class="res-actions"><button class="btn-primary" id="btn-secret-ok" data-default>Close the book</button></div>
      </div>
    `;
  }

  // =========================================================================
  // BOUNTY BOARD: the city's bounty as the headline, its contracts pinned below
  // =========================================================================
  buildBoardHTML() {
    const camp = this.game.campaign;
    const city = camp.getCurrentCity();
    const bounties = CHAPTERS.filter((c) => c.isBounty && c.cityId === city.id);
    const contracts = getCityContracts(city.id);
    return `
      <div class="board-head">
        <div class="modal-kicker">📜 ${esc(city.name)}</div>
        <h2 class="npc-dialog-name" id="world-modal-title">Bounty Board</h2>
        <p class="muted">
          Pick a notice, choose who marches, and bring the reward home. Cleared contracts can be fought again.
        </p>
      </div>
      ${buildEventNote(camp, 'contracts')}
      <div class="board-wood modal-scroll">
        ${bounties.map((bounty) => this.buildBountyHTML(camp, city, bounty)).join('')}
        <div class="board-notices">${contracts.map((contract) => this.buildNoticeHTML(camp, contract)).join('')}</div>
      </div>
    `;
  }

  /** Portraits of the enemies of a battle, one per kind. */
  buildFoesHTML(enemies) {
    return groupBy(enemies, (foe) => foe.archetype)
      .map(({ entry, count }) => this.buildFoePortrait(entry.archetype, count))
      .join('');
  }

  buildFoePortrait(archetype, count) {
    const { name, spriteKey } = ENEMY_ARCHETYPES[archetype];
    return `
      <span class="foe" title="${esc(name)}">
        <img src="${this.getPortrait(spriteKey)}" alt="${esc(name)}" />${count > 1 ? `<b>×${count}</b>` : ''}
      </span>
    `;
  }

  buildBountyHTML(camp, city, bounty) {
    const isOpen = camp.isChapterUnlocked(bounty.id);
    const isCleared = camp.completedChapters.includes(bounty.id);
    const lockText = city.spots.find((spot) => spot.chapterId === bounty.id)?.lockText || 'Not posted yet.';
    return `
      <article class="bounty-poster ${isOpen ? '' : 'locked'}">
        <div class="bp-foes">${this.buildFoesHTML(bounty.enemies)}</div>
        <div>
          <div class="bp-code">${esc(bounty.code)} · ${esc(bounty.subtitle)}</div>
          <h3>${esc(bounty.title)}</h3>
          <p>${esc(bounty.summary)}</p>
          <div class="chip-row">${buildRewardChips(bounty.rewards)}</div>
        </div>
        <div class="bp-action">
          ${isCleared ? '<span class="stamp">Cleared</span>' : ''}
          ${
            isOpen
              ? `<button class="btn-primary" data-start-bounty="${bounty.id}">
                   ⚔ ${isCleared ? 'Fight Again' : 'Hunt the Bounty'}
                 </button>`
              : `<span class="notice-lock">🔒 ${esc(lockText)}</span>`
          }
        </div>
      </article>
    `;
  }

  buildNoticeHTML(camp, contract) {
    const isOpen = camp.isContractUnlocked(contract.id);
    const { clears, veteranClears } = camp.getContractRecord(contract.id);
    const isForStory = getStoriesBehind(contract.id, camp).length > 0;
    const stamp = isForStory ? 'Story' : veteranClears > 0 ? 'Veteran' : clears > 0 ? 'Cleared' : '';
    return `
      <button class="board-notice ${isOpen ? '' : 'locked'} ${stamp && !isForStory ? 'done' : ''}"
        data-open-contract="${contract.id}" ${isOpen ? '' : 'disabled'}>
        <span class="pin" aria-hidden="true"></span>
        <span class="bn-top">
          <span class="bn-stars" title="Difficulty ${contract.stars} of 5">${buildStars(contract.stars, 5)}</span>
          <span>Lv. ${contract.level}</span>
        </span>
        <strong>${esc(contract.title)}</strong>
        <span class="bn-place">${esc(contract.subtitle)}</span>
        <span class="bn-foes">${this.buildFoesHTML(contract.enemies)}</span>
        ${
          isOpen
            ? `<span class="chip-row">${buildRewardChips(camp.getContractRewards(contract.id))}</span>`
            : `<span class="notice-lock">🔒 ${esc(contract.lockText)}</span>`
        }
        ${stamp ? `<span class="stamp ${isForStory ? 'story' : ''}">${stamp}</span>` : ''}
      </button>
    `;
  }

  /** Proposes the party of the last contract, or the first heroes who joined. */
  openContract(contractId) {
    const { unlockedHeroes, world } = this.game.campaign;
    const lastParty = world.contractParty.filter((id) => unlockedHeroes.includes(id));
    const heroes = lastParty.length > 0 ? lastParty : unlockedHeroes;
    this.openModal('contract', {
      contractId,
      party: heroes.slice(0, getContract(contractId).deploySpots.length),
      veteran: false,
    });
  }

  /** Pre-battle Tactical Squad Deployment Briefing for Story Chapters & Bounties. */
  buildDeployHTML(chapter, { party }) {
    const camp = this.game.campaign;
    const cap = chapter.maxParty || chapter.heroSpawns.length;
    const recLevel = chapter.recommendedLevel || Math.max(1, ...chapter.enemies.map((e) => e.level || 1)) - 1;
    const deployPool = [...new Set([...camp.unlockedHeroes, ...(chapter.unlocksOnStart || [])])];
    const heroes = deployPool.map((id) => this.buildHeroPick(camp, id, party.indexOf(id)));
    const benchCount = Math.max(0, deployPool.length - party.length);
    return `
      <div class="board-head">
        <div class="modal-kicker">${esc(chapter.code)} · ${esc(chapter.subtitle)}</div>
        <h2 class="npc-dialog-name" id="world-modal-title">${esc(chapter.title)}</h2>
        <div class="contract-facts">
          <span>Squad Limit: <b>${cap} Heroes</b></span>
          <span>Recommended Lv. ${recLevel}</span>
          <span>${chapter.enemies.length} Hostiles</span>
        </div>
      </div>
      <div class="contract-sheet modal-scroll">
        <section>
          <p class="npc-dialog-line">${esc(chapter.summary)}</p>
          ${
            chapter.map?.tacticalNote
              ? `<p class="map-intel-line">🗺 Battlefield: <b>${esc(chapter.map.tacticalNote)}</b></p>`
              : ''
          }
          <p class="npc-quest-line">▸ ${esc(chapter.objective)}</p>
          ${
            chapter.bonusObjective
              ? `<p class="bonus-obj-line">✦ Bonus Objective: <b>${esc(chapter.bonusObjective.label)}</b> (+${chapter.bonusObjective.gold} G · +${chapter.bonusObjective.shards} Shard · +${chapter.bonusObjective.sp} SP)</p>`
              : ''
          }
          <div class="shop-section-title">Enemy Forces</div>
          <div class="foe-list">${this.buildFoeRows(chapter.enemies, false)}</div>
        </section>
        <section>
          <div class="shop-section-title">Active Squad · ${party.length} of ${cap}</div>
          <div class="party-picker">${heroes.join('')}</div>
          ${this.buildSquadSynergyHTML(party)}
          ${this.buildCaptainPickerHTML(camp, party)}
          ${this.buildReadinessHTML(camp, party, recLevel)}
          ${
            benchCount > 0
              ? `<p class="muted bench-note">🏕 ${plural(benchCount, 'Reserve hero', 'Reserve heroes')} on the bench recover +35% HP / +40% MP and earn 50% EXP on victory.</p>`
              : ''
          }
        </section>
      </div>
      <div class="contract-actions">
        <button class="btn-ghost" data-close-modal>‹ Cancel</button>
        <button class="btn-mini" data-open-party-prep="1" title="Open 4-Tab Party Dossier to tune Skills, Runes &amp; Card Junctions">🛡 Prep Party &amp; Runes</button>
        <div class="chip-row" aria-label="Reward">${buildRewardChips(chapter.rewards)}</div>
        <button class="btn-primary" data-launch-chapter="${chapter.id}" ${party.length > 0 ? '' : 'disabled'}>
          ⚔ Deploy ${plural(party.length, 'Hero', 'Heroes')}
        </button>
      </div>
    `;
  }

  /** Shows at a glance which tactical pillars (Vanguard, Support, Arcane, Striker) are covered by the squad. */
  buildSquadSynergyHTML(party) {
    const cats = new Set(party.map((id) => HERO_DEFS[id]?.tacticalRole?.category).filter(Boolean));
    const roles = [
      ['tank', '🛡 Vanguard', 'Frontline damage soak'],
      ['support', '✨ Support', 'Healing & MP lantern'],
      ['magic', '🔥 Arcane', 'High-RES armor breaker'],
      ['physical', '⚔ Striker', 'Mobility & physical burst'],
    ];
    return `
      <div class="squad-synergy-bar" aria-label="Squad role coverage">
        ${roles
          .map(
            ([cat, label, hint]) =>
              `<span class="syn-chip ${cats.has(cat) ? 'covered' : 'missing'}" title="${hint}">${
                cats.has(cat) ? '✓ ' : ''
              }${label}</span>`
          )
          .join('')}
      </div>
    `;
  }

  /** Lets the player choose which deployed hero leads the company and grants their Squad Captain Aura. */
  buildCaptainPickerHTML(camp, party) {
    if (!party?.length) return '';
    const capId = camp.getSquadCaptain(party);
    const aura = CAPTAIN_AURAS[capId];
    return `
      <div class="captain-picker-box">
        <div class="cpb-head">
          <span>★ Squad Captain Aura</span>
          <div class="cpb-pills">
            ${party
              .map(
                (id) => `<button class="cpb-pill ${id === capId ? 'active' : ''}" data-set-captain="${id}"
                  title="${esc(CAPTAIN_AURAS[id]?.summary || '')}">
                  ${id === capId ? '★ ' : ''}${esc(HERO_DEFS[id].name.split(' ')[0])}
                </button>`
              )
              .join('')}
          </div>
        </div>
        ${aura ? `<div class="cpb-desc"><b>${esc(aura.name)}:</b> ${esc(aura.summary)}</div>` : ''}
      </div>
    `;
  }

  /** The chosen notice: who waits there, what it pays, and who marches. */
  buildContractHTML(contract, { party, veteran }) {
    const camp = this.game.campaign;
    const { clears, veteranClears, bestTurns } = camp.getContractRecord(contract.id);
    const level = contract.level + (veteran ? VETERAN_LEVELS : 0);
    const seats = contract.deploySpots.length;
    const record = [
      clears > 0 && `Cleared ${plural(clears, 'time')}`,
      veteranClears > 0 && `Veteran ${plural(veteranClears, 'time')}`,
      bestTurns && `Best: ${plural(bestTurns, 'turn')}`,
    ].filter(Boolean);
    const heroes = camp.unlockedHeroes.map((id) => this.buildHeroPick(camp, id, party.indexOf(id)));
    const benchCount = Math.max(0, camp.unlockedHeroes.length - party.length);
    return `
      <div class="board-head">
        <div class="modal-kicker">${esc(contract.code)} · ${esc(contract.subtitle)}</div>
        <h2 class="npc-dialog-name" id="world-modal-title">${esc(contract.title)}</h2>
        <div class="contract-facts">
          <span class="bn-stars" title="Difficulty ${contract.stars} of 5">${buildStars(contract.stars, 5)}</span>
          <span>Recommended Lv. ${level}</span>
          ${record.map((text) => `<span>${text}</span>`).join('')}
        </div>
      </div>
      <div class="contract-sheet modal-scroll">
        <section>
          <p class="npc-dialog-line">${esc(contract.summary)}</p>
          ${
            contract.map?.tacticalNote
              ? `<p class="map-intel-line">🗺 Battlefield: <b>${esc(contract.map.tacticalNote)}</b></p>`
              : ''
          }
          <p class="npc-quest-line">▸ ${esc(contract.objective)}</p>
          <div class="shop-section-title">Who waits there</div>
          <div class="foe-list">${this.buildFoeRows(contract.enemies, veteran)}</div>
        </section>
        <section>
          <div class="shop-section-title">Who marches · ${party.length} of ${seats}</div>
          <div class="party-picker">${heroes.join('')}</div>
          ${this.buildSquadSynergyHTML(party)}
          ${this.buildCaptainPickerHTML(camp, party)}
          ${this.buildReadinessHTML(camp, party, level)}
          ${
            benchCount > 0
              ? `<p class="muted bench-note">🏕 ${plural(benchCount, 'Reserve hero', 'Reserve heroes')} recover +35% HP / +40% MP and earn 50% EXP on victory.</p>`
              : ''
          }
          ${
            clears > 0
              ? `<button class="veteran-switch" role="switch" aria-checked="${veteran}" data-toggle-veteran>
                  <i aria-hidden="true"></i>
                  <span>
                    <b>Veteran contract</b>
                    Foes gain ${VETERAN_LEVELS} levels, the pay is ${VETERAN_REWARD_MULT} times as high.
                  </span>
                </button>`
              : '<p class="muted">🔒 Clear this contract once to open its veteran version.</p>'
          }
        </section>
      </div>
      <div class="contract-actions">
        <button class="btn-ghost" data-close-modal>‹ Back to the Board</button>
        <button class="btn-mini" data-open-party-prep="1" title="Open 4-Tab Party Dossier to tune Skills, Runes &amp; Card Junctions">🛡 Prep Party &amp; Runes</button>
        <div class="chip-row" aria-label="Reward">${buildRewardChips(camp.getContractRewards(contract.id, { veteran }))}</div>
        <button class="btn-primary" data-start-contract="${contract.id}" ${party.length > 0 ? '' : 'disabled'}>
          ⚔ March with ${plural(party.length, 'Hero', 'Heroes')}
        </button>
      </div>
    `;
  }

  buildFoeRows(enemies, veteran) {
    return groupBy(enemies, (foe) => `${foe.archetype} ${foe.level}`)
      .map(({ entry: { archetype, level }, count }) => {
        const { name, role } = ENEMY_ARCHETYPES[archetype];
        return `
          <div class="foe-row">
            ${this.buildFoePortrait(archetype, count)}
            <span class="sr-main"><strong>${esc(name)}</strong><span>${esc(role)}</span></span>
            <span class="foe-level ${veteran ? 'raised' : ''}">Lv. ${level + (veteran ? VETERAN_LEVELS : 0)}</span>
          </div>
        `;
      })
      .join('');
  }

  buildHeroPick(camp, heroId, place) {
    const { level, equip } = camp.heroes[heroId];
    const { name, spriteKey, tacticalRole } = HERO_DEFS[heroId];
    const vitals = camp.getHeroVitals(heroId);
    const hpPct = Math.round((vitals.hp / Math.max(1, vitals.maxHp)) * 100);
    const mpPct = Math.round((vitals.mp / Math.max(1, vitals.maxMp)) * 100);
    const gear = GEAR_SLOTS.map((slot) => {
      const item = ITEMS[equip[slot]];
      if (!item) return `<i class="gear-gem empty" title="No ${slot}"></i>`;
      const up = camp.getItemUpgradeLevel(equip[slot]);
      const mark = up > 0 ? `+${up}` : '';
      return `<i class="gear-gem rarity-${item.rarity}" title="${esc(`${item.name} ${mark}`.trim())}">${mark}</i>`;
    }).join('');
    return `
      <button class="hero-pick ${place >= 0 ? 'picked' : ''}" data-toggle-hero="${heroId}" aria-pressed="${place >= 0}"
        title="${esc(tacticalRole ? `${tacticalRole.tag}: ${tacticalRole.blurb}` : name)}">
        <img src="${this.getPortrait(spriteKey)}" alt="" />
        ${place >= 0 ? `<span class="hp-place">${place + 1}</span>` : ''}
        <strong>${esc(name.split(' ')[0])}</strong>
        ${tacticalRole ? `<span class="hp-role role-${tacticalRole.category}">${esc(tacticalRole.tag)}</span>` : ''}
        <span class="hp-level">Lv.${level}</span>
        <span class="hp-vitals-mini" title="HP ${vitals.hp}/${vitals.maxHp} · MP ${vitals.mp}/${vitals.maxMp}">
          <i class="hvm-hp"><b style="width:${hpPct}%"></b></i>
          <i class="hvm-mp"><b style="width:${mpPct}%"></b></i>
        </span>
        <span class="hp-gear">${gear}</span>
      </button>
    `;
  }

  buildReadinessHTML(camp, party, level) {
    if (party.length === 0) return '<p class="readiness hard">Choose at least one hero.</p>';
    const average = party.reduce((sum, id) => sum + camp.heroes[id].level, 0) / party.length;
    const gap = average - level;
    const [mood, text] =
      gap >= 0
        ? ['ready', 'Your company is ready for this.']
        : gap > -2
        ? ['even', 'A fair fight. Good gear and high ground will help.']
        : ['hard', 'This will be hard. Train or upgrade your gear first.'];
    const tired = party.some((id) => {
      const { hp, maxHp, mp, maxMp } = camp.getHeroVitals(id);
      return hp < maxHp || mp < maxMp;
    });
    const rest = tired ? camp.getRestInfo() : null;
    const restHint = rest
      ? `<div class="readiness even" style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:6px;">
           <span>⛺ Some heroes are low on HP or MP from prior combat.</span>
           <button class="btn-mini" id="btn-modal-rest-city" ${rest.canAfford ? '' : 'disabled'}>
             Rest at ${esc(rest.name)} (${rest.cost > 0 ? `${rest.cost} G` : 'Free'})
           </button>
         </div>`
      : '';
    return `<p class="readiness ${mood}">${text}</p>${restHint}`;
  }

  toggleHero(heroId) {
    const { contractId, chapterId, party } = this.modal.data;
    const seats = contractId
      ? getContract(contractId).deploySpots.length
      : this.game.campaign.getChapter(chapterId).maxParty || this.game.campaign.getChapter(chapterId).heroSpawns.length;
    if (party.includes(heroId)) {
      this.updateModal({ party: party.filter((id) => id !== heroId) });
    } else if (party.length < seats) {
      this.updateModal({ party: [...party, heroId] });
    } else {
      sfx.error();
      this.ui.showToast(`This battle deploys ${plural(seats, 'hero', 'heroes')} at most. Bench someone first.`);
    }
  }

  startContract(contractId) {
    const { party, veteran } = this.modal.data;
    sfx.select();
    this.game.startContract(contractId, { party, veteran });
  }

  // =========================================================================
  // AERIE TRIAD DUELS & CUPS
  // =========================================================================

  /** Opens a Triad match against someone in the city. `cup` is the run in progress when it is a cup round. */
  launchTriadFromWorld(challengerId, cup = null) {
    this.modal = null;
    this.mode = 'triad_match';
    music.play('triad');
    this.render();
    this.ui.triad.onMatchExit = ({ cupResult }) => {
      this.mode = 'city';
      if (cupResult) this.showCupResult(cupResult);
      this.render();
    };
    this.ui.triad.container = document.getElementById('world-triad-host');
    this.ui.triad.startMatch(challengerId, { cityId: this.game.campaign.world.currentCityId, cup });
  }

  selectTriadLoadout(slotIdx) {
    if (!this.game.campaign.selectTriadDeckSlot(slotIdx)) return;
    sfx.cardPick();
    this.render();
  }

  openDeckBuilderForTable(targetKey) {
    const [kind, id] = String(targetKey || '').split(':');
    const camp = this.game.campaign;
    let targetTable = null;
    if (kind === 'npc') {
      const spot = getCitySpots(camp.world.currentCityId).find((s) => s.id === id);
      const ch = spot && getChallenger(spot.challengerId);
      if (spot && ch) {
        targetTable = {
          label: ch.name,
          maxStars: ch.maxStars || null,
          cityId: camp.world.currentCityId,
          returnModal: { kind: 'npc', data: { spot } },
        };
      }
    } else if (kind === 'cup') {
      const t = TRIAD_TOURNAMENTS.find((c) => c.id === id);
      if (t) {
        targetTable = {
          label: t.name,
          maxStars: t.maxStars || null,
          cityId: camp.world.currentCityId,
          returnModal: { kind: 'tournament', data: { tournamentId: t.id } },
        };
      }
    }
    sfx.select();
    this.modal = null;
    this.ui.triad.hallTab = 'deck';
    this.ui.triad.targetTable = targetTable;
    this.mode = 'deck';
    this.render();
  }

  startDuel(challengerId) {
    const ch = getChallenger(challengerId);
    if (ch?.maxStars && !isDeckLegalForCap(this.game.campaign.triad.deck, ch.maxStars)) {
      sfx.error();
      this.ui.showToast(`Hand exceeds ${ch.name}’s ★${ch.maxStars} Cap. Switch loadout or adjust cards in Deck Hall!`);
      return;
    }
    sfx.cardPick();
    this.launchTriadFromWorld(challengerId);
  }

  playCupRound() {
    const run = this.game.campaign.getTournamentRun();
    if (!run) return;
    const round = getTournamentRound(run.tournament, run.round);
    if (round.maxStars && !isDeckLegalForCap(this.game.campaign.triad.deck, round.maxStars)) {
      sfx.error();
      this.ui.showToast(`Hand exceeds the ${run.tournament.name} ★${round.maxStars} Cap!`);
      return;
    }
    this.launchTriadFromWorld(round.challenger, run);
  }

  continueTournament() {
    sfx.cardPick();
    this.playCupRound();
  }

  enterTournament(tournamentId) {
    if (!this.game.campaign.enterTournament(tournamentId).ok) {
      sfx.error();
      return;
    }
    sfx.coin();
    this.playCupRound();
  }

  showCupResult({ status, tournament, round, prize }) {
    const name = (index) => getChallenger(getTournamentRound(tournament, index).challenger).name;
    if (status === 'champion') {
      sfx.victory();
      const unseen = new Set(prize.newCards);
      const { prizeGold, prizeRep, prizeShards, prizeCard } = tournament;
      this.modal = {
        kind: 'pack',
        data: {
          title: `${tournament.name} Champion!`,
          subtitle: [
            `Earned ${prizeGold} G`,
            `${prizeRep} Rep`,
            `${plural(prizeShards, 'Sky-Shard')} + Trophy Card & Collector Pack!`,
          ].join(' · '),
          results: [prizeCard, ...prize.packPulls].map((cardId) => ({ cardId, isNew: unseen.delete(cardId) })),
        },
      };
      return;
    }
    const news = {
      advanced: () => `Round ${round} is yours! ${name(round)} is waiting at the next table.`,
      replay: () => `A draw! ${name(round)} shuffles again, and the round is replayed.`,
      eliminated: () => `${name(round)} knocked you out in round ${round + 1}. Sharpen your deck and try again!`,
    };
    this.modal = { kind: 'tournament', data: { tournamentId: tournament.id, news: news[status]() } };
  }

  buildTournamentHTML(t, news) {
    const camp = this.game.campaign;
    const run = camp.getTournamentRun();
    const isRunning = run?.tournament.id === t.id;
    const rounds = t.rounds.map((_, index) => {
      const { challenger, rulesLabel, rating } = getTournamentRound(t, index);
      const { name, spriteKey } = getChallenger(challenger);
      const state = !isRunning || index > run.round ? '' : index < run.round ? 'done' : 'current';
      return `
        <div class="tourney-round ${state}">
          <span class="tr-num">Round ${index + 1}</span>
          <img src="${this.getPortrait(spriteKey)}" alt="" />
          <div><strong>${esc(name)}</strong><span>${buildStars(rating, 4)} · ${esc(rulesLabel)}</span></div>
          <span class="tr-status">${{ done: '✓ Won', current: 'NEXT' }[state] || ''}</span>
        </div>
      `;
    });
    const isWon = camp.world.tournamentsWon.includes(t.id);
    const prize = { gold: t.prizeGold, shards: t.prizeShards, rep: t.prizeRep, card: t.prizeCard };
    return `
      <div class="secret-discovery-box">
        <div class="modal-kicker">🏆 ${t.rounds.length}-ROUND KNOCKOUT CUP 🏆</div>
        <h2 class="res-title" id="world-modal-title">${esc(t.name)}</h2>
        <p class="muted">${esc(t.desc)}</p>
        ${news ? `<p class="cup-news">${esc(news)}</p>` : ''}
        <div class="tourney-bracket modal-scroll">${rounds.join('')}</div>
        <div class="tr-claimed-summary">
          ${t.maxStars ? `<span class="loot-pill ${isDeckLegalForCap(camp.triad.deck, t.maxStars) ? '' : 'cap-warn'}">⚖ ${getDeckFormatLabel(t.maxStars)} · Hand ★${getDeckStars(camp.triad.deck)}</span>` : ''}
          ${buildRewardChips(prize)}<span class="loot-pill rarity-rare">🎴 Booster Pack</span>
        </div>
        ${this.buildLoadoutStripHTML(camp, t.maxStars)}
        <div class="res-actions">${this.buildCupAction(camp, t, run)}</div>
        ${isWon ? '<p class="muted">✓ You hold this trophy. The cup can be won again.</p>' : ''}
      </div>
    `;
  }

  buildCupAction(camp, t, run) {
    if (run && run.tournament.id !== t.id) {
      return `<button class="btn-ghost" disabled>Your ${esc(run.tournament.name)} run is still open. Finish it first.</button>`;
    }
    if (run && camp.world.currentCityId !== t.cityId) {
      const { name } = getCity(t.cityId);
      return `<button class="btn-primary" data-show-island="${t.cityId}">🗺 Your table is waiting in ${esc(name)}</button>`;
    }
    const deckStars = getDeckStars(camp.triad.deck);
    const deckLegal = isDeckLegalForCap(camp.triad.deck, t.maxStars);
    if (!deckLegal) {
      return `
        <button class="btn-primary" data-edit-deck-for="cup:${t.id}">🃏 Build ≤★${t.maxStars} Hand in Deck Hall</button>
        <button class="btn-ghost" disabled>⚖ Hand ★${deckStars} exceeds ★${t.maxStars} Cap</button>
      `;
    }
    if (run) {
      const { name } = getChallenger(getTournamentRound(t, run.round).challenger);
      return `
        <button class="btn-primary" data-play-tourney-round="${t.id}">
          ⚔ Play Round ${run.round + 1} vs. ${esc(name)}
        </button>
      `;
    }
    if (camp.world.reputation < t.minRep) {
      return `<button class="btn-ghost" disabled>🔒 Requires ${t.minRep} Reputation (Current: ${camp.world.reputation})</button>`;
    }
    return `
      <button class="btn-primary" data-enter-tourney="${t.id}" ${camp.gold >= t.entryFee ? '' : 'disabled'}>
        🏆 Enter Tournament (🪙 ${t.entryFee} G)
      </button>
    `;
  }

  // =========================================================================
  // QUESTS, FEATS & BESTIARY CODEX
  // =========================================================================
  buildLogHTML(tab, filter) {
    const camp = this.game.campaign;
    const { activeQuests, achievements, defeatedEnemies = {} } = camp.world;
    const totalFoes = Object.keys(ENEMY_ARCHETYPES).length;
    const seenFoes = Object.keys(ENEMY_ARCHETYPES).filter((id) => (defeatedEnemies[id] || 0) > 0).length;
    return `
      <div class="modal-kicker">JOURNAL, MILESTONES &amp; CODEX</div>
      <h2 class="npc-dialog-name" id="world-modal-title">Sky-Archipelago Log</h2>
      <div class="shop-modal-tabs">
        <button class="filter-pill ${tab === 'quests' ? 'active' : ''}" data-log-tab="quests">
          📜 Quests (${activeQuests.length + getOpenStories(camp).length} active)
        </button>
        <button class="filter-pill ${tab === 'feats' ? 'active' : ''}" data-log-tab="feats">
          🏆 Feats (${achievements.length}/${ACHIEVEMENTS.length})
        </button>
        <button class="filter-pill ${tab === 'bestiary' ? 'active' : ''}" data-log-tab="bestiary">
          📖 Bestiary (${seenFoes}/${totalFoes})
        </button>
      </div>
      ${
        tab === 'quests'
          ? this.buildQuestListHTML(camp)
          : tab === 'bestiary'
            ? this.buildBestiaryHTML(camp)
            : this.buildFeatListHTML(camp, filter)
      }
    `;
  }

  buildBestiaryHTML(camp) {
    const counts = camp.world.defeatedEnemies || {};
    const entries = Object.entries(ENEMY_ARCHETYPES);
    const seenCount = entries.filter(([id]) => (counts[id] || 0) > 0).length;
    const pct = Math.round((seenCount / Math.max(1, entries.length)) * 100);
    const cards = entries.map(([id, foe]) => {
      const defeated = counts[id] || 0;
      if (defeated === 0) {
        return `
          <div class="bestiary-card unknown">
            <div class="bc-avatar-ph">?</div>
            <div class="bc-body">
              <div class="bc-top"><strong>???</strong><span class="muted">${foe.isBoss ? '👑 Boss' : 'Undiscovered'}</span></div>
              <div class="sr-desc">Defeat this adversary in combat to record their tactical dossier.</div>
            </div>
          </div>`;
      }
      const s = foe.stats || foe.baseStats || { maxHp: 0, atk: 0, mag: 0, def: 0, res: 0, spd: 0 };
      const skillNames = [foe.basicSkill, ...(foe.skills || [])]
        .map((sid) => SKILLS[sid]?.name)
        .filter(Boolean)
        .join(' · ');
      const traits = [
        foe.phases?.length ? `🔥 ${foe.phases.length + 1} Phases` : '',
        foe.passive?.name ? `✦ ${foe.passive.name}` : '',
      ].filter(Boolean);
      return `
        <div class="bestiary-card ${foe.isBoss ? 'boss' : ''}">
          <img class="bc-avatar" src="${this.getPortrait(foe.spriteKey)}" alt="${esc(foe.name)}" />
          <div class="bc-body">
            <div class="bc-top">
              <strong>${foe.isBoss ? '👑 ' : ''}${esc(foe.name)}</strong>
              <span class="badge badge-clear">×${defeated} defeated</span>
            </div>
            <div class="sr-desc">${esc(foe.role)} · <b>HP</b> ${s.maxHp} · <b>ATK</b> ${s.atk} · <b>MAG</b> ${s.mag} · <b>DEF</b> ${s.def} · <b>RES</b> ${s.res} · <b>SPD</b> ${s.spd}</div>
            <div class="bc-skills">⚔ ${esc(skillNames)}${traits.length ? ` · ${esc(traits.join(' · '))}` : ''}</div>
          </div>
        </div>`;
    });
    return `
      <div class="log-progress">
        <div class="exp-track"><div class="exp-fill" style="width:${pct}%"></div></div>
        <span class="muted">${seenCount} / ${entries.length} foes documented</span>
      </div>
      <div class="modal-scroll"><div class="bestiary-grid">${cards.join('')}</div></div>
    `;
  }

  /** An open story as a row of the log: what it is about until it has begun, and then what to do, where and when. */
  buildStoryRowHTML(camp, progress) {
    const { story, step, isBegun } = progress;
    const cityId = getCityOf(getStepScene(story, step) ?? story.cityId);
    const wait = getWait(progress, camp);
    const hours = (step.hours ?? []).map((hour) => getHourLook(cityId, hour)).map(({ icon, name }) => `${icon} ${esc(name)}`);
    const facts = [
      `📍 ${esc(getCity(cityId).name)}`,
      hours.length > 0 && hours.join(' or '),
      wait?.journeys > 0 && `⛵ After ${wait.journeys === 1 ? 'another journey' : `${wait.journeys} more journeys`}`,
      step.needs?.contract && `📜 “${esc(getContract(step.needs.contract).title)}” on the bounty board`,
      step.carries && `🎒 ${esc(step.carries)}`,
    ].filter(Boolean);
    return `
      <div class="quest-row active story" data-story="${story.id}">
        <div class="qr-top"><span class="badge badge-story">📖 STORY</span><strong>${esc(story.title)}</strong></div>
        ${isBegun ? `<div class="qr-obj">▸ <b>${esc(getObjective(progress, camp))}</b></div>` : `<p class="story-hook">${esc(story.hook)}</p>`}
        <div class="story-facts">${facts.map((fact) => `<span>${fact}</span>`).join('')}</div>
      </div>
    `;
  }

  buildQuestListHTML(camp) {
    const { activeQuests, completedQuests } = camp.world;
    const tales = getOpenStories(camp)
      .sort((a, b) => b.isBegun - a.isBegun)
      .map((progress) => this.buildStoryRowHTML(camp, progress));
    const told = getFinishedStories(camp).map(
      ({ title, keepsake }) => `
        <div class="quest-row done story-done">
          <span>✓ ${esc(title)}</span>${keepsake ? `<p>${esc(keepsake)}</p>` : ''}
        </div>
      `
    );
    const active = activeQuests
      .map((id) => QUESTS[id])
      .filter(Boolean)
      .sort((a, b) => (a.kind === 'main' ? 0 : 1) - (b.kind === 'main' ? 0 : 1))
      .map(
        (q) => `
          <div class="quest-row active">
            <div class="qr-top">
              <span class="badge ${q.kind === 'main' ? 'badge-open' : 'badge-clear'}">${esc(q.kind.toUpperCase())}</span>
              <strong>${esc(q.title)}</strong>
            </div>
            <p class="qr-summary">${esc(q.summary)}</p>
            <div class="qr-obj">▸ Objective: <b>${esc(q.objectiveText)}</b></div>
            <div class="chip-row">${buildRewardChips(q.rewards)}</div>
          </div>
        `
      );
    const done = completedQuests
      .map((id) => QUESTS[id])
      .filter(Boolean)
      .map(
        (q) => `
          <div class="quest-row done">
            <span>✓ ${esc(q.title)}</span><span class="muted">${esc(q.kind.toUpperCase())}</span>
          </div>
        `
      );
    return `
      <div class="modal-scroll">
        ${[...active, ...tales].join('') || '<div class="empty-note">Explore cities and talk to people to discover new quests!</div>'}
        ${told.length > 0 ? `<div class="shop-section-title">Stories (${told.length})</div>${told.join('')}` : ''}
        ${done.length > 0 ? `<div class="shop-section-title">Completed (${done.length})</div>${done.join('')}` : ''}
      </div>
    `;
  }

  buildFeatListHTML(camp, filter) {
    const { achievements, reputation } = camp.world;
    const isDone = (feat) => achievements.includes(feat.id);
    const shown = {
      all: [...ACHIEVEMENTS.filter((a) => !isDone(a)), ...ACHIEVEMENTS.filter(isDone)],
      open: ACHIEVEMENTS.filter((a) => !isDone(a)),
      done: ACHIEVEMENTS.filter(isDone),
    };
    const pills = Object.entries({ all: 'All', open: 'Still to earn', done: 'Earned' }).map(
      ([key, label]) => `
        <button class="filter-pill ${key === filter ? 'active' : ''}" data-feat-filter="${key}">
          ${label} (${shown[key].length})
        </button>
      `
    );
    const rows = shown[filter].map(
      (feat) => `
        <div class="ach-row ${isDone(feat) ? 'done' : ''}">
          <div class="ach-icon">${isDone(feat) ? '🏆' : '🔒'}</div>
          <div class="sr-main">
            <div class="sr-title">${esc(feat.name)}</div>
            <div class="sr-desc">${esc(feat.desc)}</div>
          </div>
          <span class="gold-pill">${esc(feat.rewardText)}</span>
        </div>
      `
    );
    const ranks = REPUTATION_RANKS.map(({ title, minRep }) => {
      const [state, mark] = reputation >= minRep ? ['new', '★ '] : ['', ''];
      return `<span class="chall-card-chip ${state}">${mark}${esc(title)} (${minRep})</span>`;
    });
    const earned = Math.round((achievements.length / ACHIEVEMENTS.length) * 100);
    return `
      <div class="chip-row">${ranks.join('')}</div>
      <div class="log-progress">
        <div class="exp-track"><div class="exp-fill" style="width:${earned}%"></div></div>
        ${pills.join('')}
      </div>
      <div class="modal-scroll">
        <div class="shop-rows">${rows.join('') || '<div class="empty-note">Nothing here yet.</div>'}</div>
      </div>
    `;
  }

  // =========================================================================
  // SAVE MANAGER
  // =========================================================================
  buildChronicleHTML() {
    const camp = this.game.campaign;
    const renderSceneCard = (id) => {
      const cs = STORY_CUTSCENES[id];
      if (!cs) return '';
      const { title, subtitle, chapterCode, cgUrl, unlockCheck } = cs;
      const isOpen = unlockCheck(camp);
      return `
        <div class="chronicle-card ${isOpen ? 'unlocked' : 'locked'}">
          <div class="cc-thumb">
            ${
              isOpen
                ? `<img class="cc-img" src="${cgUrl}" alt="" loading="lazy" decoding="async" />`
                : '<div class="cc-locked-ph">🔒 Advance the story to unlock</div>'
            }
            <span class="cc-badge">${esc(chapterCode)}</span>
          </div>
          <div class="cc-body">
            <div class="cc-meta"><strong>${esc(title)}</strong><span>${esc(subtitle)}</span></div>
            <button class="btn-primary btn-sm" data-watch-scene="${id}" ${isOpen ? '' : 'disabled'}>
              ${isOpen ? '▶ Watch' : 'Locked'}
            </button>
          </div>
        </div>
      `;
    };

    const groups = [
      ['Act I · The Sun-Crowned Siphon', CUTSCENE_ORDER.filter((id) => STORY_CUTSCENES[id]?.act === 'act1')],
      ['Act II · The First Crown & Eastern Storm', CUTSCENE_ORDER.filter((id) => STORY_CUTSCENES[id]?.act === 'act2')],
      ['Grand Finale & Sovereign Epilogue', CUTSCENE_ORDER.filter((id) => STORY_CUTSCENES[id]?.act === 'finale')],
      ['Side Tales & Mythic Trials', CUTSCENE_ORDER.filter((id) => !['act1', 'act2', 'finale'].includes(STORY_CUTSCENES[id]?.act))],
    ].filter(([, list]) => list.length > 0);

    const finaleUnlocked = camp.completedChapters.includes(10);
    const endingCard = `
      <div class="chronicle-card ${finaleUnlocked ? 'unlocked' : 'locked'}">
        <div class="cc-thumb">
          ${
            finaleUnlocked
              ? '<img class="cc-img" src="./assets/cg_finale_free_skies.jpg" alt="" loading="lazy" decoding="async" />'
              : '<div class="cc-locked-ph">🔒 Clear Chapter VII to unlock</div>'
          }
          <span class="cc-badge">EPILOGUES &amp; CREDITS</span>
        </div>
        <div class="cc-body">
          <div class="cc-meta"><strong>Where the Winds Carried Them</strong><span>Personalized Hero Epilogues &amp; Credits</span></div>
          <button class="btn-primary btn-sm" data-watch-ending="1" ${finaleUnlocked ? '' : 'disabled'}>
            ${finaleUnlocked ? '▶ Credits' : 'Locked'}
          </button>
        </div>
      </div>`;

    const bondCards = BOND_PAIR_LIST.filter((pair) => pair.heroes.every((id) => camp.unlockedHeroes.includes(id)))
      .map((pair) => {
        const [a, b] = pair.heroes;
        const pts = camp.getBondPoints(a, b);
        const prog = getBondProgress(pts);
        const reached = prog.rank === 'A' ? ['C', 'B', 'A'] : prog.rank === 'B' ? ['C', 'B'] : prog.rank === 'C' ? ['C'] : [];
        const btns = ['C', 'B', 'A']
          .map((r) => {
            const open = reached.includes(r);
            return `<button class="btn-mini ${open ? '' : 'locked'}" data-watch-bond="${pair.id}:${r}" ${open ? '' : 'disabled'}
              title="${open ? `Replay Campfire Bond Rank ${r}` : `Reach Bond Rank ${r} in battle`}">${r}</button>`;
          })
          .join('');
        return `
          <div class="cb-card">
            <div class="cb-avatars">
              <img src="${this.getPortrait(HERO_DEFS[a].spriteKey)}" alt="" />
              <img src="${this.getPortrait(HERO_DEFS[b].spriteKey)}" alt="" />
            </div>
            <div class="cb-info">
              <strong>${esc(pair.title)}</strong>
              <span>${esc(HERO_DEFS[a].name.split(' ')[0])} &amp; ${esc(HERO_DEFS[b].name.split(' ')[0])}</span>
            </div>
            <div class="cb-ranks">${btns}</div>
          </div>`;
      })
      .join('');

    return `
      <div class="modal-kicker">STORY CHRONICLE &amp; THEATER</div>
      <h2 class="npc-dialog-name" id="world-modal-title">Illustrated Story &amp; Campfire Theater</h2>
      <div class="modal-scroll">
        ${groups
          .map(
            ([heading, ids]) => `
            <div class="chronicle-section-title">${esc(heading)}</div>
            <div class="chronicle-grid">
              ${ids.map(renderSceneCard).join('')}
              ${heading.startsWith('Grand Finale') ? endingCard : ''}
            </div>`
          )
          .join('')}
        <div class="chronicle-section-title">🔥 Campfire Fellowship Bonds</div>
        ${
          bondCards
            ? `<div class="chronicle-bonds-grid">${bondCards}</div>`
            : '<div class="empty-note">Recruit companions and fight side-by-side to unlock Campfire Bond scenes!</div>'
        }
      </div>
    `;
  }

  buildSavesHTML() {
    const camp = this.game.campaign;
    const slots = camp.getSaveSlotsSummary();
    const canNgPlus = camp.canStartNewGamePlus();
    return `
      <div class="modal-kicker">CAMPAIGN SAVES${camp.world.ngPlusCount ? ` · NEW GAME+ ${camp.world.ngPlusCount}` : ''}</div>
      <h2 class="npc-dialog-name" id="world-modal-title">Save &amp; Load Journal</h2>
      <p class="muted">
        Your adventure saves itself into the active slot after every battle, match, quest and purchase.
        Copy it into another slot to keep a backup.
      </p>
      <div class="shop-rows">${slots.map((slot) => this.buildSlotHTML(slot)).join('')}</div>
      ${
        canNgPlus
          ? `<div class="ngplus-card">
               <div>
                 <div class="ngp-title">✦ New Game+ Unlocked (Cycle ${(camp.world.ngPlusCount || 0) + 1})</div>
                 <div class="muted">Keep all Triple Triad cards, Hero Bonds, Feats &amp; Gold — replay the story on Veteran scaling (+2 Enemy Lv.).</div>
               </div>
               <button class="btn-primary btn-sm" id="btn-start-ngplus">✦ Start New Game+</button>
             </div>`
          : ''
      }
    `;
  }

  buildSlotHTML(s) {
    const isActive = s.slot === this.game.campaign.activeSlot;
    const isReadable = s.exists && s.loadable !== false;
    const details = [
      s.repTitle,
      `🪙 ${s.gold} G`,
      `🃏 ${s.cardsCount}/${TRIAD_CARD_ORDER.length}`,
      plural(s.heroesCount, 'Hero', 'Heroes'),
    ];
    return `
      <div class="save-slot-row ${isActive ? 'active-slot' : ''}">
        <div class="sr-main">
          <div class="sr-title">Slot ${s.slot} ${isActive ? '<span class="badge badge-open">Playing</span>' : ''}</div>
          ${
            isReadable
              ? `<div class="sr-desc"><b>${esc(s.cityName)}</b> · ${esc(details.join(' · '))}</div>
                 <div class="sr-desc">Saved ${esc(new Date(s.savedAt).toLocaleString())}</div>`
              : `<div class="sr-desc">${s.exists ? esc(s.cityName) : 'Empty slot'}</div>`
          }
        </div>
        <div class="save-slot-btns">
          <button class="btn-primary btn-sm" data-save-slot="${s.slot}">${isActive ? '💾 Save Now' : '📋 Copy Here'}</button>
          ${isReadable ? `<button class="btn-secondary btn-sm" data-load-slot="${s.slot}">📂 Load</button>` : ''}
          ${
            s.exists && !isActive
              ? `<button class="btn-ghost btn-sm" data-del-slot="${s.slot}"
                   title="Delete slot ${s.slot}" aria-label="Delete slot ${s.slot}">🗑</button>`
              : ''
          }
        </div>
      </div>
    `;
  }

  /** The active slot is saved in place; any other slot receives a backup, and play carries on where it was. */
  async saveToSlot(slot) {
    const camp = this.game.campaign;
    const isActive = slot === camp.activeSlot;
    const info = camp.getSaveSlotsSummary().find((s) => s.slot === slot);
    if (info?.exists && !isActive) {
      const slotLabel = info.cityName || 'saved adventure';
      const isSure = await this.ui.confirm({
        title: `Replace slot ${slot}?`,
        text: `The save in slot ${slot} (${slotLabel}) will be overwritten with your current adventure.`,
        confirmLabel: 'Replace it',
        cancelLabel: 'Keep it',
      });
      if (!isSure) return;
    }
    if (isActive ? camp.save(slot) : camp.saveCopy(slot)) {
      sfx.buy();
      this.ui.showToast(isActive ? `💾 Saved to slot ${slot}!` : `📋 Backup written to slot ${slot}!`);
    } else {
      this.warn(`Slot ${slot} could not be written. Allow site data or free some space, then try again.`);
    }
    this.render();
  }

  loadSlot(slot) {
    if (!this.game.campaign.load(slot)) {
      this.warn(`Slot ${slot} could not be opened.`);
      return;
    }
    sfx.select();
    this.ui.showToast(`📂 Loaded save slot ${slot}!`);
    this.openWorld('city');
  }

  async deleteSlot(slot) {
    const isSure = await this.ui.confirm({
      title: `Delete slot ${slot}?`,
      text: 'This save will be gone for good.',
      confirmLabel: 'Delete it',
      cancelLabel: 'Keep it',
    });
    if (!isSure) return;
    if (this.game.campaign.deleteSlot(slot)) {
      sfx.undo();
      this.ui.showToast(`Deleted save slot ${slot}.`);
    } else {
      this.warn(`Slot ${slot} could not be deleted. Allow site data, then try again.`);
    }
    this.render();
  }
}
