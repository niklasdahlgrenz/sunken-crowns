import {
  HERO_DEFS,
  HERO_ORDER,
  PROMOTION_LEVEL,
  SKILLS,
  getHeroPromotion,
  getHeroRole,
  getHeroTitle,
  isHeroPromoted,
} from './data/roster.js';
import {
  CAPTAIN_AURAS,
  HERO_SKILL_TREES,
  MAX_EQUIPPED_ACTIVE_SKILLS,
  MAX_SKILL_RANK,
  REACTION_SKILLS,
  SKILL_RANK_COSTS,
  SUPPORT_PASSIVES,
  getRankedSkill,
} from './data/skillTrees.js';
import {
  AETHER_RUNES,
  CONSUMABLES,
  VALOR_ORDERS,
  getCardJunctionBonus,
  getHeroSetBonus,
} from './data/runes.js';
import { BOND_PAIR_LIST, getBondProgress } from './data/bonds.js';
import { ITEMS, getItemTypeMeta, getUpgradedItemStats, scoreItemForHero } from './data/items.js';
import { renderConsumableIcon, renderItemBadge, renderItemSvg } from './data/itemIcons.js';
import { CHAPTERS, getNextStoryChapter } from './data/chapters.js';
import { CONTRACTS, VETERAN_LEVELS, VETERAN_REWARD_MULT } from './data/contracts.js';
import { ELEMENTS, TRIAD_CARDS, TRIAD_CARD_ORDER } from './data/triad.js';
import { ACHIEVEMENTS, WORLD_CITIES } from './data/worldData.js';
import { KEEPSAKES } from './data/voyage/keepsakes.js';
import { QUIRKS, TWISTS } from './data/voyage/twists.js';
import { DIFFICULTY_MODES } from './state.js';
import {
  BASIC_HIT_MP,
  BURN_DAMAGE,
  FOCUS_MOVE_MP,
  FOCUS_STAND_MP,
  SHRINE_HEAL,
  SHRINE_MP,
  describeGoal,
  describePhaseAhead,
  describeTrick,
  getEffectiveSkill,
  getMoveRange,
  getObjectAt,
  getSkillAffectedCoords,
  getSkillTargets,
  getValorOrder,
  parseTileKey,
  resolveSkill,
  tileKey,
} from './battle/rules.js';
import { SURFACE_META, getSkillElement, getWeatherDef } from './data/battleWeather.js';
import {
  BattleTooltipController,
  STAT_TOOLTIPS,
  getSkillTooltipData,
  getStatusTooltipData,
  tipAttrs,
} from './battle/tooltips.js';
import { getCutInDisplaySrc } from './cutins.js';
import { CutsceneEngine } from './cutsceneEngine.js';
import { bindFullscreen } from './fullscreen.js';
import { TriadController } from './triadUI.js';
import { ItemsScreenController } from './itemsUI.js';
import { WorldExplorerUI } from './worldExplorerUI.js';
import { BATTLE_SPEEDS, prefersReducedMotion, settings } from './settings.js';
import { JUKEBOX_TRACKS, music } from './music.js';
import { sfx } from './sfx.js';
import { voice } from './voice.js';

const STAT_META = [
  ['maxHp', 'HP'],
  ['maxMp', 'MP'],
  ['atk', 'ATK'],
  ['mag', 'MAG'],
  ['def', 'DEF'],
  ['res', 'RES'],
  ['spd', 'SPD'],
  ['mov', 'MOV'],
  ['jmp', 'JMP'],
  ['crit', 'CRIT'],
];

const GEAR_SLOTS = {
  weapon: { icon: '⚔', label: 'Weapon' },
  armor: { icon: '🛡', label: 'Armor' },
  accessory: { icon: '💍', label: 'Accessory' },
};

// Story lines type themselves by the clock, so a slow page does not slow them down…
const MS_PER_LETTER = 14;
// …but after a long hitch, such as building a battlefield, they still start from their first word.
const MAX_TYPING_STEP = 100;

const RARITIES = ['epic', 'rare', 'common'];

const GEAR_SORTS = {
  best: { label: 'Best first', compare: (a, b) => b.gain - a.gain },
  newest: { label: 'Newest first', compare: (a, b) => b.index - a.index },
  rarity: {
    label: 'Rarest first',
    compare: (a, b) => RARITIES.indexOf(a.item.rarity) - RARITIES.indexOf(b.item.rarity) || b.gain - a.gain,
  },
  name: { label: 'By name', compare: (a, b) => a.item.name.localeCompare(b.item.name) },
};

const STATUS_META = {
  aegis: { icon: '🛡', label: 'Aegis', text: 'Takes 25% less damage' },
  taunt: { icon: '⚔', label: 'Taunt', text: 'Forces foes in reach to attack this hero' },
  marked: { icon: '🎯', label: 'Marked', text: 'The next hit deals 25% more damage' },
  burn: { icon: '🔥', label: 'Burn', text: `Loses ${BURN_DAMAGE} HP when a turn begins` },
  chill: { icon: '❄', label: 'Chill', text: 'Moves 2 tiles less' },
};

const DEFEAT_TIPS = [
  `Sanctuary Shrines restore ${SHRINE_HEAL} HP and ${SHRINE_MP} MP a turn. Fight from one, and never let a foe stand on it.`,
  'Strikes from behind deal 30% more damage, strikes from the side 15%. High ground adds another 20%.',
  'Press T to see every tile your foes can strike, and stay just outside it until they come to you.',
  `Low on MP? Basic attacks restore +${BASIC_HIT_MP} MP on hit, and Focus (Space) restores +${FOCUS_STAND_MP} MP while speeding up your next turn.`,
  'Press I in battle to open your Tactical Battle Pouch — Haribon Plumes can revive fallen heroes mid-fight!',
  'Junction high-level Triple Triad cards and socket forged Aether Runes in Party → Runes & Card for massive combat power.',
  'Watch your Squad Valor bar: Second Wind (40) gives an instant extra turn, and Formation Rally (60) heals & raises Aegis on everyone!',
];

const FORECAST_DISTANCE = 88; // px between the pointer and the forecast

const CONTENT_COUNTS = {
  islands: WORLD_CITIES.length,
  battles: CHAPTERS.length + CONTRACTS.length,
  cards: TRIAD_CARD_ORDER.length,
  tracks: JUKEBOX_TRACKS.length,
};

const MAX_TOASTS = 4;

const KEY_HELP = [
  ['In battle', [
    ['WASD', 'Slide the view, like the arrow keys'],
    ['Q / E', 'Turn the view; the mouse wheel zooms'],
    ['C', 'Center on the hero whose turn it is'],
    ['T', 'Show every tile your foes can strike'],
    ['F', 'Change the battle speed'],
    ['1 – 7', 'Move, strike and use equipped arts'],
    ['I', 'Open Tactical Battle Pouch consumables'],
    ['Space', 'Wait, or go on with a conversation'],
    ['Z', 'Take back a move, like a right-click'],
  ]],
  ['In the cities', [
    ['WASD', 'Walk, like the arrow keys or a click'],
    ['Shift', 'Run'],
    ['E', 'Talk, enter and inspect'],
    ['M', 'Open the sky map'],
    ['I', 'Open the items'],
  ]],
];

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatStatChips(stats = {}) {
  const order = [
    ['atk', 'ATK'],
    ['mag', 'MAG'],
    ['def', 'DEF'],
    ['res', 'RES'],
    ['maxHp', 'HP'],
    ['maxMp', 'MP'],
    ['spd', 'SPD'],
    ['mov', 'MOV'],
    ['jmp', 'JMP'],
    ['crit', 'CRIT'],
  ];
  return order
    .filter(([k]) => stats[k])
    .map(([k, label]) => {
      const v = stats[k];
      const suffix = k === 'crit' ? '%' : '';
      return `<span class="stat-chip">${v > 0 ? '+' : ''}${v}${suffix} ${label}</span>`;
    })
    .join('');
}

/** Replaces the content only when it changed, which keeps focus, hover and running transitions alive. */
const renderedHtml = new WeakMap();
function setHtml(el, html) {
  if (renderedHtml.get(el) === html) return;
  renderedHtml.set(el, html);
  el.innerHTML = html;
}

/** The campaign lets EXP reach 100 only at the level cap. */
const isMaxLevel = ({ exp }) => exp >= 100;
const getExpShare = ({ exp }) => Math.min(100, exp);

function formatRange({ minRange, maxRange }) {
  return minRange === maxRange ? `Rng ${maxRange}` : `Rng ${minRange}–${maxRange}`;
}

function formatShape({ aoe, linePierce }) {
  return aoe ? ' · Cross AoE' : linePierce ? ' · Line Pierce' : '';
}

const formatStat = (key, value) => `${value}${key === 'crit' ? '%' : ''}`;

const formatUpgradeLevel = (level) => (level > 0 ? ` <span class="badge badge-open">+${level}</span>` : '');

function formatTypePill(item) {
  const { label } = getItemTypeMeta(item);
  const cls = { weapon: 'type-weapon', armor: `type-armor-${item.itemType}`, accessory: 'type-acc' }[item.slot];
  return `<span class="type-pill ${cls}">${renderItemSvg(item, 'item-svg-inline')} ${esc(label)}</span>`;
}

/** A selector that finds the same control again after a redraw: by its id or its one data attribute. */
function describeControl(el) {
  if (el.id) return `#${el.id}`;
  const data = [...el.attributes].find(({ name }) => name.startsWith('data-'));
  return data && `button[${data.name}="${data.value}"], select[${data.name}]`;
}

function formatStatusChips(unit) {
  return Object.entries(STATUS_META)
    .filter(([status]) => unit.statuses[status] > 0)
    .map(([status, { icon, label }]) => {
      const turns = unit.statuses[status];
      const tip = tipAttrs(getStatusTooltipData(status, turns));
      return `<span class="status-chip st-${status}" ${tip}>${icon} ${label} ${turns}</span>`;
    })
    .join('');
}

/** A copy of a battle's tale to rehearse with. Whoever stands on the field is replaced by the copy that rehearses. */
function copyTale(value, standIns) {
  if (value === null || typeof value !== 'object' || value instanceof Map) return value; // the map only remembers skills
  if (standIns.has(value)) return standIns.get(value);
  if (value instanceof Set) return new Set(value);
  if (Array.isArray(value)) return value.map((entry) => copyTale(entry, standIns));
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, copyTale(entry, standIns)]));
}

