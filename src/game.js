import * as THREE from 'three';
import { CHAPTERS } from './data/chapters.js';
import { VETERAN_LEVELS, getContract } from './data/contracts.js';
import { SKILLS, getHeroRole, getHeroSkills } from './data/roster.js';
import { CAPTAIN_AURAS } from './data/skillTrees.js';
import { CONSUMABLES, VALOR_ORDERS } from './data/runes.js';
import { planEnemyTurn } from './battle/ai.js';
import { BattleEffects, HIT_BEAT } from './battle/effects.js';
import { createEffectTextures } from './battle/effectTextures.js';
import { TileOverlays } from './battle/overlays.js';
import { pickBodies } from './battle/picking.js';
import * as rules from './battle/rules.js';
import { Timeline } from './battle/timeline.js';
import { cheer, dropIn, knockBack, land, rise, walkPath } from './battle/unitMotion.js';
import { UnitView } from './battle/unitView.js';
import { ensureCutInReady, getCutInMoment, hasPaintedCutIn, preloadCutIns } from './cutins.js';
import { LIGHTING_PRESETS } from './lighting.js';
import { music } from './music.js';
import { BATTLE_SPEEDS, prefersReducedMotion, settings } from './settings.js';
import { sfx } from './sfx.js';
import { voice } from './voice.js';
import { loadOverlordSprites } from './sprites.js';
import { Stage } from './stage.js';
import { CampaignState } from './state.js';
import { createTextures } from './textures.js';
import { GameUI } from './ui.js';
import { DioramaWorld } from './world.js';

const FULL_COMPANY = ['tala', 'kaelen', 'astrid', 'lucian', 'elowen', 'corvus'];

// ?preview=<route> jumps straight to a scene with a throwaway campaign. Preview sessions never autosave.
const PREVIEW_ROUTES = {
  ch2: { chapters: [1], heroes: FULL_COMPANY.slice(0, 5), open: (game) => game.startChapter(2) },
  ch3: { chapters: [1, 2], heroes: FULL_COMPANY, open: (game) => game.startChapter(3) },
  ch4: { chapters: [1, 2, 3], heroes: FULL_COMPANY, level: 8, open: (game) => game.startChapter(7) },
  ch5: { chapters: [1, 2, 3, 7], heroes: [...FULL_COMPANY, 'vaan', 'dorian'], level: 9, open: (game) => game.startChapter(8) },
  ch6: { chapters: [1, 2, 3, 7, 8], heroes: [...FULL_COMPANY, 'vaan', 'dorian'], level: 10, open: (game) => game.startChapter(9) },
  ch7: { chapters: [1, 2, 3, 7, 8, 9], heroes: [...FULL_COMPANY, 'vaan', 'dorian'], level: 11, open: (game) => game.startChapter(10) },
  vaan: { chapters: [1], heroes: [...FULL_COMPANY, 'vaan'], level: 4, open: (game) => game.startChapter(4) },
  dorian: {
    chapters: [1, 2, 3, 7], heroes: [...FULL_COMPANY, 'vaan', 'dorian'], level: 9,
    open: (game) => game.startChapter(8, { party: ['tala', 'dorian', 'kaelen', 'astrid', 'elowen'] }),
  },
  bounty1: { chapters: [1], heroes: FULL_COMPANY, level: 3, open: (game) => game.startChapter(4) },
  trial: {
    chapters: [1, 2, 3], heroes: [...FULL_COMPANY, 'vaan'], level: 5, keyItems: ['mist_hollow_chart'],
    open: (game) => game.startChapter(6),
  },
  // ?preview=cutscene&scene=<cutsceneId>
  cutscene: {
    chapters: [1, 2, 3], heroes: [...FULL_COMPANY, 'vaan', 'dorian'],
    open: (game, params) => {
      game.openCamp();
      game.ui.cutscene.playCutscene(params.get('scene') || 'prologue_dawn');
    },
  },
  // ?preview=contract&id=<contractId>[&veteran=1]
  contract: {
    chapters: [1, 2, 3], heroes: FULL_COMPANY, level: 6, reputation: 600, keyItems: ['mist_hollow_chart'],
    open: (game, params) =>
      game.startContract(params.get('id'), { veteran: params.has('veteran'), force: true }) || game.openCamp(),
  },
  world_banaue: { city: 'banaue_aerie', heroes: ['tala', 'kaelen', 'astrid'], chapters: [1], gold: 340, shards: 3, reputation: 120 },
  // The living town: Banaue in depth, with walking people. ?preview=world_banaue is the flat stage.
  town_banaue: {
    city: 'banaue_aerie', heroes: ['tala', 'astrid'], chapters: [1], gold: 340, shards: 3, reputation: 120,
    livingTowns: true,
  },
  world_solis: { city: 'port_solis', heroes: ['tala', 'kaelen', 'astrid'], chapters: [1, 4], gold: 340, shards: 3, reputation: 120 },
  world_watchtower: { city: 'watchtower_outpost', heroes: FULL_COMPANY.slice(0, 5), chapters: [1, 2], gold: 460, shards: 4, reputation: 210 },
  world_observatory: { city: 'observatory_quarter', heroes: FULL_COMPANY, chapters: [1, 2, 3], gold: 560, shards: 5, reputation: 320 },
  world_mist: {
    city: 'mist_hollow', heroes: FULL_COMPANY, chapters: [1, 2, 3], gold: 680, shards: 6, reputation: 360, keyItems: ['mist_hollow_chart'],
  },
  world_stormwall: {
    city: 'stormwall_bastion', heroes: [...FULL_COMPANY, 'vaan', 'dorian'], level: 9, chapters: [1, 2, 3, 7], gold: 980, shards: 9, reputation: 520, keyItems: ['mist_hollow_chart'],
  },
};

// The painted scene that opens a chapter the first time it is played.
const CHAPTER_CUTSCENES = {
  1: 'ch1_bridge',
  2: 'ch2_watchtower',
  3: 'ch3_citadel',
  4: 'ch4_corsair',
  6: 'ch6_mist_sanctum',
  8: 'ch5_stormwall',
  9: 'ch6_sky_vault',
  10: 'ch7_sovereign_dawn',
};

const ARENA_ROSTERS = [
  ['crimson_lancer', 'imperial_archer', 'imperial_mage', 'crimson_lancer'],
  ['storm_halberdier', 'imperial_archer', 'synod_acolyte', 'dock_reaver', 'imperial_mage'],
  ['imperial_captain', 'storm_halberdier', 'imperial_archer', 'synod_acolyte', 'tempest_harpy'],
  ['watchtower_warden', 'anchor_golem', 'aether_valkyrie', 'sky_alchemist', 'chrono_monk'],
  ['archon_valerius', 'aether_valkyrie', 'storm_forge_captain', 'imperial_sapper', 'chrono_monk'],
  ['inquisitor_vespera', 'anchor_golem', 'chrono_monk', 'aether_valkyrie', 'sky_alchemist', 'tempest_harpy'],
];

// Keys that slide the battle camera, as [right, back].
const PAN_KEYS = {
  w: [0, -1], arrowup: [0, -1],
  s: [0, 1], arrowdown: [0, 1],
  a: [-1, 0], arrowleft: [-1, 0],
  d: [1, 0], arrowright: [1, 0],
};

const TITLE_ORBIT = 0.1; // radians per second
const VICTORY_ORBIT = 0.07;

const TELEGRAPH_TIME = 0.42; // how long an enemy's target tiles show before it strikes, in battle seconds
const FALL_PAUSE = 0.7; // between the last knock-out and the end of the battle
const PHASE_PAUSE = 0.9; // for the banner of a boss phase
const CUTIN_TIME = 0.94; // the painted banner of a special ability; a click ends it early
const STORY_GRACE = 350; // milliseconds after a story in which Space does not end the turn yet

const WATER_THEMES = new Set(['mist', 'drowned']); // reinforcements rise from the water here and drop in elsewhere
const AILMENTS = {
  marked: { text: 'MARKED', color: '#ff9adf' },
  burn: { text: 'BURNING', color: '#ffb066' },
  chill: { text: 'CHILLED', color: '#a8ecff' },
};

export class SunkenCrownsGame {
  constructor() {
    this.campaign = new CampaignState();
    this.screen = 'title'; // 'title' | 'camp' | 'battle'

    this.stage = new Stage(document.getElementById('viewport'));
    this.timeline = new Timeline();
    this.textures = createTextures();
    this.art = createEffectTextures();
    this.effects = new BattleEffects({
      stage: this.stage,
      textures: this.textures,
      art: this.art,
      timeline: this.timeline,
      floatLayer: document.getElementById('float-layer'),
      critFlash: document.getElementById('crit-flash'),
    });
    const { scene } = this.stage;
    this.overlays = new TileOverlays(scene); // where the active hero can go or strike
    this.dangerOverlays = new TileOverlays(scene, { order: 1 }); // every tile the enemies can reach
    this.threatOverlays = new TileOverlays(scene, { order: 2 }); // the reach of one enemy
    this.targetOverlays = new TileOverlays(scene, { order: 3, pulse: 11 }); // what an enemy is about to strike
    this.cursorOverlays = new TileOverlays(scene, { order: 4 });
    this.tileLayers = [
      this.overlays, this.dangerOverlays, this.threatOverlays, this.targetOverlays, this.cursorOverlays,
    ];
    this.unitsGroup = new THREE.Group();
    scene.add(this.unitsGroup);

    this.spriteBank = null;
    this.world = null;

    this.styleConfig = {
      lighting: 'storybook',
      spriteScale: 1.0,
      gridOpacity: 0.9,
    };

    // Battle state
    this.encounter = null; // { kind: 'chapter' | 'contract', def, party, veteran }
    this.activeChapter = CHAPTERS[0]; // definition of the battle on screen (chapter or contract)
    this.battleSessionId = 0; // changes whenever a battle starts or is left; UI callbacks compare it
    this.units = [];
    this.playerTurns = 0;
    this.battleExpTotal = 0;
    this.valor = 0; // Shared Squad Valor Gauge (0..100)
    this.valorUsedCount = 0;
    this.squadCaptainId = 'tala';
    this.battleStats = {}; // heroId -> { damage, healing, kills }
    this.heroKoCount = 0;
    this.activeUnit = null;
    this.inspectedUnit = null;
    this.commandMode = 'move'; // 'move' | 'skill' | 'item'
    this.selectedSkillId = null;
    this.selectedConsumableId = null;
    this.moveSnapshot = null; // where the active hero stood before moving, for Undo
    this.reachableMap = new Map();
    this.skillTargetSet = new Set();
    this.itemTargetSet = new Set();
    this.showDangerZone = false;
    this.dangerKeys = new Set(); // tiles any enemy can hit next turn, while the danger zone is on
    this.threat = { unit: null, keys: new Set() }; // the single enemy whose reach is shown
    this.busy = false;
    this.battleEnded = false;
    this.dialogueActive = false;

    // Input
    this.raycaster = new THREE.Raycaster();
    this.pointer = null; // CSS pixels of the pointer over the board, null while it is elsewhere
    this.hoveredTile = null;
    this.forecastKey = '';
    this.heldKeys = new Set(); // camera pan keys currently down
    this.storyEndedAt = 0; // on the clock of performance.now()
    this.elapsed = 0;
    this.lastFrameAt = 0;

    this.timeline.speed = settings.get('battleSpeed');
    settings.onChange((key, value) => {
      if (key === 'battleSpeed') this.timeline.speed = value;
    });

    this.ui = new GameUI(this);
    this.bindInputEvents();
    this.initAsync().catch((error) => {
      console.error(error);
      this.ui.showBootError(error);
    });
  }

  get inkPass() {
    return this.stage.inkPass;
  }

  async initAsync() {
    this.spriteBank = await loadOverlordSprites((ratio) => this.ui.setBootProgress(ratio * 0.9));
    this.applyOverlordStyle();
    this.loadMap(CHAPTERS[0].map); // the title screen floats over the first battlefield
    const params = new URLSearchParams(window.location.search);
    if (!this.openPreview(params.get('preview'), params)) {
      this.ui.showTitle();
      music.play('title');
    }
    this.ui.setBootProgress(1);
    requestAnimationFrame((now) => this.animate(now));
  }

  openPreview(route, params) {
    const preview = Object.hasOwn(PREVIEW_ROUTES, route ?? '') ? PREVIEW_ROUTES[route] : null;
    if (!preview) return false;
    const camp = this.campaign;
    camp.reset(false);
    camp.persist = false;
    camp.unlockedHeroes = [...preview.heroes];
    camp.completedChapters = [...preview.chapters];
    camp.seenRecruitChapters = CHAPTERS.map((c) => c.id);
    camp.gold = preview.gold ?? camp.gold;
    camp.world.shards = preview.shards ?? 0;
    camp.world.reputation = preview.reputation ?? 0;
    camp.world.cardModUnlocked = camp.world.reputation >= 110;
    camp.world.keyItems = [...(preview.keyItems || [])];
    if (preview.level) {
      preview.heroes.forEach((id) => {
        camp.heroes[id].level = preview.level;
        if (preview.level >= 5) camp.heroes[id].sp = 160;
      });
    }
    if (preview.level >= 8) {
      camp.world.consumables = { healing_draught: 3, aether_phial: 2, remedy_herb: 2, phoenix_feather: 1 };
      camp.world.defeatedEnemies = { crimson_lancer: 6, imperial_archer: 4, imperial_captain: 1, watchtower_warden: 1, prince_alaric: 1 };
      camp.triad.ownedCards.sky_queen_card = 1;
      camp.triad.ownedCards.tala_card = 1;
      camp.triad.ownedCards.lucian_card = 1;
    }
    if (preview.city) camp.world.currentCityId = preview.city;
    this.livingTowns = !!preview.livingTowns;
    if (preview.open) preview.open(this, params);
    else this.openCamp();
    return true;
  }

  // =========================================================================
  // SCREENS & ENCOUNTERS
  // =========================================================================
  loadMap(mapDef) {
    if (this.world?.mapDef !== mapDef) {
      this.world?.dispose();
      this.world = new DioramaWorld(this.stage.scene, this.textures, mapDef);
      this.stage.setUnoutlinedGroups([
        this.unitsGroup,
        ...this.tileLayers.map((layer) => layer.group),
        this.effects.group,
        ...this.world.getNonTerrainGroups(),
      ]);
    }
    this.world.foliageGroup.visible = true;
    this.world.cloudGroup.visible = true;
    this.world.sunbeams.visible = true;
    this.world.dustGroup.visible = true;
    this.applyLighting(this.getDefaultLighting());
    this.stage.rig.frame(this.world);
    this.stage.rig.reset();
  }

  startNewCampaign(slot = this.campaign.activeSlot) {
    this.campaign.startNewGame(slot);
    this.campaign.world.seenCutscenes = ['prologue_dawn'];
    this.openCamp();
    this.ui.cutscene.playCutscene('prologue_dawn');
  }

  continueCampaign() {
    if (!this.campaign.load()) {
      this.ui.showToast('This save could not be opened.');
      return;
    }
    this.openCamp();
  }

  openCamp(initialMode = 'city') {
    this.leaveBattle();
    this.unitsGroup.visible = false; // the camp and the title look at an empty battlefield
    this.screen = 'camp';
    this.stage.rig.reset();
    this.stage.needsRender = true;
    this.ui.showCamp(initialMode);
  }

  /** Stops everything that is still running in a battle: turns, tweens, effects and pending UI callbacks. */
  leaveBattle() {
    this.battleSessionId++;
    this.timeline.cancelAll();
    this.effects.clear();
    this.overlays.clear();
    this.targetOverlays.clear();
    this.setDangerZone(false);
    this.heldKeys.clear();
    this.pointer = null;
    this.busy = false;
    this.ui.cutscene.cancel();
    this.dialogueActive = false;
    this.ui.hideForecast();
  }

  startChapter(chapterId, { party = null } = {}) {
    const def = this.campaign.getChapter(chapterId);
    if (!def.isBounty) this.campaign.currentChapterId = def.id;
    this.campaign.unlockChapterHeroes(def.id);
    const cap = def.maxParty || def.heroSpawns.length;
    const chosen = party?.length
      ? [...new Set(party)].filter((id) => this.campaign.unlockedHeroes.includes(id)).slice(0, cap)
      : this.campaign.getDefaultBattleParty(def);
    if (party?.length) this.campaign.setBattleParty(chosen);
    this.startEncounter({ kind: 'chapter', def, party: chosen }, { isAnnounced: this.campaign.persist });
  }

  /**
   * Starts an optional battle from a bounty board. `party` is a list of hero ids; without one, the last contract
   * party is used, then the whole company. Returns false when the contract is unknown, locked or has no party.
   */
  startContract(contractId, { party = null, veteran = false, force = false } = {}) {
    const def = getContract(contractId);
    if (!def || (!force && !this.campaign.isContractUnlocked(contractId))) return false;
    const wanted = party?.length ? party : [...this.campaign.world.contractParty, ...this.campaign.unlockedHeroes];
    const picked = [...new Set(wanted)]
      .filter((id) => this.campaign.unlockedHeroes.includes(id))
      .slice(0, def.deploySpots.length);
    if (picked.length === 0) return false;
    if (party) this.campaign.setContractParty(picked);
    this.startEncounter({ kind: 'contract', def, party: picked, veteran });
    return true;
  }

  /** Launches an escalating wave in the Endless Sky-Arena Gauntlet (unlocked after Chapter III). */
  startArenaWave(wave = 1, { party = null } = {}) {
    const safeWave = Math.max(1, Math.floor(wave));
    const arenaMaps = [CHAPTERS[0], CHAPTERS[1], CHAPTERS[2], CHAPTERS[5]].filter(Boolean);
    const template = arenaMaps[(safeWave - 1) % arenaMaps.length];
    const pool = ARENA_ROSTERS[(safeWave - 1) % ARENA_ROSTERS.length];
    const baseLevel = 4 + Math.floor(safeWave * 1.3);
    const enemies = pool.map((archetype, i) => {
      const slot = template.enemies[i % template.enemies.length];
      return { archetype, gx: slot.gx, gz: slot.gz, level: baseLevel + (i === 0 && safeWave % 3 === 0 ? 1 : 0) };
    });
    const def = {
      id: `arena_wave_${safeWave}`,
      code: `SKY-ARENA · WAVE ${safeWave}`,
      title: safeWave % 3 === 0 ? `Champion Wave ${safeWave}` : `Sky-Arena Trial — Wave ${safeWave}`,
      subtitle: `Escalating Gauntlet · Enemy Lv. ${baseLevel}`,
      objective: `Defeat all ${enemies.length} arena challengers to advance to Wave ${safeWave + 1}`,
      map: template.map,
      heroSpawns: template.heroSpawns,
      maxParty: Math.min(5, template.heroSpawns.length),
      enemies,
      introDialogue: [],
      victoryDialogue: [],
    };
    const chosen = party?.length
      ? [...new Set(party)].filter((id) => this.campaign.unlockedHeroes.includes(id)).slice(0, def.maxParty)
      : this.campaign.getDefaultBattleParty(def);
    if (party?.length) this.campaign.setBattleParty(chosen);
    this.startEncounter({ kind: 'arena', def, party: chosen, wave: safeWave }, { isAnnounced: false });
    return true;
  }