/** Lets every number in [data-count-to] run up from zero. */
function countUp(el) {
  if (prefersReducedMotion()) return;
  const counters = [...el.querySelectorAll('[data-count-to]')];
  let start = null;
  const step = (now) => {
    start ??= now;
    const progress = Math.min(1, (now - start) / 800);
    const eased = 1 - (1 - progress) ** 3;
    counters.forEach((counter) => (counter.textContent = Math.round(counter.dataset.countTo * eased)));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Not every phase brings its boss the next turn: a card game may cost him that, and at a gentle wind he waits for his own. */
const tellTurn = ({ phase }) => (phase.trick === 'duel' || phase.waits ? '' : ' · acts next');

/**
 * Modifiers and effects of a skill on one target, as tags. `events` holds the target's events by type, `phaseByCrit` the phase that
 * only a critical hit would start.
 */
function listForecastTags(skill, outcome, { damage, heal, buff, status, knockback, phase, phaseName }, phaseByCrit) {
  const nameStatus = (id) => `${STATUS_META[id].icon} ${STATUS_META[id].label}`;
  const survives = damage && !damage.killed;
  const effects = [
    status && nameStatus(status.status),
    skill.grantTaunt && nameStatus('taunt'),
    (buff?.status === 'aegis' || heal?.buff === 'aegis' || skill.grantBuff === 'aegis') && nameStatus('aegis'),
    skill.grantCt && `⚡ +${skill.grantCt} CT`,
    heal?.cleansed && 'Cleansed',
    heal?.mp && `+${heal.mp} MP`,
    survives && skill.knockback && (knockback ? 'Pushed back' : 'Holds its ground'),
    survives && skill.delayCt && 'Turn delayed',
    // The trick of a boss of a voyage has a line of its own.
    phaseName && damage?.stopped && '♛ Blow stops here',
    phaseName && `♛ ${esc(phaseName)}${tellTurn(phase)}`,
    phase && !phaseName && `♛ ${damage?.stopped ? 'Blow stops at next phase' : 'Next phase'}${tellTurn(phase)}`,
    !phase && phaseByCrit && `♛ Crit: next phase${tellTurn(phaseByCrit)}`,
  ].filter(Boolean);
  return [
    ...outcome.tags.filter((tag) => tag.endsWith('%')).map((tag) => `<span>${esc(tag)}</span>`),
    ...effects.map((text) => `<span class="effect">${text}</span>`),
  ];
}

/** One line about a save slot; `save` comes from campaign.getSaveSlotsSummary(). */
function describeSave({ cityName, repTitle, cardsCount, gold, ngPlusCount = 0, loadable = true }) {
  if (!loadable) return `${cityName} · ${repTitle}`;
  const ng = ngPlusCount > 0 ? `👑 NG+${ngPlusCount} · ` : '';
  return `${ng}${cityName} · ${repTitle} · 🃏 ${cardsCount}/${TRIAD_CARD_ORDER.length} · ${gold} G`;
}

export class GameUI {
  constructor(game) {
    this.game = game;

    // Party & Gear state
    this.selectedHeroId = 'tala';
    this.dossierTab = 'overview'; // 'overview' | 'skills' | 'junction' | 'bonds'
    this.gearSlot = 'all'; // or a key of GEAR_SLOTS
    this.gearSort = 'best'; // key of GEAR_SORTS
    this.partyView = ''; // hero, tab, slot and sorting of the last drawing
    this.upgradeAdviceCache = null;
    this.lastPreviewRow = undefined;
    this.cachedSelectedStats = null;
    this.pouchOpen = false;
    this.openDialogCount = 0;

    // Dialogue state
    this.dialogueLines = [];
    this.dialogueIndex = 0;
    this.dialogueCallback = null;
    this.typingTimer = null;
    this.typingFullText = '';

    this.recruitCallback = null;

    // Battle HUD state
    this.shownHp = new Map(); // see getShownHp()
    this.cardUnit = null;
    this.forecastAim = null; // attacker, skill and tile the forecast is about
    this.forecastSize = null; // cached { width, height } to avoid offsetWidth reflows on pointermove
    this.forecastPointer = []; // the last arguments of updateForecast()
    this.previousBestTurns = null;
    this.levelsAtStart = {}; // hero id -> level when the battle began

    this.cacheEls();
    this.tooltips = new BattleTooltipController(this.elHud, document.getElementById('battle-tooltip'));
    this.triad = new TriadController(this);
    this.items = new ItemsScreenController(this);
    this.worldUI = new WorldExplorerUI(this);
    this.voyage = null; // the pages of The Endless Sky, see SunkenCrownsGame.loadVoyage()
    this.cutscene = new CutsceneEngine(this);
    this.bindStaticEvents();
  }

  cacheEls() {
    this.elTitle = document.getElementById('screen-title');
    this.elBtnNew = document.getElementById('btn-new-campaign');
    this.elBtnContinue = document.getElementById('btn-continue-campaign');
    this.elContinueMeta = document.getElementById('continue-meta');
    this.elBtnChooseSave = document.getElementById('btn-choose-save');

    this.elCamp = document.getElementById('screen-camp');
    this.elCampCityName = document.getElementById('camp-city-name');
    this.elCampGold = document.getElementById('camp-gold');
    this.elCampProgress = document.getElementById('camp-progress');
    this.elCampBody = document.getElementById('camp-body');
    this.elVoiceBark = document.getElementById('voice-bark-pill');

    this.elHud = document.getElementById('battle-hud');
    this.elChapterBadge = document.getElementById('hud-chapter-badge');
    this.elContractMarks = document.getElementById('hud-contract-marks');
    this.elObjective = document.getElementById('hud-objective');
    this.elBonusObj = document.getElementById('hud-bonus-obj');
    this.elCaptainAura = document.getElementById('hud-captain-aura');
    this.elTurnCount = document.getElementById('hud-turn-count');
    this.elTaleRow = document.getElementById('hud-tale');
    this.elWeatherPill = document.getElementById('hud-weather-pill');
    this.elFormationBar = document.getElementById('formation-bar');
    this.elFormationHint = document.getElementById('formation-hint');
    // On a small window the card of the unit stands on this bar, which is as high as its hint is long.
    const measureFormation = () => this.elHud.style.setProperty('--formation-height', `${this.elFormationBar.offsetHeight}px`);
    new ResizeObserver(measureFormation).observe(this.elFormationBar);
    this.elBtnBeginBattle = document.getElementById('btn-begin-battle');
    this.elBossBars = document.getElementById('boss-bars');
    this.elPhaseBanner = document.getElementById('phase-banner');
    this.elCutIn = document.getElementById('cutin-stage');
    this.elTurnStrip = document.getElementById('turn-strip');
    this.elTerrainBadge = document.getElementById('terrain-badge');
    this.elUnitCard = document.getElementById('unit-card');
    this.elCommandDock = document.getElementById('command-dock');
    this.elValorBar = document.getElementById('valor-bar');
    this.elSkillInfo = document.getElementById('skill-info-bar');
    this.elPouchDrawer = document.getElementById('pouch-drawer');
    this.elActionRow = document.getElementById('action-buttons');
    this.elForecast = document.getElementById('forecast-tip');

    this.elBtnDanger = document.getElementById('btn-danger');
    this.elBtnSpeed = document.getElementById('btn-speed');
    this.elHudSpeed = document.getElementById('hud-speed');

    this.elDialogue = document.getElementById('story-dialogue');
    this.elDlgPortrait = document.getElementById('dlg-portrait');
    this.elDlgSpeaker = document.getElementById('dlg-speaker');
    this.elDlgTitle = document.getElementById('dlg-title');
    this.elDlgCounter = document.getElementById('dlg-counter');
    this.elDlgText = document.getElementById('dlg-text');
    this.elDlgNext = document.getElementById('btn-dlg-next');
    this.elDlgSkip = document.getElementById('btn-dlg-skip');

    this.elRecruitModal = document.getElementById('recruit-modal');
    this.elRecruitList = document.getElementById('recruit-list');
    this.elRecruitContinue = document.getElementById('btn-recruit-continue');

    this.elResultModal = document.getElementById('result-modal');
    this.elResultBox = document.getElementById('result-box');

    this.elToast = document.getElementById('toast');
    this.elNowPlaying = document.getElementById('now-playing-pill');
    this.voiceBarkTimer = null;
    this.nowPlayingTimer = null;
    music.onTrackChange((track) => this.showNowPlaying(track));
  }

  /** Shows a subtle bottom-left translucent pill whenever the orchestral theme changes, or hides on silence. */
  showNowPlaying(track) {
    if (!this.elNowPlaying) return;
    clearTimeout(this.nowPlayingTimer);
    if (!track?.title) {
      this.elNowPlaying.classList.remove('show');
      return;
    }
    this.elNowPlaying.innerHTML = `<span class="np-note">♪</span> <span class="np-title">${esc(track.title)}</span>${
      track.subtitle ? ` <span class="np-sub">· ${esc(track.subtitle)}</span>` : ''
    }`;
    this.elNowPlaying.classList.add('show');
    this.nowPlayingTimer = setTimeout(() => this.elNowPlaying?.classList.remove('show'), 2800);
  }

  /** Shows a subtle character expression portrait + spoken voice bark pill (exploration, victory, Triad, etc.). */
  showVoiceBark(reaction, { mood = 'neutral', durationMs = 3400 } = {}) {
    if (!reaction || !this.elVoiceBark) return;
    const url = this.getPortraitUrl(reaction.spriteKey, mood);
    this.elVoiceBark.innerHTML = `
      ${url ? `<img class="vb-avatar" src="${url}" alt="${esc(reaction.speaker)}" />` : ''}
      <div class="vb-body">
        <span class="vb-speaker">${esc(reaction.speaker)}</span>
        <span class="vb-line">“${esc(reaction.text)}”</span>
      </div>`;
    this.elVoiceBark.classList.add('show');
    voice.speakReaction(reaction, { mood, duckMusic: false });
    clearTimeout(this.voiceBarkTimer);
    this.voiceBarkTimer = setTimeout(() => this.elVoiceBark?.classList.remove('show'), durationMs);
  }

  /** Moods without a painting of their own show the usual face. */
  getPortraitUrl(spriteKey, mood = 'neutral') {
    this.game.spriteBank?.ensureKey?.(spriteKey);
    return this.game.spriteBank?.[spriteKey]?.getPortraitUrl(mood) || '';
  }

  // =========================================================================
  // TOASTS, DIALOGS & MODAL PANELS
  // =========================================================================
  /** Shows a short message. Messages stack, and a longer one stays longer. */
  showToast(message) {
    for (const note of [...this.elToast.children]) {
      if (note.textContent === message) note.remove();
    }
    const note = document.createElement('div');
    note.className = 'toast-note';
    note.textContent = message;
    this.elToast.append(note);
    if (this.elToast.children.length > MAX_TOASTS) this.elToast.firstElementChild.remove();
    setTimeout(() => {
      note.classList.add('leaving');
      setTimeout(() => note.remove(), 200);
    }, Math.min(7000, 1700 + message.length * 45));
  }

  /**
   * Opens a modal <dialog> and resolves with the value of the button that closed it, or '' after Escape or a press
   * outside. The browser keeps focus inside and gives it back afterwards.
   */
  openDialog(className, html) {
    const dialog = document.createElement('dialog');
    dialog.className = `game-dialog ${className}`;
    dialog.innerHTML = `<form method="dialog">${html}</form>`;
    dialog.setAttribute('aria-label', dialog.querySelector('h2').textContent);
    dialog.addEventListener('pointerdown', (e) => {
      if (e.target === dialog) dialog.close();
    });
    document.body.append(dialog);
    sfx.open();
    this.openDialogCount += 1;
    const pausedWalk =
      this.openDialogCount === 1 &&
      this.game.screen === 'camp' &&
      this.worldUI?.mode === 'city' &&
      Boolean(this.worldUI.walkEngine);
    if (pausedWalk) this.worldUI.walkEngine.pause({ render: false });
    dialog.showModal();
    return new Promise((resolve) => {
      dialog.addEventListener('close', () => {
        this.openDialogCount = Math.max(0, this.openDialogCount - 1);
        if (
          pausedWalk &&
          this.openDialogCount === 0 &&
          this.game.screen === 'camp' &&
          this.worldUI?.mode === 'city' &&
          !this.worldUI.modal &&
          !this.cutscene?.isFullscreenActive
        ) {
          this.worldUI.walkEngine?.resume();
        }
        setTimeout(() => dialog.remove(), 200); // after the closing transition
        resolve(dialog.returnValue);
      });
    });
  }

  /** Asks a yes/no question in the game's own dialog. Resolves to true only when the player confirms. */
  async confirm({ title, text, confirmLabel = 'Yes', cancelLabel = 'Cancel' }) {
    const answer = await this.openDialog(
      'confirm-dialog',
      `<h2>${esc(title)}</h2>
      <p>${esc(text)}</p>
      <div class="dialog-actions">
        <button class="btn-ghost" value="cancel">${esc(cancelLabel)}</button>
        <button class="btn-primary" value="confirm">${esc(confirmLabel)}</button>
      </div>`
    );
    if (answer === 'confirm') sfx.select();
    else sfx.close();
    return answer === 'confirm';
  }

  /** Shows a modal panel of the page. The screens behind it become inert, so focus cannot leave it. */
  openPanel(panel) {
    panel.classList.add('show');
    this.setScreensInert(true);
    panel.querySelector('.btn-primary').focus();
  }

  closePanel(panel) {
    panel.classList.remove('show');
    this.setScreensInert(false);
  }

  setScreensInert(inert) {
    for (const screen of [this.elTitle, this.elCamp, this.elHud]) screen.inert = inert;
  }

  // =========================================================================
  // AUDIO BUTTONS & SETTINGS
  // =========================================================================
  /** Every [data-audio-toggle="music" | "mute"] button, on any screen, shows and switches the shared settings. */
  bindAudioButtons() {
    const buttons = [...document.querySelectorAll('[data-audio-toggle]')];
    const sync = () => {
      const sound = !settings.get('muted');
      const isOn = { mute: sound, music: sound && settings.get('music') };
      for (const btn of buttons) {
        const kind = btn.dataset.audioToggle;
        btn.setAttribute('aria-pressed', isOn[kind]);
        btn.title = `${kind === 'music' ? 'Music' : 'Sound'} is ${isOn[kind] ? 'on' : 'off'}`;
      }
    };
    for (const btn of buttons) {
      btn.addEventListener('click', () => {
        if (btn.dataset.audioToggle === 'mute') {
          settings.toggle('muted');
        } else if (settings.get('muted')) {
          // Asking for music while everything is silent means: let me hear it.
          settings.set('music', true);
          settings.set('muted', false);
        } else {
          settings.toggle('music');
        }
        sfx.select();
      });
    }
    settings.onChange(sync);
    sync();
  }

  async openSettings() {
    const switchRow = (key, label, checked) => `
      <label class="set-row">
        <span>${label}</span>
        <input type="checkbox" role="switch" data-setting="${key}" ${checked ? 'checked' : ''} />
      </label>`;
    const volumeRow = (key, label) => {
      const percent = Math.round(settings.get(key) * 100);
      return `
        <label class="set-row">
          <span>${label}</span>
          <input type="range" min="0" max="100" step="5" value="${percent}" data-setting="${key}" />
          <output>${percent}%</output>
        </label>`;
    };
    const speedPills = BATTLE_SPEEDS.map(
      (speed) => `
        <label class="set-pill">
          <input type="radio" name="battle-speed" value="${speed}" data-setting="battleSpeed"
            ${settings.get('battleSpeed') === speed ? 'checked' : ''} />
          <span>${speed}×</span>
        </label>`
    ).join('');
    const camp = this.game.campaign;
    const currentDiff = camp.getDifficulty().id;
    // On the title no adventure is open yet: an adventure that waits in a slot keeps the difficulty it has.
    const isForNewAdventure = this.game.screen === 'title' && !camp.persist;
    const describeDifficulty = () => `${isForNewAdventure ? 'For the next new adventure. ' : ''}${camp.getDifficulty().blurb}`;
    const diffPills = Object.values(DIFFICULTY_MODES)
      .map(
        (d) => `
        <label class="set-pill" title="${esc(d.blurb)}">
          <input type="radio" name="campaign-difficulty" value="${d.id}" data-difficulty="1"
            ${currentDiff === d.id ? 'checked' : ''} />
          <span>${esc(d.name)}</span>
        </label>`
      )
      .join('');
    const currentFile = music.getNowPlaying()?.file;
    const jukeboxRows = JUKEBOX_TRACKS.map(
      (t) => `
        <button type="button" class="jukebox-item ${currentFile === t.file ? 'playing' : ''}" data-jukebox-track="${t.id}">
          <span class="jb-icon">${currentFile === t.file ? '♪' : '▶'}</span>
          <span class="jb-meta">
            <strong>${esc(t.title)}</strong>
            <small>${esc(t.subtitle)}</small>
          </span>
        </button>`
    ).join('');
    const keyList = ([place, keys]) => `
      <section>
        <h3>${place}</h3>
        <dl>${keys.map(([key, what]) => `<dt><kbd>${key}</kbd></dt><dd>${what}</dd>`).join('')}</dl>
      </section>`;

    const closed = this.openDialog(
      'settings-dialog',
      `<h2>Settings &amp; Soundtrack</h2>
      <div class="set-columns">
        <section>
          <h3>Sound</h3>
          ${switchRow('muted', 'Sound', !settings.get('muted'))}
          ${switchRow('music', 'Music', settings.get('music'))}
          ${volumeRow('musicVolume', 'Music volume')}
          ${volumeRow('sfxVolume', 'Effects volume')}
        </section>
        <section>
          <h3>Battle &amp; Difficulty</h3>
          <div class="set-row" role="radiogroup" aria-label="Difficulty">
            <span>Difficulty</span>
            <span class="set-pills">${diffPills}</span>
          </div>
          <p class="set-diff-blurb" id="set-diff-blurb">${esc(describeDifficulty())}</p>
          <div class="set-row" role="radiogroup" aria-label="Battle speed">
            <span>Battle speed</span>
            <span class="set-pills">${speedPills}</span>
          </div>
          ${switchRow('screenShake', 'Screen shake', settings.get('screenShake'))}
        </section>
      </div>
      <section class="jukebox-section">
        <h3>♪ Orchestral Soundtrack Jukebox (${JUKEBOX_TRACKS.length} Original Themes)</h3>
        <div class="jukebox-grid">${jukeboxRows}</div>
      </section>
      <div class="set-columns set-keys">${KEY_HELP.map(keyList).join('')}</div>
      <div class="dialog-actions">
        <button class="btn-primary" value="done">Done</button>
      </div>`
    );
    const dialog = document.querySelector('.settings-dialog[open]');
    dialog.addEventListener('input', ({ target }) => {
      if (target.dataset.difficulty) {
        camp.setDifficulty(target.value);
        const blurb = dialog.querySelector('#set-diff-blurb');
        if (blurb) blurb.textContent = describeDifficulty();
        return;
      }
      const key = target.dataset.setting;
      if (!key) return;
      if (target.type === 'range') {
        settings.set(key, Number(target.value) / 100);
        target.nextElementSibling.textContent = `${target.value}%`;
      } else if (target.type === 'radio') {
        settings.set(key, Number(target.value));
      } else {
        // The switch reads "Sound", the setting is `muted`.
        settings.set(key, key === 'muted' ? !target.checked : target.checked);
      }
    });
    dialog.addEventListener('click', (e) => {
      const jb = e.target.closest('[data-jukebox-track]');
      if (!jb) return;
      sfx.select();
      if (!settings.get('music')) settings.set('music', true);
      if (settings.get('muted')) settings.set('muted', false);
      const musicSwitch = dialog.querySelector('input[data-setting="music"]');
      if (musicSwitch) musicSwitch.checked = true;
      const muteSwitch = dialog.querySelector('input[data-setting="muted"]');
      if (muteSwitch) muteSwitch.checked = true;
      music.play(jb.dataset.jukeboxTrack, { fromJukebox: true });
      dialog.querySelectorAll('.jukebox-item').forEach((el) => {
        const active = el === jb;
        el.classList.toggle('playing', active);
        el.querySelector('.jb-icon').textContent = active ? '♪' : '▶';
      });
    });
    dialog.addEventListener('change', () => sfx.select()); // also lets the player hear the chosen volume
    await closed;
    sfx.close();
  }

  bindStaticEvents() {
    this.bindAudioButtons();
    bindFullscreen(() => this.showToast('Fullscreen was blocked by the browser.'));
    document.querySelectorAll('[data-open-settings]').forEach((btn) => {
      btn.addEventListener('click', () => this.openSettings());
    });

    document.querySelectorAll('[data-count]').forEach((el) => {
      el.textContent = CONTENT_COUNTS[el.dataset.count];
    });
    // A key held down presses a button once. The browser would press it again and again, and spend all the gold in a shop.
    document.addEventListener('keydown', (e) => {
      if (e.repeat && e.key === 'Enter' && e.target.closest?.('button, summary')) e.preventDefault();
    }, true);
    window.addEventListener('storage', (e) => this.followOtherWindow(e));

    this.elBtnNew.addEventListener('click', async () => {
      if (this.game.screen !== 'title') return; // it keeps the focus while the title fades
      sfx.select();
      const slot = await this.findSlotForNewGame();
      if (slot) this.game.startNewCampaign(slot);
    });
    this.elBtnContinue.addEventListener('click', () => {
      sfx.select();
      this.game.continueCampaign();
    });
    this.elBtnChooseSave.addEventListener('click', () => this.openAnotherSave());

    // Tabs of the open world
    document.querySelectorAll('[data-camp-tab]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        sfx.select();
        if (!(await this.triad.confirmLeave())) return;
        this.triad.leaveMatch();
        this.worldUI.destroyWalkEngine();
        const { campTab } = btn.dataset;
        const isNewTab = this.worldUI.mode !== campTab;
        this.worldUI.modal = null;
        this.worldUI.mode = campTab;
        this.worldUI.render();
        // The page redraws often; only a change of tab may move.
        if (isNewTab && !prefersReducedMotion()) {
          this.elCampBody.animate(
            { opacity: [0, 1], translate: ['0 8px', '0 0'] },
            { duration: 170, easing: 'ease-out' }
          );
        }
      });
    });

    document.getElementById('btn-camp-title').addEventListener('click', async () => {
      sfx.select();
      if (!(await this.triad.confirmLeave())) return;
      this.triad.leaveMatch();
      this.worldUI.destroyWalkEngine();
      this.showTitle();
    });

    // Global open-world topbar journal/chronicle/save shortcuts (work from every camp tab!)
    const openWorldLog = async (kind, data = {}) => {
      sfx.select();
      if (this.worldUI.mode === 'triad_match' && !(await this.triad.confirmLeave())) return;
      if (this.worldUI.mode !== 'city' && this.worldUI.mode !== 'map') {
        this.triad.leaveMatch();
        this.worldUI.mode = 'city';
        this.worldUI.render();
      }
      this.worldUI.openModal(kind, data);
    };
    document.getElementById('btn-open-quests')?.addEventListener('click', () => openWorldLog('quests', { tab: 'quests' }));
    document.getElementById('btn-open-feats')?.addEventListener('click', () => openWorldLog('quests', { tab: 'feats' }));
    document.getElementById('btn-open-chronicle')?.addEventListener('click', () => openWorldLog('chronicle'));
    document.getElementById('btn-open-saves')?.addEventListener('click', () => openWorldLog('saves'));

    // Battle controls
    document.getElementById('btn-camp').addEventListener('click', async () => {
      sfx.select();
      if (!(await this.confirmAbandon('Leave this battle?', 'Leave'))) return;
      if (this.game.isVoyage) this.game.openVoyage();
      else this.game.openCamp();
    });
    document.getElementById('btn-reset').addEventListener('click', async () => {
      sfx.select();
      if (await this.confirmAbandon('Start this battle over?', 'Start Over')) this.game.restartEncounter();
    });
    document.getElementById('btn-rot-l').addEventListener('click', () => this.game.rotateCamera(-1));
    document.getElementById('btn-rot-r').addEventListener('click', () => this.game.rotateCamera(1));
    this.elBtnDanger.addEventListener('click', () => this.game.toggleDangerZone());
    this.elBtnSpeed.addEventListener('click', () => this.game.toggleBattleSpeed());
    this.elBtnBeginBattle?.addEventListener('click', () => this.game.confirmFormation());
    settings.onChange((key) => {
      if (key === 'battleSpeed') this.updateBattleHUD();
    });

    this.elHud.addEventListener('click', (e) => {
      const inspectId = e.target.closest('[data-inspect-id]')?.dataset.inspectId;
      if (inspectId) this.inspectUnit(inspectId);
    });
    this.elActionRow.addEventListener('click', (e) => {
      const command = e.target.closest('button:not(:disabled)')?.dataset;
      if (command?.cmdUndo) this.game.undoMove();
      else if (command?.cmdWait) {
        this.pouchOpen = false;
        this.game.endActiveUnitTurn();
      } else if (command?.cmdPouch) {
        sfx.select();
        if (this.game.commandMode === 'item') {
          this.pouchOpen = false;
          this.game.setCommandMode(this.game.activeUnit?.moved ? 'skill' : 'move');
        } else {
          this.pouchOpen = !this.pouchOpen;
          this.renderCommandDock();
        }
      } else if (command) {
        sfx.select();
        this.pouchOpen = false;
        if (command.cmdMove) this.game.setCommandMode('move');
        else this.game.setCommandMode('skill', command.cmdSkill);
      }
    });
    this.elPouchDrawer?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-use-consumable]:not(:disabled)');
      if (!btn) return;
      sfx.select();
      this.pouchOpen = true;
      this.game.setCommandMode('item', btn.dataset.useConsumable);
    });
    this.elValorBar?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-valor-order]:not(:disabled)');
      if (!btn) return;
      this.pouchOpen = false;
      this.game.triggerValorOrder(btn.dataset.valorOrder);
    });

    // In a battle Space means Wait, so a clicked button must not keep the focus (captured: before it opens a dialog)…
    this.elHud.addEventListener('click', (e) => {
      if (e.detail > 0) document.activeElement.blur();
    }, true);
    // …while on a button that was reached with Tab, Space presses that button.
    this.elHud.addEventListener('keydown', (e) => {
      if (e.key === ' ') e.stopPropagation();
    });
    this.elResultModal.addEventListener('keydown', (e) => e.stopPropagation());

    // Dialogue controls
    this.elDlgNext.addEventListener('click', (e) => {
      if (e.detail > 0) this.elDlgNext.blur();
      this.advanceDialogue();
    });
    this.elDlgSkip.addEventListener('click', (e) => {
      if (e.detail > 0) this.elDlgSkip.blur();
      this.skipDialogue();
    });
    this.elDialogue.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      this.advanceDialogue();
    });
    // Space and Enter press the focused button; anywhere else the game takes them as "next".
    this.elDialogue.addEventListener('keydown', (e) => {
      if (e.target.closest('button')) e.stopPropagation();
    });

    this.elRecruitContinue.addEventListener('click', () => {
      sfx.select();
      this.closePanel(this.elRecruitModal);
      this.elHud.classList.remove('cutscene-mode');
      const cb = this.recruitCallback;
      this.recruitCallback = null;
      cb?.();
    });
  }

  /**
   * Restart and World throw a running battle away, so they ask first. Once the battle is decided, perhaps while
   * the question was open, they lead to the result window, which has its own ways out.
   */
  async confirmAbandon(title, confirmLabel) {
    const { game } = this;
    const isSure =
      game.battleEnded ||
      game.playerTurns === 0 ||
      (await this.confirm({
        title,
        text: game.isVoyage
          ? 'The battle will be told again from the beginning, and the tale remembers that it was interrupted.'
          : 'Your heroes keep the experience they have earned, but the battle will start from the beginning, and whatever they found in it goes back.',
        confirmLabel,
        cancelLabel: 'Fight On',
      }));
    if (!isSure || !game.battleEnded) return isSure;
    if (game.dialogueActive) this.skipDialogue(true);
    return false;
  }

  // =========================================================================
  // START-UP (the screen itself lives in index.html, because it has to work without any module)
  // =========================================================================
  /** `ratio` runs from 0 to 1 while the sprites are prepared; 1 opens the title menu. */
  setBootProgress(ratio) {
    window.bootScreen.progress(ratio);
  }

  showBootError(error) {
    window.bootScreen.fail(error);
  }

  // =========================================================================
  // SCREEN TRANSITIONS
  // =========================================================================
  /** Closes whatever lies over the screens. A conversation that was running ends here without its follow-up. */
  hideAllModals() {
    this.cutscene.cancel();
    this.stopTyping();
    this.dialogueCallback = null;
    this.recruitCallback = null;
    this.game.dialogueActive = false;
    this.worldUI?.stories.breakOff();
    this.elDialogue.classList.remove('show', 'rival');
    this.elHud.classList.remove('cutscene-mode');
    this.closePanel(this.elRecruitModal);
    this.closePanel(this.elResultModal);
    this.tooltips?.hide();
    this.hideForecast();
    this.hidePhaseBanner();
    this.hideCutIn(true);
  }

  showTitle() {
    this.worldUI.destroyWalkEngine();
    this.hideAllModals();
    this.game.screen = 'title';
    this.game.dialogueActive = false;
    this.elCamp.classList.remove('show');
    this.elHud.classList.remove('show');
    this.elTitle.classList.add('show');
    music.play('title');
    this.renderTitleMenu();
  }

  renderTitleMenu() {
    const saves = this.getLoadableSaves();
    const latest = saves.find((save) => save.slot === this.game.campaign.getMostRecentSlot());
    // Whoever has an adventure to go on with finds that button first.
    const [first, second] = latest ? [this.elBtnContinue, this.elBtnNew] : [this.elBtnNew, this.elBtnContinue];
    first.className = 'btn-primary';
    second.className = 'btn-secondary';
    first.after(second);
    this.elBtnContinue.disabled = !latest;
    this.elContinueMeta.textContent = latest
      ? `Slot ${latest.slot} · ${describeSave(latest)}`
      : 'No saved adventure yet';
    this.elBtnChooseSave.hidden = saves.length < 2;
  }

  getLoadableSaves() {
    return this.game.campaign.getSaveSlotsSummary().filter(({ exists, loadable = true }) => exists && loadable);
  }

  /** The first free slot. When all are taken, the player decides which adventure makes room, and says so twice. */
  async findSlotForNewGame() {
    const slots = this.game.campaign.getSaveSlotsSummary();
    const free = slots.find((save) => !save.exists);
    if (free) return free.slot;
    const slot = await this.pickSlot({
      title: 'Every save slot is taken',
      text: 'Which adventure should make room for a new one?',
      saves: slots,
    });
    if (!slot) return null;
    const isSure = await this.confirm({
      title: `Write over Slot ${slot}?`,
      text: `${describeSave(slots.find((save) => save.slot === slot))}. This adventure will be gone for good.`,
      confirmLabel: 'Write Over',
      cancelLabel: 'Keep It',
    });
    return isSure ? slot : null;
  }

  async openAnotherSave() {
    const slot = await this.pickSlot({
      title: 'Which adventure calls?',
      text: 'The sky-islands remember every one of them.',
      saves: this.getLoadableSaves(),
    });
    if (!slot) return;
    if (this.game.campaign.load(slot)) this.game.openCamp();
    else this.showToast(`Slot ${slot} could not be opened.`);
  }

  /** Two windows would write over each other in the same slot: the one that was used last keeps it, and this one takes over from there. */
  async followOtherWindow(change) {
    const { game } = this;
    const { campaign } = game;
    if (!campaign.isWrittenElsewhere(change)) return;
    if (game.screen === 'title') {
      campaign.awaitAdventure();
      this.renderTitleMenu();
      return;
    }
    campaign.persist = false;
    await this.openDialog(
      'confirm-dialog',
      `<h2>This adventure goes on elsewhere</h2>
      <p>It was played and saved in another window. Go on here from where it stands now.</p>
      <div class="dialog-actions"><button class="btn-primary" value="confirm">Go On Here</button></div>`
    );
    this.triad.leaveMatch();
    game.leaveBattle();
    this.worldUI.destroyWalkEngine();
    if (campaign.load(campaign.activeSlot)) game.openCamp();
    else this.showTitle();
  }

  /** Resolves to the number of the chosen save slot, or to null. */
  async pickSlot({ title, text, saves }) {
    const slotButton = (save) => `
      <button class="slot-card" value="${save.slot}">
        <strong>Slot ${save.slot}</strong>
        <span>${esc(describeSave(save))}</span>
        ${save.savedAt ? `<small>Saved ${new Date(save.savedAt).toLocaleString()}</small>` : ''}
      </button>`;
    const answer = await this.openDialog(
      'slot-dialog',
      `<h2>${esc(title)}</h2>
      <p>${esc(text)}</p>
      <div class="slot-list">${saves.map(slotButton).join('')}</div>
      <div class="dialog-actions"><button class="btn-ghost" value="">Back</button></div>`
    );
    if (answer) sfx.select();
    else sfx.close();
    return Number(answer) || null;
  }

  showCamp(initialMode = 'city') {
    this.worldUI.openWorld(initialMode);
  }

  /** Opens the HUD for the battle in game.encounter; `def` is its chapter or contract. */
  showBattleHUD(def) {
    this.worldUI.destroyWalkEngine();
    this.hideAllModals();
    this.elTitle.classList.remove('show');
    this.elCamp.classList.remove('show');
    this.elHud.classList.add('show');
    document.activeElement.blur(); // or Enter would press Restart again after the opening lines

    const { encounter, ledger } = this.game;
    this.previousBestTurns = encounter.kind === 'contract' ? ledger.getContractRecord(def.id).bestTurns : null;
    this.levelsAtStart = Object.fromEntries(Object.entries(ledger.heroes).map(([id, hero]) => [id, hero.level]));
    this.renderBattleHeader(def);
    this.renderTaleRow(def.tale);
    setHtml(this.elTerrainBadge, '<span class="tb-loc">Point at a tile to inspect terrain</span>');
    this.forecastPointer = [];
    this.updateBattleHUD();
  }

  // =========================================================================
  // PARTY & GEAR
  // =========================================================================
  renderCampParty() {
    const camp = this.game.campaign;
    if (!camp.unlockedHeroes.includes(this.selectedHeroId)) [this.selectedHeroId] = camp.unlockedHeroes;
    const heroId = this.selectedHeroId;
    this.upgradeAdviceCache = new Map();
    this.lastPreviewRow = undefined;
    this.cachedSelectedStats = camp.getHeroComputedStats(heroId).total;
    const gear = this.listGearFor(heroId);

    // Wearing something redraws the page; scroll positions and the focused control survive it.
    const view = `${heroId} ${this.dossierTab} ${this.gearSlot} ${this.gearSort}`;
    const isSameView = view === this.partyView;
    const scrollers = ['.inv-list', '.party-dossier-col'];
    const offsets = scrollers.map((sel) => (isSameView && this.elCampBody.querySelector(sel)?.scrollTop) || 0);
    const focused = this.elCampBody.contains(document.activeElement) && describeControl(document.activeElement);
    this.partyView = view;

    this.elCampBody.innerHTML = `
      <div class="party-layout">
        <aside class="party-roster-col">
          <div class="panel-heading">Company Roster</div>
          <div class="roster-list">${HERO_ORDER.map((id) => this.formatRosterCard(id)).join('')}</div>
        </aside>
        <section class="party-dossier-col">${this.formatDossier(heroId)}</section>
        <aside class="party-equip-col">${this.formatEquipment(heroId, gear)}</aside>
      </div>`;

    scrollers.forEach((sel, i) => {
      const el = this.elCampBody.querySelector(sel);
      if (el) el.scrollTop = offsets[i];
    });
    if (focused) this.elCampBody.querySelector(focused)?.focus({ preventScroll: true });

    const layout = this.elCampBody.querySelector('.party-layout');
    const preview = (e) => this.previewGear(gear.rows[e.target.closest('.inv-item')?.dataset.row]);
    layout.addEventListener('click', (e) => this.handlePartyClick(e, gear.rows));
    layout.addEventListener('pointerover', preview);
    layout.addEventListener('focusin', preview);
    layout.addEventListener('pointerleave', preview);
    layout.querySelector('[data-gear-sort]').addEventListener('change', (e) => {
      this.gearSort = e.target.value;
      this.renderCampParty();
    });
    this.upgradeAdviceCache = null;
  }

  handlePartyClick(e, rows) {
    const camp = this.game.campaign;
    const heroId = this.selectedHeroId;
    const hero = HERO_DEFS[heroId];
    const control = e.target.closest('button, .equip-slot');
    if (!control) return;
    const d = control.dataset;
    if (d.selectHero) {
      sfx.select();
      this.selectedHeroId = d.selectHero;
      this.renderCampParty();
    } else if (d.dossierTab) {
      sfx.select();
      this.dossierTab = d.dossierTab;
      this.renderCampParty();
    } else if (d.setCaptain) {
      if (camp.setSquadCaptain(d.setCaptain)) {
        sfx.levelUp();
        const aura = CAPTAIN_AURAS[d.setCaptain];
        this.showToast(`★ ${hero.name} appointed Squad Captain (${aura?.name || 'Company Leader'})!`);
        this.renderCampParty();
      }
    } else if (d.promoBranch !== undefined) {
      if (camp.setHeroPromotionBranch(heroId, Number(d.promoBranch))) {
        sfx.levelUp();
        const p = getHeroPromotion(heroId, Number(d.promoBranch));
        this.showToast(`👑 ${hero.name} promoted path switched to ${p?.className}!`);
        this.worldUI.render();
      }
    } else if (d.unlockSkill) {
      const res = camp.unlockHeroSkill(heroId, d.unlockSkill);
      if (res.ok) {
        sfx.levelUp();
        this.showToast(`✦ ${hero.name} learned ${SKILLS[d.unlockSkill].name}!`);
        this.worldUI.render();
      } else {
        sfx.error();
        this.showToast(res.reason);
      }
    } else if (d.rankSkill) {
      const res = camp.upgradeHeroSkillRank(heroId, d.rankSkill);
      if (res.ok) {
        sfx.levelUp();
        this.showToast(`★ ${SKILLS[d.rankSkill].name} upgraded to Rank ${['I', 'II', 'III'][res.rank - 1]}!`);
        this.worldUI.render();
      } else {
        sfx.error();
        this.showToast(res.reason);
      }
    } else if (d.toggleSkill) {
      if (camp.toggleEquipHeroSkill(heroId, d.toggleSkill)) {
        sfx.equip();
        this.renderCampParty();
      } else {
        sfx.error();
        this.showToast('Keep at least 1 Combat Art equipped.');
      }
    } else if (d.unlockReaction) {
      const res = camp.unlockHeroReaction(heroId, d.unlockReaction);
      if (res.ok) {
        sfx.equip();
        this.showToast(`⚡ Equipped Reaction: ${REACTION_SKILLS[d.unlockReaction].name}`);
        this.worldUI.render();
      } else {
        sfx.error();
        this.showToast(res.reason);
      }
    } else if (d.unequipReaction) {
      camp.equipHeroReaction(heroId, null);
      sfx.undo();
      this.renderCampParty();
    } else if (d.unlockSupport) {
      const res = camp.unlockHeroSupport(heroId, d.unlockSupport);
      if (res.ok) {
        sfx.equip();
        this.showToast(`✦ Equipped Support: ${SUPPORT_PASSIVES[d.unlockSupport].name}`);
        this.worldUI.render();
      } else {
        sfx.error();
        this.showToast(res.reason);
      }
    } else if (d.unequipSupport) {
      camp.equipHeroSupport(heroId, null);
      sfx.undo();
      this.renderCampParty();
    } else if (d.inheritSkill !== undefined) {
      const sid = d.inheritSkill || null;
      if (camp.setHeroInheritedSkill(heroId, sid)) {
        sfx.equip();
        this.showToast(sid ? `♥ ${hero.name} inherited ${SKILLS[sid].name}!` : 'Cleared Bond Inherited Skill.');
        this.worldUI.render();
      }
    } else if (d.junctionCard !== undefined) {
      const cid = d.junctionCard || null;
      if (camp.setHeroJunctionCard(heroId, cid)) {
        sfx.equip();
        this.showToast(cid ? `🔮 Junctioned ${TRIAD_CARDS[cid].name} to ${hero.name}!` : `Removed Card Junction from ${hero.name}.`);
        this.worldUI.render();
      }
    } else if (d.equipRune !== undefined && d.runeSlot) {
      const rid = d.equipRune || null;
      if (camp.equipRune(heroId, d.runeSlot, rid)) {
        sfx.equip();
        this.showToast(
          rid ? `◈ Socketed ${AETHER_RUNES[rid].name} into ${d.runeSlot}!` : `Unsocketed ${d.runeSlot} rune.`
        );
        this.worldUI.render();
      } else {
        sfx.error();
        this.showToast('No spare copy of that rune available. Craft one below!');
      }
    } else if (d.craftRune) {
      const res = camp.craftRune(d.craftRune, { enforceUnlock: true });
      if (res.ok) {
        sfx.anvil();
        this.showToast(`◈ Forged ${AETHER_RUNES[d.craftRune].name}!`);
        this.worldUI.render();
      } else {
        sfx.error();
        this.showToast(res.reason);
      }
    } else if (d.bondPair && d.bondRank) {
      this.playBondScene(d.bondPair, d.bondRank);
    } else if (d.slotFilter) {
      sfx.select();
      this.gearSlot = this.gearSlot === d.slotFilter ? 'all' : d.slotFilter;
      this.renderCampParty();
    } else if (control.id === 'btn-party-rest') {
      this.worldUI.restAtCurrentCity();
    } else if (control.id === 'btn-auto-equip') {
      const names = camp.autoEquipBest(heroId);
      if (names.length === 0) {
        sfx.select();
        this.showToast(`${hero.name} is already wearing the strongest gear in your pack!`);
        return;
      }
      sfx.equip();
      this.showToast(`✦ Auto-equipped on ${hero.name}: ${names.join(', ')}`);
      this.worldUI.render();
    } else if (control.id === 'btn-sell-junk') {
      const res = camp.sellAllSpareCommon();
      if (!res.ok) {
        sfx.error();
        this.showToast(res.reason);
        return;
      }
      sfx.coin();
      this.showToast(`🪙 Sold ${res.count} spare Common ${res.count === 1 ? 'item' : 'items'} for +${res.totalGold} G!`);
      this.worldUI.render();
    } else if (d.sellPackIdx !== undefined) {
      this.sellPackGear(rows[Number(d.sellPackIdx)]);
    } else if (d.unequip && camp.unequipSlot(heroId, d.unequip)) {
      sfx.undo();
      this.worldUI.render();
    } else if (d.equipIdx) {
      this.wearGear(rows[d.equipIdx]);
    }
  }

  async sellPackGear(row) {
    if (!row || row.wearerId || row.index < 0 || row.item.isRelic) return;
    const camp = this.game.campaign;
    const { item, index } = row;
    const level = camp.getItemUpgradeLevel(item.id);
    const sellGold = camp.getSellPrice(item.id);
    if (item.rarity !== 'common' || level > 0) {
      const ok = await this.confirm({
        title: `Sell ${item.name}${level > 0 ? ` +${level}` : ''}?`,
        text: `Sell this ${item.rarity} piece for +${sellGold} G?`,
        confirmLabel: `🪙 Sell (+${sellGold} G)`,
        cancelLabel: 'Keep It',
      });
      if (!ok) return;
    }
    const res = camp.sellInventoryItem(index);
    if (!res.ok) {
      sfx.error();
      this.showToast(res.reason);
      return;
    }
    sfx.coin();
    this.showToast(`🪙 Sold ${res.item.name} for +${res.goldGain} G!`);
    this.worldUI.render();
  }

  wearGear({ item, index, wearerId }) {
    const camp = this.game.campaign;
    const hero = HERO_DEFS[this.selectedHeroId];
    if (wearerId) camp.unequipSlot(wearerId, item.slot);
    if (!camp.equipItem(hero.id, wearerId ? camp.inventory.lastIndexOf(item.id) : index)) return;
    sfx.equip();
    this.showToast(
      wearerId
        ? `${HERO_DEFS[wearerId].name} hands ${item.name} to ${hero.name}`
        : `Equipped ${item.name} on ${hero.name}`
    );
    this.worldUI.render();
  }

  /** Plays an unlocked Fire Emblem-style Campfire Theater Bond cinematic with Hearthlight music and awards its permanent stat charm. */
  async playBondScene(pairId, rank, { fromChronicle = false } = {}) {
    const camp = this.game.campaign;
    const res = camp.viewBondScene(pairId, rank);
    if (!res) return;
    sfx.select();
    const [leftHero, rightHero] = res.pair.heroes;
    const rawBeats = res.pair.scenes[rank] || [];
    const beats = rawBeats.map((beat, idx) => {
      const heroDef = HERO_DEFS[beat.spriteKey];
      const isRight = beat.spriteKey === rightHero;
      return {
        speaker: beat.speaker || heroDef?.name || '',
        title: `${heroDef?.title || 'Companion'} · ♥ ${res.pair.title} (Rank ${rank})`,
        spriteKey: beat.spriteKey,
        mood: beat.mood || 'happy',
        side: isRight ? 'right' : 'left',
        cam: idx === 0 ? 'wide' : isRight ? 'focus-right' : 'focus-left',
        sfx: idx === 0 ? beat.sfx || 'campfireCrackle' : beat.sfx,
        line: beat.line,
        endLabel: fromChronicle
          ? 'Return to Chronicle ✦'
          : res.firstView
            ? 'Claim Bond Charm ♥'
            : 'Return to Camp ✦',
      };
    });

    await this.cutscene.playCustomScene(
      {
        cgUrl: './assets/cg_campfire_bonds.jpg',
        chapterCode: `CAMPFIRE BOND · RANK ${rank}`,
        title: `${res.pair.title} — ${HERO_DEFS[leftHero]?.name.split(' ')[0]} & ${HERO_DEFS[rightHero]?.name.split(' ')[0]}`,
        particleTheme: 'embers',
        grade: 'campfire',
        musicTheme: 'bond_camp',
        unvoiced: true,
        beats,
      },
      { exitTrack: this.worldUI.mode === 'map' ? 'map' : `city:${camp.world.currentCityId}` }
    );

    if (res.firstView && res.charm) {
      const gain = Object.entries(res.charm)
        .map(([k, v]) => `+${v}${k === 'crit' ? '%' : ''} ${k.replace(/^max/, '').toUpperCase()}`)
        .join(', ');
      sfx.levelUp();
      this.showToast(`♥ Bond Rank ${rank} Charm Unlocked (${res.pair.title}): ${gain} to both heroes!`);
    }
    if (fromChronicle && this.game.screen === 'camp') {
      this.worldUI.openModal('chronicle');
    } else if (this.game.screen === 'camp' && this.worldUI.mode === 'party') {
      this.renderCampParty();
    }
  }

  /**
   * Everything the hero could put on, filtered and sorted for the list: the pack with equal items stacked, then
   * what the others wear. A weapon never leaves its owner's hands. `others` counts the pack items for other heroes.
   */
  listGearFor(heroId) {
    const camp = this.game.campaign;
    const { equip } = camp.heroes[heroId];
    const stacks = new Map();
    let others = 0;
    camp.inventory.forEach((itemId, index) => {
      if (!camp.canEquip(heroId, itemId)) others += 1;
      else stacks.set(itemId, { item: ITEMS[itemId], index, count: (stacks.get(itemId)?.count || 0) + 1 });
    });
    const worn = camp.unlockedHeroes
      .filter((id) => id !== heroId)
      .flatMap((wearerId) =>
        ['armor', 'accessory']
          .map((slot) => camp.heroes[wearerId].equip[slot])
          .filter((itemId) => itemId && camp.canEquip(heroId, itemId))
          .map((itemId) => ({ item: ITEMS[itemId], wearerId, count: 1, index: -1 }))
      );

    const score = (itemId) =>
      itemId ? scoreItemForHero(itemId, HERO_DEFS[heroId], camp.getItemUpgradeLevel(itemId)) : 0;
    const stats = (itemId) => (itemId ? getUpgradedItemStats(itemId, camp.getItemUpgradeLevel(itemId)) : {});
    const all = [...stacks.values(), ...worn].map((row) => {
      const current = equip[row.item.slot];
      const [before, after] = [stats(current), stats(row.item.id)];
      const diff = Object.fromEntries(STAT_META.map(([key]) => [key, (after[key] || 0) - (before[key] || 0)]));
      return { ...row, diff, gain: score(row.item.id) - score(current) };
    });
    const inSlot = (slot) => all.filter((row) => slot === 'all' || row.item.slot === slot);
    const rows = inSlot(this.gearSlot).sort(
      (a, b) => !!a.wearerId - !!b.wearerId || GEAR_SORTS[this.gearSort].compare(a, b)
    );
    const counts = Object.fromEntries(['all', ...Object.keys(GEAR_SLOTS)].map((slot) => [slot, inSlot(slot).length]));
    return { rows, others, counts };
  }

  isUpgradeFor(heroId, itemId) {
    let advice = this.upgradeAdviceCache?.get(itemId);
    if (!advice) {
      advice = this.game.campaign.getItemUpgradeAdvice(itemId);
      this.upgradeAdviceCache?.set(itemId, advice);
    }
    return advice.upgradedFor.some((hero) => hero.heroId === heroId);
  }

  /** Shows in the attribute grid what the hero's stats would become with a row of the list. */
  previewGear(row) {
    if (this.dossierTab !== 'overview') return;
    if (row === this.lastPreviewRow) return;
    this.lastPreviewRow = row;
    const total = this.cachedSelectedStats || this.game.campaign.getHeroComputedStats(this.selectedHeroId).total;
    this.elCampBody.querySelectorAll('.stat-box').forEach((box) => {
      const key = box.dataset.stat;
      const change = row?.diff[key] || 0;
      box.classList.toggle('up', change > 0);
      box.classList.toggle('down', change < 0);
      box.querySelector('.stat-next').textContent = change ? `→ ${formatStat(key, total[key] + change)}` : '';
    });
  }

  formatRosterCard(heroId) {
    const camp = this.game.campaign;
    const def = HERO_DEFS[heroId];
    const progress = camp.heroes[heroId];
    if (!camp.unlockedHeroes.includes(heroId)) {
      const city = WORLD_CITIES.find((c) => c.spots.some((spot) => spot.recruitHeroId === heroId));
      const { isSecretHero } = def;
      const where = isSecretHero ? `Hidden Encounter · ${city.name}` : city ? `Meet in ${city.name}` : `Joins in Chapter ${def.unlockChapter}`;
      return `
        <div class="roster-card locked">
          <div class="roster-avatar locked-avatar">?</div>
          <div class="roster-info">
            <div class="roster-name">${isSecretHero ? 'Secret Sky-Pirate' : 'Unrecruited Ally'}</div>
            <div class="roster-sub">${esc(where)}</div>
          </div>
        </div>`;
    }
    const hasUpgrade = camp.inventory.some((itemId) => this.isUpgradeFor(heroId, itemId));
    const vitals = camp.getHeroVitals(heroId);
    const fatigued = vitals.hp < vitals.maxHp || vitals.mp < vitals.maxMp;
    const promoted = isHeroPromoted(progress.level);
    const roleLabel = getHeroRole(heroId, progress.level, progress.promotionBranch || 0);
    const hasPendingBond = camp.getPendingBondScenes().some(({ pair }) => pair.heroes.includes(heroId));
    const isCaptain = camp.getSquadCaptain() === heroId;
    const sp = progress.sp || 0;
    const canSpendSp = camp.getHeroAffordableSkillCount(heroId) > 0;
    return `
      <button class="roster-card ${heroId === this.selectedHeroId ? 'selected' : ''}" data-select-hero="${heroId}">
        <img class="roster-avatar" src="${this.getPortraitUrl(def.spriteKey)}" alt="" />
        <span class="roster-info">
          <span class="roster-name">${isCaptain ? '★ ' : ''}${promoted ? '👑 ' : ''}${esc(def.name)}</span>
          <span class="roster-sub">Lv.${progress.level} · ${esc(roleLabel)}</span>
          ${fatigued ? `<span class="roster-vitals">HP ${vitals.hp}/${vitals.maxHp} · MP ${vitals.mp}/${vitals.maxMp}</span>` : ''}
        </span>
        <span class="roster-side">
          <span class="roster-sp-dot ${canSpendSp ? 'ready' : ''}" title="${sp} Skill Points${canSpendSp ? ' — skills ready to unlock or rank up!' : ''}">✦ ${sp} SP</span>
          ${hasPendingBond ? '<span class="roster-bond-dot" title="Bond conversation ready!">♥ Bond</span>' : ''}
          ${hasUpgrade ? '<span class="roster-upgrade" title="Better gear in the pack">▲ Gear</span>' : ''}
        </span>
      </button>`;
  }

  formatDossier(heroId) {
    const camp = this.game.campaign;
    const def = HERO_DEFS[heroId];
    const progress = camp.heroes[heroId];
    const branch = progress.promotionBranch || 0;
    const { promoted } = camp.getHeroComputedStats(heroId);
    const vitals = camp.getHeroVitals(heroId);
    const rest = camp.needsRest() ? camp.getRestInfo() : null;
    const isCaptain = camp.getSquadCaptain() === heroId;
    const aura = CAPTAIN_AURAS[heroId];
    const sp = progress.sp || 0;
    const affordableSp = camp.getHeroAffordableSkillCount(heroId);
    const hasPendingBond = camp.getPendingBondScenes().some(({ pair }) => pair.heroes.includes(heroId));
    const activeSockets = (progress.junctionCard ? 1 : 0) + (progress.runes?.weapon ? 1 : 0) + (progress.runes?.armor ? 1 : 0);

    const tabs = [
      ['overview', '🛡 Overview'],
      ['skills', `✦ Skills · ${sp} SP${affordableSp > 0 ? ' ▲' : ''}`],
      ['junction', `🔮 Runes & Card${activeSockets ? ` (${activeSockets})` : ''}`],
      ['bonds', `♥ Bonds${hasPendingBond ? ' ✦' : ''}`],
    ];
    const body =
      this.dossierTab === 'skills'
        ? this.formatDossierSkills(heroId)
        : this.dossierTab === 'junction'
          ? this.formatDossierJunction(heroId)
          : this.dossierTab === 'bonds'
            ? this.formatDossierBonds(heroId)
            : this.formatDossierOverview(heroId);

    return `
      <div class="dossier-hero-head">
        <img class="dossier-portrait" src="${this.getPortraitUrl(def.spriteKey)}" alt="${esc(def.name)}" />
        <div class="dossier-head-info">
          <div class="dossier-kicker">${promoted ? '👑 ' : ''}${esc(getHeroTitle(heroId, progress.level, branch))}${
            def.tacticalRole ? ` · <span class="hp-role role-${def.tacticalRole.category}">${esc(def.tacticalRole.tag)}</span>` : ''
          }</div>
          <div class="dossier-name-row">
            <h2 class="dossier-name">${esc(def.name)}</h2>
            <button type="button" class="sp-pill ${affordableSp > 0 ? 'ready' : ''}" data-dossier-tab="skills"
              title="Skill Points — click to open Skills tab${affordableSp > 0 ? ` (${affordableSp} upgrade${affordableSp === 1 ? '' : 's'} ready!)` : ''}">
              ✦ ${sp} SP${affordableSp > 0 ? ` · ${affordableSp} Ready` : ''}
            </button>
            <button class="btn-mini ${isCaptain ? 'captain-active' : ''}" data-set-captain="${heroId}"
              title="${esc(aura ? `Captain Aura — ${aura.name}: ${aura.summary}` : 'Appoint as Squad Captain')}">
              ${isCaptain ? '★ Captain' : '☆ Captain'}
            </button>
          </div>
          <div class="dossier-lvl-row">
            <span class="lvl-pill ${promoted ? 'promoted' : ''}">Lv.${progress.level}${promoted ? ' · Master' : ''}</span>
            <div class="exp-track"><div class="exp-fill" style="width:${getExpShare(progress)}%"></div></div>
            <span class="exp-label">${isMaxLevel(progress) ? 'MAX' : `${progress.exp}/100 EXP`}</span>
          </div>
          ${
            rest
              ? `<div class="dossier-vitals-row">
                   <span>Vitals: <b>HP ${vitals.hp}/${vitals.maxHp}</b> · <b>MP ${vitals.mp}/${vitals.maxMp}</b></span>
                   <button class="btn-mini" id="btn-party-rest" ${rest.canAfford ? '' : 'disabled'}>
                     ⛺ Rest (${rest.cost > 0 ? `${rest.cost} G` : 'Free'})
                   </button>
                 </div>`
              : ''
          }
        </div>
      </div>
      <div class="dossier-tabs" role="tablist">
        ${tabs
          .map(
            ([id, label]) => `
            <button class="dossier-tab-btn ${this.dossierTab === id ? 'active' : ''}" data-dossier-tab="${id}" role="tab" aria-selected="${this.dossierTab === id}">
              ${label}
            </button>`
          )
          .join('')}
      </div>
      <div class="dossier-tab-body">${body}</div>`;
  }

  formatDossierOverview(heroId) {
    const camp = this.game.campaign;
    const def = HERO_DEFS[heroId];
    const progress = camp.heroes[heroId];
    const branch = progress.promotionBranch || 0;
    const computed = camp.getHeroComputedStats(heroId);
    const { bonus, triadBonus, bondBonus, junctionBonus, runeBonus, setBonus, promoted, total } = computed;
    const loadout = camp.getHeroBattleLoadout(heroId);
    const aura = CAPTAIN_AURAS[heroId];
    const triadChips = formatStatChips(triadBonus);
    const bondChips = formatStatChips(bondBonus);
    const junctionChips = formatStatChips(junctionBonus);
    const runeChips = formatStatChips(runeBonus);
    const promo = getHeroPromotion(heroId, branch);
    const formatBonus = (value) => (value > 0 ? ` <em class="stat-plus">+${value}</em>` : '');
    const formatCost = ({ mpCost }) => (mpCost > 0 ? `${mpCost} MP` : `+${BASIC_HIT_MP} MP`);
    const typePills = [
      ...def.weaponTypes.map((id) => formatTypePill({ slot: 'weapon', itemType: id })),
      ...def.armorTypes.map((id) => formatTypePill({ slot: 'armor', itemType: id })),
      `<span class="type-pill type-acc">${renderItemSvg('ring', 'item-svg-inline')} Any Accessory</span>`,
    ];
    const roman = ['I', 'II', 'III'];
    const activeBonusRows = [
      promo && [
        promoted ? '👑 Master Class' : `✦ Lv.${PROMOTION_LEVEL} Promo`,
        `<b>${esc(promo.className)}</b> · Master Art: <b>${esc(SKILLS[promo.masterSkill]?.name || '')}</b>`,
      ],
      setBonus && ['🛡 2-Piece Set', `<b>${esc(setBonus.name)}</b> — ${esc(setBonus.summary)}`],
      loadout.relicSkill &&
        SKILLS[loadout.relicSkill] && [
          '★ Relic Art',
          `<b>${esc(SKILLS[loadout.relicSkill].name)}</b> — ${esc(SKILLS[loadout.relicSkill].desc)}`,
        ],
      (junctionChips || runeChips) && ['🔮 Junction &amp; Runes', `<span class="chip-row">${junctionChips}${runeChips}</span>`],
      triadChips && ['🃏 Triad &amp; Elixirs', `<span class="chip-row">${triadChips}</span>`],
      bondChips && ['♥ Bond Charms', `<span class="chip-row">${bondChips}</span>`],
    ].filter(Boolean);
    return `
      <div class="panel-heading">Combat Attributes <span class="muted">(point at gear to compare)</span></div>
      <div class="stats-grid">
        ${STAT_META.map(
          ([key, label]) => `
            <div class="stat-box" data-stat="${key}">
              <span class="stat-k">${label}</span>
              <span class="stat-v">${formatStat(key, total[key])}${formatBonus(bonus[key])}</span>
              <span class="stat-next"></span>
            </div>`
        ).join('')}
      </div>
      <div class="passive-card">
        <div class="pc-top">
          <span class="pc-badge">✦ PASSIVE</span> <strong>${esc(def.passive.name)}</strong>
          ${aura ? `<span class="pc-aura-note">★ Captain Aura: <b>${esc(aura.name)}</b> (${esc(aura.summary)})</span>` : ''}
        </div>
        <div class="pc-desc">${esc(def.passive.desc)}</div>
      </div>
      ${
        activeBonusRows.length
          ? `<div class="active-bonuses-card">
               ${activeBonusRows
                 .map(
                   ([label, content]) => `
                   <div class="abc-row">
                     <span class="abc-label">${label}</span>
                     <span class="abc-val">${content}</span>
                   </div>`
                 )
                 .join('')}
             </div>`
          : ''
      }
      <div class="prof-bar"><span class="prof-lbl">Can Equip:</span>${typePills.join('')}</div>
      <div class="panel-heading">Active Battle Loadout <span class="muted">(customize in Skills tab)</span></div>
      ${
        loadout.reactionId || loadout.supportId
          ? `<div class="loadout-chips">
              ${loadout.reactionId ? `<span class="lc-pill reaction">⚡ Reaction: <b>${esc(REACTION_SKILLS[loadout.reactionId].name)}</b></span>` : ''}
              ${loadout.supportId ? `<span class="lc-pill support">✦ Support: <b>${esc(SUPPORT_PASSIVES[loadout.supportId].name)}</b></span>` : ''}
            </div>`
          : ''
      }
      <div class="dossier-skills">
        ${[def.basicSkill, ...(loadout.skills || [])]
          .map((id) => {
            const base = SKILLS[id];
            if (!base) return null;
            const rank = progress.skillRanks?.[id] || 1;
            const eff = getRankedSkill(base, rank, { supportId: loadout.supportId });
            const isRelic = id === loadout.relicSkill;
            const isMaster = id === promo?.masterSkill;
            return `
            <div class="dossier-skill ${isMaster || isRelic ? 'master-skill' : ''}">
              <div class="ds-top">
                <strong>${isRelic ? '★ ' : isMaster ? '👑 ' : ''}${esc(eff.name)}${rank > 1 ? ` <em class="rank-badge">Rank ${roman[rank - 1]}</em>` : ''}</strong>
                <span class="ds-meta">${formatCost(eff)} · ${formatRange(eff)}${formatShape(eff)}</span>
              </div>
              <div class="ds-desc">${esc(eff.desc)}</div>
            </div>`;
          })
          .filter(Boolean)
          .join('')}
      </div>
      <p class="dossier-bio">${esc(def.bio)}</p>`;
  }

  formatDossierSkills(heroId) {
    const camp = this.game.campaign;
    const def = HERO_DEFS[heroId];
    const progress = camp.heroes[heroId];
    const tree = HERO_SKILL_TREES[heroId] || { activeNodes: [], reactions: [], supports: [] };
    const promoted = isHeroPromoted(progress.level);
    const branch = progress.promotionBranch || 0;
    const branches = def.promotionBranches || (def.promotion ? [def.promotion] : []);
    const available = camp.getHeroAvailableActiveSkills(heroId);
    const equipped = progress.equippedSkills || [];
    const sp = progress.sp || 0;
    const roman = ['I', 'II', 'III'];

    const branchCards = branches
      .map((p, idx) => {
        const isSelected = promoted && branch === idx;
        const mSkill = SKILLS[p.masterSkill];
        return `
          <div class="promo-branch-card ${isSelected ? 'selected' : ''} ${promoted ? '' : 'locked'}">
            <div class="pbc-head">
              <strong>${idx === 0 ? 'Path A' : 'Path B'} · ${esc(p.className)}</strong>
              ${
                promoted
                  ? isSelected
                    ? '<span class="badge badge-open">✓ Active</span>'
                    : `<button class="btn-mini" data-promo-branch="${idx}">Switch Path</button>`
                  : `<span class="muted">Lv.${PROMOTION_LEVEL}</span>`
              }
            </div>
            <div class="chip-row">${formatStatChips(p.statBonus)}</div>
            ${mSkill ? `<div class="pbc-skill">👑 <b>${esc(mSkill.name)}</b>: ${esc(mSkill.desc)}</div>` : ''}
          </div>`;
      })
      .join('');

    const learnedRows = available
      .map((sid) => {
        const base = SKILLS[sid];
        if (!base) return '';
        const rank = progress.skillRanks?.[sid] || 1;
        const eff = getRankedSkill(base, rank, { supportId: progress.equippedSupport });
        const nextCost = rank < MAX_SKILL_RANK ? SKILL_RANK_COSTS[rank + 1] : null;
        const isEq = equipped.includes(sid);
        return `
          <div class="skill-tree-row ${isEq ? 'equipped' : ''}">
            <div class="str-main">
              <div class="str-top">
                <strong>${esc(eff.name)} <em class="rank-badge">Rank ${roman[rank - 1]}</em></strong>
                <span class="ds-meta">${eff.mpCost} MP · ${formatRange(eff)}${formatShape(eff)}</span>
              </div>
              <div class="ds-desc">${esc(eff.desc)}</div>
            </div>
            <div class="str-actions">
              <button class="btn-mini ${isEq ? 'active' : ''}" data-toggle-skill="${sid}">
                ${isEq ? '✓ Equipped' : 'Equip'}
              </button>
              ${
                nextCost
                  ? `<button class="btn-mini" data-rank-skill="${sid}" ${sp >= nextCost ? '' : 'disabled'}
                       title="Increase power & crit (+12% Power / -MP or +Crit)">
                       ▲ Rank ${roman[rank]} (${nextCost} SP)
                     </button>`
                  : '<span class="badge badge-clear">MAX</span>'
              }
            </div>
          </div>`;
      })
      .join('');

    const lockedNodes = tree.activeNodes
      .filter((n) => !available.includes(n.id))
      .map((n) => {
        const sk = SKILLS[n.id];
        if (!sk) return '';
        const canUnlock = progress.level >= n.reqLevel && sp >= n.cost;
        return `
          <div class="skill-tree-row locked">
            <div class="str-main">
              <div class="str-top">
                <strong>🔒 ${esc(sk.name)}</strong>
                <span class="ds-meta">Req Lv.${n.reqLevel} · ${sk.mpCost} MP · ${formatRange(sk)}</span>
              </div>
              <div class="ds-desc">${esc(sk.desc)}</div>
            </div>
            <div class="str-actions">
              <button class="btn-primary btn-sm" data-unlock-skill="${n.id}" ${canUnlock ? '' : 'disabled'}>
                Unlock · ${n.cost} SP
              </button>
            </div>
          </div>`;
      })
      .join('');

    const reactionCards = tree.reactions
      .map((rid) => {
        const r = REACTION_SKILLS[rid];
        const unlocked = progress.unlockedReactions?.includes(rid);
        const isEq = progress.equippedReaction === rid;
        return `
          <div class="perk-pick-card ${isEq ? 'equipped' : unlocked ? 'unlocked' : ''}">
            <div class="ppc-top">
              <strong>${r.icon} ${esc(r.name)}</strong>
              ${
                isEq
                  ? `<button class="btn-mini active" data-unequip-reaction="1">✓ Active</button>`
                  : unlocked
                    ? `<button class="btn-mini" data-unlock-reaction="${rid}">Equip</button>`
                    : `<button class="btn-mini" data-unlock-reaction="${rid}" ${sp >= r.cost ? '' : 'disabled'}>Unlock ${r.cost} SP</button>`
              }
            </div>
            <div class="ds-desc">${esc(r.desc)}</div>
          </div>`;
      })
      .join('');

    const supportCards = tree.supports
      .map((sid) => {
        const s = SUPPORT_PASSIVES[sid];
        const unlocked = progress.unlockedSupports?.includes(sid);
        const isEq = progress.equippedSupport === sid;
        return `
          <div class="perk-pick-card ${isEq ? 'equipped' : unlocked ? 'unlocked' : ''}">
            <div class="ppc-top">
              <strong>${s.icon} ${esc(s.name)}</strong>
              ${
                isEq
                  ? `<button class="btn-mini active" data-unequip-support="1">✓ Active</button>`
                  : unlocked
                    ? `<button class="btn-mini" data-unlock-support="${sid}">Equip</button>`
                    : `<button class="btn-mini" data-unlock-support="${sid}" ${sp >= s.cost ? '' : 'disabled'}>Unlock ${s.cost} SP</button>`
              }
            </div>
            <div class="ds-desc">${esc(s.desc)}</div>
          </div>`;
      })
      .join('');

    const inheritable = camp.getInheritableSkills(heroId);
    const inheritedId = progress.inheritedSkill;
    const affordableSp = camp.getHeroAffordableSkillCount(heroId);

    return `
      <div class="sp-bank-banner ${affordableSp > 0 ? 'ready' : ''}">
        <div class="sbb-left">
          <span class="sbb-kicker">SKILL POINTS</span>
          <strong class="sbb-amount">✦ ${sp} SP</strong>
        </div>
        <span class="sbb-note">${
          affordableSp > 0
            ? `${affordableSp} ${affordableSp === 1 ? 'upgrade' : 'upgrades'} affordable now`
            : 'Earned from battles, MVPs & quests'
        }</span>
      </div>
      <div class="panel-heading">👑 Branching Lv.${PROMOTION_LEVEL} Class Promotion <span class="muted">(switch freely at Lv.${PROMOTION_LEVEL}+)</span></div>
      <div class="promo-branch-grid">${branchCards}</div>

      <div class="panel-heading">⚔ Active Combat Arts <span class="muted">(${equipped.length}/${MAX_EQUIPPED_ACTIVE_SKILLS} equipped · Rank I → III)</span></div>
      <div class="skill-tree-list">${learnedRows}${lockedNodes}</div>

      <div class="panel-heading">⚡ Reaction Skill <span class="muted">(triggers automatically when attacked · equip 1)</span></div>
      <div class="perk-pick-grid">${reactionCards}</div>

      <div class="panel-heading">✦ Support Passive <span class="muted">(permanent tactical passive · equip 1)</span></div>
      <div class="perk-pick-grid">${supportCards}</div>

      <div class="panel-heading">♥ Bond Rank B Skill Inheritance <span class="muted">(borrow 1 ally art!)</span></div>
      ${
        inheritable.length
          ? `<div class="inherit-row">
              ${inheritable
                .map(({ skillId, fromName }) => {
                  const isEq = inheritedId === skillId;
                  return `<button class="btn-mini ${isEq ? 'active' : ''}" data-inherit-skill="${isEq ? '' : skillId}"
                    title="${esc(SKILLS[skillId].desc)}">
                    ${isEq ? '✓ ' : ''}${esc(SKILLS[skillId].name)} <span class="muted">(${esc(fromName.split(' ')[0])})</span>
                  </button>`;
                })
                .join('')}
            </div>`
          : '<div class="empty-note">Reach Bond Rank B with any companion to inherit one of their signature Combat Arts!</div>'
      }`;
  }

  formatDossierJunction(heroId) {
    const camp = this.game.campaign;
    const progress = camp.heroes[heroId];
    const currentCardId = progress.junctionCard;
    const currentJunction = currentCardId ? getCardJunctionBonus(currentCardId) : null;
    const ownedCards = Object.entries(camp.triad.ownedCards || {})
      .filter(([, count]) => count > 0)
      .map(([id, count]) => ({ card: TRIAD_CARDS[id], count }))
      .filter(({ card }) => !!card)
      .sort((a, b) => b.card.level - a.card.level || b.card.price - a.card.price);

    const wRune = progress.runes?.weapon ? AETHER_RUNES[progress.runes.weapon] : null;
    const aRune = progress.runes?.armor ? AETHER_RUNES[progress.runes.armor] : null;
    const ownedRunes = Object.entries(camp.world.ownedRunes || {}).filter(([, c]) => c > 0);

    return `
      <div class="panel-heading">🔮 FF8 Card Junction <span class="muted">(bind 1 Triad Card to channel its stats &amp; element)</span></div>
      ${
        currentJunction
          ? `<div class="junction-active-card">
               <div class="jac-main">
                 <div class="jac-title">${ELEMENTS[currentJunction.element]?.icon || '✦'} <strong>${esc(currentJunction.name)}</strong> <span class="badge badge-open">Lv.${currentJunction.level}</span></div>
                 <div class="chip-row">${formatStatChips(currentJunction.stats)}${
                   currentJunction.perk ? `<span class="stat-chip">${esc(currentJunction.perk)}</span>` : ''
                 }</div>
               </div>
               <button class="btn-mini" data-junction-card="">Remove</button>
             </div>`
          : '<div class="empty-note">No Triple Triad card junctioned yet. Select a card below to amplify this hero!</div>'
      }
      <div class="junction-card-grid">
        ${ownedCards
          .map(({ card }) => {
            const j = getCardJunctionBonus(card.id);
            const isHere = currentCardId === card.id;
            const holder = HERO_ORDER.find((hid) => hid !== heroId && camp.heroes[hid]?.junctionCard === card.id);
            return `
              <button class="junction-pick ${isHere ? 'active' : ''}" data-junction-card="${card.id}"
                title="${esc(`${card.name} (Lv.${card.level} ${card.element}): ${j.perk || 'Stat boost'}`)}">
                <span class="jp-top">
                  <span>${ELEMENTS[card.element]?.icon || '✦'} <b>${esc(card.name)}</b></span>
                  <span class="jp-lvl">Lv.${card.level}</span>
                </span>
                <span class="jp-stats">${formatStatChips(j.stats)}${j.perk ? `<span class="stat-chip">${esc(j.perk)}</span>` : ''}</span>
                ${holder ? `<span class="jp-holder">On ${esc(HERO_DEFS[holder].name.split(' ')[0])}</span>` : ''}
              </button>`;
          })
          .join('')}
      </div>

      <div class="panel-heading">◈ Aether Rune Sockets <span class="muted">(1 Weapon Rune · 1 Armor Rune)</span></div>
      <div class="rune-sockets-grid">
        <div class="rune-socket-box ${wRune ? 'filled' : ''}">
          <div class="rsb-top">
            <span>⚔ Weapon Socket</span>
            ${wRune ? `<button class="btn-mini" data-equip-rune="" data-rune-slot="weapon">Unsocket</button>` : ''}
          </div>
          ${
            wRune
              ? `<strong>${renderConsumableIcon(wRune, 'item-svg-inline')} ${esc(wRune.name)}</strong>
                 <div class="chip-row">${formatStatChips(wRune.weaponStats)}</div>
                 <div class="ds-desc">${esc(wRune.weaponPerk)}</div>`
              : '<span class="muted">Empty — socket a crafted rune below.</span>'
          }
        </div>
        <div class="rune-socket-box ${aRune ? 'filled' : ''}">
          <div class="rsb-top">
            <span>🛡 Armor Socket</span>
            ${aRune ? `<button class="btn-mini" data-equip-rune="" data-rune-slot="armor">Unsocket</button>` : ''}
          </div>
          ${
            aRune
              ? `<strong>${renderConsumableIcon(aRune, 'item-svg-inline')} ${esc(aRune.name)}</strong>
                 <div class="chip-row">${formatStatChips(aRune.armorStats)}</div>
                 <div class="ds-desc">${esc(aRune.armorPerk)}</div>`
              : '<span class="muted">Empty — socket a crafted rune below.</span>'
          }
        </div>
      </div>

      ${
        ownedRunes.length
          ? `<div class="panel-heading">Your Crafted Runes</div>
             <div class="rune-satchel-list">
               ${ownedRunes
                 .map(([rid, totalCount]) => {
                   const r = AETHER_RUNES[rid];
                   if (!r) return '';
                   const free = camp.getFreeRuneCount(rid);
                   return `
                     <div class="rune-row">
                       <div class="rr-main">
                         <strong>${renderConsumableIcon(r, 'item-svg-inline')} ${esc(r.name)}</strong> <span class="muted">(${free} free / ${totalCount} owned)</span>
                         <div class="ds-desc">⚔ ${esc(r.weaponPerk)} · 🛡 ${esc(r.armorPerk)}</div>
                       </div>
                       <div class="rr-btns">
                         <button class="btn-mini" data-equip-rune="${rid}" data-rune-slot="weapon" ${free > 0 ? '' : 'disabled'}>→ Weapon</button>
                         <button class="btn-mini" data-equip-rune="${rid}" data-rune-slot="armor" ${free > 0 ? '' : 'disabled'}>→ Armor</button>
                       </div>
                     </div>`;
                 })
                 .join('')}
             </div>`
          : ''
      }

      <div class="panel-heading">⚒ Aether Rune Forge <span class="muted">(🪙 ${camp.gold} G · 💎 ${camp.world.shards} Shards)</span></div>
      <div class="rune-forge-grid">
        ${Object.values(AETHER_RUNES)
          .map((r) => {
            const unlocked = camp.isRuneUnlocked(r.id);
            if (!unlocked) {
              return `
                <div class="rune-forge-card locked-row">
                  <div class="rfc-head">
                    <strong>🔒 ${esc(r.name)}</strong>
                    <span class="badge">Tier ${r.tier || 1}</span>
                  </div>
                  <div class="ds-desc">${esc(r.unlockHint)}</div>
                  <button class="btn-primary btn-sm" disabled>Locked</button>
                </div>`;
            }
            const canCraft = camp.gold >= r.cost.gold && camp.world.shards >= r.cost.shards;
            const owned = camp.world.ownedRunes?.[r.id] || 0;
            return `
              <div class="rune-forge-card">
                <div class="rfc-head">
                  <strong>${renderConsumableIcon(r, 'item-svg-inline')} ${esc(r.name)}</strong>
                  ${owned > 0 ? `<span class="badge badge-clear">×${owned}</span>` : ''}
                </div>
                <div class="ds-desc"><b>⚔ Wpn:</b> ${esc(r.weaponPerk)}</div>
                <div class="ds-desc"><b>🛡 Arm:</b> ${esc(r.armorPerk)}</div>
                <button class="btn-primary btn-sm" data-craft-rune="${r.id}" ${canCraft ? '' : 'disabled'}>
                  ⚒ Craft · ${r.cost.gold} G · 💎 ${r.cost.shards}
                </button>
              </div>`;
          })
          .join('')}
      </div>`;
  }

  formatDossierBonds(heroId) {
    const camp = this.game.campaign;
    const formatCharmText = (charm = {}) =>
      Object.entries(charm)
        .map(([k, v]) => `+${v}${k === 'crit' ? '%' : ''} ${k.replace(/^max/, '').toUpperCase()}`)
        .join(', ');
    const bondRows = BOND_PAIR_LIST.filter(
      (pair) => pair.heroes.includes(heroId) && pair.heroes.every((id) => camp.unlockedHeroes.includes(id))
    ).map((pair) => {
      const otherId = pair.heroes.find((id) => id !== heroId);
      const other = HERO_DEFS[otherId];
      const pts = camp.getBondPoints(heroId, otherId);
      const prog = getBondProgress(pts);
      const reachedRanks = prog.rank === 'A' ? ['C', 'B', 'A'] : prog.rank === 'B' ? ['C', 'B'] : prog.rank === 'C' ? ['C'] : [];
      const pct = prog.rank === 'A' ? 100 : Math.min(100, Math.round((prog.current / Math.max(1, prog.needed)) * 100));
      const buttons = ['C', 'B', 'A'].map((r) => {
        const unlocked = reachedRanks.includes(r);
        const seen = camp.world.viewedBondScenes.includes(`${pair.id}:${r}`);
        const charmTxt = formatCharmText(pair.charm?.[r]);
        const tip = unlocked
          ? seen
            ? `Replay Campfire Bond Rank ${r} (${charmTxt} active)`
            : `Watch Campfire Bond Rank ${r} & claim ${charmTxt} for both heroes!`
          : `Reach Rank ${r} (${{ C: 3, B: 8, A: 15 }[r]} pts) by fighting or healing adjacent in battle — grants ${charmTxt}`;
        return `<button class="bond-rank-btn ${unlocked ? (seen ? 'seen' : 'ready') : 'locked'}"
          data-bond-pair="${pair.id}" data-bond-rank="${r}" ${unlocked ? '' : 'disabled'}
          title="${esc(tip)}">
          ${unlocked && !seen ? '✦ ' : ''}${r}
        </button>`;
      });
      return `
        <div class="bond-row">
          <img class="bond-avatar" src="${this.getPortraitUrl(other.spriteKey)}" alt="${esc(other.name)}" />
          <div class="bond-meta">
            <div class="bond-title"><strong>${esc(other.name)}</strong> <span class="muted">· ${esc(pair.title)}</span></div>
            <div class="bond-sub">${
              prog.rank === 'A'
                ? '♥ Rank A MAX · 100% Adjacent Chain Assist &amp; Skill Inheritance active!'
                : `${prog.rank ? `Rank ${prog.rank}` : 'No Rank'} · ${prog.current}/${prog.needed} pts to Rank ${prog.nextRank}${
                    prog.rank === 'B' ? ' · Skill Inheritance unlocked!' : ''
                  }`
            }</div>
            <div class="exp-track" style="margin-top:4px;"><div class="exp-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="bond-btns">${buttons.join('')}</div>
        </div>`;
    });
    return `
      <div class="panel-heading">♥ Campfire Fellowship Bonds <span class="muted">(Rank B = Skill Inheritance · Rank A = Chain Assist!)</span></div>
      <div class="empty-note" style="margin-bottom:10px;text-align:left;">
        🔥 <b>How Bonds Grow:</b> Strike foes or heal allies while standing adjacent in battle (+1 Bond Pt). Unlocking <b>C / B / A</b> opens an illustrated <b>Campfire Theater</b> scene and grants permanent Stat Charms to both heroes!
      </div>
      <div class="bond-section">
        ${bondRows.join('') || '<div class="empty-note">Recruit more allies and fight side-by-side to awaken Fellowship Bonds!</div>'}
      </div>`;
  }

  formatEquipment(heroId, { rows, counts, others }) {
    const camp = this.game.campaign;
    const { equip } = camp.heroes[heroId];
    const slots = Object.entries(GEAR_SLOTS).map(([slot, { label }]) => {
      const item = ITEMS[equip[slot]];
      const level = item ? camp.getItemUpgradeLevel(item.id) : 0;
      const name = item ? `${esc(item.name)}${formatUpgradeLevel(level)}` : `<i>No ${label.toLowerCase()} yet</i>`;
      const emblem = item
        ? renderItemBadge(item, 'md')
        : `<span class="item-icon-box size-md empty">${renderItemSvg(slot)}</span>`;
      return `
        <div class="equip-slot ${item ? `rarity-${item.rarity}` : ''} ${this.gearSlot === slot ? 'slot-focused' : ''}"
          data-slot-filter="${slot}" title="${label}">
          ${emblem}
          <div class="es-body">
            <div class="es-name">
              <span>${name}</span>
              ${item ? formatTypePill(item) : ''}
              ${item && slot !== 'weapon' ? `<button class="btn-mini" data-unequip="${slot}">Unequip</button>` : ''}
            </div>
            ${item ? `<div class="es-stats">${formatStatChips(getUpgradedItemStats(item.id, level))}</div>` : ''}
          </div>
        </div>`;
    });
    const filters = [
      ['all', 'All'],
      ...Object.entries(GEAR_SLOTS).map(([slot]) => [slot, renderItemSvg(slot, 'item-svg-inline')]),
    ];
    const list = rows.map((row, i) => this.formatGearRow(row, i));
    const firstWorn = rows.findIndex((row) => row.wearerId);
    if (firstWorn >= 0) list.splice(firstWorn, 0, '<div class="inv-divider">Worn by the others</div>');
    if (rows.length === 0 || firstWorn === 0) {
      const { name } = HERO_DEFS[heroId];
      list.unshift(
        `<div class="empty-note">Nothing in the pack for ${esc(name)}. The city smithies and shops sell more.</div>`
      );
    }
    const commonJunk = camp.getSellableCommonSummary();
    return `
      <div class="equip-col-head">
        <div class="panel-heading">Equipped Gear</div>
        <div class="equip-head-actions">
          ${
            commonJunk.count > 0
              ? `<button class="btn-mini" id="btn-sell-junk"
                   title="Sell ${commonJunk.count} spare unequipped Common item(s) that are not upgrades">
                   🪙 Sell Junk (+${commonJunk.totalGold} G)
                 </button>`
              : ''
          }
          <button class="btn-mini" id="btn-auto-equip"
            title="Puts on the strongest weapon, armor and accessory from the pack">✦ Auto-Equip</button>
        </div>
      </div>
      <div class="equip-slots">${slots.join('')}</div>
      <div class="locker-bar">
        ${filters
          .map(
            ([slot, label]) => `
            <button class="locker-pill ${this.gearSlot === slot ? 'active' : ''}" data-slot-filter="${slot}"
              title="${slot === 'all' ? 'Everything' : GEAR_SLOTS[slot].label}">${label} ${counts[slot]}</button>`
          )
          .join('')}
        <select class="locker-sort" data-gear-sort="1" aria-label="Sort gear">
          ${Object.entries(GEAR_SORTS)
            .map(
              ([id, { label }]) =>
                `<option value="${id}" ${id === this.gearSort ? 'selected' : ''}>${label}</option>`
            )
            .join('')}
        </select>
      </div>
      <div class="inv-list">
        ${list.join('')}
        ${others ? `<div class="inv-others">${others} more in the pack for other heroes.</div>` : ''}
      </div>`;
  }

  formatGearRow({ item, count, wearerId, diff }, i) {
    const chips = STAT_META.filter(([key]) => diff[key]).map(([key, label]) => {
      const [cls, sign] = diff[key] > 0 ? ['diff-up', '+'] : ['diff-down', ''];
      return `<span class="diff-chip ${cls}">${sign}${formatStat(key, diff[key])} ${label}</span>`;
    });
    const isUpgrade = this.isUpgradeFor(this.selectedHeroId, item.id);
    const level = formatUpgradeLevel(this.game.campaign.getItemUpgradeLevel(item.id));
    const amount = count > 1 ? ` <b class="inv-count">×${count}</b>` : '';
    const sellGold = !wearerId && !item.isRelic ? this.game.campaign.getSellPrice(item.id) : 0;
    return `
      <div class="inv-item rarity-${item.rarity} ${isUpgrade ? 'is-upgrade' : ''}" data-row="${i}"
        title="${esc(item.desc)}">
        ${renderItemBadge(item, 'sm')}
        <div class="inv-main">
          <div class="inv-title">
            ${isUpgrade ? '<span class="inv-better" title="Upgrade">▲</span>' : ''}
            <span>${esc(item.name)}${level}${amount}</span>
            ${formatTypePill(item)}
          </div>
          <div class="inv-diff">
            ${wearerId ? `<span class="inv-wearer">${esc(HERO_DEFS[wearerId].name)}</span>` : ''}
            ${chips.join('') || '<span class="muted">Same stats as equipped</span>'}
          </div>
        </div>
        <div class="inv-row-actions">
          <button class="btn-equip" data-equip-idx="${i}">${wearerId ? 'Take' : 'Equip'}</button>
          ${
            sellGold > 0
              ? `<button class="btn-sell-mini" data-sell-pack-idx="${i}" title="Sell 1 spare copy for +${sellGold} G">🪙 ${sellGold}G</button>`
              : ''
          }
        </div>
      </div>`;
  }

  // =========================================================================
  // STORY CUTSCENE DIALOGUE & RECRUITMENT BANNER
  // =========================================================================
  /**
   * Shows `lines` one after the other and then calls onComplete. In a town (`isInTown`) nobody is about to fight: whoever
   * speaks is no rival, and the last button says `lastLabel`. `onBeat(beat)` hears about every line as it begins. With
   * `onLeave` Escape breaks the talk off and calls that instead of onComplete.
   */
  playDialogue(lines, onComplete, { isInTown = false, lastLabel = isInTown ? 'Goodbye' : 'Continue ⚔', onBeat = null, onLeave = null } = {}) {
    this.stopTyping();
    voice.stop();
    this.dialogueLines = lines || [];
    this.dialogueIndex = 0;
    this.dialogueCallback = onComplete;
    this.dialogueStyle = { isInTown, lastLabel, onBeat, onLeave };
    if (this.dialogueLines.length === 0) {
      this.dialogueCallback = null;
      if (onComplete) onComplete();
      return;
    }
    this.elHud.classList.add('cutscene-mode');
    this.elDialogue.classList.remove('above'); // unless the town asks for it
    this.elDialogue.classList.add('show');
    this.renderDialogueBeat();
  }

  stopTyping() {
    if (this.typingTimer) {
      clearInterval(this.typingTimer);
      this.typingTimer = null;
    }
  }

  renderDialogueBeat() {
    this.stopTyping();
    const beat = this.dialogueLines[this.dialogueIndex];
    if (!beat) return;

    const { isInTown, lastLabel, onBeat } = this.dialogueStyle;
    onBeat?.(beat);
    const isRival = beat.side === 'right' && !isInTown;
    this.elDialogue.classList.toggle('rival', isRival);
    this.elDlgSpeaker.textContent = beat.speaker;
    this.elDlgTitle.textContent = beat.title || '';
    this.elDlgCounter.textContent = `${this.dialogueIndex + 1} / ${this.dialogueLines.length}`;
    this.elDlgNext.textContent = this.dialogueIndex === this.dialogueLines.length - 1 ? lastLabel : 'Next ▸';

    const mood = beat.mood || (beat.line.includes('!') ? 'fierce' : 'neutral');
    const pUrl = this.getPortraitUrl(beat.spriteKey, mood);
    if (pUrl) this.elDlgPortrait.src = pUrl;

    this.typingFullText = beat.line;
    if (prefersReducedMotion()) {
      this.elDlgText.textContent = beat.line;
      return;
    }
    this.elDlgText.textContent = '';
    let shown = 0;
    let ticks = 0;
    let last = performance.now();
    this.typingTimer = setInterval(() => {
      const now = performance.now();
      shown += Math.min(now - last, MAX_TYPING_STEP) / MS_PER_LETTER;
      last = now;
      this.elDlgText.textContent = beat.line.slice(0, shown);
      if (shown >= beat.line.length) this.stopTyping();
      else if (ticks++ % 3 === 0) sfx.speak(beat.spriteKey, mood);
    }, 18);
  }

  advanceDialogue() {
    if (!this.elDialogue.classList.contains('show') || this.isChoosing) return;
    sfx.select();
    // If still typing, reveal the full line first!
    if (this.typingTimer) {
      this.stopTyping();
      this.elDlgText.textContent = this.typingFullText;
      return;
    }
    this.dialogueIndex++;
    if (this.dialogueIndex >= this.dialogueLines.length) {
      this.skipDialogue(true);
    } else {
      this.renderDialogueBeat();
    }
  }

  /** Ends whatever part of the story is being told. */
  skipStory() {
    if (this.game.introPending) {
      this.game.introSkipRequested = true;
      return;
    }
    if (this.cutscene.skip()) return;
    if (this.elRecruitModal.classList.contains('show')) this.elRecruitContinue.click();
    else if (this.dialogueCallback && this.dialogueStyle.onLeave) this.leaveDialogue();
    else this.skipDialogue();
  }

  /** True while the dialogue box waits for an answer, see ChoicePanel in storyUI.js: nothing but an answer ends that. */
  get isChoosing() {
    return this.elDialogue.classList.contains('choosing');
  }

  /** Escape in a talk that can be broken off. */
  leaveDialogue() {
    const { onLeave } = this.dialogueStyle;
    this.dialogueCallback = onLeave;
    this.skipDialogue();
  }

  skipDialogue(silent = false) {
    if (this.isChoosing) return;
    if (!silent) sfx.select();
    this.stopTyping();
    this.elDialogue.classList.remove('show', 'rival');
    this.elHud.classList.remove('cutscene-mode');
    const cb = this.dialogueCallback;
    this.dialogueCallback = null;
    if (cb) cb();
  }

  showRecruitBanner(recruits, onContinue) {
    this.recruitCallback = onContinue;
    this.elHud.classList.add('cutscene-mode');
    this.elRecruitList.innerHTML = recruits
      .map((r) => {
        const def = HERO_DEFS[r.id];
        if (!def) return '';
        const url = this.getPortraitUrl(def.spriteKey);
        const skillNames = def.skills.map((sid) => SKILLS[sid]?.name).filter(Boolean).join(' · ');
        return `
          <div class="recruit-card">
            <img class="recruit-portrait" src="${url}" alt="${esc(def.name)}" />
            <div>
              <div class="recruit-role">${esc(def.title)}</div>
              <div class="recruit-name">${esc(def.name)}</div>
              <p class="recruit-note">${esc(r.note)}</p>
              <div class="recruit-skills">✦ Signature Skills: ${esc(skillNames)}</div>
            </div>
          </div>
        `;
      })
      .join('');
    this.openPanel(this.elRecruitModal);
    sfx.levelUp();
  }

  // =========================================================================
  // BATTLE HUD: OBJECTIVE, TURN ORDER, UNIT CARD & BOSS BARS
  // =========================================================================
  updateBattleHUD() {
    if (this.game.screen !== 'battle') return;
    if (!this.game.busy) this.shownHp = new Map(this.game.units.map((u) => [u.id, u.hp]));
    const speed = settings.get('battleSpeed');
    this.elBtnDanger.setAttribute('aria-pressed', this.game.showDangerZone);
    this.elBtnSpeed.setAttribute('aria-pressed', speed > 1);
    this.elHudSpeed.textContent = `${speed}×`;
    this.renderTurnCount();
    this.renderWeatherBadge();
    this.renderFormationBar();
    this.renderBonusObjectiveStatus();
    this.renderTurnTimeline();
    this.renderUnitCard();
    this.renderBossBars();
    this.renderCommandDock();
    // Another order, an undone step or a fallen foe changes the forecast even while the pointer rests.
    this.forecastAim = null;
    this.updateForecast(...this.forecastPointer);
  }

  renderBattleHeader({ code, title, objective, stars, bonusObjective, tale, captainAura }) {
    const { kind, veteran } = this.game.encounter;
    this.elHud.classList.toggle('in-voyage', Boolean(tale));
    this.elChapterBadge.textContent = tale ? title : `${code} · ${title}`; // in a voyage the title is a whole sentence
    // The goal of a voyage battle stands in the next line, so this one is left to the children by the fire.
    this.elObjective.textContent = tale ? (TWISTS[tale.twist] ? `“But wait— ${TWISTS[tale.twist].line}”` : '') : objective;
    this.elContractMarks.innerHTML =
      kind === 'contract'
        ? `<span class="star-rating" title="Difficulty ${stars} of 5">${'★'.repeat(stars)}</span>
           ${veteran ? '<span class="veteran-tag">VETERAN</span>' : ''}`
        : '';
    if (this.elBonusObj) {
      this.renderBonusObjectiveStatus(bonusObjective);
    }
    if (this.elCaptainAura) {
      const capId = this.game.squadCaptainId;
      const aura = capId && (captainAura ?? CAPTAIN_AURAS[capId]);
      if (aura) {
        this.elCaptainAura.hidden = false;
        this.elCaptainAura.textContent = `★ ${HERO_DEFS[capId].name.split(' ')[0]} · ${aura.name}`;
        this.elCaptainAura.dataset.tipTitle = `★ ${aura.name}`;
        this.elCaptainAura.dataset.tipKicker = `SQUAD CAPTAIN AURA · ${HERO_DEFS[capId].name.toUpperCase()}`;
        this.elCaptainAura.dataset.tipBody = aura.summary;
        this.elCaptainAura.dataset.tipAccent = '#ffe066';
      } else {
        this.elCaptainAura.hidden = true;
      }
    }
    this.renderWeatherBadge();
  }

  /** Renders the live battlefield Weather pill with hover & click-to-pin tactical explanation. */
  renderWeatherBadge() {
    if (!this.elWeatherPill) return;
    const weatherId = this.game.world?.weather || 'clear';
    const w = getWeatherDef(weatherId);
    if (!w) {
      this.elWeatherPill.hidden = true;
      return;
    }
    this.elWeatherPill.hidden = false;
    this.elWeatherPill.style.setProperty('--weather-accent', w.accent);
    this.elWeatherPill.dataset.tipTitle = `${w.icon} ${w.name}`;
    this.elWeatherPill.dataset.tipKicker = 'LIVE BATTLEFIELD WEATHER';
    this.elWeatherPill.dataset.tipBody = w.desc;
    const next = this.game.world?.tale?.nextWeather;
    this.elWeatherPill.dataset.tipMeta = next ? `${w.shortDesc} · Next: ${getWeatherDef(next).name}` : w.shortDesc;
    this.elWeatherPill.dataset.tipAccent = w.accent;
    setHtml(
      this.elWeatherPill,
      `<span>${w.icon}</span><span class="wp-tag">${esc(w.name)}</span><span class="wp-sub">· ${esc(w.shortDesc)}</span>${
        next ? `<span class="wp-next">▸ ${getWeatherDef(next).icon}</span>` : ''
      }`
    );
  }

  /** What a voyage has brought into this battle: the twist, the cards on the chart and the keepsakes, each with a tooltip. */
  renderTaleRow(tale) {
    this.elTaleRow.hidden = !tale;
    if (!tale) return;
    const twist = TWISTS[tale.twist];
    const chips = [
      ...(twist ? [{ cls: 'twist', label: esc(twist.name), tip: { title: twist.name, kicker: 'BUT WAIT—', body: twist.text, accent: '#ff9c94' } }] : []),
      ...tale.laid
        .filter(({ cardId }) => cardId)
        .map(({ cardId, line }) => {
          const { name } = TRIAD_CARDS[cardId];
          return { cls: 'laid', label: esc(name), tip: { title: name, kicker: 'LAID ON THE CHART', body: line, accent: '#d8a8ff' } };
        }),
      ...tale.keepsakes.map((id) => {
        const { name, icon, text } = KEEPSAKES[id];
        const label = renderItemSvg(icon, 'item-svg-inline');
        return { cls: 'keepsake', id, label, tip: { title: name, kicker: 'KEEPSAKE', body: text } };
      }),
    ];
    this.elTaleRow.hidden = chips.length === 0;
    setHtml(
      this.elTaleRow,
      chips
        .map(({ cls, id, label, tip }) => `<button class="tale-chip ${cls}" ${id ? `data-keepsake="${id}"` : ''} aria-label="${esc(tip.title)}" ${tipAttrs(tip)}>${label}</button>`)
        .join('')
    );
  }

  /** A keepsake has just done what it is there for. */
  pulseKeepsake(id) {
    const chip = this.elTaleRow.querySelector(`[data-keepsake="${id}"]`);
    if (!chip) return;
    chip.classList.remove('pulse');
    void chip.offsetWidth; // starts the animation anew
    chip.classList.add('pulse');
  }

  /** Shows or hides the Pre-Battle 3D Formation Swap bar. */
  renderFormationBar() {
    if (!this.elFormationBar) return;
    const active = Boolean(this.game.formationMode && !this.game.dialogueActive && !this.game.battleEnded);
    this.elFormationBar.hidden = !active;
    if (!active || !this.elFormationHint) return;
    const picked = this.game.formationSelectedHero;
    this.elFormationHint.textContent = picked
      ? `Choose another glowing hero to swap positions with ${picked.name}`
      : 'Choose two heroes on glowing tiles to swap positions — or press Begin Battle';
  }

  /** Live mid-battle tracker for the active Bonus Objective (Zero KOs / Valor Order / Turn Par). */
  renderBonusObjectiveStatus(explicitBonus = null) {
    if (!this.elBonusObj) return;
    this.elBonusObj.classList.toggle('goal', this.game.isVoyage);
    if (this.game.isVoyage) {
      this.renderGoal();
      return;
    }
    delete this.elBonusObj.dataset.tipTitle; // of a goal
    const def = this.game.encounter?.def || this.game.activeChapter;
    const bonus = explicitBonus || def?.bonusObjective || null;
    const turns = this.game.playerTurns || 0;
    const koCount = this.game.heroKoCount || 0;
    const valorUsed = this.game.valorUsedCount || 0;

    if (!bonus) {
      this.elBonusObj.hidden = false;
      const missed = koCount > 0;
      this.elBonusObj.classList.toggle('missed', missed);
      this.elBonusObj.classList.toggle('ready', !missed);
      this.elBonusObj.textContent = missed
        ? '✕ Bonus Missed: Unbroken Line (Hero KO)'
        : '✦ Bonus: Unbroken Line (Zero Hero KOs)';
      return;
    }
    this.elBonusObj.hidden = false;
    const ok = typeof bonus.check === 'function'
      ? bonus.check({ turns, koCount, valorUsed })
      : koCount === 0;
    const isValorGoal = /valor/i.test(bonus.label);
    const isTurnGoal = /turns?/i.test(bonus.label);
    if (isValorGoal) {
      this.elBonusObj.classList.toggle('ready', ok);
      this.elBonusObj.classList.remove('missed');
      this.elBonusObj.textContent = ok
        ? `✓ Bonus Ready: ${bonus.label}`
        : `✦ Bonus: ${bonus.label} (${valorUsed}/1)`;
    } else if (isTurnGoal) {
      this.elBonusObj.classList.toggle('ready', ok);
      this.elBonusObj.classList.toggle('missed', !ok);
      this.elBonusObj.textContent = ok
        ? `✦ Bonus: ${bonus.label} (Turn ${turns})`
        : `✕ Bonus Missed: ${bonus.label} (Turn ${turns})`;
    } else {
      this.elBonusObj.classList.toggle('ready', ok);
      this.elBonusObj.classList.toggle('missed', !ok);
      this.elBonusObj.textContent = ok
        ? `✦ Bonus: ${bonus.label}`
        : `✕ Bonus Missed: ${bonus.label}`;
    }
  }

  /** What has to be done to win a battle of a voyage, and how far it is. */
  renderGoal() {
    const { units, world } = this.game;
    const { text, rule, done, total, who } = describeGoal(units, world);
    this.elBonusObj.hidden = false;
    this.elBonusObj.classList.remove('missed', 'ready');
    this.elBonusObj.textContent = `✦ ${text}${who ? ` Beat ${who}.` : ''}${total > 1 ? ` (${done}/${total})` : ''}`;
    this.elBonusObj.dataset.tipTitle = text;
    this.elBonusObj.dataset.tipKicker = 'HOW THIS BATTLE IS WON';
    this.elBonusObj.dataset.tipBody = rule ?? 'The battle is won when no foe is left standing.';
  }

  /** Contracts remember the fewest hero turns, so their counter runs in view. In a voyage many things ask for the round. */
  renderTurnCount() {
    const { encounter, playerTurns, world } = this.game;
    if (world?.tale) {
      this.elTurnCount.hidden = false;
      this.elTurnCount.textContent = `Round ${world.tale.round} · turn ${Math.max(1, world.tale.turns)}`;
      return;
    }
    this.elTurnCount.hidden = encounter.kind !== 'contract';
    if (encounter.kind !== 'contract') return;
    const best = this.previousBestTurns;
    this.elTurnCount.textContent = `Hero turns ${playerTurns}${best ? ` · best ${best}` : ''}`;
  }

  /**
   * HP as the bars should show it. The rules settle a whole attack at once, so while it plays out the units are
   * already ahead of the picture; showHpChange() reports each hit when it lands.
   */
  getShownHp(unit) {
    return this.shownHp.get(unit.id) ?? unit.hp;
  }

  /** Called for every HP change while a hit or heal plays out; `hp` is what the bars should show now. */
  showHpChange(unit, hp) {
    this.shownHp.set(unit.id, hp);
    if (unit === this.cardUnit) this.paintHp(this.elUnitCard, unit);
    if (unit.isBoss) this.renderBossBars();
  }

  /** Sets the HP bar inside `el`. Its ghost follows a moment later (see battle.css) and shows what the hit took. */
  paintHp(el, unit) {
    const hp = this.getShownHp(unit);
    const width = `${(hp / unit.stats.maxHp) * 100}%`;
    el.querySelector('.bar-fill.hp').style.width = width;
    el.querySelector('.bar-ghost').style.width = width;
    el.querySelector('.hp-num').textContent = `${hp}/${unit.stats.maxHp}`;
  }

  renderTurnTimeline() {
    const goalId = this.game.world?.tale?.goal.unitId;
    const pips = this.game.getUpcomingTurnQueue(8).map((u, i) => {
      return `
        <button class="turn-pip ${u.team} ${u.isBoss ? 'boss' : ''} ${i === 0 ? 'active' : ''} ${u.id === goalId ? 'goal' : ''}"
          data-inspect-id="${esc(u.id)}" title="${esc(u.name)} (${esc(u.role)}) · SPD ${u.stats.spd}">
          <img src="${this.getPortraitUrl(u.spriteKey)}" alt="${esc(u.name)}" />
          ${i === 0 ? '<span class="now-tag">NOW</span>' : `<span class="spd-tag">${u.stats.spd}</span>`}
        </button>`;
    });
    setHtml(
      this.elTurnStrip,
      `<span class="timeline-label" ${tipAttrs(STAT_TOOLTIPS.timeline)}>⚡</span>${pips.join('')}`
    );
  }

  inspectUnit(unitId) {
    const unit = this.game.units.find((u) => u.id === unitId && u.alive);
    if (!unit) return;
    sfx.select();
    this.game.inspectedUnit = unit;
    this.game.focusCameraOnUnit(unit);
    this.renderUnitCard();
  }

  renderUnitCard() {
    const { activeUnit, inspectedUnit } = this.game;
    const u = inspectedUnit?.alive ? inspectedUnit : activeUnit;
    this.cardUnit = u;
    this.elUnitCard.classList.toggle('empty', !u);
    if (!u) return;

    this.elUnitCard.classList.toggle('enemy', u.team === 'enemy');
    const moveRange = getMoveRange(u, this.game.world);
    // In a voyage everybody is as strong as the tale says: there is no experience to show and nothing that was built.
    const progress = u.heroId && !this.game.isVoyage ? this.game.ledger.heroes[u.heroId] : null;
    const skills = [u.basicSkill, ...u.skills].map((id) => SKILLS[id]).filter(Boolean);
    const stats = ['atk', 'mag', 'def', 'res', 'spd'].map(
      (key) => `<span ${tipAttrs(STAT_TOOLTIPS[key])}><b>${key.toUpperCase()}</b> ${u.stats[key]}</span>`
    );
    const mpWidth = (u.mp / Math.max(1, u.stats.maxMp)) * 100;
    const movTip = tipAttrs(STAT_TOOLTIPS.mov);
    const passiveTip = u.passive
      ? tipAttrs({
          title: `✦ ${u.passive.name}`,
          kicker: 'UNIT PASSIVE TRAIT',
          body: u.passive.desc,
          accent: '#7ef5e8',
        })
      : '';
    setHtml(
      this.elUnitCard,
      `
      <div class="uc-portrait-wrap">
        <img class="uc-portrait" src="${this.getPortraitUrl(u.spriteKey)}" alt="${esc(u.name)}" />
        <span class="uc-lvl">Lv.${u.level}</span>
      </div>
      <div class="uc-main">
        <div class="uc-head">
          <div>
            <div class="uc-name">${esc(u.name)}</div>
            <div class="uc-role">${esc(u.role)}</div>
          </div>
          ${
            activeUnit && u !== activeUnit
              ? `<button class="btn-mini" data-inspect-id="${esc(activeUnit.id)}">Active Unit ▸</button>`
              : `<span class="uc-turn-pill ${u.team}">${u.team === 'player' ? 'YOUR TURN' : 'ENEMY TURN'}</span>`
          }
        </div>
        <div class="uc-bars">
          <div class="bar-row">
            <span class="bar-lbl">HP</span>
            <div class="bar-track"><div class="bar-ghost"></div><div class="bar-fill hp"></div></div>
            <span class="bar-num hp-num"></span>
          </div>
          <div class="bar-row">
            <span class="bar-lbl">MP</span>
            <div class="bar-track"><div class="bar-fill mp" style="width:${mpWidth}%"></div></div>
            <span class="bar-num">${u.mp}/${u.stats.maxMp}</span>
          </div>
          ${
            progress
              ? `<div class="bar-row exp-row">
                  <span class="bar-lbl">EXP</span>
                  <div class="bar-track"><div class="bar-fill exp" style="width:${getExpShare(progress)}%"></div></div>
                  <span class="bar-num">${isMaxLevel(progress) ? 'MAX' : `${progress.exp}%`}</span>
                </div>`
              : ''
          }
        </div>
        <div class="uc-stats-strip">
          ${stats.join('')}
          <span class="${moveRange < u.stats.mov ? 'slowed' : ''}" ${movTip}><b>MOV</b> ${moveRange}</span>
        </div>
        ${
          u.team === 'enemy'
            ? `<div class="uc-skills">${skills
                .map((sk) => `<span ${tipAttrs(getSkillTooltipData(sk))}>${esc(sk.name)} <i>${formatRange(sk)}</i></span>`)
                .join('')}</div>`
            : ''
        }
        ${
          u.passive
            ? `<div class="uc-passive" ${passiveTip}>
                ✦ <b>${esc(u.passive.name)}</b> — ${esc(u.passive.desc)}
              </div>`
            : ''
        }
        ${this.game.isVoyage ? this.formatTaleHints(u) : ''}
        ${this.formatUnitBuildChips(u, progress)}
        <div class="status-row">${formatStatusChips(u)}</div>
      </div>
    `
    );
    this.paintHp(this.elUnitCard, u);
  }

  /** What is odd about somebody in a voyage, in a line each. */
  formatTaleHints(u) {
    const { encounter, world } = this.game;
    const hints = (u.quirks || []).map((id) => QUIRKS[id].text);
    if (u.isBoss && encounter.def.subtitle) hints.push(encounter.def.subtitle);
    if (u.id === world.tale.goal.unitId) hints.push('The one with the hat. When this one falls, the others run.');
    if (u.cardId) hints.push('Stepped out of the card that you laid.');
    if (u.borrowed) hints.push(`May say ${SKILLS[u.borrowed].name} once.`);
    return hints.map((hint) => `<div class="uc-passive">✦ ${esc(hint)}</div>`).join('');
  }

  formatUnitBuildChips(u, progress) {
    if (u.team !== 'player' || !progress) return '';
    const chips = [];
    const rx = u.reactionId && REACTION_SKILLS[u.reactionId];
    if (rx) {
      chips.push(
        `<span class="uc-bchip rx" ${tipAttrs({
          title: `⚡ ${rx.name}`,
          kicker: 'EQUIPPED REACTION SKILL',
          body: rx.desc,
          accent: '#ffe066',
        })}>⚡ ${esc(rx.name)}</span>`
      );
    }
    const sup = u.supportId && SUPPORT_PASSIVES[u.supportId];
    if (sup) {
      chips.push(
        `<span class="uc-bchip sup" ${tipAttrs({
          title: `✦ ${sup.name}`,
          kicker: 'EQUIPPED SUPPORT PASSIVE',
          body: sup.desc,
          accent: '#7ef7b4',
        })}>✦ ${esc(sup.name)}</span>`
      );
    }
    const jCard = progress.junctionCard && TRIAD_CARDS[progress.junctionCard];
    if (jCard) {
      const jb = getCardJunctionBonus(jCard.id);
      chips.push(
        `<span class="uc-bchip junc" ${tipAttrs({
          title: `🃏 ${jCard.name}`,
          kicker: 'TRIPLE TRIAD CARD JUNCTION',
          body: jb?.perk || 'Boosts combat attributes from your junctioned Triad card.',
          accent: '#d8a8ff',
        })}>🃏 ${esc(jCard.name)}</span>`
      );
    }
    const setBonus = getHeroSetBonus(progress.equip);
    if (setBonus) {
      chips.push(
        `<span class="uc-bchip set" ${tipAttrs({
          title: `◈ ${setBonus.name}`,
          kicker: '2-PIECE GEAR SET BONUS',
          body: setBonus.summary,
          accent: '#78d8ff',
        })}>◈ ${esc(setBonus.name)}</span>`
      );
    }
    for (const slot of ['weapon', 'armor']) {
      const rid = progress.runes?.[slot];
      const r = rid && AETHER_RUNES[rid];
      if (r) {
        const perk = slot === 'weapon' ? r.weaponPerk : r.armorPerk;
        chips.push(
          `<span class="uc-bchip rune" ${tipAttrs({
            title: `${r.icon} ${r.name}`,
            kicker: `${slot === 'weapon' ? 'WEAPON' : 'ARMOR'} AETHER RUNE`,
            body: perk,
            accent: '#ffad66',
          })}>${renderConsumableIcon(r, 'item-svg-inline')} ${esc(r.name.replace(' Rune', ''))}</span>`
        );
      }
    }
    return chips.length ? `<div class="uc-build-chips">${chips.join('')}</div>` : '';
  }

  /** What a boss of a voyage is up to, and whether the heroes stand where it helps. The whole rule is in the tooltip. */
  formatTrick(boss) {
    const { units, world } = this.game;
    const trick = world?.tale && describeTrick(units, world, boss);
    if (!trick) return '';
    const { name, line, rule, isAnswered } = trick;
    const tip = tipAttrs({ title: name, kicker: 'THE TRICK', body: rule, accent: isAnswered ? '#7ef7b4' : '#ffbe54' });
    return `<span class="bb-trick ${isAnswered ? 'answered' : ''}" ${tip}>${isAnswered ? '✓' : '♛'} ${esc(line)}</span>`;
  }

  renderBossBars() {
    const bosses = this.game.units.filter((u) => u.isBoss);
    setHtml(
      this.elBossBars,
      bosses
        .map(
          (boss) => `
          <button class="boss-bar" data-inspect-id="${esc(boss.id)}" title="Look at ${esc(boss.name)}">
            <img src="${this.getPortraitUrl(boss.spriteKey)}" alt="" />
            <span class="bb-main">
              <span class="bb-head"><strong>${esc(boss.name)}</strong><span class="hp-num"></span></span>
              <span class="bar-track">
                <span class="bar-ghost"></span><span class="bar-fill hp"></span>
                ${(boss.phases || []).map((p) => `<i class="bb-mark" style="left:${p.hpBelow * 100}%"></i>`).join('')}
              </span>
              <span class="status-row"></span>
              ${this.formatTrick(boss)}
            </span>
          </button>`
        )
        .join('')
    );
    bosses.forEach((boss, i) => {
      const bar = this.elBossBars.children[i];
      this.paintHp(bar, boss);
      bar.classList.toggle('fallen', this.getShownHp(boss) <= 0);
      setHtml(bar.querySelector('.status-row'), formatStatusChips(boss));
    });
  }

  /** Announces that a boss entered a new phase ({ name, line }). It never blocks the battle. */
  showPhaseBanner(unit, { name, line }) {
    this.elPhaseBanner.innerHTML = `
      <img src="${this.getPortraitUrl(unit.speaksAs ?? unit.spriteKey)}" alt="" />
      <div>
        <div class="pb-kicker">${esc(unit.name)}</div>
        <div class="pb-name">${esc(name)}</div>
        ${line ? `<div class="pb-line">“${esc(line)}”</div>` : ''}
      </div>`;
    this.elPhaseBanner.classList.add('show');
    clearTimeout(this.phaseBannerTimer);
    this.phaseBannerTimer = setTimeout(() => this.hidePhaseBanner(), 2200 + (line || '').length * 35);
  }

  hidePhaseBanner() {
    this.elPhaseBanner.classList.remove('show');
  }

  /** The painted Fire Emblem banner for high-impact moments (Crits, Finishers, Boss Kills, Master/Relic Arts). */
  showCutIn(unit, skill, moment = null) {
    const isEnemy = unit.team === 'enemy';
    const useHeroMomentLine =
      Boolean(unit.heroId && moment?.voiceCategory) &&
      (!skill?.mpCost || moment.kind === 'valor' || (!skill.cutinVoiceSkill && !skill.cutinQuote));
    let picked = null;
    if (useHeroMomentLine) {
      picked = voice.pickHeroLine(unit.heroId, moment.voiceCategory);
    } else {
      const voiceSkillId = skill?.cutinVoiceSkill || skill?.id;
      picked = voiceSkillId
        ? voice.pickSkillCutIn(voiceSkillId, skill.bannerQuote || skill.cutinQuote || unit.barks?.[0])
        : null;
      if (!picked?.clipId && unit.heroId && moment?.voiceCategory) {
        picked = voice.pickHeroLine(unit.heroId, moment.voiceCategory) || picked;
      }
    }
    const quote = useHeroMomentLine
      ? picked?.text || skill?.bannerQuote || skill?.cutinQuote || unit.barks?.[0]
      : skill?.bannerQuote || picked?.text || skill?.cutinQuote || unit.barks?.[0];
    const kickerLabel = moment?.kicker || (isEnemy ? '♛ SOVEREIGN ART' : skill?.bannerQuote ? '✦ MASTER ART' : '✦ COMBAT ART');
    const art = document.getElementById('cutin-art');
    const fallbackPortrait = this.getPortraitUrl(unit.spriteKey);
    art.onerror = () => {
      art.onerror = null;
      if (fallbackPortrait && art.src !== fallbackPortrait) art.src = fallbackPortrait;
    };
    art.src = getCutInDisplaySrc(unit.spriteKey);
    document.getElementById('cutin-kicker').textContent = `${kickerLabel} · ${unit.name}`;
    document.getElementById('cutin-skill-name').textContent = (skill?.name || 'CRITICAL STRIKE').toUpperCase();
    document.getElementById('cutin-quote').textContent = quote ? `“${quote}”` : '';
    this.elCutIn.style.setProperty('--cutin-accent', moment?.accent || skill?.cutinColor || (isEnemy ? '#ff6257' : '#ffe066'));
    this.elCutIn.classList.toggle('enemy', isEnemy);
    // Restart CSS entrance & art-zoom animations cleanly on every cut-in
    clearTimeout(this.cutInHideTimer);
    this.elCutIn.classList.remove('show', 'closing');
    void this.elCutIn.offsetWidth;
    this.elCutIn.classList.add('show');
    sfx.cutin();
    if (picked?.clipId) voice.play(picked.clipId);
    else if (unit.spriteKey) sfx.speak(unit.spriteKey, 'fierce');
    let resolveSkip = null;
    const skipPromise = new Promise((res) => {
      resolveSkip = res;
    });
    const cutIn = {
      skipped: false,
      skipPromise,
      skip() {
        if (this.skipped) return;
        this.skipped = true;
        resolveSkip?.();
      },
    };
    this.activeCutIn?.skip();
    this.activeCutIn = cutIn;
    this.elCutIn.onpointerdown = () => cutIn.skip();
    return cutIn;
  }

  hideCutIn(immediate = false) {
    clearTimeout(this.cutInHideTimer);
    this.activeCutIn?.skip();
    this.activeCutIn = null;
    if (immediate) {
      this.elCutIn.classList.remove('show', 'closing');
      return;
    }
    if (!this.elCutIn.classList.contains('show')) return;
    this.elCutIn.classList.add('closing');
    this.cutInHideTimer = setTimeout(() => {
      this.elCutIn.classList.remove('show', 'closing');
    }, 150);
  }

  updateTerrainBadge(tile) {
    const world = this.game.world;
    const cell = tile && world?.getCell(tile.gx, tile.gz);
    if (!cell) return;
    const info = world.getTerrainInfo(tile.gx, tile.gz);
    const isShrine = cell.t === 'shrine';
    const surf = world.surfaces?.get(tileKey(tile.gx, tile.gz));
    const surfMeta = surf ? SURFACE_META[surf.kind] : null;
    const obj = getObjectAt(world, tile.gx, tile.gz);

    const tipParts = [
      `Elevation ${cell.h}: attacking from higher ground adds +20% physical damage; low ground suffers −15%.`,
    ];
    if (cell.t === 'shrine') tipParts.push(`Sanctuary Shrine restores +${SHRINE_HEAL} HP & +${SHRINE_MP} MP at turn start and reduces physical damage by 10%.`);
    else if (cell.t === 'stone') tipParts.push('Stone Cover reduces incoming physical damage by 10%.');
    else if (cell.t === 'bridge') tipParts.push('Bridge footing reduces incoming physical damage by 5%.');
    else if (cell.t === 'water' && surf?.kind === 'frozen') tipParts.push('Frozen Ice Bridge: temporarily walkable across water!');
    if (surfMeta) tipParts.push(`${surfMeta.icon} ${surfMeta.label} (${surf.turns}T): ${surfMeta.desc}.`);
    if (obj?.kind === 'keg') tipParts.push('💣 Explosive Aether Keg: attack or knock a foe into it to trigger a 3×3 Fire blast (26% max HP + Burn) and chain nearby kegs!');
    const { tale } = world;
    const isHere = ({ gx, gz }) => gx === tile.gx && gz === tile.gz;
    if (tale?.goal.kind === 'reach' && isHere(tale.goal)) tipParts.push('✦ The bell hangs here. A hero who ends a turn on this tile wins the battle.');
    if (tale?.forecastTiles.some(isHere)) tipParts.push('🔥 This tile catches fire when the next round begins.');
    if (obj?.kind === 'chest') tipParts.push('🎁 Battlefield Supply Chest: move any hero onto this tile to claim bonus Gold, Shards, or Battle Pouch items!');

    this.elTerrainBadge.dataset.tipTitle = `${info.label} · Elev ${cell.h}`;
    this.elTerrainBadge.dataset.tipKicker = surfMeta
      ? `${surfMeta.icon} ${surfMeta.label.toUpperCase()} SURFACE`
      : obj?.kind === 'keg'
        ? '💣 INTERACTIVE HAZARD'
        : obj?.kind === 'chest'
          ? '🎁 INTERACTIVE TREASURE'
          : 'BATTLEFIELD TERRAIN';
    this.elTerrainBadge.dataset.tipBody = tipParts.join(' ');
    this.elTerrainBadge.dataset.tipMeta = info.bonus || 'Standard tactical footing';
    this.elTerrainBadge.dataset.tipAccent = surfMeta?.color || (obj?.kind === 'keg' ? '#ff7a3c' : obj?.kind === 'chest' ? '#ffe066' : '#7ef5e8');

    setHtml(
      this.elTerrainBadge,
      `<span class="tb-loc ${isShrine ? 'shrine' : ''}">${isShrine ? '✦ ' : ''}${esc(info.label)}</span>
      <span class="tb-sep">·</span>
      <span class="tb-elev">Elev ${cell.h}</span>
      ${info.bonus ? `<span class="tb-sep">·</span><span class="tb-bonus">${esc(info.bonus)}</span>` : ''}`
    );
  }

  // =========================================================================
  // COMMAND DOCK
  // =========================================================================
  renderCommandDock() {
    const { activeUnit: u, battleEnded, dialogueActive, formationMode, commandMode, busy, moveSnapshot, valor, selectedConsumableId } = this.game;
    this.elCommandDock.classList.toggle('hidden', !u || battleEnded || dialogueActive || formationMode);
    if (!u || formationMode) return;
    if (u.team !== 'player') {
      if (this.elValorBar) setHtml(this.elValorBar, '');
      if (this.elPouchDrawer) this.elPouchDrawer.hidden = true;
      setHtml(this.elSkillInfo, `<span class="enemy-acting-msg">⚔ ${esc(u.name)} is planning their move…</span>`);
      setHtml(this.elActionRow, '');
      return;
    }

    const skillHint = u.acted ? null : this.game.skillHint;

    // Compact Shared Valor Bar + 3 Tactical Orders
    if (this.elValorBar) {
      const vPct = Math.min(100, Math.max(0, Math.round(valor || 0)));
      const orderBtns = Object.keys(VALOR_ORDERS)
        .map((id) => {
          const ord = getValorOrder(id, this.game.world);
          const ready = vPct >= ord.cost && !busy;
          const tip = tipAttrs({
            title: `${ord.icon} ${ord.name}`,
            kicker: `SQUAD VALOR ORDER · ${ord.cost} VALOR (FREE ACTION)`,
            body: ord.heals === false ? `A golden sky-strike across every foe. ${KEEPSAKES.empty_throne.text}` : ord.summary,
            meta: ready ? 'Ready to trigger without spending your hero’s turn!' : `Requires ${ord.cost} Squad Valor (currently ${vPct})`,
            accent: '#ffe066',
          });
          return `<button class="valor-btn ${ready ? 'ready' : ''}" data-valor-order="${ord.id}" ${ready ? '' : 'disabled'} ${tip}>
            ${ord.icon} <span>${esc(ord.name.split(' ')[0])}</span> <b>${ord.cost}</b>
          </button>`;
        })
        .join('');
      const meterTip = tipAttrs({
        title: `✦ Squad Valor (${vPct}/100)`,
        kicker: 'SHARED TACTICAL GAUGE',
        body: 'Builds whenever heroes deal damage, land critical hits, trigger Bond Chain Assists, or heal allies. Spend 40 / 60 / 100 Valor at any time without using your action.',
        accent: '#ffe066',
      });
      setHtml(
        this.elValorBar,
        `<div class="valor-meter" ${meterTip}>
           <span class="vm-lbl">✦ VALOR</span>
           <div class="vm-track"><div class="vm-fill" style="width:${vPct}%"></div></div>
           <span class="vm-num">${vPct}</span>
         </div>
         <div class="valor-orders">${orderBtns}</div>`
      );
    }

    const isMoving = commandMode === 'move';
    const isItem = commandMode === 'item';
    const selected = isMoving || isItem ? null : this.game.getSelectedSkill();
    if (isItem && selectedConsumableId && CONSUMABLES[selectedConsumableId]) {
      const item = CONSUMABLES[selectedConsumableId];
      setHtml(
        this.elSkillInfo,
        `<span class="si-badge heal">${renderConsumableIcon(item, 'item-svg-inline')} ${esc(item.name)}</span>
         <span class="si-text">${esc(item.desc)} <em>(Click a highlighted ally tile · Rng ${item.maxRange})</em></span>`
      );
    } else {
      const isPlain = !selected || selected.id === u.basicSkill;
      if (isPlain && skillHint) setHtml(this.elSkillInfo, this.formatSkillHint(skillHint));
      else setHtml(this.elSkillInfo, selected ? this.formatSkillInfo(u, selected) : this.formatMoveInfo(u));
    }

    // Battle Pouch Drawer (opens on clicking Pouch or when in item mode; only shows unlocked consumables)
    const { ledger } = this.game;
    const pouchCounts = ledger.world.consumables || {};
    const unlockedConsumables = Object.values(CONSUMABLES).filter((c) => ledger.isConsumableUnlocked(c.id));
    const totalPouch = unlockedConsumables.reduce((s, c) => s + (pouchCounts[c.id] || 0), 0);
    if (this.elPouchDrawer) {
      const showPouch = (this.pouchOpen || isItem) && !u.acted && !busy;
      this.elPouchDrawer.hidden = !showPouch;
      if (showPouch) {
        setHtml(
          this.elPouchDrawer,
          unlockedConsumables
            .map((c) => {
              const cnt = pouchCounts[c.id] || 0;
              const tip = tipAttrs({
                title: `${c.icon} ${c.name}`,
                kicker: `BATTLE POUCH ITEM · ×${cnt} OWNED`,
                body: c.desc,
                meta: `Range 0–${c.maxRange} · Uses hero’s action`,
                accent: '#7ef7b4',
              });
              return `<button class="pouch-btn ${isItem && selectedConsumableId === c.id ? 'active' : ''}"
                data-use-consumable="${c.id}" ${cnt > 0 ? '' : 'disabled'} ${tip}>
                <span>${renderConsumableIcon(c, 'item-svg-inline')} ${esc(c.name)}</span>
                <b class="pouch-cnt">×${cnt}</b>
              </button>`;
            })
            .join('')
        );
      }
    }

    const roman = ['', ' II', ' III'];
    const promo = u.heroId ? getHeroPromotion(u.heroId, u.branch || 0) : null;
    const skillButton = (skillId, i) => {
      const skill = getEffectiveSkill(u, skillId, this.game.world);
      if (!skill) return '';
      const rank = u.skillRanks?.[skillId] || 1;
      const isSupport = skill.target === 'ally';
      const isMaster = skillId === promo?.masterSkill;
      const isRelic = skillId === u.relicSkill;
      const isSpecial = isMaster || isRelic;
      const lacksMp = u.mp < skill.mpCost;
      const isHinted = skillHint?.skill.id === skill.id;
      const cls = [
        isSupport && 'cmd-heal', isSpecial && 'cmd-master', skill.isBorrowed && 'cmd-borrowed', selected?.id === skill.id && 'active', isHinted && 'cmd-hinted',
      ].filter(Boolean).join(' ');
      const tip = tipAttrs(getSkillTooltipData(skill, { rank, canAfford: !lacksMp, isMaster, isRelic }));
      return `
        <button class="cmd-btn ${cls}" data-cmd-skill="${skill.id}" ${u.acted || lacksMp || busy ? 'disabled' : ''} ${tip}>
          <kbd>${i + 2}</kbd>
          <span>${isRelic ? '★ ' : isSpecial ? '👑 ' : ''}${esc(skill.name)}${rank > 1 ? `<em class="cmd-rank">${roman[rank - 1]}</em>` : ''}</span>
          <span class="cmd-mp ${lacksMp ? 'short' : ''} ${skill.mpCost ? '' : 'gain'}">${
            skill.isBorrowed ? 'once' : skill.wasArt ? 'free' : skill.mpCost ? `${skill.mpCost} MP` : `+${BASIC_HIT_MP} MP`
          }</span>
        </button>`;
    };
    const canUndo = moveSnapshot && !u.acted && !busy;
    const focusMp = u.acted ? 0 : u.moved ? FOCUS_MOVE_MP : FOCUS_STAND_MP;
    const focused = [...this.elActionRow.children].indexOf(document.activeElement);
    const activeSkillIds = this.game.listCommandSkills(u);
    const moveBtnTip = tipAttrs({
      title: 'Move',
      kicker: `MOV ${getMoveRange(u, this.game.world)} · JMP ${u.stats.jmp}`,
      body: 'Choose a glowing teal tile to reposition. Stepping onto a Battlefield Chest claims its treasure automatically.',
      accent: '#56f0e4',
    });
    const pouchBtnTip = tipAttrs({
      title: '🎒 Tactical Battle Pouch',
      kicker: `${totalPouch} ITEMS AVAILABLE`,
      body: 'Use Healing Draughts, Aether Phials, Panacea Herbs, or Phoenix Plumes to revive fallen allies mid-battle.',
      accent: '#7ef7b4',
    });
    const focusBtnTip = tipAttrs({
      title: focusMp ? `Focus (+${focusMp} MP)` : 'Wait',
      kicker: 'END TURN',
      body: focusMp
        ? `End your turn without acting to recover +${focusMp} MP and keep extra Charge Time (CT) so your next turn arrives sooner.`
        : 'Finish this unit’s turn and pass priority to the next combatant on the timeline.',
      accent: '#78d8ff',
    });
    setHtml(
      this.elActionRow,
      `
      <button class="cmd-btn cmd-move ${isMoving ? 'active' : ''}" data-cmd-move="1"
        ${u.moved || busy ? 'disabled' : ''} ${moveBtnTip}>
        <kbd>1</kbd><span>${u.moved ? 'Moved ✓' : 'Move'}</span>
      </button>
      ${activeSkillIds.map((id, i) => skillButton(id, i)).join('')}
      <button class="cmd-btn cmd-pouch ${isItem || this.pouchOpen ? 'active' : ''}" data-cmd-pouch="1"
        ${u.acted || busy || totalPouch === 0 ? 'disabled' : ''} ${pouchBtnTip}>
        <kbd>I</kbd><span>🎒 Pouch</span><span class="cmd-mp free">${totalPouch}</span>
      </button>
      <button class="cmd-btn" data-cmd-undo="1" ${canUndo ? '' : 'disabled'}
        ${tipAttrs({ title: 'Undo Move', kicker: 'HOTKEY Z / RIGHT-CLICK', body: 'Return this hero to their starting tile before committing an action.', accent: '#c8d6ee' })}>
        <kbd>Z</kbd><span>Undo</span>
      </button>
      <button class="cmd-btn ${focusMp ? 'cmd-focus' : ''}" data-cmd-wait="1" ${busy ? 'disabled' : ''} ${focusBtnTip}>
        <kbd>Space</kbd><span>${focusMp ? 'Focus' : 'Wait'}</span>${
          focusMp ? `<span class="cmd-mp gain">+${focusMp} MP</span>` : ''
        }
      </button>`
    );
    // A command changes the row, and whoever steers with the keyboard should not lose the place in it.
    if (focused >= 0) this.elActionRow.children[focused]?.focus();
  }

  formatMoveInfo(u) {
    return `
      <span class="si-badge move">MOVE</span>
      <span class="si-text">Choose a glowing <b>teal tile</b> to move (MOV ${getMoveRange(u, this.game.world)}, JMP ${u.stats.jmp})${
        u.acted ? '.' : ' — or a gold-lit foe to strike!'
      }</span>`;
  }

  /** Takes the place of the words about moving, so it covers nothing and nobody has to close it. */
  formatSkillHint({ skill, target, amount }) {
    return `
      <span class="si-badge tip">Tip</span>
      <span class="si-text si-tip" role="status">You have the MP for <b>${esc(skill.name)}</b>: it could do <b>${amount}</b> damage to ${esc(target.name)}.</span>`;
  }

  formatSkillInfo(u, skill) {
    const { units, skillTargetSet } = this.game;
    const reachesSomeone = [...skillTargetSet].some(
      (key) => getSkillTargets(units, u, skill, ...parseTileKey(key)).length > 0
    );
    return `
      <span class="si-badge ${skill.target === 'ally' ? 'heal' : 'skill'}">${esc(skill.name)}</span>
      <span class="si-text">${esc(skill.desc)} <em>(${formatRange(skill)}${formatShape(skill)})</em>${
        reachesSomeone || u.acted ? '' : ' <b class="si-none">Nobody in reach.</b>'
      }</span>`;
  }

  // =========================================================================
  // COMBAT FORECAST
  // =========================================================================
  /** Shows what a click on `tile` would do. Cheap enough for every pointer move: only a new aim is calculated. */
  updateForecast(tile, clientX, clientY) {
    this.forecastPointer = [tile, clientX, clientY];
    const unit = this.game.getCommandableUnit();
    const skill = this.game.getStrike(tile);
    const aim = skill && `${unit.id} ${skill.id} ${tileKey(tile.gx, tile.gz)}`;
    if (!aim) {
      this.hideForecast();
      return;
    }
    if (aim !== this.forecastAim) {
      const html = this.formatForecast(unit, skill, tile);
      if (!html) {
        this.hideForecast();
        return;
      }
      this.forecastAim = aim;
      this.elForecast.innerHTML = html;
      this.elForecast.classList.add('show');
      this.forecastSize = { width: this.elForecast.offsetWidth, height: this.elForecast.offsetHeight };
    }
    this.placeForecast(clientX, clientY);
  }

  /** Beside the pointer, far enough away to leave the target and its neighbors in view. */
  placeForecast(clientX, clientY) {
    const width = this.forecastSize?.width || this.elForecast.offsetWidth;
    const height = this.forecastSize?.height || this.elForecast.offsetHeight;
    const onRight = clientX + FORECAST_DISTANCE + width < window.innerWidth - 8;
    const left = onRight ? clientX + FORECAST_DISTANCE : clientX - FORECAST_DISTANCE - width;
    const top = Math.max(8, Math.min(Math.max(clientY - height / 2, 8), window.innerHeight - height - 8));
    this.elForecast.style.translate = `${Math.max(8, left)}px ${top}px`;
  }

  hideForecast() {
    this.forecastAim = null;
    this.forecastSize = null;
    this.elForecast.classList.remove('show');
  }

  /**
   * Plays a skill through on cloned units & cloned grid state (never mutating live kegs/surfaces on hover!).
   * `luck` replaces the dice: 0 makes every hit critical, 1 none.
   */
  rehearseSkill(attacker, skill, { gx, gz }, luck) {
    const { units, world } = this.game;
    const copies = units.map((u) => ({
      ...u, view: null, stats: { ...u.stats }, statuses: { ...u.statuses },
      ...(u.told && { told: { ...u.told, hits: [...u.told.hits] } }),
    }));
    const actor = copies[units.indexOf(attacker)];
    const standIns = new Map([[units, copies], ...units.map((u, i) => [u, copies[i]])]);
    const simGrid = {
      w: world.w,
      d: world.d,
      weather: world.weather,
      tale: world.tale && copyTale(world.tale, standIns),
      surfaces: new Map([...(world.surfaces?.entries() || [])].map(([k, v]) => [k, { ...v }])),
      objects: (world.objects || []).map((o) => ({ ...o })),
      getCell: (x, z) => world.getCell(x, z),
      isWalkable(x, z) {
        const c = world.getCell(x, z);
        if (!c || c.blocked) return false;
        if (this.objects.some((o) => o.intact && o.kind === 'keg' && o.gx === x && o.gz === z)) return false;
        if (c.t === 'water') return this.surfaces.get(tileKey(x, z))?.kind === 'frozen';
        return true;
      },
    };
    return resolveSkill({ grid: simGrid, units: copies, attacker: actor, skill, gx, gz, rng: () => luck }).events;
  }

  formatForecast(attacker, skill, tile) {
    const world = this.game.world;
    const targets = getSkillTargets(this.game.units, attacker, skill, tile.gx, tile.gz);
    const affected = getSkillAffectedCoords(attacker, skill, tile.gx, tile.gz);
    const hitKegs = skill.target === 'enemy'
      ? affected.map(([x, z]) => getObjectAt(world, x, z, 'keg')).filter(Boolean)
      : [];
    const freezesWater = getSkillElement(skill) === 'frost' &&
      affected.some(([x, z]) => world.getCell(x, z)?.t === 'water');
    if (targets.length === 0 && hitKegs.length === 0 && !freezesWater) return '';

    const events = this.rehearseSkill(attacker, skill, tile, 1);
    const critEvents = this.rehearseSkill(attacker, skill, tile, 0);
    const critHits = critEvents.filter((event) => event.type === 'damage' && event.source === 'skill');
    const rows = targets.map(({ unit, isSplash }) => {
      const outcome = this.game.computeCombatOutcome(attacker, skill, unit, { isSplash });
      const unitEvents = events.filter((e) => e.unit?.id === unit.id);
      const own = Object.fromEntries(unitEvents.map((e) => [e.type, e]));
      const mainDmg = unitEvents.find((e) => e.type === 'damage' && e.source === 'skill');
      if (mainDmg) own.damage = mainDmg;
      if (own.phase && world.tale) {
        // A boss of a voyage has a trick, and what it does to the numbers of this blow would only confuse them.
        own.phaseName = describePhaseAhead(world, own.phase, unitEvents);
        if (own.heal?.source === 'take_back') delete own.heal;
      }
      const bonusDmg = unitEvents.filter((e) => e.type === 'damage' && e.source !== 'skill');
      const critHit = critHits.find((event) => event.unit?.id === unit.id);
      const phaseByCrit = critEvents.find((event) => event.type === 'phase' && event.unit.id === unit.id);
      const tags = listForecastTags(skill, outcome, own, outcome.critChance > 0 && phaseByCrit);
      for (const b of bonusDmg) {
        if (b.tags?.[0]) tags.push(`<span class="effect">${esc(b.tags[0])} -${b.amount}</span>`);
      }
      return { unit, isSplash, outcome, critHit, events: own, tags };
    });
    // What holds for every target is said once, at the top.
    const shared = rows.length > 1 ? rows[0].tags.filter((tag) => rows.every((row) => row.tags.includes(tag))) : [];
    const targetIds = new Set(targets.map(({ unit }) => unit.id));
    const sideEffects = events
      .filter((event) => event.unit && !targetIds.has(event.unit.id) && ['heal', 'buff', 'damage'].includes(event.type))
      .map((event) => {
        if (event.type === 'heal') return `${esc(event.unit.name)} +${event.amount} HP`;
        if (event.type === 'buff') return `${esc(event.unit.name)} gains ${event.status === 'taunt' ? 'Taunt' : 'Aegis'}`;
        return `${esc(event.unit.name)} ${esc(event.tags?.[0] || 'Blast')} -${event.amount}`;
      });
    if (hitKegs.length > 0) sideEffects.unshift(`💣 Detonates ${hitKegs.length > 1 ? `${hitKegs.length} Aether Kegs` : 'Aether Keg'} (3×3 Fire Blast)`);
    if (freezesWater) sideEffects.push('❄ Freezes water into a walkable Ice Bridge (3T)');

    return `
      <div class="fc-head"><span>${esc(skill.name)}</span>${skill.mpCost ? `<i>${skill.mpCost} MP</i>` : ''}</div>
      <div class="fc-tags">${shared.join('')}</div>
      ${rows.map((row) => this.formatForecastRow(row, shared)).join('')}
      ${sideEffects.length ? `<div class="fc-side">${sideEffects.join(' · ')}</div>` : ''}`;
  }

  formatForecastRow({ unit, isSplash, outcome, critHit, events: { damage, heal }, tags }, shared) {
    const after = (damage || heal)?.hp ?? unit.hp;
    const share = (hp) => `${(hp / unit.stats.maxHp) * 100}%`;
    const crit = damage && !damage.killed && critHit ? (critHit.killed ? '<b>KO</b>' : `-${critHit.amount}`) : null;
    let change = '<span class="fc-val none">HP full</span>';
    if (damage) change = `<span class="fc-val dmg">${damage.killed ? '<b>KO</b> ' : ''}-${damage.amount}</span>`;
    else if (heal?.amount) change = `<span class="fc-val heal">+${heal.amount}</span>`;
    else if (outcome.amount === 0 && outcome.isHeal) change = '<span class="fc-val heal">✦ BUFF</span>';
    return `
      <div class="fc-row">
        <img src="${this.getPortraitUrl(unit.spriteKey)}" alt="" />
        <span class="fc-name">${esc(unit.name)}${isSplash && damage ? ' <i>splash</i>' : ''}</span>
        ${change}
        <span class="fc-hp">
          <span class="fc-track ${heal ? 'heal' : ''}">
            <span style="width:${share(Math.max(unit.hp, after))}"></span>
            <b style="width:${share(Math.min(unit.hp, after))}"></b>
          </span>
          ${unit.hp}${after === unit.hp ? '' : ` → ${after}`} HP
        </span>
        <span class="fc-crit">${crit ? `${outcome.critChance}% crit ${crit}` : ''}</span>
        <span class="fc-tags">${tags.filter((tag) => !shared.includes(tag)).join('')}</span>
      </div>`;
  }

  // =========================================================================
  // RESULTS
  // =========================================================================
  /** Fills and opens the result window. `actions` are { id, label, run }; the first one is the main button. */
  openResult(className, html, actions) {
    this.elResultBox.className = `result-box ${className}`;
    this.elResultBox.innerHTML = `
      ${html}
      <div class="res-actions">
        ${actions
          .map(
            ({ id, label }, i) =>
              `<button id="btn-res-${id}" class="${i ? 'btn-secondary' : 'btn-primary'}">${esc(label)}</button>`
          )
          .join('')}
      </div>`;
    this.elResultBox.querySelectorAll('.res-actions button').forEach((button, i) =>
      button.addEventListener('click', () => {
        sfx.select();
        this.closePanel(this.elResultModal);
        actions[i].run();
      })
    );
    this.openPanel(this.elResultModal);
  }

  /** `def` is the chapter or contract just won, `rewardInfo` what the campaign paid for it. */
  showVictoryModal(def, rewardInfo) {
    const { encounter, campaign } = this.game;
    const { firstClear, lootItems, trophyCard } = rewardInfo;
    const isContract = encounter.kind === 'contract';
    const isArena = encounter.kind === 'arena';
    const next = isContract || isArena ? null : getNextStoryChapter(def.id);
    const nextCity = next && WORLD_CITIES.find((c) => c.spots.some((spot) => spot.chapterId === next.id));
    const canFightNext = Boolean(
      next && nextCity && !campaign.completedChapters.includes(next.id) && campaign.isCityUnlocked(nextCity.id)
    );
    const hasUpgrade = lootItems.some((id) => campaign.getItemUpgradeAdvice(id).upgradedFor.length > 0);

    const kicker = isArena
      ? `SKY-ARENA · WAVE ${rewardInfo.arenaWave} CLEARED${rewardInfo.isNewRecord ? ' ★ NEW RECORD!' : ''}`
      : isContract
        ? `${encounter.veteran ? 'VETERAN ' : ''}CONTRACT FULFILLED${firstClear ? '' : ' AGAIN'}`
        : `${def.code} ${firstClear ? 'COMPLETE' : 'WON AGAIN'}`;
    let note = '';
    if (isArena) {
      note = `<div class="res-note">🏆 Sky-Arena Best Wave: <b>Wave ${campaign.world.arenaBestWave}</b> · Keep pushing into Wave ${
        rewardInfo.arenaWave + 1
      } for larger Gold &amp; Shard payouts!</div>`;
    } else if (def.victoryNote) {
      note = `<div class="res-note finale">${esc(def.victoryNote)}${this.formatJourneyChips()}</div>`;
    } else if (firstClear && next && nextCity) {
      const place = canFightNext ? `The battle waits at ${nextCity.name}.` : `To get there: ${nextCity.unlockHint}.`;
      note = `<div class="res-note">✦ Unlocked <b>${esc(next.code)}: ${esc(next.title)}</b>. ${esc(place)}</div>`;
    } else if (firstClear && isContract && !encounter.veteran) {
      note = `
        <div class="res-note">
          ✦ The Bounty Board now offers <b>veteran terms</b>: foes gain ${VETERAN_LEVELS} levels, and the first win
          pays ${VETERAN_REWARD_MULT} times as much.
        </div>`;
    }

    this.openResult(
      `victory ${def.victoryNote ? 'finale' : ''}`,
      `
      <div class="res-kicker">${esc(kicker)}</div>
      <h2 class="res-title">${esc(def.victoryTitle || 'Victory Achieved')}</h2>
      <p class="res-sub">${esc(def.title)}</p>
      ${isContract ? `<p class="res-turns">${this.formatTurnRecord()}</p>` : ''}
      <div class="res-tiles">${this.formatRewardTiles(rewardInfo)}</div>
      ${
        rewardInfo.mvp
          ? `<div class="res-mvp-card">
               <img src="${this.getPortraitUrl(HERO_DEFS[rewardInfo.mvp.heroId]?.spriteKey || 'tala', 'happy')}" alt="" />
               <div class="rmc-body">
                 <div class="rmc-kicker">🏆 BATTLE MVP · +${rewardInfo.mvp.bonusSp} SP · +${rewardInfo.mvp.bonusExp} EXP</div>
                 <strong>${esc(rewardInfo.mvp.name)}</strong>
                 <span>${rewardInfo.mvp.damage} DMG${rewardInfo.mvp.healing ? ` · ${rewardInfo.mvp.healing} HEAL` : ''}${rewardInfo.mvp.kills ? ` · ${rewardInfo.mvp.kills} KOs` : ''}</span>
               </div>
             </div>`
          : ''
      }
      ${
        rewardInfo.milestonesEarned?.length
          ? rewardInfo.milestonesEarned
              .map(
                (m) =>
                  `<div class="res-note finale">🏆 Sky-Arena Wave ${m.wave} Milestone — <b>${esc(m.title)}</b>: ${esc(m.summary)}!</div>`
              )
              .join('')
          : ''
      }
      ${
        rewardInfo.bonusObjective
          ? `<div class="res-note finale">✦ Bonus Objective Cleared: <b>${esc(rewardInfo.bonusObjective.label)}</b> (+${rewardInfo.bonusObjective.gold} G · +${rewardInfo.bonusObjective.shards} Shard · +${rewardInfo.bonusObjective.sp} SP)!</div>`
          : ''
      }
      ${
        lootItems.length || trophyCard
          ? `<div class="res-finds">
              ${trophyCard ? this.triad.renderCardHTML(trophyCard, { mini: true, badgeText: 'TROPHY' }) : ''}
              <div class="res-loot">${lootItems.map((id) => this.formatLootItem(id)).join('')}</div>
            </div>`
          : ''
      }
      <div class="res-party">${this.formatPartyProgress()}</div>
      ${
        rewardInfo.reserveUpdates?.length
          ? `<div class="res-note">🏕 Reserve Bench rested (+35% HP / +40% MP) &amp; gained +${rewardInfo.reserveUpdates[0].exp} EXP (${rewardInfo.reserveUpdates
              .map((r) => `${HERO_DEFS[r.heroId].name.split(' ')[0]}${r.leveledUp ? ` ▲Lv.${r.newLevel}` : ''}`)
              .join(', ')}).</div>`
          : ''
      }
      ${note}`,
      [
        ...(isArena
          ? [
              {
                id: 'arena-next',
                label: `⚔ Advance to Wave ${rewardInfo.arenaWave + 1}`,
                run: () => this.game.startArenaWave(rewardInfo.arenaWave + 1, { party: encounter.party }),
              },
            ]
          : []),
        { id: 'camp', label: '🗺 Return to Open World', run: () => this.game.openCamp() },
        ...(isArena
          ? []
          : [
              canFightNext
                ? { id: 'next', label: `⚔ Next Battle: ${next.code}`, run: () => this.game.startChapter(next.id) }
                : { id: 'replay', label: '↺ Replay Battle', run: () => this.game.restartEncounter() },
            ]),
        ...(hasUpgrade ? [{ id: 'party', label: '🛡 Party & Gear', run: () => this.game.openCamp('party') }] : []),
      ]
    );
    sfx.coin();
    countUp(this.elResultBox);
  }

  formatRewardTiles({ goldEarned, shardsEarned, repEarned, spGrants }) {
    const baseSp = spGrants ? Math.max(0, ...Object.values(spGrants)) : 0;
    return [
      ['🪙', goldEarned, 'Gold'],
      ['💎', shardsEarned, 'Shards'],
      ['★', repEarned, 'Reputation'],
      ['✦', baseSp, 'SP / Hero'],
    ]
      .filter(([, amount]) => amount > 0)
      .map(
        ([icon, amount, label]) =>
          `<div class="res-tile"><b>${icon} +<span data-count-to="${amount}">${amount}</span></b>${label}</div>`
      )
      .join('');
  }

  formatLootItem(itemId) {
    const { campaign } = this.game;
    const item = ITEMS[itemId];
    const level = campaign.getItemUpgradeLevel(itemId);
    const [best] = campaign.getItemUpgradeAdvice(itemId).upgradedFor;
    return `
      <div class="res-loot-item rarity-${item.rarity}">
        ${renderItemBadge(item, 'sm')}
        <div class="rli-body">
          <div class="rli-name">
            ${esc(item.name)}${formatUpgradeLevel(level)}
            ${best ? `<span class="rli-for">▲ Upgrade for ${esc(best.name)}</span>` : ''}
          </div>
          <div class="rli-stats">${formatStatChips(getUpgradedItemStats(itemId, level))}</div>
        </div>
      </div>`;
  }

  formatTurnRecord() {
    const { playerTurns } = this.game;
    const best = this.previousBestTurns;
    if (!best) return `Won in ${playerTurns} hero turns`;
    return playerTurns < best
      ? `Won in ${playerTurns} hero turns · <b>✦ New best (was ${best})</b>`
      : `Won in ${playerTurns} hero turns · your best is ${best}`;
  }

  formatPartyProgress() {
    const { units, campaign } = this.game;
    return units
      .filter((u) => u.heroId)
      .map((u) => {
        const progress = campaign.heroes[u.heroId];
        const gained = progress.level - this.levelsAtStart[u.heroId];
        const toNext = isMaxLevel(progress)
          ? 'highest level'
          : `${progress.exp}% of the way to level ${progress.level + 1}`;
        return `
          <div class="res-hero ${u.alive ? '' : 'fallen'}" title="${esc(u.name)}: ${toNext}">
            <img src="${this.getPortraitUrl(u.spriteKey)}" alt="${esc(u.name)}" />
            <span class="res-level ${gained ? 'up' : ''}">Lv.${progress.level}${gained ? ` ▲${gained}` : ''}</span>
            <span class="bar-track"><span class="bar-fill exp" style="width:${getExpShare(progress)}%"></span></span>
          </div>`;
      })
      .join('');
  }

  /** How far the whole adventure has come, for the end of a story. */
  formatJourneyChips() {
    const { campaign } = this.game;
    const islands = WORLD_CITIES.filter((c) => campaign.isCityUnlocked(c.id)).length;
    const chips = [
      `🗺 ${islands}/${WORLD_CITIES.length} islands`,
      `⚔ ${campaign.getClearedContractCount()}/${CONTRACTS.length} contracts`,
      `🃏 ${campaign.getUniqueTriadCardCount()}/${TRIAD_CARD_ORDER.length} cards`,
      `🏆 ${campaign.world.achievements.length}/${ACHIEVEMENTS.length} feats`,
    ];
    return `<div class="res-journey">${chips.map((chip) => `<span>${chip}</span>`).join('')}</div>`;
  }

  showDefeatModal(def) {
    const hint = this.getDefeatHint();
    this.openResult(
      'defeat',
      `
      <div class="res-kicker">${esc(def.code)}</div>
      <h2 class="res-title">Company Fallen</h2>
      <p class="res-sub">${esc(def.title)}</p>
      <div class="res-note">${esc(hint.text)}</div>
      ${this.formatEasierMode()}`,
      [
        { id: 'retry', label: '↺ Retry Battle', run: () => this.game.restartEncounter() },
        ...(hint.gear ? [{ id: 'party', label: '🛡 Party & Gear', run: () => this.game.openCamp('party') }] : []),
        { id: 'camp', label: '🗺 Return to Open World', run: () => this.game.openCamp() },
      ]
    );
  }

  /** Only the settings name the modes, and whoever has just lost is the one who should hear of the easier one. */
  formatEasierMode() {
    const { story } = DIFFICULTY_MODES;
    if (this.game.campaign.getDifficulty() === story) return '';
    return `<p class="res-sub">Here for the story? Pick <b>${esc(story.name)}</b> under Difficulty in the settings: foes are weaker, and you can change back at any time.</p>`;
  }

  /** The most useful thing to try before the next attempt: gear, then levels, then tactics. */
  getDefeatHint() {
    const { campaign, units } = this.game;
    const party = units.filter((u) => u.heroId);
    const foes = units.filter((u) => u.team === 'enemy');
    const poorlyEquipped = party.find((u) => campaign.inventory.some((id) => this.isUpgradeFor(u.heroId, id)));
    if (poorlyEquipped) {
      return {
        gear: true,
        text: `There is better gear for ${poorlyEquipped.name} in your satchel. Put it on before you return.`,
      };
    }
    const averageLevel = (list) => list.reduce((sum, u) => sum + u.level, 0) / list.length;
    if (averageLevel(foes) > averageLevel(party)) {
      return {
        text:
          'These foes outrank you. ' +
          'Contracts on the Bounty Boards pay gold for gear and make your heroes stronger.',
      };
    }
    return { text: DEFEAT_TIPS[Math.floor(Math.random() * DEFEAT_TIPS.length)] };
  }
}