  restartEncounter() {
    if (this.encounter) this.startEncounter(this.encounter);
  }

  /** `isAnnounced`: with the title card and, the first time, the painted scene of a chapter. */
  startEncounter(encounter, { isAnnounced = false } = {}) {
    this.leaveBattle();
    const session = this.battleSessionId;
    const { def } = encounter;
    this.encounter = encounter;
    this.activeChapter = def;
    this.playerTurns = 0;
    this.battleExpTotal = 0;
    this.valorUsedCount = 0;
    this.heroKoCount = 0;
    this.battleStats = {};
    this.selectedConsumableId = null;
    this.screen = 'battle';
    this.battleEnded = false;
    this.activeUnit = null;
    this.inspectedUnit = null;
    this.moveSnapshot = null;

    this.units.forEach((u) => u.view.dispose());
    this.units = [];
    this.loadMap(def.map);
    this.spawnUnits(encounter);
    this.unitsGroup.visible = true;
    this.stage.warmUp();
    this.ui.showBattleHUD(def);
    const boss = this.units.find((u) => u.isBoss);
    music.play(def.musicTrack || (boss ? 'boss' : 'battle'));
    this.stage.rig.establish((boss || this.units.at(-1)).view.group.position);

    const ifCurrent = (fn) => () => {
      if (this.battleSessionId === session) fn();
    };
    const startGameplay = ifCurrent(() => {
      this.dialogueActive = false;
      this.storyEndedAt = performance.now();
      this.advanceTurn();
    });

    // Newly joined heroes are celebrated the first time their chapter is played.
    const recruits =
      encounter.kind === 'chapter' && !this.campaign.seenRecruitChapters.includes(def.id)
        ? def.newlyRecruited || []
        : [];
    const celebrateRecruits = ifCurrent(() => {
      this.dialogueActive = true;
      this.campaign.seenRecruitChapters.push(def.id);
      this.campaign.save();
      this.ui.showRecruitBanner(recruits, startGameplay);
    });
    const finishIntro = recruits.length > 0 ? celebrateRecruits : startGameplay;
    const tellStory = ifCurrent(() => {
      const { completedChapters, world } = this.campaign;
      const scene = isAnnounced && CHAPTER_CUTSCENES[def.id];
      if (scene && !completedChapters.includes(def.id) && !world.seenCutscenes.includes(scene)) {
        world.seenCutscenes.push(scene);
        this.campaign.save();
        this.ui.cutscene.playCutscene(scene).then(finishIntro);
      } else {
        this.dialogueActive = true;
        this.ui.playDialogue(def.introDialogue, finishIntro);
      }
    });
    const neededSprites = [
      ...new Set([
        ...this.units.map((u) => u.spriteKey),
        ...(def.introDialogue || []).map((b) => b.spriteKey),
        ...(def.victoryDialogue || []).map((b) => b.spriteKey),
      ].filter(Boolean)),
    ];
    const beginIntro = ifCurrent(() => {
      if (isAnnounced) this.ui.cutscene.playChapterTitleCard(def).then(tellStory);
      else tellStory();
    });
    if (this.spriteBank?.ensureReady) this.spriteBank.ensureReady(neededSprites).then(beginIntro);
    else beginIntro();
  }

  spawnUnits({ def, party, veteran }) {
    // Contracts fill deploySpots; chapters place the chosen squad (up to maxParty) onto heroSpawns tiles.
    let heroSpawns;
    if (def.deploySpots) {
      heroSpawns = party.map((id, i) => ({ id, ...def.deploySpots[i] }));
    } else {
      const cap = def.maxParty || def.heroSpawns.length;
      const chosen = (party?.length ? party : this.campaign.getDefaultBattleParty(def))
        .filter((id) => this.campaign.unlockedHeroes.includes(id))
        .slice(0, cap);
      const usedIdx = new Set();
      heroSpawns = chosen.map((id) => {
        let idx = def.heroSpawns.findIndex((s, i) => s.id === id && !usedIdx.has(i));
        if (idx < 0) idx = def.heroSpawns.findIndex((_, i) => !usedIdx.has(i));
        usedIdx.add(idx);
        return { id, gx: def.heroSpawns[idx].gx, gz: def.heroSpawns[idx].gz };
      });
    }
    const deployedIds = heroSpawns.map(({ id }) => id).filter((id) => this.campaign.unlockedHeroes.includes(id));
    this.squadCaptainId = this.campaign.getSquadCaptain(deployedIds);
    const captainAura = CAPTAIN_AURAS[this.squadCaptainId] || null;
    this.valor = captainAura?.startValor || 0;
    for (const id of deployedIds) this.battleStats[id] = { damage: 0, healing: 0, kills: 0 };

    const heroes = heroSpawns
      .filter(({ id }) => this.campaign.unlockedHeroes.includes(id))
      .map(({ id, gx, gz }) => {
        const { total: stats } = this.campaign.getHeroComputedStats(id);
        const { hp, mp } = this.campaign.getHeroVitals(id);
        const bonds = this.campaign.getHeroBondsMap(id);
        const loadout = this.campaign.getHeroBattleLoadout(id);
        return rules.createHeroUnit(id, {
          level: this.campaign.heroes[id].level,
          stats,
          gx,
          gz,
          hp,
          mp,
          bonds,
          loadout,
          captainAura,
        });
      });
    const difficulty = this.campaign.getDifficulty();
    const extraLevels = (veteran ? VETERAN_LEVELS : 0) + (this.campaign.world.ngPlusCount || 0) * 2;
    const enemies = def.enemies.map((spawn, i) => rules.createEnemyUnit(spawn, i, extraLevels, difficulty));
    this.units = [...heroes, ...enemies];
    this.units.forEach((unit) => this.createView(unit));
    preloadCutIns(this.units);
  }

  createView(unit) {
    unit.view = new UnitView(unit, {
      footing: this.getFooting(unit.gx, unit.gz),
      sprites: this.spriteBank,
      shadowTexture: this.textures.shadowTex,
      art: this.art,
      tint: LIGHTING_PRESETS[this.styleConfig.lighting].spriteTint,
      scale: this.styleConfig.spriteScale,
      cameraPitch: this.stage.rig.pitch,
    });
    this.unitsGroup.add(unit.view.group);
  }

  /** Where and on what a unit stands on a tile. */
  getFooting(gx, gz) {
    return { position: this.world.standPosition(gx, gz), stair: !!this.world.getCell(gx, gz)?.stair };
  }

  // =========================================================================
  // BATTLE QUERIES (shared by the HUD, the forecast and input handling)
  // =========================================================================
  getUnitAt(gx, gz) {
    return rules.getUnitAt(this.units, gx, gz);
  }

  getUpcomingTurnQueue(count = 8) {
    return rules.forecastTurnOrder(this.units, this.activeUnit, count);
  }

  computeSkillTiles(unit, skill) {
    return rules.computeSkillTiles(this.world, unit, skill);
  }

  getSkillAffectedCoords(attacker, skill, gx, gz) {
    return rules.getSkillAffectedCoords(attacker, skill, gx, gz);
  }

  computeCombatOutcome(attacker, skill, target, options) {
    return rules.computeCombatOutcome(this.world, this.units, attacker, skill, target, options);
  }

  // =========================================================================
  // TURN FLOW
  // =========================================================================
  /** Hands the turn to the next unit. Controls stay locked (`busy`) until the player really is in charge. */
  async advanceTurn() {
    this.busy = true;
    if (this.checkBattleOutcome()) return;
    const unit = rules.advanceClock(this.units);
    if (!unit) return;
    this.activeUnit = unit;
    this.inspectedUnit = unit;
    this.moveSnapshot = null;
    this.focusCameraOnUnit(unit);

    const events = rules.startTurn(this.world, unit, this.units);
    unit.view.showStatuses();
    await this.playEvents(events);
    if (!unit.alive) {
      await this.timeline.wait(0.28);
      this.advanceTurn();
      return;
    }

    if (unit.team === 'player') {
      sfx.turnStart();
      this.playerTurns++;
      this.busy = false;
      this.setCommandMode('move');
      const isLow = unit.hp <= unit.stats.maxHp * 0.35;
      this.effects.bark(unit, isLow ? 'lowHp' : 'turnStart', {
        mood: isLow ? 'surprised' : 'neutral',
        cooldownMs: isLow ? 4500 : 8500,
      });
    } else {
      this.overlays.clear();
      this.ui.updateBattleHUD();
      await this.runEnemyTurn(unit);
    }
  }

  async runEnemyTurn(enemy) {
    if (enemy.isBoss && voice.hasBossBank(enemy.archetype || enemy.spriteKey)) {
      const isLow = enemy.hp <= enemy.stats.maxHp * 0.35;
      this.effects.bark(enemy, isLow ? 'lowHp' : 'turnStart', {
        mood: isLow ? 'fierce' : 'neutral',
        cooldownMs: isLow ? 5000 : 8500,
      });
    }
    await this.timeline.wait(0.36);
    const plan = planEnemyTurn({ grid: this.world, units: this.units, unit: enemy });
    if (plan?.path?.length > 1) {
      await this.moveUnitAlongPath(enemy, plan.path);
      await this.timeline.wait(0.14);
    }
    if (plan?.skill) {
      await this.executeSkill(enemy, plan.skill, plan.tx, plan.tz);
    } else {
      const { mpGain } = rules.applyWaitBonus(enemy);
      if (mpGain > 0 && enemy.skills.length > 0) {
        this.effects.say(enemy.view, `+${mpGain} MP`, { tag: 'FOCUS', kind: 'buff', color: '#78d8ff' });
      }
    }
    if (this.battleEnded) return;
    if (plan?.face) rules.faceToward(enemy, plan.face.gx, plan.face.gz);
    await this.timeline.wait(0.12);
    this.advanceTurn();
  }

  focusCameraOnUnit(unit) {
    if (unit) this.stage.rig.focusOn(unit.view.group.position);
  }

  checkBattleOutcome() {
    if (this.battleEnded) return true;
    const result = rules.getBattleResult(this.units);
    if (!result) return false;
    this.battleEnded = true;
    this.busy = false;
    this.overlays.clear();
    this.setDangerZone(false);
    this.ui.hideForecast();
    music.play(result);
    if (result === 'victory') this.finishVictory();
    else this.finishDefeat();
    return true;
  }

  async finishVictory() {
    const { def, kind, veteran } = this.encounter;
    const deployedHeroes = this.units.filter((u) => u.heroId);
    this.campaign.recordBattleVitals(deployedHeroes);
    // Award Skill Points (SP) to every deployed hero + evaluate MVP & Bonus Objective!
    const spGrants = {};
    for (const u of deployedHeroes) {
      const st = this.battleStats[u.heroId] || { damage: 0, healing: 0, kills: 0 };
      const earnedSp = 20 + st.kills * 10 + (u.alive ? 5 : 0);
      this.campaign.grantSp(u.heroId, earnedSp);
      spGrants[u.heroId] = earnedSp;
    }
    let mvp = null;
    let bestScore = -1;
    for (const u of deployedHeroes) {
      const st = this.battleStats[u.heroId] || { damage: 0, healing: 0, kills: 0 };
      const score = st.damage + st.healing * 1.15 + st.kills * 35;
      if (score > bestScore) {
        bestScore = score;
        mvp = { heroId: u.heroId, name: u.name, ...st, bonusSp: 25, bonusExp: 25 };
      }
    }
    if (mvp) this.campaign.recordBattleMvp(mvp.heroId);

    const bonusTarget = def.bonusObjective || {
      label: this.heroKoCount === 0 ? 'Unbroken Line (Zero Hero KOs)' : 'Swift Command (≤ 14 Hero Turns)',
      check: () => this.heroKoCount === 0,
      gold: 65,
      shards: 1,
      sp: 25,
    };
    const bonusCleared = typeof bonusTarget.check === 'function'
      ? bonusTarget.check({ turns: this.playerTurns, koCount: this.heroKoCount, valorUsed: this.valorUsedCount })
      : this.heroKoCount === 0;
    let bonusObjective = null;
    if (bonusCleared) {
      this.campaign.grantRewards({ gold: bonusTarget.gold || 65, shards: bonusTarget.shards || 1, rep: 15 });
      for (const u of deployedHeroes) this.campaign.grantSp(u.heroId, bonusTarget.sp || 25);
      bonusObjective = { label: bonusTarget.label, gold: bonusTarget.gold || 65, shards: bonusTarget.shards || 1, sp: bonusTarget.sp || 25 };
    }

    const captainAura = CAPTAIN_AURAS[this.squadCaptainId];
    const reserveExp = Math.max(12, Math.round((this.battleExpTotal / Math.max(1, deployedHeroes.length)) * 0.5));
    const reserveUpdates = this.campaign.grantReserveExp(
      deployedHeroes.map((u) => u.heroId),
      reserveExp
    );
    const baseReward =
      kind === 'arena'
        ? { ...this.campaign.recordArenaWave(this.encounter.wave), arenaWave: this.encounter.wave }
        : kind === 'contract'
          ? this.campaign.completeContract(def.id, { turns: this.playerTurns, veteran })
          : this.campaign.completeChapter(def.id);
    if (captainAura?.goldMult && baseReward?.goldEarned > 0) {
      const extraGold = Math.round(baseReward.goldEarned * (captainAura.goldMult - 1));
      if (extraGold > 0) {
        this.campaign.gold += extraGold;
        baseReward.goldEarned += extraGold;
        this.campaign.save();
      }
    }
    const rewardInfo = {
      ...baseReward,
      reserveUpdates,
      spGrants,
      mvp,
      bonusObjective,
    };
    sfx.victory();
    const survivors = deployedHeroes.filter((u) => u.alive).map((u) => u.heroId);
    const cheerLine = voice.pickCompanyReaction(survivors.length ? survivors : this.campaign.unlockedHeroes, 'victory');
    if (cheerLine) this.ui.showVoiceBark(cheerLine, { mood: 'happy', durationMs: 3600 });
    this.setOrbit(VICTORY_ORBIT);
    this.units.filter((u) => u.alive).forEach((u, i) => cheer(this.effects, u.view, 0.2 + i * 0.13));
    await this.timeline.wait(FALL_PAUSE);

    const session = this.battleSessionId;
    this.dialogueActive = true;
    const showFinalModal = () => {
      if (this.battleSessionId !== session) return;
      this.dialogueActive = false;
      this.ui.showVictoryModal(def, rewardInfo);
    };
    this.ui.playDialogue(def.victoryDialogue, () => {
      if (this.battleSessionId !== session) return;
      if (kind === 'chapter' && def.id === 3 && !this.campaign.world.seenCutscenes.includes('epilogue_lanterns')) {
        this.campaign.world.seenCutscenes.push('epilogue_lanterns');
        this.campaign.save();
        this.ui.cutscene.playCutscene('epilogue_lanterns').then(showFinalModal);
      } else {
        showFinalModal();
      }
    });
  }

  async finishDefeat() {
    this.campaign.restAtCity(this.campaign.world.currentCityId, { free: true });
    sfx.defeat();
    const defeatLine = voice.pickCompanyReaction(this.campaign.unlockedHeroes, 'defeat', 'tala');
    if (defeatLine) this.ui.showVoiceBark(defeatLine, { mood: 'surprised', durationMs: 3600 });
    await this.timeline.wait(FALL_PAUSE);
    this.ui.showDefeatModal(this.activeChapter);
  }

  // =========================================================================
  // PLAYER COMMANDS
  // =========================================================================
  /** The hero whose turn it is, when the player may give orders right now. */
  getCommandableUnit() {
    const u = this.activeUnit;
    const ready = u?.team === 'player' && u.alive && !this.busy && !this.dialogueActive && !this.battleEnded;
    return ready && this.screen === 'battle' ? u : null;
  }

  setCommandMode(mode, skillId = null) {
    const u = this.getCommandableUnit();
    if (!u) return;
    if (mode === 'move' && u.moved) {
      mode = 'skill';
      skillId = u.basicSkill;
    }
    if (mode === 'skill') {
      const skill = rules.getEffectiveSkill(u, skillId || u.basicSkill);
      if (!skill || u.acted || u.mp < skill.mpCost) return;
      this.selectedSkillId = skill.id;
      this.selectedConsumableId = null;
    } else if (mode === 'item') {
      const cid = skillId;
      if (!cid || !CONSUMABLES[cid] || u.acted || !(this.campaign.world.consumables?.[cid] > 0)) return;
      this.selectedConsumableId = cid;
      this.selectedSkillId = null;
    } else {
      this.selectedSkillId = null;
      this.selectedConsumableId = null;
    }
    this.commandMode = mode;
    this.inspectedUnit = u;
    this.reachableMap = u.moved ? new Map() : rules.computeReachable(this.world, this.units, u);
    this.skillTargetSet = u.acted ? new Set() : this.computeSkillTiles(u, this.getSelectedSkill());
    this.itemTargetSet =
      mode === 'item' && !u.acted && this.selectedConsumableId
        ? rules.computeConsumableTiles(this.world, this.units, u, this.selectedConsumableId)
        : new Set();
    this.renderOverlays();
    this.ui.updateBattleHUD();
  }

  getSelectedSkill() {
    return rules.getEffectiveSkill(this.activeUnit, this.selectedSkillId || this.activeUnit.basicSkill);
  }

  /** Uses a Shared Squad Valor Order (40/60/100 Valor) without spending the active hero's turn! */
  async triggerValorOrder(orderId) {
    const u = this.getCommandableUnit();
    const order = VALOR_ORDERS[orderId];
    if (!u || !order || this.valor < order.cost) return false;
    this.busy = true;
    this.overlays.clear();
    this.ui.hideForecast();
    this.valor = Math.max(0, this.valor - order.cost);
    this.valorUsedCount += 1;
    if (orderId === 'sovereign_union' && hasPaintedCutIn(u)) {
      await this.playCutIn(
        u,
        { id: 'sovereign_union', name: order.name, mpCost: 0, cutinColor: '#ffe066', bannerQuote: 'Unite the banners—Sovereign Union!!' },
        { kind: 'valor', kicker: '☀ SOVEREIGN UNION', accent: '#ffe066', voiceCategory: 'victory' }
      );
    }
    sfx.levelUp();
    await this.effects.surge(u.view, orderId === 'sovereign_union' ? 0xffe066 : 0x56f0e4);
    const { events } = rules.resolveValorOrder({ grid: this.world, units: this.units, activeUnit: u, orderId });
    await this.playEvents(events);
    this.ui.updateBattleHUD();
    if (rules.getBattleResult(this.units)) await this.timeline.wait(FALL_PAUSE / 2);
    if (this.checkBattleOutcome()) return true;
    this.busy = false;
    this.setCommandMode(u.moved ? 'skill' : 'move');
    return true;
  }

  async executeConsumable(actor, consumableId, gx, gz) {
    const item = CONSUMABLES[consumableId];
    if (!item || !this.campaign.useConsumable(consumableId)) return;
    this.busy = true;
    this.moveSnapshot = null;
    this.overlays.clear();
    this.ui.hideForecast();
    rules.faceToward(actor, gx, gz);
    sfx.heal();
    const { events } = rules.resolveConsumable({ units: this.units, actor, consumableId, gx, gz });
    await this.playEvents(events);
    this.selectedConsumableId = null;
    this.ui.updateBattleHUD();
    if (actor.moved) {
      await this.timeline.wait(0.2);
      this.advanceTurn();
    } else {
      this.busy = false;
      this.setCommandMode('move');
    }
  }

  undoMove() {
    const u = this.getCommandableUnit();
    if (!u || !this.moveSnapshot || u.acted) return;
    sfx.undo();
    const { gx, gz, dir } = this.moveSnapshot;
    Object.assign(u, { gx, gz, dir, moved: false, tilesMovedThisTurn: 0 });
    this.moveSnapshot = null;
    u.view.standAt(this.getFooting(gx, gz));
    this.refreshDangerZone();
    this.focusCameraOnUnit(u);
    this.setCommandMode('move');
  }

  endActiveUnitTurn() {
    const u = this.getCommandableUnit();
    if (!u) return;
    sfx.select();
    const { mpGain } = rules.applyWaitBonus(u);
    if (mpGain > 0) {
      this.effects.mend(u.view);
      this.effects.say(u.view, `+${mpGain} MP`, { tag: '✦ FOCUS', kind: 'buff', color: '#78d8ff' });
      this.effects.bark(u, 'focus', { mood: 'thoughtful', cooldownMs: 3500 });
    }
    this.moveSnapshot = null;
    this.overlays.clear();
    this.ui.hideForecast();
    this.advanceTurn();
  }

  renderOverlays() {
    this.overlays.clear();
    const u = this.getCommandableUnit();
    if (u) this.paintRanges(u);
    this.paintDanger();
    this.paintThreat();
  }

  paintRanges(u) {
    const opacity = this.styleConfig.gridOpacity;
    const tex = {
      move: this.textures.uoMoveTile,
      attack: this.textures.uoAttackTile,
      splash: this.textures.uoAoeTile,
      heal: this.textures.uoHealTile,
    };
    const addKeys = (keys, texture, lift) => {
      for (const key of keys) {
        const [gx, gz] = rules.parseTileKey(key);
        const delay = 0.018 * (Math.abs(gx - u.gx) + Math.abs(gz - u.gz)); // the range opens from the hero outward
        this.overlays.add(this.world, gx, gz, texture, { opacity, lift, delay });
      }
    };

    if (this.commandMode === 'move' && !u.moved) {
      addKeys(this.reachableMap.keys(), tex.move, 0.026);
      // Foes the basic attack already reaches glow too, so they can be struck without leaving move mode.
      if (!u.acted) {
        const strikeable = [...this.computeSkillTiles(u, SKILLS[u.basicSkill])].filter(
          (key) => this.getUnitAt(...rules.parseTileKey(key))?.team === 'enemy'
        );
        addKeys(strikeable, tex.attack, 0.034);
      }
    } else if (this.commandMode === 'item' && !u.acted) {
      addKeys(this.itemTargetSet, tex.heal, 0.032);
    } else if (this.commandMode === 'skill' && !u.acted) {
      const skill = this.getSelectedSkill();
      const isHeal = skill.target === 'ally';
      addKeys(this.skillTargetSet, isHeal ? tex.heal : tex.attack, 0.028);
      if (skill.allySplashHeal) {
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            const hx = u.gx + dx;
            const hz = u.gz + dz;
            if (!this.world.isWalkable(hx, hz) || this.skillTargetSet.has(rules.tileKey(hx, hz))) continue;
            this.overlays.add(this.world, hx, hz, tex.heal, { opacity: Math.max(0.28, opacity * 0.6), lift: 0.024 });
          }
        }
      }
      const hover = this.hoveredTile;
      if ((skill.aoe || skill.linePierce) && hover && this.skillTargetSet.has(rules.tileKey(hover.gx, hover.gz))) {
        for (const [gx, gz] of rules.getSkillAffectedCoords(u, skill, hover.gx, hover.gz)) {
          if (!this.world.isWalkable(gx, gz)) continue;
          const style = { opacity: Math.min(1, opacity + 0.1), lift: 0.04 };
          this.overlays.add(this.world, gx, gz, isHeal ? tex.heal : tex.splash, style);
        }
      }
    }
  }

  // =========================================================================
  // DANGER ZONE, THREAT RANGES & BATTLE SPEED
  // =========================================================================
  toggleDangerZone() {
    if (this.screen !== 'battle' || this.battleEnded) return;
    sfx.select();
    this.setDangerZone(!this.showDangerZone);
    this.ui.updateBattleHUD();
  }

  setDangerZone(visible) {
    this.showDangerZone = visible;
    this.refreshDangerZone();
  }

  /** Works out again which tiles the enemies can hit. Call whenever a unit moved, fell, arrived or paid MP. */
  refreshDangerZone() {
    this.dangerKeys = this.showDangerZone ? rules.computeTeamThreat(this.world, this.units, 'enemy') : new Set();
    this.paintDanger();
    this.showThreatOf(null); // updateThreat() asks for it again in the next frame
  }

  paintDanger() {
    this.paintHatch(this.dangerOverlays, this.dangerKeys, 0.78);
  }

  paintThreat() {
    this.paintHatch(this.threatOverlays, this.threat.keys, 1);
  }

  /** Red hatching on free tiles; tiles that already show a range get red corners instead, so both can be read. */
  paintHatch(layer, keys, opacity) {
    layer.clear();
    for (const key of keys) {
      const [gx, gz] = rules.parseTileKey(key);
      const texture = this.overlays.has(gx, gz) ? this.art.dangerCorners : this.textures.dangerTile;
      layer.add(this.world, gx, gz, texture, { opacity, lift: 0.02 });
    }
  }

  showThreatOf(unit) {
    this.threat = { unit, keys: unit ? rules.computeThreat(this.world, this.units, unit) : new Set() };
    this.paintThreat();
  }

  /** While the player decides, the enemy under the pointer, or else the inspected one, shows its own reach. */
  updateThreat() {
    const { hoveredTile, inspectedUnit } = this;
    const pointedAt = hoveredTile && this.getUnitAt(hoveredTile.gx, hoveredTile.gz);
    const isAimedAt = (u) => this.commandMode === 'skill' && this.skillTargetSet.has(rules.tileKey(u.gx, u.gz));
    const isShown = (u) => u?.team === 'enemy' && u.alive && !isAimedAt(u);
    const unit = (this.getCommandableUnit() && [pointedAt, inspectedUnit].find(isShown)) || null;
    if (unit !== this.threat.unit) this.showThreatOf(unit);
  }

  toggleBattleSpeed() {
    const next = (BATTLE_SPEEDS.indexOf(settings.get('battleSpeed')) + 1) % BATTLE_SPEEDS.length;
    settings.set('battleSpeed', BATTLE_SPEEDS[next]);
    sfx.select();
    this.ui.updateBattleHUD();
  }

  // =========================================================================
  // CARRYING OUT MOVES & SKILLS
  // =========================================================================
  async moveUnitAlongPath(unit, path) {
    this.busy = true;
    this.overlays.clear();
    this.ui.hideForecast();
    const footings = path.map((step) => this.getFooting(step.gx, step.gz));
    await walkPath(this.effects, unit.view, footings, {
      onStep: (idx, footing) => {
        rules.faceToward(unit, path[idx].gx, path[idx].gz);
        sfx.step();
        this.stage.rig.focusOn(footing.position);
      },
    });
    const dest = path.at(-1);
    unit.gx = dest.gx;
    unit.gz = dest.gz;
    land(this.effects, unit.view, 0.85);
    unit.moved = true;
    unit.tilesMovedThisTurn = path.length - 1;
    this.refreshDangerZone();
  }

  async executeSkill(attacker, skill, gx, gz) {
    this.busy = true;
    this.moveSnapshot = null; // acting commits the move
    this.overlays.clear();
    this.ui.hideForecast();
    rules.faceToward(attacker, gx, gz);
    const tiles = rules
      .getSkillAffectedCoords(attacker, skill, gx, gz)
      .filter(([x, z]) => this.world.isWalkable(x, z));
    const target = this.world.standPosition(gx, gz);
    this.stage.rig.focusOn(target.clone().lerp(attacker.view.group.position, 0.5));

    // Freeze displayed HP bars and record tile hit order BEFORE resolving rules so nothing spoils before impact!
    this.ui.shownHp = new Map(this.units.map((u) => [u.id, u.hp]));
    const beats = new Map(tiles.map(([x, z], i) => [this.getUnitAt(x, z), i]));
    const { events, exp } = rules.resolveSkill({ grid: this.world, units: this.units, attacker, skill, gx, gz });
    const enemiesAliveAfter = this.units.filter((u) => u.alive && u.team !== attacker.team).length;
    const cutInMoment = getCutInMoment(attacker, skill, events, { enemiesAliveAfter });

    if (cutInMoment) {
      this.stage.rig.dramaPush(cutInMoment.kind === 'boss_kill' ? 0.12 : 0.085);
      await this.playCutIn(attacker, skill, cutInMoment);
    } else if (skill.mpCost > 0) {
      // Routine Combat Arts stay snappy & readable on-field with floating title + studio voice cry (no full-screen pause).
      this.effects.say(attacker.view, skill.name, {
        tag: skill.target === 'ally' ? '✦ BLESSING' : '✦ ART',
        kind: 'buff',
        color: skill.cutinColor || '#ffe066',
      });
      const voiceSkillId = skill.cutinVoiceSkill || skill.id;
      const picked = voiceSkillId ? voice.pickSkillCutIn(voiceSkillId, skill.bannerQuote || skill.cutinQuote || '') : null;
      if (picked?.clipId) voice.play(picked.clipId, { duckMusic: false });
      else if (attacker.isBoss && picked?.text) {
        this.effects.text.bark(() => attacker.view.getPoint(1.5), picked.text);
        voice.speakReaction({ ...picked, spriteKey: attacker.spriteKey }, { mood: 'fierce', duckMusic: false });
      } else this.effects.bark(attacker, skill.target === 'ally' ? 'healCast' : 'basicAttack', { mood: 'fierce' });
    } else {
      this.effects.bark(attacker, skill.target === 'ally' ? 'healCast' : 'basicAttack', { mood: 'fierce' });
    }
    if (attacker.team === 'enemy') await this.telegraph(tiles);

    // The rules speak visually when the blow lands and not before, so HP bars & reactions fire right on impact.
    const earned = exp;
    const strike = () => {
      this.targetOverlays.clear();
      const valorGain = rules.getValorGainFromEvents(attacker, events);
      if (valorGain > 0) this.valor = Math.min(100, this.valor + valorGain);
      return this.playEvents(events, { attacker, skill, beats, hadCutIn: Boolean(cutInMoment) });
    };
    let playback = null;
    const contact = () => (playback ??= strike());
    await this.effects.playSkill(attacker, skill, {
      target,
      tiles: tiles.map(([x, z]) => this.world.standPosition(x, z)),
      contact,
    });
    await contact();

    if (earned > 0 && attacker.heroId) {
      this.battleExpTotal += earned;
      await this.grantExp(attacker, earned);
    }
    this.ui.updateBattleHUD();
    if (rules.getBattleResult(this.units)) await this.timeline.wait(FALL_PAUSE / 2);
    if (this.checkBattleOutcome()) return;
    if (attacker.team !== 'player') return; // runEnemyTurn() carries on
    if (attacker.moved) {
      await this.timeline.wait(0.08);
      this.advanceTurn();
    } else {
      this.busy = false;
      this.setCommandMode('move');
    }
  }

  async playCutIn(attacker, skill, moment = null) {
    await ensureCutInReady(attacker.spriteKey);
    const cutIn = this.ui.showCutIn(attacker, skill, moment);
    for (let shown = 0; shown < CUTIN_TIME && !cutIn.skipped; shown += 0.05) await this.timeline.wait(0.05);
    this.ui.hideCutIn();
  }

  /** Shows the player which tiles an enemy is about to strike. */
  telegraph(tiles) {
    sfx.hover();
    const style = { opacity: 1, lift: 0.05 };
    for (const [gx, gz] of tiles) this.targetOverlays.add(this.world, gx, gz, this.art.targetTile, style);
    return this.timeline.wait(TELEGRAPH_TIME);
  }

  // =========================================================================
  // PLAYING BACK WHAT THE RULES DECIDED
  // =========================================================================
  /**
   * Plays a list of rule events: numbers, HP bars, pushes, knock-outs, boss phases and arrivals. For a skill, `cast`
   * is { attacker, skill, beats }, where `beats` maps its targets to the beat they are hit on.
   */
  async playEvents(events, cast = null) {
    const arrivals = events.filter((event) => event.type === 'summon').map((event) => event.unit);
    for (const unit of arrivals) {
      this.createView(unit); // every unit has a view from its first frame on, even before it is seen
      unit.view.group.visible = false;
    }

    let running = [];
    let beat = 0;
    for (const event of events) {
      const due = cast?.beats.get(event.unit) ?? beat;
      if (due > beat) await this.timeline.wait((due - beat) * HIT_BEAT);
      beat = Math.max(beat, due);
      if (event.type === 'phase') {
        await Promise.all(running); // a boss answers only when the blow itself is over
        running = [];
        await this.playPhase(event);
      } else {
        running.push(this.playEvent(event, cast));
      }
      event.unit.view.showStatuses();
    }
    await Promise.all(running);
    if (events.length > 0) this.refreshDangerZone();
  }

  /** Starts showing one event. The promise settles when its motion is over. */
  playEvent(event, cast) {
    const { effects } = this;
    const { unit } = event;
    const { view } = unit;
    switch (event.type) {
      case 'damage':
        return this.playDamage(event, cast);
      case 'heal':
        return this.playHeal(event, cast);
      case 'mp':
        effects.say(view, `+${event.amount} MP`, {
          tag: event.source === 'shrine' ? 'SHRINE' : 'MOMENTUM',
          kind: 'buff',
          color: '#78d8ff',
        });
        break;
      case 'buff':
        sfx.guard();
        effects.guard(view);
        if (event.status === 'taunt') {
          effects.ring(view.group.position, 0xffbe54, { size: 2.9 });
          effects.say(view, 'TAUNT!', {
            tag: event.ct ? `⚔ PROVOKE · +${event.ct} CT` : '⚔ PROVOKE',
            kind: 'levelup',
          });
        } else {
          effects.say(view, 'AEGIS', { tag: 'GUARD UP', kind: 'buff' });
        }
        break;
      case 'status':
        if (event.status === 'burn') sfx.burn();
        effects.say(view, AILMENTS[event.status].text, { kind: 'buff', color: AILMENTS[event.status].color });
        break;
      case 'passive':
        effects.say(view, event.text, { tag: event.tag, kind: 'buff' });
        break;
      case 'steal':
        this.campaign.gold += event.amount;
        this.campaign.save();
        sfx.coin();
        effects.say(view, `+${event.amount} G`, { tag: '🪙 PILFERED!', kind: 'levelup' });
        break;
      case 'bond': {
        const res = this.campaign.addBondPoints(event.a, event.b, event.amount);
        if (res?.leveledUp) {
          effects.say(view, `BOND RANK ${res.rank}!`, { tag: '♥ FELLOWSHIP', kind: 'levelup' });
          // Refresh live bond maps on active units so Rank A Chain Assist unlocks right away!
          for (const u of this.units) if (u.heroId) u.bonds = this.campaign.getHeroBondsMap(u.heroId);
        }
        break;
      }
      case 'assist':
        return this.playAssist(event);
      case 'reaction':
        return this.playReaction(event);
      case 'valor':
        this.valor = Math.min(100, this.valor + event.amount);
        break;
      case 'revive':
        return this.playRevive(event);
      case 'knockback':
        return knockBack(effects, view, this.getFooting(event.to.gx, event.to.gz));
      case 'summon':
        return this.playArrival(unit);
      default:
    }
    return null;
  }

  playDamage({ unit, amount, hp, crit, tags, killed, source }, cast) {
    const isBurn = source === 'burn';
    const isChain = source === 'chain';
    const isValor = source === 'valor';
    if (cast?.attacker?.heroId && this.battleStats[cast.attacker.heroId]) {
      this.battleStats[cast.attacker.heroId].damage += amount;
      if (killed) this.battleStats[cast.attacker.heroId].kills += 1;
    }
    if (killed && unit.team === 'enemy' && unit.archetype) {
      this.campaign.recordDefeatedEnemy(unit.archetype);
    }
    if (killed && unit.heroId) this.heroKoCount += 1;
    this.showHp(unit, hp);
    if (crit || isValor) sfx.crit();
    else if (isBurn) sfx.burn();
    else sfx.impact(killed);
    if (killed) sfx.knockOut();
    this.effects.say(unit.view, `-${amount}`, {
      tag: isBurn
        ? 'BURN'
        : isChain
          ? tags?.[0] || '⚡ CHAIN LIGHTNING'
          : isValor
            ? tags?.[0] || '☀ SOVEREIGN UNION'
            : crit
              ? '★ CRITICAL!'
              : tags[0],
      kind: crit || isValor ? 'crit' : 'dmg',
    });
    const attackerHasBank = Boolean(
      cast?.attacker?.heroId || (cast?.attacker?.isBoss && voice.hasBossBank(cast.attacker.archetype || cast.attacker.spriteKey))
    );
    const targetHasBank = Boolean(
      unit.heroId || (unit.isBoss && voice.hasBossBank(unit.archetype || unit.spriteKey))
    );
    if (killed && attackerHasBank && !cast?.hadCutIn) {
      this.effects.bark(cast.attacker, 'kill', { mood: cast.attacker.heroId ? 'happy' : 'fierce', cooldownMs: 1400 });
    } else if (crit && attackerHasBank && !cast?.hadCutIn) {
      this.effects.bark(cast.attacker, 'crit', { mood: 'fierce', cooldownMs: 1600 });
    } else if (targetHasBank && !killed) {
      if (hp <= unit.stats.maxHp * 0.35) {
        this.effects.bark(unit, 'lowHp', { mood: unit.heroId ? 'surprised' : 'fierce', cooldownMs: 3500 });
      } else if (amount >= unit.stats.maxHp * 0.22) {
        this.effects.bark(unit, 'hurt', { mood: unit.heroId ? 'surprised' : 'fierce', cooldownMs: 2800 });
      }
    } else if (targetHasBank && killed) {
      this.effects.bark(unit, 'defeat', { mood: 'surprised', cooldownMs: 1200 });
    }
    return this.effects.landHit(unit.view, {
      source: cast?.attacker.view.group.position,
      vfx: isBurn ? 'flare' : isChain ? 'wind_slash' : isValor ? 'holy_ray' : cast?.skill.vfx,
      crit: crit || isValor,
      killed,
    });
  }

  /** Plays a Bond-A adjacent Chain Assist follow-up strike! */
  playAssist({ unit, ally, amount, hp, killed }) {
    if (ally?.heroId && this.battleStats[ally.heroId]) {
      this.battleStats[ally.heroId].damage += amount;
      if (killed) this.battleStats[ally.heroId].kills += 1;
    }
    if (killed && unit.team === 'enemy' && unit.archetype) {
      this.campaign.recordDefeatedEnemy(unit.archetype);
    }
    this.showHp(unit, hp);
    sfx.crit();
    if (killed) sfx.knockOut();
    this.effects.chainAssist(ally.view, unit.view);
    this.effects.say(unit.view, `-${amount}`, { tag: `♥ CHAIN ASSIST · ${ally.name.split(' ')[0]}!`, kind: 'crit' });
    if (ally.heroId) this.effects.bark(ally, killed ? 'kill' : 'crit', { mood: 'fierce', cooldownMs: 1200 });
    return this.effects.landHit(unit.view, {
      source: ally.view.group.position,
      vfx: 'slash',
      crit: true,
      killed,
    });
  }

  /** Plays a Reaction Skill counter-strike (Counter-Strike or Trump Counter)! */
  playReaction({ unit, actor, amount, hp, killed, tags }) {
    if (actor?.heroId && this.battleStats[actor.heroId]) {
      this.battleStats[actor.heroId].damage += amount;
      if (killed) this.battleStats[actor.heroId].kills += 1;
    }
    if (killed && unit.team === 'enemy' && unit.archetype) {
      this.campaign.recordDefeatedEnemy(unit.archetype);
    }
    this.showHp(unit, hp);
    sfx.impact(killed);
    if (killed) sfx.knockOut();
    this.effects.chainAssist(actor.view, unit.view);
    this.effects.say(unit.view, `-${amount}`, { tag: tags?.[0] || '⚔ COUNTER!', kind: 'crit' });
    return this.effects.landHit(unit.view, {
      source: actor.view.group.position,
      vfx: 'slash',
      crit: false,
      killed,
    });
  }

  /** Revives a fallen hero back onto the battlefield with golden Haribon Plume light! */
  playRevive({ unit, hp }) {
    unit.view.fade = 1;
    unit.view.uniforms.dissolve.value = 0;
    unit.view.group.visible = true;
    unit.view.settle();
    this.showHp(unit, hp);
    sfx.levelUp();
    this.effects.mend(unit.view);
    this.effects.say(unit.view, `+${hp} HP`, { tag: '🪶 REVIVED!', kind: 'levelup' });
    if (unit.heroId) this.effects.bark(unit, 'healed', { mood: 'happy', cooldownMs: 1200 });
  }

  /** A heal may also ward, cleanse or restore MP, and an amount of 0 means that it only did that. */
  playHeal({ unit, amount, hp, source, buff, mp, cleansed }, cast = null) {
    if (cast?.attacker?.heroId && amount > 0 && this.battleStats[cast.attacker.heroId]) {
      this.battleStats[cast.attacker.heroId].healing += amount;
    }
    const { effects } = this;
    const extra = mp ? `${source === 'shrine' ? 'SHRINE' : 'LANTERN'} +${mp} MP` : cleansed ? 'CLEANSED' : buff ? 'AEGIS WARD' : 'SANCTUARY';
    const tag = { shrine: mp ? `SHRINE +${mp} MP` : 'SHRINE', splash: 'ROSE OATH', drain: 'DRAINED', regen: 'REGEN', item: 'POUCH', valor: 'VALOR' }[source] || extra;
    this.showHp(unit, hp);
    effects.mend(unit.view);
    if (source !== 'skill') sfx.heal(); // a healing skill has already sounded
    if (buff) effects.guard(unit.view);
    if (amount > 0) effects.say(unit.view, `+${amount}`, { tag, kind: 'heal' });
    else effects.say(unit.view, extra, { kind: 'heal' });
    if (source === 'skill' && amount > 0 && unit.heroId && cast?.attacker?.id !== unit.id) {
      effects.bark(unit, 'healed', { mood: 'happy', cooldownMs: 2500 });
    }
  }

  async playPhase({ unit, phase }) {
    this.focusCameraOnUnit(unit);
    this.ui.showPhaseBanner(unit, phase);
    if (unit.spriteKey) sfx.speak(unit.spriteKey, 'fierce');
    await this.effects.surge(unit.view, 0xffc53a);
    await this.timeline.wait(PHASE_PAUSE);
  }

  /** Reinforcements rise from the water or drop out of the sky. */
  async playArrival(unit) {
    await this.timeline.wait(0.2 * this.units.filter((u) => !u.view.group.visible && u.alive).indexOf(unit));
    unit.view.group.visible = true;
    const enter = WATER_THEMES.has(this.world.mapDef.theme) ? rise : dropIn;
    sfx.land();
    await enter(this.effects, unit.view);
  }

  showHp(unit, hp) {
    unit.view.showHp(hp);
    this.ui.showHpChange(unit, hp);
  }

  async grantExp(hero, exp) {
    const { leveledUp, promotedNow, promotion, newLevel } = this.campaign.grantExp(hero.heroId, exp);
    if (!leveledUp) return;
    sfx.levelUp();
    const { total } = this.campaign.getHeroComputedStats(hero.heroId);
    const hpGain = Math.max(15, total.maxHp - hero.stats.maxHp);
    hero.level = newLevel;
    const loadout = this.campaign.getHeroBattleLoadout(hero.heroId);
    hero.role = getHeroRole(hero.heroId, newLevel, loadout.branch);
    hero.skills = loadout.skills;
    hero.skillRanks = loadout.skillRanks;
    hero.stats = { ...total };
    hero.hp = Math.min(total.maxHp, hero.hp + hpGain);
    hero.mp = total.maxMp;
    this.showHp(hero, hero.hp);
    if (promotedNow && promotion) {
      hero.promoted = true;
      this.effects.promote(hero.view);
      this.effects.say(hero.view, `${promotion.className.toUpperCase()}!`, {
        tag: `👑 PROMOTION · ${SKILLS[promotion.masterSkill]?.name || ''}`,
        kind: 'levelup',
      });
    } else {
      this.effects.levelUp(hero.view);
      this.effects.say(hero.view, `LEVEL ${newLevel}!`, { tag: '★ LEVEL UP', kind: 'levelup' });
    }
    this.effects.bark(hero, 'levelUp', { mood: 'happy', cooldownMs: 1000 });
    await this.timeline.wait(promotedNow ? 0.95 : 0.6);
  }

  // =========================================================================
  // INPUT
  // =========================================================================
  /** The tile the pointer means: the ground under it, or the tile of the character whose body covers it. */
  pickTile(clientX, clientY) {
    const rect = this.stage.renderer.domElement.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 2 - 1;
    const y = 1 - ((clientY - rect.top) / rect.height) * 2;
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.stage.rig.camera);
    const ground = this.world.pickTile(this.raycaster);
    const height = ground && this.world.getCell(ground.gx, ground.gz).h;
    const position = ground && this.world.gridToWorld(ground.gx, ground.gz, height);
    const bodies = pickBodies(this.raycaster, this.units, position);
    const isTarget = ({ unit, isHidden }) => !isHidden && (unit.team === 'enemy' || this.canStrike(unit.gx, unit.gz));
    const meant = bodies.find(isTarget) || (this.isOrder(ground) ? null : bodies[0]);
    return meant ? { gx: meant.unit.gx, gz: meant.unit.gz } : ground;
  }

  /** Whether a click on the tile would carry out the selected skill. */
  canStrike(gx, gz) {
    const u = this.getCommandableUnit();
    if (!u || u.acted) return false;
    if (this.commandMode === 'item') return this.itemTargetSet.has(rules.tileKey(gx, gz));
    if (this.commandMode !== 'skill') return false;
    if (!this.skillTargetSet.has(rules.tileKey(gx, gz))) return false;
    return rules.getSkillTargets(this.units, u, this.getSelectedSkill(), gx, gz).length > 0;
  }

  /** Whether a click on the tile would move or strike. */
  isOrder(tile) {
    const u = this.getCommandableUnit();
    if (!u || !tile) return false;
    if (this.commandMode === 'skill' || this.commandMode === 'item') return this.canStrike(tile.gx, tile.gz);
    return !u.moved && this.reachableMap.has(rules.tileKey(tile.gx, tile.gz));
  }

  async handleBoardClick(tile) {
    const u = this.getCommandableUnit();
    if (!u || !tile) return;
    const key = rules.tileKey(tile.gx, tile.gz);
    const clicked = this.getUnitAt(tile.gx, tile.gz);

    if (this.commandMode === 'item' && this.itemTargetSet.has(key) && this.selectedConsumableId) {
      return this.executeConsumable(u, this.selectedConsumableId, tile.gx, tile.gz);
    }
    if (this.canStrike(tile.gx, tile.gz)) return this.executeSkill(u, this.getSelectedSkill(), tile.gx, tile.gz);
    // Move mode: striking a foe in reach of the basic attack needs no extra click.
    if (this.commandMode === 'move' && !u.acted && clicked?.team === 'enemy') {
      const basic = rules.getEffectiveSkill(u, u.basicSkill);
      if (this.computeSkillTiles(u, basic).has(key)) return this.executeSkill(u, basic, tile.gx, tile.gz);
    }
    if (this.commandMode === 'move' && !u.moved && this.reachableMap.has(key)) {
      this.moveSnapshot = { gx: u.gx, gz: u.gz, dir: { ...u.dir } };
      await this.moveUnitAlongPath(u, this.reachableMap.get(key));
      if (u.acted) {
        this.advanceTurn();
      } else {
        this.busy = false;
        this.setCommandMode('skill', u.basicSkill);
      }
      return;
    }
    if (clicked) {
      sfx.select();
      this.inspectedUnit = clicked;
      this.ui.updateBattleHUD();
    }
  }

  /** Right-click and Escape: take back the move, or leave skill mode. */
  stepBack() {
    const u = this.getCommandableUnit();
    if (!u) return;
    if (this.moveSnapshot && !u.acted) this.undoMove();
    else if ((this.commandMode === 'skill' || this.commandMode === 'item') && !u.moved) this.setCommandMode('move');
  }

  /**
   * Follows the pointer. Runs every frame, because turning the camera, a hotkey or a moving unit changes what lies
   * under a pointer that rests.
   */
  updateHover() {
    const canHover = this.pointer && this.screen === 'battle' && !this.dialogueActive;
    const tile = canHover ? this.pickTile(this.pointer.x, this.pointer.y) : null;
    if (tile?.gx !== this.hoveredTile?.gx || tile?.gz !== this.hoveredTile?.gz) {
      this.hoveredTile = tile;
      this.cursorOverlays.clear();
      if (tile) {
        this.cursorOverlays.add(this.world, tile.gx, tile.gz, this.textures.cursorTile, { opacity: 1, lift: 0.045 });
        this.ui.updateTerrainBadge(tile);
      }
      if (this.commandMode === 'skill') this.renderOverlays();
    }
    const { x, y } = this.pointer || {};
    const isReady = !!this.getCommandableUnit();
    const key = [tile?.gx, tile?.gz, x, y, this.commandMode, this.selectedSkillId, isReady].join();
    if (key === this.forecastKey) return;
    this.forecastKey = key;
    this.ui.updateForecast(tile, x, y);
  }

  bindInputEvents() {
    const canvas = this.stage.renderer.domElement;
    canvas.addEventListener('pointermove', (e) => (this.pointer = { x: e.clientX, y: e.clientY }));
    canvas.addEventListener('pointerleave', () => (this.pointer = null));
    canvas.addEventListener('click', (e) => {
      if (this.screen === 'battle') this.handleBoardClick(this.pickTile(e.clientX, e.clientY));
    });
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.stepBack();
    });
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.screen !== 'battle') return;
        e.preventDefault();
        this.stage.rig.zoomBy(-e.deltaY * 0.0008);
      },
      { passive: false }
    );
    const releaseKeys = () => this.heldKeys.clear();
    window.addEventListener('keydown', (e) => this.handleKey(e));
    window.addEventListener('keyup', (e) => this.heldKeys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', releaseKeys);
    document.addEventListener('visibilitychange', releaseKeys);
  }

  handleKey(e) {
    if (e.target.closest?.('dialog, input') || e.ctrlKey || e.metaKey || e.altKey) return;
    // Whoever leaves for the title in the middle of a story still needs the keys for its buttons.
    if (this.screen === 'title' || (this.screen === 'camp' && !this.dialogueActive)) return;
    if (e.key === ' ') e.preventDefault(); // or it would press the button that was clicked last
    if (e.repeat) return;
    if (this.dialogueActive) {
      if (this.ui.cutscene.handleKey(e)) return;
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (document.getElementById('recruit-modal')?.classList.contains('show')) {
        document.getElementById('btn-recruit-continue')?.click();
      } else {
        this.ui.advanceDialogue();
      }
      return;
    }
    const u = this.activeUnit;
    const key = e.key.toLowerCase();
    if (PAN_KEYS[key]) this.heldKeys.add(key);
    switch (key) {
      case 'q':
        this.rotateCamera(-1);
        break;
      case 'e':
        this.rotateCamera(1);
        break;
      case 'c':
        this.focusCameraOnUnit(u);
        break;
      case 't':
        this.toggleDangerZone();
        break;
      case 'f':
        this.toggleBattleSpeed();
        break;
      case '1':
        this.setCommandMode('move');
        break;
      case '2':
        if (u) this.setCommandMode('skill', u.basicSkill);
        break;
      case '3':
        if (u?.skills[0]) this.setCommandMode('skill', u.skills[0]);
        break;
      case '4':
        if (u?.skills[1]) this.setCommandMode('skill', u.skills[1]);
        break;
      case '5':
        if (u?.skills[2]) this.setCommandMode('skill', u.skills[2]);
        break;
      case '6':
        if (u?.skills[3]) this.setCommandMode('skill', u.skills[3]);
        break;
      case '7':
        if (u?.skills[4]) this.setCommandMode('skill', u.skills[4]);
        break;
      case 'i': {
        const firstItem = Object.keys(CONSUMABLES).find((cid) => (this.campaign.world.consumables?.[cid] || 0) > 0);
        if (firstItem) this.setCommandMode('item', firstItem);
        break;
      }
      case 'z':
        this.undoMove();
        break;
      case ' ':
        // Whoever taps through the story does not mean to skip the first turn with the last tap.
        if (performance.now() - this.storyEndedAt > STORY_GRACE) this.endActiveUnitTurn();
        break;
      case 'escape':
        this.stepBack();
        break;
      default:
    }
  }

  // =========================================================================
  // CAMERA & ART STYLE LAB
  // =========================================================================
  rotateCamera(quarterTurns) {
    sfx.rotate();
    this.stage.rig.rotate(quarterTurns);
  }

  /** Lets the view circle the island slowly, unless the player prefers less motion. */
  setOrbit(speed) {
    this.stage.rig.orbitSpeed = prefersReducedMotion() ? 0 : speed;
  }

  panCamera(dt) {
    let right = 0;
    let back = 0;
    for (const key of this.heldKeys) {
      right += PAN_KEYS[key][0];
      back += PAN_KEYS[key][1];
    }
    if (right || back) this.stage.rig.pan(Math.sign(right), Math.sign(back), dt);
  }

  getDefaultLighting() {
    const mood = this.world.mapDef.defaultLighting || 'day';
    return mood === 'day' ? 'storybook' : mood;
  }

  applyOverlordStyle() {
    document.body.classList.add('theme-uo');
    this.inkPass.canvasGrain = 0.03;
    this.inkPass.vignetteStrength = 0.25;
    this.inkPass.painterlyGrade = 1.0;
    this.inkPass.tiltShift = 0.45;
    this.inkPass.inkStrength = 0.65;
  }

  applyLighting(presetKey) {
    if (!LIGHTING_PRESETS[presetKey]) presetKey = 'storybook';
    this.styleConfig.lighting = presetKey;
    this.stage.applyLighting(presetKey);
    this.units.forEach((u) => u.view.setTint(LIGHTING_PRESETS[presetKey].spriteTint));
  }

  // =========================================================================
  // MAIN LOOP
  // =========================================================================
  animate(now) {
    requestAnimationFrame((next) => this.animate(next));
    const rawDt = Math.min(0.05, Math.max(0.0005, (now - this.lastFrameAt) / 1000));
    this.lastFrameAt = now;
    if (document.hidden) return; // the battle stands still until the player comes back
    // Gentle EMA smoothing filters single-frame timer jitter while keeping fast response
    this.smoothDt = this.smoothDt ? this.smoothDt * 0.25 + rawDt * 0.75 : rawDt;
    const dt = Math.min(0.05, this.smoothDt);
    // The camp covers the diorama with a blurred panel, so one still frame behind it is enough.
    if (this.screen === 'camp' && !this.stage.needsRender) return;
    this.elapsed += dt;

    if (this.screen === 'title') this.setOrbit(TITLE_ORBIT);
    if (this.screen === 'battle' && !this.dialogueActive) this.panCamera(dt);
    // The battle waits while one of the game's own dialogs asks something.
    const battleDt = document.querySelector('dialog:modal') ? 0 : this.timeline.update(dt);
    this.stage.update(dt);
    this.updateHover();
    this.updateThreat();
    this.tileLayers.forEach((layer) => layer.update(dt));
    this.updateUnits(battleDt, dt);
    this.effects.update(battleDt, dt);
    this.world.update(this.elapsed, dt, this.stage.rig.yaw);
    this.stage.render();
  }

  updateUnits(battleDt, realDt = battleDt) {
    const { rig } = this.stage;
    const hovered = this.hoveredTile && this.getUnitAt(this.hoveredTile.gx, this.hoveredTile.gz);
    for (const unit of this.units) {
      unit.view.update(battleDt, {
        rig,
        realDt,
        isActive: unit === this.activeUnit && !this.battleEnded,
        isHovered: unit === hovered,
        isResting: !this.busy,
      });
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__tactics = new SunkenCrownsGame();
});
