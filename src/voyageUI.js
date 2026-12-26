// The Endless Sky: every screen of a voyage but the battle and the card table. An evening by the fire: Lola Sabel tells, two children
// interrupt, and what they hear lies on paper before the painting of the place.
//
// The rules are in src/voyage. This file shows the run that is stored in `campaign.world.voyage`, hands every choice to a function of
// src/voyage/run.js, stores what comes back and shows that. There is one method per step of a run (STEPS), so a step can change its
// looks without the others noticing. A method returns a page: { className, painting, at, music, faces, html }.
//
// render() may be called at any time. A page that lies there already is only patched, so focus and scrolling stay where they are.

import { BATTLE_WEATHERS } from './data/battleWeather.js';
import { renderConsumableIcon, renderItemSvg } from './data/itemIcons.js';
import { ENEMY_ARCHETYPES, HERO_DEFS } from './data/roster.js';
import { CONSUMABLES } from './data/runes.js';
import { CAPTAIN_AURAS } from './data/skillTrees.js';
import { TRIAD_CARDS, getActiveRules } from './data/triad.js';
import { BOSSES } from './data/voyage/bosses.js';
import { BENCH_HEAL, CREW_SIZE, SMALLEST_HAND, TEA_PRICE } from './data/voyage/dials.js';
import { VOYAGE_EVENTS } from './data/voyage/events.js';
import { FIRST_TIME, GREETING, HOT_SOUP, INTERRUPTIONS, SHOP_ROOMS, STOP_WORDS } from './data/voyage/fireside.js';
import { KEEPSAKES } from './data/voyage/keepsakes.js';
import { LAID_CARDS, isOnlyWeather } from './data/voyage/laidCards.js';
import { CARD_BUYBACK, MERCHANTS, SOUP_HEAL } from './data/voyage/merchants.js';
import { TRUE_PAGES } from './data/voyage/pages.js';
import { ENDINGS, FIRE_TALE, PAUSE, REGION_LINES, RETELLING, TREASURE_LINE } from './data/voyage/tales.js';
import { TWISTS, holdsWeather } from './data/voyage/twists.js';
import { WINDS } from './data/voyage/winds.js';
import { music } from './music.js';
import { prefersReducedMotion } from './settings.js';
import { sfx } from './sfx.js';
import { getPartyAura } from './voyage/battleBuilder.js';
import {
  DUEL_HAND, canEmbroider, canLoseCard, countCards, getKeepsakes, getLayLimit, getThread, hasKeepsake, isDuelHand, listHand,
  suggestDuelHand,
} from './voyage/cargo.js';
import { canBond, getCaptain, suggestParty } from './voyage/crew.js';
import { listDuelDeeds, setDuelTable } from './voyage/duels.js';
import { isVoyageOpen, listSailors } from './voyage/entrance.js';
import { openStream, rollSeed, shuffle } from './voyage/random.js';
import { PAGE_COUNT, describeEnding, getDailyState, getPlace, getShareText, isTold, rememberSeen } from './voyage/results.js';
import { COLUMNS, FIRST_COLUMN, REGION_COUNT, getStopNumber, listNextStops } from './voyage/route.js';
import {
  answerEvent, beginBattle, buy, canLeave, choose, getFireHealing, leaveStop, listGoods, restAtFire, resumeRun, sailTo, sellCard,
  settleDuel, sitDown, startDaily, startRun, turnHome,
} from './voyage/run.js';
import { getRegion, listFoes } from './voyage/stops.js';
import { describeEvent, describeGain, tellConditions, tellStop } from './voyage/telling.js';
import { getSailorVitals } from './voyage/tellersStats.js';
import { formatDateKey, formatWind, getDateKey, getWhim, getWhimById, getWindRules } from './voyage/winds.js';
import { getWayTo, layOutChart, renderInk, renderSign, renderTrail, toPath } from './voyageChart.js';
import { ROMAN, esc, formatPoints, refreshFaces, renderFace } from './voyageSign.js';

const CAMPFIRE = { painting: './assets/cg_campfire_bonds.jpg', at: '100% 100%' };
const FINALE = { painting: './assets/cg_finale_free_skies.jpg', at: '50% 20%' };
const CARD_ROOM = './assets/interior_sable_cards.jpg';
const SAIL_MS = 1150; // from one stop to the next
const FADE_MS = 900; // from one painting to the next
const SHAKY = 0.35; // below this share of health the children worry
const WORN = 0.7;
const STOP_COUNT = REGION_COUNT * COLUMNS;
const MOST_STARS = 4;
const RARITY_WORDS = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', great: 'Great' };
const BARS = {
  buttons: 'Not enough buttons', cards: `The last ${SMALLEST_HAND} cards stay with you`, enough: 'That is enough of that',
};
/** What a decision sounds like, by the kind of question (src/voyage/asks.js). */
const ASK_SOUNDS = { keepsake: 'secret', card: 'cardPlace', thread: 'equip', lose: 'cardPlace', bond: 'levelUp', double: 'cardDraw' };

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const toPercent = (share) => `${Math.round(share * 100)}%`;
const firstName = (heroId) => HERO_DEFS[heroId].name.split(' ')[0];
const getRank = (heroId) => HERO_DEFS[heroId].title.split(' · ')[0];
const faceOf = (heroId) => HERO_DEFS[heroId].spriteKey;
const countIn = (list, value) => list.filter((entry) => entry === value).length;
const hint = (text) => `title="${esc(text)}"`;

const BUTTON_ICON = renderSign('m', 'vg-button-icon');
/** A price or a pay in buttons. `n` may carry its sign. */
const renderButtons = (n) => `<span class="vg-buttons" aria-label="${n} buttons">${BUTTON_ICON}<b>${n}</b></span>`;

const renderGo = (action, label, { isReady = true } = {}) =>
  `<button class="btn-primary vg-go" ${action} ${isReady ? 'data-default' : 'disabled'}>${label}</button>`;
const renderQuiet = (action, label, { isReady = true } = {}) => `<button class="vg-quiet" ${action} ${isReady ? '' : 'disabled'}>${label}</button>`;
const renderActions = (...buttons) => `<footer class="vg-actions">${buttons.join('')}</footer>`;

const renderKeepsakeRow = (ids) =>
  `<div class="vg-row keepsakes">${ids
    .map((id) => `<span ${hint(`${KEEPSAKES[id].name}: ${KEEPSAKES[id].text}`)}>${renderItemSvg(KEEPSAKES[id].icon, 'vg-icon')}</span>`)
    .join('')}</div>`;

/** What a card does when it is laid on the chart. The line of a figure only speaks, so its name is added. */
function describeLaid(cardId) {
  const { kind, line, archetype } = LAID_CARDS[cardId];
  return kind === 'figure' ? `${line} ${ENEMY_ARCHETYPES[archetype].name} fights on your side.` : line;
}

/** Whether a card would do nothing in the battle that waits here. */
const isInVain = (run, cardId) => holdsWeather(run.stop.twist) && isOnlyWeather(cardId);

// =========================================================================
// BUTTONS: what a click does, by the data attribute of the button (whose value is passed on)
// =========================================================================
const CLICKS = {
  // By the fire
  wish: (ui, kind) => ui.changeTable({ wish: kind }),
  wind: (ui, step) => ui.changeWind(Number(step)),
  sailor: (ui, heroId) => ui.toggleSailor(heroId),
  begin: (ui) => ui.begin(),
  goOn: (ui, kind) => ui.goOn(kind),
  notTonight: (ui) => ui.goHome(),
  openBook: (ui) => ui.openBook(),
  bookTab: (ui, tab) => ui.changePick({ tab }, 'open'),
  closeBook: (ui) => ui.closeBook(),
  copyLine: (ui) => ui.copyLine(),
  // On every page of a tale
  satchel: (ui) => ui.openSatchel(),
  pause: (ui) => ui.askToLeave(),
  settings: (ui) => ui.ui.openSettings(),
  leaveStop: (ui) => ui.change(leaveStop(ui.run), 'footstep'),
  // Questions
  take: (ui, id) => ui.changePick({ taken: ui.pick.taken === id ? null : id }, 'cardPick'),
  friend: (ui, heroId) => ui.toggleFriend(heroId),
  confirm: (ui) => ui.answerAsk(ui.pick.taken ?? ui.pick.pair),
  none: (ui) => ui.answerAsk(null),
  // Steps
  sail: (ui, lane) => ui.sail(Number(lane)),
  showChart: (ui) => ui.showChart(),
  hearRetelling: (ui) => ui.hearRetelling(),
  resting: (ui, heroId) => ui.changePick({ resting: heroId }),
  lay: (ui, cardId) => ui.toggleLaid(cardId),
  weather: (ui, weather) => ui.changePick({ weather: weather || null }, 'wind'),
  fight: (ui) => ui.fight(),
  answer: (ui, index) => ui.change(answerEvent(ui.run, Number(index)), 'open'),
  duelCard: (ui, cardId) => ui.toggleDuelCard(cardId),
  duelSlot: (ui, slot) => ui.changePick({ hand: ui.getDuelHand().toSpliced(Number(slot), 1) }, 'cardPick'),
  playDuel: (ui) => ui.playDuel(),
  good: (ui, good) => ui.changePick({ good: ui.pick.good === good ? null : good }, 'cardPick'),
  buy: (ui, good) => ui.buy(...good.split('/')),
  selling: (ui) => ui.changePick({ isSelling: !ui.pick.isSelling, good: null, taken: null }),
  sell: (ui, cardId) => ui.sell(cardId),
  rest: (ui) => ui.change(restAtFire(ui.run, { choice: 'rest' }), 'heal'),
  embroider: (ui) => {
    ui.sewn = ui.pick.taken;
    ui.change(restAtFire(ui.run, { choice: 'embroider', card: ui.sewn }), 'equip');
  },
  tellStory: (ui) => ui.change(restAtFire(ui.run, { choice: 'story', heroes: ui.pick.pair }), 'levelUp'),
  evening: (ui, evening) => ui.changePick({ evening, taken: null, pair: [] }),
  homeCard: (ui, cardId) => ui.changePick({ homeCard: ui.pick.homeCard === cardId ? null : cardId }, 'cardPick'),
  again: (ui) => ui.close({ isAgain: true }),
  goodNight: (ui) => ui.close({ isAgain: false }),
};

/** The method that builds the page of each step of a run. A battle has none: src/game.js shows it. A match lies over its page. */
const STEPS = {
  gift: 'buildGift',
  chart: 'buildChart',
  prepare: 'buildPreparation',
  reward: 'buildReward',
  event: 'buildEvent',
  duel: 'buildDuel',
  match: 'buildDuel',
  merchant: 'buildMerchant',
  treasure: 'buildTreasure',
  fire: 'buildCampfire',
  ended: 'buildEnding',
};

export class VoyageUI {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;

    this.view = null; // 'fireside', 'tale' or 'book'; null means the tale if there is one
    this.kind = 'tale'; // which tale is being told: 'tale', or 'daily' for tonight's
    this.cameFrom = 'map'; // the camp mode to go back to
    this.table = null; // what is chosen before a tale begins: { wish, wind, crew }
    this.pick = {}; // what is chosen on the page that is shown, forgotten with it
    this.isPeeking = false; // at the chart, in the middle of a stop
    this.heard = null; // the lost battle whose “That is not how it went!” has been read
    this.drawnRegion = null; // the region whose chart has been drawn before the player's eyes
    this.sewn = null; // the card that got its thread at the last fire, to be admired
    this.isSailing = false;

    this.root = null;
    this.shown = { key: null, html: '', painting: '', className: '' };
    this.paperSize = new ResizeObserver(() => this.layChart());
    window.addEventListener('keydown', (e) => this.handleKey(e));
  }

  get campaign() {
    return this.game.campaign;
  }

  get records() {
    return this.campaign.world.voyage.records;
  }

  /** The tale that is being told, or null. */
  get run() {
    return this.campaign.world.voyage[getPlace(this.kind)];
  }

  get dailyState() {
    return getDailyState(this.campaign.world.voyage, getDateKey());
  }

  // =========================================================================
  // COMING AND GOING
  // =========================================================================
  /** From the sky map or from the camp. `where` is 'fire', or 'tale' to go on at once. */
  visit(where = 'fire') {
    if (!isVoyageOpen(this.campaign)) return;
    sfx.open();
    this.cameFrom = this.ui.worldUI.mode === 'map' ? 'map' : 'city';
    this.ui.cutscene.playScreenTransition('The Endless Sky', () => {
      sfx.campfireCrackle();
      if (where === 'tale' && this.campaign.world.voyage.run) this.enterTale('tale');
      else this.enterFireside();
      this.changeMode('voyage');
    });
  }

  /** Back to where the player came from. */
  goHome() {
    sfx.close();
    this.ui.cutscene.playScreenTransition('Good night', () => {
      this.view = null;
      this.changeMode(this.cameFrom);
    });
  }

  changeMode(mode) {
    this.ui.worldUI.mode = mode;
    this.ui.worldUI.render();
  }

  enterFireside() {
    this.view = 'fireside';
    this.isPeeking = false;
    this.table = null;
  }

  /** Opens a tale where it was left. A battle or a game of cards that nobody finished begins again from its preparation. */
  enterTale(kind) {
    this.view = 'tale';
    this.kind = kind;
    const { run } = this;
    if (!run || this.ui.triad.match?.isGuest) return; // while the cards lie on the table nothing is interrupted
    const resumed = resumeRun(run);
    if (resumed !== run) this.store(resumed);
  }

  goOn(kind) {
    this.isPeeking = false;
    this.enterTale(kind);
    this.show('open');
  }

  /** The game opens the voyage after a battle and in a preview, without saying which tale it was. */
  settleView() {
    if (this.view === 'fireside' || this.view === 'book') return;
    const { voyage } = this.campaign.world;
    const kind = [this.kind, 'tale', 'daily'].find((name) => voyage[getPlace(name)]);
    if (kind) this.enterTale(kind);
    else this.enterFireside();
  }

  store(run) {
    this.campaign.world.voyage[getPlace(this.kind)] = run;
    this.campaign.save();
  }

  /** Takes the next state of the run. If it is the old one, what the player wanted is not possible. */
  change(next, sound = 'select') {
    if (next === this.run) {
      sfx.error();
      return;
    }
    this.store(next);
    this.show(sound);
  }

  // =========================================================================
  // LAYING A PAGE ON THE TABLE
  // =========================================================================
  /** Shows the page that is due, with a sound of src/sfx.js. */
  show(sound = null) {
    if (sound) sfx[sound]();
    this.render(this.ui.elCampBody);
  }

  /** Changes a choice on the page that is shown. */
  changePick(change, sound = 'select') {
    Object.assign(this.pick, change);
    this.show(sound);
  }

  /** Called by the open world while its mode is 'voyage'. */
  render(host) {
    this.settleView();
    if (!this.root?.isConnected) this.buildRoot(host);
    const { key, build } = this.findPage();
    if (this.shown.key !== key) this.pick = {};
    const page = build();
    this.game.spriteBank?.ensureReady?.(page.faces ?? []).then(() => this.refreshFaces());
    music.play(page.music ?? 'bond_camp', { preserveJukebox: true });
    this.shown.className = page.className;
    this.hangPainting(page);
    this.layPage(key, page);
    this.layChart();
  }

  buildRoot(host) {
    this.root = document.createElement('div');
    this.root.className = 'voyage';
    this.root.innerHTML = `
      <div class="vg-paintings" aria-hidden="true"></div>
      <div class="vg-firelight" aria-hidden="true"></div>
      <div class="vg-stage"></div>`;
    this.root.addEventListener('click', (e) => this.handleClick(e));
    this.shown = { key: null, html: '', painting: '', className: '' };
    this.drawnRegion = null;
    host.replaceChildren(this.root);
    // Whoever speaks on most of the pages. Cutting a portrait out of its sheet takes a moment.
    this.game.spriteBank?.ensureReady?.(['lola_sabel', 'amihan', 'teo', ...(this.run?.crew ?? []).map(faceOf)]);
  }

  /** The page that is due, as { key, build }. A new key is a new page; with the same key only the changes are patched in. */
  findPage() {
    if (this.view === 'book') return { key: 'book', build: () => this.buildBook() };
    if (this.view === 'fireside') return { key: 'fireside', build: () => this.buildFireside() };
    const { run } = this;
    const place = this.getPlaceKey();
    if (this.isPeeking) return { key: `${place}/peek`, build: () => this.buildChart(run) };
    if (run.step === 'prepare' && run.attempt > 0 && this.heard !== place) return { key: `${place}/retelling`, build: () => this.buildRetelling(run) };
    const { answer, stays, done } = run.stop ?? {};
    const asked = run.asks.map(({ kind, options }) => `${kind}:${options ?? ''}`).join('/');
    return { key: [place, run.step, answer, stays, done, asked].join('/'), build: () => this[STEPS[run.step]](run) };
  }

  getPlaceKey() {
    const { run } = this;
    return `${run.kind}/${run.seed}/${getStopNumber(run)}/${run.attempt}`;
  }

  /** The painting behind the page. A new one fades in over the old one as soon as all of it is there. */
  async hangPainting({ painting, at = '50% 50%', className }) {
    const { root } = this;
    if (this.shown.painting === painting) {
      root.dataset.page = className;
      return;
    }
    this.shown.painting = painting;
    const image = new Image();
    image.fetchPriority = 'high'; // a page opened right after the game started stands in line behind a hundred other pictures
    Object.assign(image, { src: painting, alt: '', draggable: false });
    image.style.objectPosition = at;
    await image.decode().catch(() => {}); // without its painting a page can still be read
    if (this.root !== root || this.shown.painting !== painting) return; // another page has come in the meantime
    const wall = root.querySelector('.vg-paintings');
    const old = [...wall.children];
    root.dataset.page = this.shown.className;
    wall.append(image);
    setTimeout(() => old.forEach((other) => other.remove()), prefersReducedMotion() ? 0 : FADE_MS);
  }

  layPage(key, { html, className }) {
    const stage = this.root.querySelector('.vg-stage');
    if (this.shown.key !== key) {
      const page = document.createElement('div');
      page.className = `vg-page ${className} arriving`;
      page.tabIndex = -1;
      page.innerHTML = html;
      stage.replaceChildren(page);
      page.focus({ preventScroll: true });
    } else if (this.shown.html !== html) {
      this.patchPage(stage.firstElementChild, html);
    }
    Object.assign(this.shown, { key, html });
  }

  /** Replaces the content of the page without moving anything the player looks at. */
  patchPage(page, html) {
    page.classList.remove('arriving');
    const listScrollers = () => [page, ...page.querySelectorAll('[data-scrolls]')];
    const scrolled = listScrollers().map(({ scrollTop, scrollLeft }) => ({ scrollTop, scrollLeft }));
    const focused = page.contains(document.activeElement) ? this.getSelector(document.activeElement) : null;
    page.innerHTML = html;
    listScrollers().forEach((el, i) => Object.assign(el, scrolled[i]));
    const again = focused && page.querySelector(focused);
    (again && !again.disabled ? again : page).focus({ preventScroll: true });
  }

  /** Finds a button again after its page was patched. */
  getSelector({ dataset }) {
    const name = Object.keys(dataset).find((key) => key in CLICKS);
    if (!name) return null;
    return `[data-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}="${CSS.escape(dataset[name])}"]`;
  }

  /** Portraits are cut out of their sheets when they are first needed, and until then their place is empty. */
  refreshFaces(host = this.root) {
    refreshFaces(this.ui, host);
  }

  // =========================================================================
  // PARTS OF MANY PAGES
  // =========================================================================
  renderFace(spriteKey, options) {
    return renderFace(this.ui, spriteKey, options);
  }

  /** Somebody at the fire says something. */
  renderSpeech(who, line, cls) {
    return `<div class="vg-speech ${cls}">${this.renderFace(who)}<p>${esc(line)}</p></div>`;
  }

  /** The slim line on top of every page of a tale: where the ship is, what is in the purse, and the way out. */
  renderBar() {
    const { run } = this;
    const stop = getStopNumber(run);
    const tale = run.kind === 'daily' ? `Tonight’s tale, ${formatDateKey(run.dateKey)}` : formatWind(run.wind);
    const retold = getWindRules(run.wind).retellings === 0
      ? 'With this wind a lost battle ends the tale.'
      : run.retellings > 0 ? 'So often a lost battle can be taken back.' : 'The next lost battle ends the tale.';
    const asleep = run.asleep.length;
    return `
      <header class="vg-bar">
        <div class="vg-where">
          <strong>${esc(getRegion(run).name)}</strong>
          <span>${stop === 0 ? `${STOP_COUNT} stops ahead` : `Stop ${stop} of ${STOP_COUNT}`}<i> · ${esc(tale)}</i></span>
        </div>
        ${this.renderCarried(run)}
        <span class="vg-count" ${hint('Out here everything is paid in buttons.')}>${BUTTON_ICON}<b>${run.buttons}</b><i>${run.buttons === 1 ? 'button' : 'buttons'}</i></span>
        <span class="vg-count ${run.retellings === 0 ? 'none' : ''}" ${hint(retold)}>
          <b>↺ ${run.retellings}</b><i>${run.retellings === 1 ? 'telling left' : 'tellings left'}</i>
        </span>
        <button class="vg-tool" data-satchel="" aria-label="Satchel: ${plural(countCards(run), 'card')}" ${hint('Cards, keepsakes and the pouch (C)')}>
          ${renderItemSvg('ivory_triad_deck', 'vg-icon')}<span>Satchel<small>${plural(countCards(run), 'card')}${asleep > 0 ? `, ${asleep} asleep` : ''}</small></span>
        </button>
        <button class="vg-tool slim" data-settings="" aria-label="Settings" ${hint('Sound and settings')}><svg><use href="#icon-settings" /></svg></button>
        <button class="vg-tool slim" data-pause="" ${hint('The rest tomorrow (Esc)')}>Leave</button>
      </header>`;
  }

  /** The keepsakes on board, small, in the line on top. On a phone they are only in the satchel. */
  renderCarried(run) {
    const ids = getKeepsakes(run);
    if (ids.length === 0) return '';
    const icons = ids.map((id) => `<span role="img" aria-label="${esc(KEEPSAKES[id].name)}" ${hint(`${KEEPSAKES[id].name}: ${KEEPSAKES[id].text}`)}>${renderItemSvg(KEEPSAKES[id].icon, 'vg-icon')}</span>`);
    return `<div class="vg-carried">${icons.join('')}</div>`;
  }

  /** Health and MP of a hero, measured with the kit of the tale, and in a party with what its captain gives. */
  renderVitals(heroId, captainAura = null) {
    const shares = this.run.vitals[heroId];
    const { hp, maxHp, mp, maxMp } = getSailorVitals(this.run, heroId, captainAura);
    const tone = shares.hp < SHAKY ? 'low' : shares.hp < WORN ? 'worn' : '';
    return `
      <span class="vg-vitals ${tone}" ${hint(`Health ${hp} of ${maxHp}, MP ${mp} of ${maxMp}`)}>
        <span class="vg-hp"><i style="width:${toPercent(shares.hp)}"></i></span><small>${hp}</small>
        <span class="vg-mp"><i style="width:${toPercent(shares.mp)}"></i></span>
      </span>`;
  }

  /** The five in a row, only to look at. */
  renderCrew() {
    const { run } = this;
    const sailors = run.crew.map((id) => {
      const flag = id === getCaptain(run) ? ` <em ${hint('The captain')}>⚑</em>` : '';
      return `<div class="vg-sailor">${this.renderFace(faceOf(id))}<span><b>${esc(firstName(id))}${flag}</b>${this.renderVitals(id)}</span></div>`;
    });
    return `<div class="vg-crew">${sailors.join('')}</div>`;
  }

  /** A keepsake as a paper tag. With `attr` it is a button, without it is only shown. */
  renderKeepsake(id, { attr = '', isChosen = false, isOff = false, price = null, note = '' } = {}) {
    const { name, icon, rarity, text, goesWith } = KEEPSAKES[id];
    const owned = this.view === 'tale' ? getKeepsakes(this.run) : [];
    const friends = goesWith.map((other) => (owned.includes(other) ? `<b>${esc(KEEPSAKES[other].name)}</b>` : esc(KEEPSAKES[other].name)));
    const tag = attr ? 'button' : 'div';
    return `
      <${tag} class="vg-tag ${rarity} ${isChosen ? 'chosen' : ''}" ${attr && `type="button" ${attr} aria-pressed="${isChosen}" ${isOff ? 'disabled' : ''}`}>
        <span class="vg-tag-icon">${renderItemSvg(icon, 'vg-icon')}</span>
        <strong>${esc(name)}</strong>
        <small class="vg-rarity">${RARITY_WORDS[rarity]}</small>
        <span class="vg-tag-text">${esc(text)}</span>
        ${friends.length > 0 ? `<span class="vg-tag-friends">Goes well with ${friends.join(' and ')}</span>` : ''}
        ${price === null ? '' : renderButtons(price)}
        ${note && `<span class="vg-tag-note">${esc(note)}</span>`}
      </${tag}>`;
  }

  /** A card as it looks at every table of the game, with its golden threads. */
  renderCard(id, { attr = '', isChosen = false, isOff = false, isMuted = false, badge = '', says = '' } = {}) {
    return this.ui.triad.renderCardHTML(id, {
      owner: isMuted ? 'muted' : 'player',
      selected: isChosen,
      badgeText: badge,
      clickableAttr: attr && `${attr} aria-pressed="${isChosen}" ${isOff ? 'disabled' : ''} ${says && hint(says)}`,
      thread: this.view === 'tale' && this.run.hand[id] ? getThread(this.run, id) : null,
      lazy: true,
    });
  }

  /** A card and the line about what it does on the chart. */
  renderCardWithLine(id, options = {}) {
    return `<div class="vg-card-line ${options.isChosen ? 'chosen' : ''}">${this.renderCard(id, options)}<p>${esc(describeLaid(id))}</p></div>`;
  }

  /** The hand to choose from. `look` gets an entry of `listHand` and says how the card is shown. */
  renderHand(action, look, { isWeakFirst = false } = {}) {
    const hand = isWeakFirst ? listHand(this.run).reverse() : listHand(this.run);
    const cards = hand.map((card) => this.renderCard(card.id, { attr: `data-${action}="${card.id}" data-nth`, isMuted: card.awake === 0, ...look(card) }));
    return `<div class="vg-hand" data-scrolls>${cards.join('')}</div>`;
  }

  /** The hand when one card has to go. That is seldom the best one. */
  renderCardsToLose() {
    const look = ({ id, copies }) => ({ isChosen: this.pick.taken === id, isOff: !canLoseCard(this.run), badge: copies > 1 ? `×${copies}` : '' });
    return this.renderHand('take', look, { isWeakFirst: true });
  }

  /** The crew, to choose two who are not inseparable yet. */
  renderFriends(pair) {
    const { run } = this;
    const heroes = run.crew.map((id) => {
      const isChosen = pair.includes(id);
      const isBarred = pair.length === 1 && !isChosen && !canBond(run, pair[0], id);
      return `
        <button class="vg-hero ${isChosen ? 'chosen' : ''}" data-friend="${id}" data-nth aria-pressed="${isChosen}" ${isBarred ? 'disabled' : ''}>
          ${this.renderFace(faceOf(id), { mood: isChosen ? 'happy' : 'neutral' })}<b>${esc(firstName(id))}</b><small>${isBarred ? 'friends already' : esc(getRank(id))}</small>
        </button>`;
    });
    return `<div class="vg-heroes five">${heroes.join('')}</div>`;
  }

  toggleFriend(heroId) {
    const { pair = [] } = this.pick;
    this.changePick({ pair: pair.includes(heroId) ? pair.filter((id) => id !== heroId) : [...pair, heroId].slice(-2) });
  }

  /** Who is inseparable by now. */
  renderBonds() {
    const pairs = Object.keys(this.run.bonds).map((key) => key.split('+').map(firstName).join(' and '));
    return pairs.length > 0 ? `<p>Inseparable: <b>${esc(pairs.join(', '))}</b>.</p>` : '';
  }

  // =========================================================================
  // BY THE FIRE, BEFORE A TALE BEGINS
  // =========================================================================
  /** What is chosen before a tale begins. The crew of the last one would like to sail again. */
  getTable() {
    if (!this.table) {
      const known = listSailors(this.campaign, 'tale');
      const last = this.records.tellings[0]?.crew ?? [];
      const crew = last.length > 0 && last.every((id) => known.includes(id)) ? last : known.slice(0, CREW_SIZE);
      this.table = { wish: 'tale', wind: this.records.openWind, crew };
    }
    return this.table;
  }

  changeTable(change, sound = 'select') {
    const table = { ...this.getTable(), ...change };
    const known = listSailors(this.campaign, table.wish);
    this.table = { ...table, crew: table.crew.filter((id) => known.includes(id)) };
    this.show(sound);
  }

  changeWind(step) {
    const wind = Math.min(this.records.openWind, Math.max(0, this.getTable().wind + step));
    this.changeTable({ wind, wish: 'tale' }, 'wind');
  }

  toggleSailor(heroId) {
    const { crew } = this.getTable();
    if (crew.includes(heroId)) {
      this.changeTable({ crew: crew.filter((id) => id !== heroId) });
    } else if (crew.length < CREW_SIZE) {
      this.changeTable({ crew: [...crew, heroId] });
    } else {
      sfx.error();
      this.ui.showToast('Five sail. Ask one of them to stay by the fire first.');
    }
  }

  buildFireside() {
    const table = this.getTable();
    const canBegin = table.wish === 'tale' ? !this.campaign.world.voyage.run : ['new', 'old'].includes(this.dailyState);
    const children = GREETING.children.map(({ who, line }) => this.renderSpeech(who, line, 'child'));
    return {
      ...CAMPFIRE, className: 'fireside', faces: ['lola_sabel', 'amihan', 'teo', ...listSailors(this.campaign, 'daily').map(faceOf)],
      html: `
        <div class="vg-circle">
          <h1 class="vg-title"><small>An evening by the fire</small>The Endless Sky</h1>
          ${this.renderSpeech('lola_sabel', GREETING.teller, 'teller')}
          <div class="vg-children">${children.join('')}</div>
        </div>
        <div class="vg-paper vg-table" data-scrolls>
          <div class="vg-tales" role="radiogroup" aria-label="Which tale?">${this.renderNewTale(table)}${this.renderTonight(table)}</div>
          ${canBegin ? this.renderMuster(table) : this.renderUnderWay(table)}
          ${renderActions(renderQuiet('data-not-tonight=""', '← Not tonight'), renderQuiet('data-open-book=""', 'The book'), this.renderBegin(table, canBegin))}
        </div>`,
    };
  }

  renderTale(kind, isChosen, name, body) {
    return `
      <section class="vg-tale ${isChosen ? 'chosen' : ''}">
        <button class="vg-tale-head" data-wish="${kind}" role="radio" aria-checked="${isChosen}">${name}</button>${body}
      </section>`;
  }

  renderNewTale({ wish, wind }) {
    const { run } = this.campaign.world.voyage;
    if (run) {
      const where = `${esc(getRegion(run).name)}, stop ${Math.max(1, getStopNumber(run))} of ${STOP_COUNT}`;
      return this.renderTale('tale', wish === 'tale', PAUSE.welcomeBack, `<p>${where}</p><p class="vg-small">${esc(formatWind(run.wind))}</p>`);
    }
    if (this.records.voyages === 0) {
      return this.renderTale('tale', wish === 'tale', 'A new tale', `<p>${esc(FIRST_TIME.promise)}</p><p class="vg-small">${esc(FIRST_TIME.rules)}</p>`);
    }
    const arrow = (step, sign, label, isOff) => `<button class="vg-arrow" data-wind="${step}" aria-label="${label}" ${isOff ? 'disabled' : ''}>${sign}</button>`;
    return this.renderTale('tale', wish === 'tale', 'A new tale', `
      <div class="vg-wind">
        ${arrow(-1, '◂', 'A weaker wind', wind === 0)}
        <span aria-live="polite">${esc(formatWind(wind))}</span>
        ${arrow(1, '▸', 'A stronger wind', wind >= this.records.openWind)}
      </div>
      <p class="vg-small">${esc(WINDS[wind].text)}${wind > 1 ? ' And everything the weaker winds bring.' : ''}</p>`);
  }

  renderTonight({ wish }) {
    const today = getDateKey();
    const { keepsake, twist, line } = getWhim(today);
    const { dailyLast } = this.records;
    const { daily } = this.campaign.world.voyage;
    const promise = `<p>“${esc(line)}”</p><p class="vg-small">Everybody starts with ${esc(KEEPSAKES[keepsake].name)}${twist ? `. Every battle: ${esc(TWISTS[twist].name)}` : ''}. One telling, the same at every fire.</p>`;
    const words = {
      new: () => promise,
      old: () => `${promise}<p class="vg-small">The tale of ${formatDateKey(daily.dateKey)} is still open.</p>`,
      'under way': () => `<p>Half told: ${esc(getRegion(daily).name)}, stop ${Math.max(1, getStopNumber(daily))}</p><p class="vg-small">“${esc(line)}”</p>`,
      told: () => `<p>${dailyLast.isWon ? 'Told to the end' : 'They turned for home'}, ${formatPoints(dailyLast.points)}</p><p class="vg-small">Tomorrow there is another one.</p>`,
    };
    return this.renderTale('daily', wish === 'daily', `Tonight’s tale <small>${formatDateKey(today)}</small>`, words[this.dailyState]());
  }

  /** Who sails? Eight at most, numbered in the order in which they were asked. */
  renderMuster({ wish, crew }) {
    const left = CREW_SIZE - crew.length;
    const captain = CAPTAIN_AURAS[crew[0]];
    const heroes = listSailors(this.campaign, wish).map((id) => {
      const at = crew.indexOf(id);
      const place = at < 0 ? 'stays by the fire' : at === 0 ? 'the captain' : `sails as number ${at + 1}`;
      return `
        <button class="vg-hero ${at < 0 ? '' : 'chosen'}" data-sailor="${id}" data-nth aria-pressed="${at >= 0}" aria-label="${esc(firstName(id))}, ${place}">
          ${this.renderFace(faceOf(id))}<b>${esc(firstName(id))}</b>
          <small>${this.campaign.unlockedHeroes.includes(id) ? esc(getRank(id)) : 'lent for tonight'}</small>
          ${at < 0 ? '' : `<em>${at === 0 ? '⚑' : at + 1}</em>`}
        </button>`;
    });
    return `
      <section class="vg-muster">
        <h2>Who sails? <small>${left > 0 ? `${plural(left, 'place')} left.` : 'Five.'} The first is the captain.</small></h2>
        <div class="vg-heroes">${heroes.join('')}</div>
        <p class="vg-small vg-aura">${captain ? `<b>⚑ ${esc(firstName(crew[0]))}, ${esc(captain.name)}.</b> ${esc(captain.summary)}` : 'Without a captain nobody knows which way is up.'}</p>
      </section>`;
  }

  /** Instead of the crew, when this tale is being told or has been. */
  renderUnderWay({ wish }) {
    const { run, daily } = this.campaign.world.voyage;
    const open = wish === 'tale' ? run : daily;
    if (!open) return `<section class="vg-under-way">${this.renderShareLine(getShareText(this.records.dailyLast))}</section>`;
    return `
      <section class="vg-under-way">
        <h2>So far</h2>
        ${open.trail ? `<div class="vg-trail" role="img" aria-label="${plural(open.trail.length, 'stop')}">${renderTrail(open.trail)}</div>` : '<p>Not a single stop yet.</p>'}
        <h2>On board</h2>
        <div class="vg-row">${open.crew.map((id) => this.renderFace(faceOf(id))).join('')}</div>
        ${renderKeepsakeRow(getKeepsakes(open))}
      </section>`;
  }

  renderBegin({ wish, crew }, canBegin) {
    if (canBegin) {
      const isOld = wish === 'daily' && this.dailyState === 'old';
      const begin = renderGo('data-begin=""', wish === 'daily' ? 'Listen' : 'Tell it', { isReady: crew.length === CREW_SIZE });
      return `${isOld ? renderQuiet('data-go-on="daily"', 'Finish the old one') : ''}${begin}`;
    }
    const isUnderWay = wish === 'tale' || this.dailyState === 'under way';
    return isUnderWay ? renderGo(`data-go-on="${wish}"`, 'Go on with the tale') : '';
  }

  async begin() {
    const { wish, wind, crew } = this.getTable();
    if (wish === 'daily' && this.dailyState === 'old' && !(await this.endOldDaily())) return;
    this.kind = wish;
    this.store(wish === 'daily'
      ? startDaily({ dateKey: getDateKey(), crew })
      : startRun({ seed: rollSeed(), wind, crew, lastTelling: this.records.lastTelling }));
    this.view = 'tale';
    this.isPeeking = false;
    this.show('chapterCard');
  }

  /** Tonight's tale needs the place of the old one. What that was worth is paid. */
  async endOldDaily() {
    const { daily } = this.campaign.world.voyage;
    const isSure = await this.ui.confirm({
      title: 'Leave the old one?',
      text: `Then the tale of ${formatDateKey(daily.dateKey)} ends at stop ${Math.max(1, getStopNumber(daily))}: they turn for home. After that tonight’s can begin.`,
      confirmLabel: 'Turn for home',
      cancelLabel: 'Not yet',
    });
    if (!isSure) return false;
    this.kind = 'daily';
    this.store(turnHome(daily));
    this.campaign.closeVoyage('daily');
    return true;
  }

  // =========================================================================
  // QUESTIONS: the first of `run.asks` (src/voyage/asks.js), wherever it comes up
  // =========================================================================
  answerAsk(choice) {
    const [question] = this.run.asks;
    this.change(choose(this.run, choice), choice === null ? 'coin' : ASK_SOUNDS[question.kind]);
  }

  /** The question as { title, body, actions }. */
  renderAsk() {
    const [{ kind, options = [], orButtons = 0 }] = this.run.asks;
    const { taken = null, pair = [] } = this.pick;
    const confirm = (label, isReady = Boolean(taken)) => renderGo('data-confirm=""', label, { isReady });
    const takeCard = (verb, otherwise) => confirm(taken ? `${verb} ${esc(TRIAD_CARDS[taken].name)}` : otherwise);
    const attrsOf = (id) => ({ attr: `data-take="${id}" data-nth`, isChosen: taken === id });
    const owned = (id) => (this.run.hand[id] ? { badge: `you have ${this.run.hand[id]}` } : {});
    const cards = () => `<div class="vg-cards">${options.map((id) => this.renderCardWithLine(id, { ...attrsOf(id), ...owned(id) })).join('')}</div>`;
    const asks = {
      keepsake: () => ({
        title: 'Take one',
        body: `<div class="vg-tags">${options.map((id) => this.renderKeepsake(id, attrsOf(id))).join('')}</div>`,
        actions: renderActions(renderQuiet('data-none=""', 'None of them'), confirm(taken ? `Take ${esc(KEEPSAKES[taken].name)}` : 'Take one')),
      }),
      card: () => ({
        title: options.length > 1 ? 'Take one card <small>This is what it does when it is laid on the chart</small>' : 'A card for the hand',
        body: cards(),
        actions: renderActions(renderQuiet('data-none=""', `No card${orButtons ? ` ${renderButtons(`+${orButtons}`)}` : ''}`), takeCard('Take', 'Take one')),
      }),
      double: () => ({ title: 'Which one comes through the glass? <small>Then you have it twice</small>', body: cards(), actions: renderActions(takeCard('Take', 'Take one')) }),
      thread: () => ({ ...this.renderSewing(), actions: renderActions(takeCard('Embroider', 'Embroider')) }),
      lose: () => ({
        title: 'Which card goes?',
        body: this.renderCardsToLose(),
        actions: renderActions(takeCard('Give away', 'Give it away')),
      }),
      bond: () => ({
        title: 'Which two? <small>Inseparable until the end of the tale: bond A</small>',
        body: this.renderFriends(pair),
        actions: renderActions(confirm('These two', pair.length === 2 && canBond(this.run, ...pair))),
      }),
    };
    return asks[kind]();
  }

  /** Which card gets a golden thread: { title, body }. */
  renderSewing() {
    const { taken } = this.pick;
    return {
      title: 'Which card gets the golden thread? <small>+1 on all four sides, never above A</small>',
      body: this.renderHand('take', ({ id }) => ({ isChosen: taken === id, isOff: !canEmbroider(this.run, id) })),
    };
  }

  // =========================================================================
  // STEPS: the first keepsake, and a treasure
  // =========================================================================
  buildGift(run) {
    return { ...CAMPFIRE, className: 'gift', faces: ['lola_sabel'], html: this.renderCloth(run) };
  }

  buildTreasure(run) {
    const { painting, music: track } = getRegion(run);
    return { className: 'treasure', painting, music: track, faces: ['lola_sabel'], html: this.renderCloth(run, TREASURE_LINE) };
  }

  /** Three keepsakes on a cloth, and what is told about them. */
  renderCloth(run, more = '') {
    const { title, line } = tellStop(run);
    const { body, actions } = this.renderAsk();
    return `
      ${this.renderBar()}
      <div class="vg-heading"><h1>${esc(title)}</h1>${this.renderSpeech('lola_sabel', line, 'teller')}</div>
      <div class="vg-cloth">${body}${more && `<p>${esc(more)}</p>`}</div>
      ${actions}`;
  }

  // =========================================================================
  // STEP: the chart
  // =========================================================================
  buildChart(run) {
    const region = getRegion(run);
    new Image().src = region.painting; // it hangs behind most of the stops, so it should be there when the ship arrives
    return {
      className: `chart ${region.id}`, painting: './assets/world_map_sky.jpg', music: region.music,
      faces: ['lola_sabel', 'amihan', 'teo', BOSSES[region.boss].warning.spriteKey, ...run.crew.map(faceOf)],
      html: `
        ${this.renderBar()}
        <div class="vg-paper vc-paper">
          <div class="vc-map"></div>
          <div class="vc-name" aria-hidden="true">${esc(region.name)}</div>
          <div class="vc-sheet"></div>
        </div>
        <div class="vg-below">
          ${this.renderInterruption(run)}
          <nav class="vc-choices" aria-label="Where to?">${this.isPeeking ? renderGo('data-show-chart="" data-back', 'Back to what lies ahead') : this.renderNextStops(run)}</nav>
        </div>
        ${this.renderCrew()}`,
    };
  }

  /** When a region begins Lola Sabel speaks. Between two stops it is the children. */
  renderInterruption(run) {
    if (run.column === FIRST_COLUMN) return this.renderSpeech('lola_sabel', REGION_LINES[getRegion(run).id], 'teller');
    const { who, line } = this.pickInterruption(run);
    return this.renderSpeech(who, line, 'child');
  }

  /** What the children call here. It comes from the seed, so it stays the same when somebody looks again. */
  pickInterruption(run) {
    const stop = getStopNumber(run);
    const tiredId = run.crew.find((id) => run.vitals[id].hp < SHAKY);
    const seen = {
      buttons: run.buttons,
      tired: tiredId ? firstName(tiredId) : null,
      ahead: run.step === 'chart' ? listNextStops(run).map(({ letter }) => letter) : [],
      isAllAsleep: countCards(run) === run.asleep.length,
      isLastTelling: run.retellings === 0 && getWindRules(run.wind).retellings > 0,
    };
    const fitting = INTERRUPTIONS.filter((entry) => entry.when?.(seen));
    const usual = shuffle(INTERRUPTIONS.filter((entry) => !entry.when), openStream(run.seed, 'children'));
    const said = fitting.length > 0 && stop % 2 === 1 ? fitting[stop % fitting.length] : usual[stop % usual.length];
    return { ...said, line: said.line.replaceAll('{tired}', seen.tired) };
  }

  nameStop(run, letter) {
    return letter === 'k' ? BOSSES[getRegion(run).boss].guise.name : STOP_WORDS[letter].word;
  }

  /** The next stops in words, as buttons under the chart. */
  renderNextStops(run) {
    return listNextStops(run)
      .map(({ lane, letter, byCompass }, i) => `
        <button class="vc-choice kind-${letter}" data-sail="${lane}" data-nth ${i === 0 ? 'data-default' : ''}>
          <kbd>${i + 1}</kbd>${renderSign(letter)}
          <span><b>${esc(this.nameStop(run, letter))}</b><small>${byCompass ? 'Only the cracked compass knows this way.' : esc(STOP_WORDS[letter].note)}</small></span>
        </button>`)
      .join('');
  }

  showChart() {
    this.isPeeking = !this.isPeeking;
    this.show('open');
  }

  /** Draws the chart as large as its paper is. Called again whenever the paper changes its size. */
  layChart() {
    const sheet = this.root?.querySelector('.vc-sheet');
    if (!sheet || this.isSailing) return;
    if (this.watchedSheet !== sheet) {
      this.paperSize.disconnect();
      this.paperSize.observe(sheet);
      this.watchedSheet = sheet;
    }
    const { run } = this;
    const size = { width: sheet.clientWidth, height: sheet.clientHeight };
    const drawing = [this.getPlaceKey(), run.lane, run.step, size.width, size.height].join('/');
    if (size.width < 50 || size.height < 50 || sheet.dataset.drawing === drawing) return;

    const region = `${run.kind}/${run.seed}/${run.region}`;
    const isNew = run.column === FIRST_COLUMN && this.drawnRegion !== region;
    this.drawnRegion = region;
    this.chart = layOutChart(run, size);
    const { stops, ship, seal, isUpright } = this.chart;
    sheet.dataset.drawing = drawing;
    sheet.style.setProperty('--seal', `${seal}px`);
    sheet.classList.toggle('upright', isUpright);
    sheet.classList.toggle('being-drawn', isNew);
    sheet.innerHTML = `
      ${renderInk(this.chart, size, isNew)}
      ${stops.map((stop) => this.renderStop(run, stop)).join('')}
      <span class="vc-ship" style="left:${ship.x}px;top:${ship.y}px"><img src="./assets/map/sky_airship.png" alt="The ship" fetchpriority="high" draggable="false" /></span>`;
  }

  /** A stop as a round seal of paper. One can sail to the next ones by touching them. */
  renderStop(run, { column, lane, letter, x, y, state, byCompass }) {
    const word = this.nameStop(run, letter);
    const place = {
      past: 'behind you', here: 'you are here', next: 'you can sail there now', ahead: 'further on', missed: 'out of reach',
    }[state];
    const { boss } = getRegion(run);
    const isKnownBoss = letter === 'k' && this.records.beatenBosses.includes(boss);
    const picture = isKnownBoss ? this.renderFace(BOSSES[boss].warning.spriteKey) : renderSign(letter);
    const [tag, attrs] = state === 'next' ? ['button', `data-sail="${lane}"`] : ['span', 'role="img"'];
    return `
      <${tag} class="vc-stop kind-${letter} ${state} ${byCompass ? 'by-compass' : ''}" ${attrs} style="left:${x}px;top:${y}px;--at:${column + 1}"
        aria-label="${esc(`${word}, ${place}`)}" ${hint(`${word}. ${STOP_WORDS[letter].note}`)}>
        <span class="vc-seal">${picture}</span><span class="vc-word">${esc(word)}</span>
      </${tag}>`;
  }

  /** The ship sails along the ink before the page turns. */
  async sail(lane) {
    const { run } = this;
    const next = sailTo(run, lane);
    if (next === run || this.isSailing) return;
    const way = getWayTo(this.chart, run, lane);
    new Image().src = this.findPainting(next); // it has the whole crossing to arrive
    sfx.wings();
    if (way && !prefersReducedMotion()) {
      this.isSailing = true;
      await this.playSailing(way.points, lane).catch(() => {}); // an animation is cancelled when its page goes
      this.isSailing = false;
      if (this.run !== run || !this.root.isConnected) return; // somebody left while the ship was under way
    }
    this.store(next);
    this.show(next.stop.isElite || next.stop.boss ? 'bellToll' : 'footstep');
  }

  /** What hangs behind a stop. */
  findPainting(run) {
    if (run.step === 'event') return describeEvent(run).painting;
    if (run.step === 'merchant') return `./assets/${SHOP_ROOMS[run.stop.merchant]}.jpg`;
    return run.step === 'duel' ? CARD_ROOM : getRegion(run).painting;
  }

  playSailing(points, lane) {
    const wake = this.root.querySelector('.vc-wake');
    const pace = { duration: SAIL_MS, easing: 'cubic-bezier(.45, .05, .4, 1)', fill: 'forwards' };
    this.root.querySelector('.vg-page').classList.add('sailing');
    this.root.querySelectorAll(`[data-sail="${lane}"]`).forEach((button) => button.classList.add('chosen'));
    wake.setAttribute('d', toPath(points));
    wake.animate([{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], pace);
    const course = points.map(({ x, y }, i) => {
      const lean = Math.sin((i / points.length) * Math.PI) * -6;
      return { left: `${x}px`, top: `${y}px`, rotate: `${lean}deg` };
    });
    return this.root.querySelector('.vc-ship').animate(course, pace).finished;
  }

  // =========================================================================
  // STEP: before a battle
  // =========================================================================
  /** After a lost battle, before it is told again: the children do not agree. */
  buildRetelling(run) {
    const [objection, answer] = RETELLING.lines;
    return {
      ...CAMPFIRE, className: 'retelling', faces: ['amihan', 'lola_sabel'],
      html: `
        ${this.renderBar()}
        <div class="vg-paper vg-letter">
          <h1>${esc(RETELLING.title)}</h1>
          <div class="vg-told">${this.renderFace('amihan', { cls: 'big', mood: 'surprised' })}<p>${esc(objection)}</p></div>
          <div class="vg-told answer">${this.renderFace('lola_sabel', { cls: 'big' })}<p>${esc(answer)}</p></div>
          <p class="vg-small">The battle begins again, and everybody is as well as before it. ${run.retellings === 0 ? 'If it is lost once more, they turn for home.' : ''}</p>
          ${renderActions(renderGo('data-hear-retelling=""', 'Once more, from the door'))}
        </div>`,
    };
  }

  hearRetelling() {
    this.heard = this.getPlaceKey();
    this.show('open');
  }

  /** Who rests and what is laid. After an interruption or a lost battle it is what was chosen before. */
  getPlan() {
    const { run, pick } = this;
    if (!pick.laid) {
      const { party = suggestParty(run), laid = [], weather = null } = run.choices ?? {};
      const awake = listHand(run).filter((card) => card.awake > 0).map(({ id }) => id);
      Object.assign(pick, {
        resting: run.crew.find((id) => !party.includes(id)),
        laid: laid.filter((id) => awake.includes(id) && !isInVain(run, id)).slice(0, getLayLimit(run)),
        weather: hasKeepsake(run, 'weathervane') && !holdsWeather(run.stop.twist) ? weather : null,
      });
    }
    const { resting, laid, weather } = pick;
    return { party: run.crew.filter((id) => id !== resting), resting, laid, weather };
  }

  /** A tap lays the card, or one more copy of it while there is room; after that it takes the card back. */
  toggleLaid(cardId) {
    const { laid } = this.getPlan();
    const limit = getLayLimit(this.run);
    const { awake } = listHand(this.run).find(({ id }) => id === cardId);
    const times = countIn(laid, cardId);
    const isOneMore = times === 0 || (times < awake && laid.length < limit);
    this.changePick({ laid: isOneMore ? [...laid, cardId].slice(-limit) : laid.filter((id) => id !== cardId) }, isOneMore ? 'cardPlace' : 'cardPick');
  }

  buildPreparation(run) {
    const { stop } = run;
    const region = getRegion(run);
    const plan = this.getPlan();
    const letter = stop.boss ? 'k' : stop.isElite ? 'e' : 'b';
    const { title, line } = tellStop(run);
    return {
      className: `preparation ${stop.boss ? 'boss' : ''}`, painting: region.painting, music: stop.boss ? 'omen_crown' : region.music,
      faces: ['amihan', ...run.crew.map(faceOf), ...listFoes(run).map(({ archetype }) => ENEMY_ARCHETYPES[archetype].spriteKey)],
      html: `
        ${this.renderBar()}
        <div class="vg-spread">
          <section class="vg-paper telling" data-scrolls>
            <p class="vg-kicker">${renderSign(letter)} ${stop.boss ? STOP_WORDS.k.word : STOP_WORDS[letter].word}</p>
            <h1>${esc(title)}</h1>
            <p class="vg-tell">${esc(line)}</p>
            ${this.renderConditions(run)}
            ${this.renderFoes(run, plan)}
          </section>
          <section class="vg-paper deciding" data-scrolls>
            ${this.renderParty(run, plan)}
            ${this.renderLaying(run, plan)}
            ${hasKeepsake(run, 'weathervane') && !holdsWeather(stop.twist) ? this.renderWeathervane(plan) : ''}
            ${renderActions(renderQuiet('data-show-chart=""', '← Chart'), renderGo('data-fight=""', 'And then— <small>to battle</small>'))}
          </section>
        </div>`,
    };
  }

  renderConditions(run) {
    const { goal, rule, twist } = tellConditions(run);
    const interruption = twist && `
      <div class="vg-twist">${this.renderFace('amihan', { mood: 'happy' })}<p><i>${esc(twist.line)}</i><br /><b>${esc(twist.name)}.</b> ${esc(twist.text)}</p></div>`;
    return `<p class="vg-goal"><b>${esc(goal)}</b> ${esc(rule)}</p>${interruption ?? ''}`;
  }

  renderFoes(run, { weather }) {
    const { boss, goal, twist } = run.stop;
    const counted = new Map();
    listFoes(run).forEach((foe, i, [first]) => {
      const { archetype, level } = twist === 'all_the_same' ? first : foe;
      const wearsHat = i === 0 && goal === 'captain'; // the first foe is the important one
      const name = i === 0 && boss ? BOSSES[boss].guise.name : ENEMY_ARCHETYPES[archetype].name;
      const key = `${name}/${level}/${wearsHat}`;
      counted.set(key, { archetype, name, level, wearsHat, count: (counted.get(key)?.count ?? 0) + 1 });
    });
    const foes = [...counted.values()].map(({ archetype, name, level, wearsHat, count }) => {
      const { spriteKey } = ENEMY_ARCHETYPES[archetype];
      return `<li>${this.renderFace(spriteKey)}<span><b>${count > 1 ? `${count} × ` : ''}${esc(name)}</b><small>Level ${level}${wearsHat ? '. <em>Wears the hat</em>' : ''}</small></span></li>`;
    });
    const sky = BATTLE_WEATHERS[weather ?? run.stop.weather];
    return `
      <h2>Who stands there</h2>
      <ul class="vg-foes">${foes.join('')}</ul>
      <p class="vg-small vg-weather" ${hint(sky.desc)}><span aria-hidden="true">${sky.icon}</span><b>${esc(sky.name)}.</b> ${esc(sky.shortDesc)}</p>`;
  }

  renderParty(run, { party, resting, laid }) {
    const aura = getPartyAura(run, party, laid);
    const heroes = run.crew.map((id) => {
      const isResting = id === resting;
      return `
        <button class="vg-hero ${isResting ? 'resting' : 'chosen'}" data-resting="${id}" data-nth role="radio" aria-checked="${isResting}"
          aria-label="${esc(firstName(id))} ${isResting ? 'rests on the ship' : 'goes. Press to let them rest'}">
          ${this.renderFace(faceOf(id), { mood: run.vitals[id].hp < SHAKY ? 'hurt' : 'neutral' })}<b>${esc(firstName(id))}</b>${this.renderVitals(id, isResting ? null : aura)}
          ${id === getCaptain(run) ? '<em>⚑</em>' : ''}${isResting ? '<strong>rests</strong>' : ''}
        </button>`;
    });
    return `
      <h2>Who rests? <small>The other four go. Whoever stays on the ship gets back ${toPercent(BENCH_HEAL)} health.</small></h2>
      <div class="vg-heroes five" role="radiogroup" aria-label="Who rests on the ship?">${heroes.join('')}</div>`;
  }

  renderLaying(run, { laid }) {
    const limit = getLayLimit(run);
    const words = laid.length > 0
      ? laid.map((id) => `<b>${esc(TRIAD_CARDS[id].name)}.</b> ${esc(describeLaid(id))}`).join('<br />')
      : 'It helps once, in this battle, and then it sleeps until the next fire.';
    return `
      <h2>${limit > 1 ? `Up to ${limit} cards` : 'A card'} on the chart? <small>${laid.length > 0 ? 'Sleeps afterward, until the next fire' : 'Only if you like'}</small></h2>
      ${this.renderHand('lay', ({ id, awake }) => {
        if (awake > 0 && isInVain(run, id)) return { isOff: true, isMuted: true, says: 'The weather cannot change in this battle.', badge: 'in vain' };
        const times = countIn(laid, id);
        return { isChosen: times > 0, isOff: awake === 0, says: describeLaid(id), badge: awake === 0 ? 'asleep' : times > 1 ? `laid ×${times}` : times === 1 ? 'laid' : awake > 1 ? `×${awake}` : '' };
      })}
      <p class="vg-laid" aria-live="polite">${words}</p>`;
  }

  renderWeathervane({ weather }) {
    const chip = (id, label) => `<button class="vg-chip" data-weather="${id ?? ''}" aria-pressed="${weather === id}">${label}</button>`;
    return `
      <h2>The weathervane has opinions. <small>What do you say?</small></h2>
      <div class="vg-chips">${chip(null, 'Let it blow')}${Object.values(BATTLE_WEATHERS).map(({ id, icon, name }) => chip(id, `${icon} ${esc(name)}`)).join('')}</div>`;
  }

  fight() {
    const { party, laid, weather } = this.getPlan();
    const next = beginBattle(this.run, { party, laid, weather });
    if (next === this.run) {
      sfx.error();
      return;
    }
    const { title } = tellStop(this.run);
    this.store(next);
    sfx.select();
    this.ui.cutscene.playScreenTransition(title, () => {
      if (!this.game.startVoyageBattle(this.kind)) this.show();
    });
  }

  // =========================================================================
  // STEP: after a battle or a duel
  // =========================================================================
  buildReward(run) {
    const { from, outcome, buttons } = run.stop;
    const { title, line } = tellStop(run);
    const region = getRegion(run);
    const ask = run.asks.length > 0 ? this.renderAsk() : null;
    const isBoss = from === 'boss';
    const isCards = from === 'duel' || from === 'mirror';
    const heading = title ?? (isBoss ? `The End of ${region.name}` : { win: 'Won!', draw: 'Nobody Won', lose: 'Lost' }[outcome]);
    return {
      className: `reward ${isBoss ? 'boss' : ''}`, painting: isCards ? CARD_ROOM : region.painting, music: isBoss ? 'wings_free_sky' : region.music,
      html: `
        ${this.renderBar()}
        <div class="vg-paper vg-letter wide" data-scrolls>
          <h1>${esc(heading)}</h1>
          ${line ? `<p class="vg-tell">${esc(line)}</p>` : ''}
          <p class="vg-paid">${buttons === 0 ? '' : renderButtons(buttons > 0 ? `+${buttons}` : `−${-buttons}`)}${isBoss ? '<span>Everybody is whole again.</span>' : ''}</p>
          ${ask ? `<h2>${ask.title}</h2>${ask.body}${ask.actions}` : renderActions(renderGo('data-leave-stop=""', 'Sail on'))}
        </div>`,
    };
  }

  // =========================================================================
  // STEP: something odd
  // =========================================================================
  buildEvent(run) {
    const { title, speaker, text, told, answers } = describeEvent(run);
    const ask = run.asks.length > 0 ? this.renderAsk() : null;
    const isAnswered = run.stop.answer !== null;
    const next = ask
      ? `<h2>${ask.title}</h2>${ask.body}${ask.actions}`
      : isAnswered
        ? renderActions(renderGo('data-leave-stop=""', '“And then?”', { isReady: canLeave(run) }))
        : `<div class="vg-answers">${answers.map((answer, i) => this.renderAnswer(answer, i)).join('')}</div>`;
    return {
      className: `event ${ask ? 'asking' : ''}`, painting: this.findPainting(run), music: getRegion(run).music, faces: [speaker],
      html: `
        ${this.renderBar()}
        <div class="vg-paper vg-story" data-scrolls>
          <header>${this.renderFace(speaker, { cls: 'big' })}<h1>${esc(title)}</h1></header>
          ${(told ?? text).map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')}
          ${this.renderGains(run.stop.gains)}
          ${ask ? '' : this.renderAdmired(run.stop.gains.filter(({ kind }) => kind === 'thread').map(({ id }) => id))}
          ${next}
        </div>`,
    };
  }

  /** What came of it. A keepsake and a card say what they do, everything else is told in a few words. */
  renderGains(gains) {
    const isThing = ({ kind }) => kind === 'keepsake' || kind === 'loan' || kind === 'card';
    const things = gains.filter(isThing).map((gain) => {
      const { icon, text } = gain.kind === 'card' ? { icon: 'ivory_triad_deck', text: describeLaid(gain.id) } : KEEPSAKES[gain.id];
      return `<div class="vg-good">${renderItemSvg(icon, 'vg-icon')}<span><b>${esc(describeGain(gain))}</b><small>${esc(text)}</small></span></div>`;
    });
    const rest = gains.filter((gain) => !isThing(gain)).map((gain) => `<li>${esc(describeGain(gain))}</li>`);
    return `${things.join('')}${rest.length > 0 ? `<ul class="vg-gains">${rest.join('')}</ul>` : ''}`;
  }

  /** The cards that just got a golden thread, each once. */
  renderAdmired(cardIds) {
    return cardIds.length > 0 ? `<div class="vg-admired">${[...new Set(cardIds)].map((id) => this.renderCard(id)).join('')}</div>` : '';
  }

  renderAnswer({ index, label, hint: note, price, bar }, i) {
    return `
      <button class="vg-answer" data-answer="${index}" data-nth ${bar ? 'disabled' : ''}>
        <kbd>${i + 1}</kbd><span><b>${esc(label)}</b>${bar || note ? `<small>${esc(bar ? BARS[bar] : note)}</small>` : ''}</span>${price > 0 ? renderButtons(price) : ''}
      </button>`;
  }

  // =========================================================================
  // STEP: a game of cards
  // =========================================================================
  /** The five cards for the table, one id for each copy. The strongest five are suggested, or those of a game that was interrupted. */
  getDuelHand() {
    this.pick.hand ??= this.run.choices?.hand ?? suggestDuelHand(this.run);
    return this.pick.hand;
  }

  toggleDuelCard(cardId) {
    const hand = this.getDuelHand();
    if (hand.length < DUEL_HAND && countIn(hand, cardId) < this.run.hand[cardId]) this.changePick({ hand: [...hand, cardId] }, 'cardPlace');
    else if (hand.includes(cardId)) this.changePick({ hand: hand.toSpliced(hand.lastIndexOf(cardId), 1) }, 'cardPick');
    else {
      sfx.error();
      this.ui.showToast('Five cards play. Take one back first.');
    }
  }

  buildDuel(run) {
    const { stop } = run;
    const { title, line } = tellStop(run);
    const hand = this.getDuelHand();
    const isReady = isDuelHand(run, hand);
    const { rules, challenger } = setDuelTable(run, isReady ? hand : suggestDuelHand(run));
    const { win, draw, lose } = this.describeStakes(stop);
    const slots = Array.from({ length: DUEL_HAND }, (_, i) =>
      hand[i] ? this.renderCard(hand[i], { attr: `data-duel-slot="${i}"` }) : '<span class="vg-slot"></span>');
    const ruleTexts = getActiveRules(rules).map(({ label, text }) => `<li><b>${esc(label)}.</b> ${esc(text)}</li>`);
    return {
      className: 'duel', painting: CARD_ROOM, music: 'triad', faces: [challenger.spriteKey],
      html: `
        ${this.renderBar()}
        <div class="vg-spread">
          <section class="vg-paper telling" data-scrolls>
            <p class="vg-kicker">${renderSign('d')} ${STOP_WORDS.d.word}</p>
            <div class="vg-duelist">${this.renderFace(challenger.spriteKey, { cls: 'big' })}
              <div><h1>${esc(title)}</h1><p class="vg-stars" role="img" aria-label="${stop.stars} of ${MOST_STARS} stars">${'★'.repeat(stop.stars)}<i>${'★'.repeat(MOST_STARS - stop.stars)}</i></p></div></div>
            <p class="vg-tell">${esc(line)}</p>
            <ul class="vg-stakes"><li><b>Win</b> ${win}</li><li><b>Draw</b> ${draw}</li><li><b>Lose</b> ${lose}</li></ul>
            <h2>The rules of this table</h2>
            <ul class="vg-rules">${ruleTexts.join('') || '<li>The higher number takes the card. Nothing else.</li>'}</ul>
          </section>
          <section class="vg-paper deciding" data-scrolls>
            <h2>Your five <small>${isReady ? 'Touch one to take it back' : `${plural(DUEL_HAND - hand.length, 'card')} to go`}</small></h2>
            <div class="vg-five">${slots.join('')}</div>
            <h2>All your cards <small>Sleeping ones can still play</small></h2>
            ${this.renderHand('duel-card', ({ id, copies }) => {
              const used = countIn(hand, id);
              return { isMuted: used > 0, badge: used > 0 ? (copies > 1 ? `${used} of ${copies}` : 'plays') : copies > 1 ? `×${copies}` : '' };
            })}
            ${renderActions(renderGo('data-play-duel=""', 'Sit down at the table', { isReady }))}
          </section>
        </div>`,
    };
  }

  /** What is at stake: a sentence each for { win, draw, lose }. In the mirror it is one of the player's own cards. */
  describeStakes({ stake, prize }) {
    if (stake) return { win: 'One of your five comes through the glass.', draw: 'You nod at each other.', lose: 'He never loses to you.' };
    return {
      win: `${prize} buttons, and one card of the table.`,
      draw: `${Math.floor(prize / 2)} buttons, and cake.`,
      lose: `The loser pays for the tea: ${TEA_PRICE} buttons.`,
    };
  }

  /** The table belongs to src/triadUI.js and lies over the whole page until the match is over. */
  playDuel() {
    const hand = this.getDuelHand();
    const table = setDuelTable(this.run, hand);
    if (!table) return;
    sfx.cardDraw();
    this.store(sitDown(this.run, hand));
    const settle = ({ outcome, captures }) => this.store(settleDuel(this.run, { outcome, hand, deeds: listDuelDeeds(captures) }));
    this.ui.triad.startGuestMatch({
      ...table,
      stakes: this.describeStakes(this.run.stop),
      onResult: settle, // written down before anybody looks at it: closing the window loses no victory and undoes no defeat
      onExit: (result) => {
        if (result.quit) settle(result);
        this.show(result.outcome === 'win' ? 'crowdCheer' : 'footstep');
      },
    });
  }

  // =========================================================================
  // STEP: a merchant
  // =========================================================================
  buildMerchant(run) {
    const { id, name, title, line } = MERCHANTS.find((merchant) => merchant.id === run.stop.merchant);
    const goods = listGoods(run);
    const { isSelling = false, good: wanted = null, taken = null } = this.pick;
    const renderShelf = (kind, render) => `<div class="vg-shelf ${kind}">${goods.filter((good) => good.kind === kind).map(render).join('')}</div>`;
    const keyOf = ({ kind, id: goodId }) => `${kind}/${goodId ?? ''}`;
    const lookOf = (good) => ({ attr: `data-good="${keyOf(good)}" data-nth`, isChosen: keyOf(good) === wanted, isOff: !good.canBuy });
    const shelves = () => `
      ${renderShelf('keepsake', (good) =>
        this.renderKeepsake(good.id, { ...lookOf(good), price: good.isSold ? null : good.price, note: good.isSold ? 'Sold' : '' }))}
      ${renderShelf('card', (good) => `
        <div class="vg-card-line ${good.isSold ? 'sold' : ''}">
          ${this.renderCard(good.id, { ...lookOf(good), isMuted: !good.canBuy, badge: run.hand[good.id] && !good.isSold ? `you have ${run.hand[good.id]}` : '' })}
          <p>${good.isSold ? '<em>Sold</em>' : renderButtons(good.price)}${esc(describeLaid(good.id))}</p>
        </div>`)}
      <div class="vg-shelf supply">${goods.filter(({ kind }) => kind === 'supply' || kind === 'soup').map((good) => this.renderSupply(run, good, lookOf(good))).join('')}</div>`;
    const ownCards = () => `
      <h2>Which card may go? <small>${CARD_BUYBACK} buttons each, and ${SMALLEST_HAND} always stay</small></h2>
      ${this.renderCardsToLose()}`;
    const chosen = goods.find((good) => good.canBuy && keyOf(good) === wanted);
    const canSell = isSelling && taken && canLoseCard(run) && run.hand[taken] > 0;
    // What is chosen is paid with the big button, so that nobody buys anything with a careless tap.
    const deal = chosen
      ? renderGo(`data-buy="${wanted}"`, `Buy ${esc(this.nameGood(chosen))} ${renderButtons(`−${chosen.price}`)}`)
      : canSell && renderGo(`data-sell="${taken}"`, `Let ${esc(TRIAD_CARDS[taken].name)} go ${renderButtons(`+${CARD_BUYBACK}`)}`);
    return {
      className: 'merchant', painting: this.findPainting(run), music: getRegion(run).music, faces: [id],
      html: `
        ${this.renderBar()}
        <div class="vg-paper vg-shop" data-scrolls>
          <header>${this.renderFace(id, { cls: 'big' })}<div><p class="vg-kicker">${esc(name)}</p><h1>${esc(title)}</h1><p class="vg-tell">${esc(line)}</p></div></header>
          ${isSelling ? ownCards() : shelves()}
          ${renderActions(
            renderQuiet(`data-selling="" ${isSelling ? 'data-back' : ''}`, isSelling ? '← Back to the shelves' : `Let a card go ${renderButtons(`+${CARD_BUYBACK}`)}`, { isReady: isSelling || canLoseCard(run) }),
            ...(deal ? [renderQuiet('data-leave-stop=""', 'Sail on'), deal] : [renderGo('data-leave-stop=""', 'Sail on')]),
          )}
        </div>`,
    };
  }

  nameGood({ kind, id }) {
    if (kind === 'soup') return HOT_SOUP.name;
    return { keepsake: KEEPSAKES, card: TRIAD_CARDS, supply: CONSUMABLES }[kind][id].name;
  }

  /** Something for the pouch, or the soup. */
  renderSupply(run, { kind, id, price, isSold, canBuy }, { attr, isChosen }) {
    const isSoup = kind === 'soup';
    const item = isSoup ? { name: HOT_SOUP.name, desc: `Everybody gets back ${toPercent(SOUP_HEAL)} health. ${HOT_SOUP.text}` } : CONSUMABLES[id];
    const has = isSoup ? 0 : run.supplies[id] ?? 0;
    const isFull = !canBuy && !isSold && run.buttons >= price;
    const note = isSold ? 'The pot is empty.' : isFull ? 'There is no room for more in the pouch.' : `${item.desc}${has > 0 ? ` You have ${has}.` : ''}`;
    return `
      <button class="vg-good ${isChosen ? 'chosen' : ''}" ${attr} aria-pressed="${isChosen}" ${canBuy ? '' : 'disabled'}>
        ${isSoup ? renderSign('f', 'vg-sign vg-icon') : renderConsumableIcon(item, 'vg-icon')}<span><b>${esc(item.name)}</b><small>${esc(note)}</small></span>${isSold ? '' : renderButtons(price)}
      </button>`;
  }

  buy(kind, id) {
    this.pick.good = null;
    this.change(buy(this.run, kind, id || null), kind === 'soup' ? 'heal' : 'buy');
  }

  sell(cardId) {
    this.pick.taken = null;
    this.change(sellCard(this.run, cardId), 'coin');
  }

  // =========================================================================
  // STEP: the campfire
  // =========================================================================
  buildCampfire(run) {
    const { title, line } = tellStop(run);
    const { done } = run.stop;
    const { evening = '' } = this.pick;
    const ask = run.asks.length > 0 ? this.renderAsk() : null;
    const evenings = { '': () => this.renderEvenings(run), embroider: () => this.renderEmbroidery(), story: () => this.renderStory(run) };
    const body = ask ? `<h2>${ask.title}</h2>${ask.body}${ask.actions}` : done ? this.renderMorning(run) : evenings[evening]();
    return {
      ...CAMPFIRE, className: 'campfire', faces: ['lola_sabel', ...run.crew.map(faceOf)],
      html: `
        ${this.renderBar()}
        <div class="vg-circle">
          <h1 class="vg-title">${esc(title)}</h1>
          ${this.renderSpeech('lola_sabel', done ? FIRE_TALE.done[done] : line, 'teller')}
        </div>
        <div class="vg-paper vg-table" data-scrolls>${body}</div>
        ${this.renderCrew()}`,
    };
  }

  renderEvenings(run) {
    const { rest, other } = getFireHealing(run);
    const small = other > 0 ? ` Everybody rests a little: ${toPercent(other)}.` : '';
    const isSewable = Object.keys(run.hand).some((id) => canEmbroider(run, id));
    const isStoryLeft = run.crew.some((a) => run.crew.some((b) => canBond(run, a, b)));
    const evening = (attr, icon, name, text, isOff = false) => `
      <button class="vg-answer" ${attr} data-nth ${isOff ? 'disabled' : ''}>${renderItemSvg(icon, 'vg-icon')}<span><b>${name}</b><small>${text}</small></span></button>`;
    return `
      <h2>The night is long enough for one thing. <small>Whatever it is, all cards wake up and MP is full again.</small></h2>
      <div class="vg-answers evenings">
        ${evening('data-rest=""', 'sanctuary_cloak', 'Rest', rest > 0 ? `Everybody gets back ${toPercent(rest)} health.` : 'Nobody sleeps well under a heavy crown. No health comes back.')}
        ${evening('data-evening="embroider"', 'gilded_triad_deck', 'Embroider a card', `Gold thread: +1 on all four sides, for good.${small}`, !isSewable)}
        ${evening('data-evening="story"', 'valor_medal', 'Tell a story', `Two heroes become inseparable: side by side they hit harder and join in each other’s blows.${small}`, !isStoryLeft)}
      </div>`;
  }

  renderEmbroidery() {
    const { taken } = this.pick;
    const { title, body } = this.renderSewing();
    const label = taken ? `Embroider ${esc(TRIAD_CARDS[taken].name)}` : 'Embroider';
    return `<h2>${title}</h2>${body}${renderActions(renderQuiet('data-evening="" data-back', '← Something else'), renderGo('data-embroider=""', label, { isReady: Boolean(taken) }))}`;
  }

  renderStory(run) {
    const { pair = [] } = this.pick;
    const isReady = pair.length === 2 && canBond(run, ...pair);
    const label = isReady ? pair.map((id) => esc(firstName(id))).join(' and ') : 'These two';
    return `
      <h2>Who begins, and who finishes it? <small>Bond A until the end of the tale</small></h2>
      ${this.renderFriends(pair)}
      ${renderActions(renderQuiet('data-evening="" data-back', '← Something else'), renderGo('data-tell-story=""', label, { isReady }))}`;
  }

  renderMorning(run) {
    const words = { rest: 'They slept.', embroider: 'One card shines a little.', story: 'Two of them are still laughing.' }[run.stop.done];
    return `
      <h2>${words} <small>All cards are awake.</small></h2>
      ${this.renderAdmired(run.stop.done === 'embroider' && run.threads[this.sewn] ? [this.sewn] : [])}
      ${run.stop.isThanked ? '<p class="vg-tell">And there was the parcel. Somebody said thank you for it.</p>' : ''}
      ${this.renderBonds()}
      ${renderActions(renderGo('data-leave-stop=""', 'In the morning they sailed on'))}`;
  }

  // =========================================================================
  // STEP: the tale is told
  // =========================================================================
  buildEnding(run) {
    const { isWon, region, stop, points, keepsakes, takenHome, shareText } = describeEnding(run, this.records);
    const where = isWon ? `${STOP_COUNT} stops, to the very edge.` : `The furthest stop: ${esc(region)}, stop ${Math.max(1, stop)} of ${STOP_COUNT}.`;
    const page = takenHome.page === null
      ? ''
      : `<blockquote class="vg-true-page"><small>The true story, page ${takenHome.page + 1} of ${PAGE_COUNT}</small><p>${esc(TRUE_PAGES[takenHome.page])}</p></blockquote>`;
    const newWind = takenHome.wind === null
      ? ''
      : `<p class="vg-new-wind"><b>A new wind: ${esc(formatWind(takenHome.wind))}.</b> ${esc(WINDS[takenHome.wind].text)}</p>`;
    return {
      ...(isWon ? FINALE : CAMPFIRE), className: `ending ${isWon ? 'won' : 'home'}`, music: isWon ? 'wings_free_sky' : 'bond_camp', faces: ['lola_sabel'],
      html: `
        <div class="vg-circle">
          <h1 class="vg-title"><small>${isWon ? 'The end' : 'The end, for tonight'}</small>${esc(isWon ? ENDINGS.won : ENDINGS.home)}</h1>
          ${isWon ? '' : this.renderSpeech('lola_sabel', ENDINGS.again, 'teller')}
        </div>
        <div class="vg-paper vg-table" data-scrolls>
          ${page}
          <h2>How far they came <small>${where} ${formatPoints(points)}</small></h2>
          <div class="vg-trail" role="img" aria-label="${plural(run.trail.length, 'stop')}">${renderTrail(run.trail)}</div>
          ${keepsakes.length > 0 ? `<h2>What they carried</h2>${renderKeepsakeRow(keepsakes)}` : ''}
          <h2>Taken home</h2>
          ${isTold(run) ? this.renderTakenHome(takenHome) : '<p>Nothing yet. A tale counts once a battle of it is won.</p>'}
          ${newWind}
          ${shareText ? this.renderShareLine(shareText) : ''}
          ${renderActions(renderQuiet('data-again=""', 'Again, again!'), renderGo('data-good-night=""', 'Good night'))}
        </div>`,
    };
  }

  renderTakenHome({ gold, shards, sp, crew, rareCards, ...takenHome }) {
    const { homeCard } = this.pick;
    const taught = crew.filter((id) => sp > 0 && this.campaign.unlockedHeroes.includes(id)).map(firstName);
    const cards = this.listHomeCards(takenHome);
    const gains = [
      `+${gold} gold`, shards > 0 && `+${plural(shards, 'Sky-Shard')}`, taught.length > 0 && `+${sp} SP for ${taught.join(', ')}`,
      rareCards.length > 0 && 'A rare card for the album',
    ].filter(Boolean);
    const choice = `
      <h2>One card may come along <small>${homeCard ? `${esc(TRIAD_CARDS[homeCard].name)} goes into your album` : 'into your own album'}</small></h2>
      <div class="vg-hand" data-scrolls>${cards.map((id) => this.renderCard(id, { attr: `data-home-card="${id}" data-nth`, isChosen: homeCard === id, badge: this.isInAlbum(id) ? '' : 'new' })).join('')}</div>`;
    return `<ul class="vg-gains">${gains.map((gain) => `<li>${esc(gain)}</li>`).join('')}</ul>${cards.length > 0 ? choice : ''}`;
  }

  isInAlbum(cardId) {
    return this.campaign.triad.ownedCards[cardId] > 0;
  }

  /** The cards of the hand for which the album has room: first what it does not have yet, and the strong ones before the weak. */
  listHomeCards({ cards }) {
    const wanted = listHand(this.run).map(({ id }) => id).filter((id) => cards.includes(id) && this.campaign.canGainCard(id));
    return [...wanted.filter((id) => !this.isInAlbum(id)), ...wanted.filter((id) => this.isInAlbum(id))];
  }

  renderShareLine(text) {
    return `<div class="vg-share"><pre>${esc(text)}</pre>${renderQuiet('data-copy-line=""', 'Copy')}</div>`;
  }

  /** Into the clipboard of this computer. Nothing is sent anywhere. */
  async copyLine() {
    const line = this.root.querySelector('.vg-share pre');
    try {
      await navigator.clipboard.writeText(line.textContent);
      sfx.select();
      this.ui.showToast('Copied.');
    } catch {
      getSelection().selectAllChildren(line);
      this.ui.showToast('The lines are marked. Ctrl+C copies them.');
    }
  }

  /** The tale is put away, and the campaign gets what it is worth. */
  async close({ isAgain }) {
    const { run } = this;
    const { homeCard = null } = this.pick;
    if (!homeCard && this.root.querySelector('[data-home-card]')) {
      const isSure = await this.ui.confirm({
        title: 'No card?', text: 'One card of this tale may come home into your album.', confirmLabel: 'Leave without', cancelLabel: 'Let me look',
      });
      if (!isSure) return;
    }
    const paid = this.campaign.closeVoyage(run.kind, homeCard);
    if (paid?.card) this.ui.showToast(`${TRIAD_CARDS[paid.card].name} is in your album now.`);
    if (paid?.rareCard) this.ui.showToast(`A rare card for your album: ${TRIAD_CARDS[paid.rareCard].name}!`);
    if (isAgain) {
      this.enterFireside();
      this.show('open');
      this.ui.worldUI.notify(this.campaign.popNotifications());
    } else {
      this.goHome();
    }
  }

  // =========================================================================
  // THE SATCHEL AND THE WAY OUT
  // =========================================================================
  openSatchel() {
    const { run } = this;
    sfx.select();
    const keepsakes = getKeepsakes(run).map((id) => this.renderKeepsake(id, { note: run.loan?.id === id ? 'Borrowed until the next boss is beaten' : '' }));
    const cards = listHand(run).map(({ id, copies, awake }) =>
      this.renderCardWithLine(id, { isMuted: awake === 0, badge: awake === 0 ? 'asleep' : copies > 1 ? `×${copies}` : '' }));
    const supplies = Object.entries(run.supplies).filter(([, count]) => count > 0).map(([id, count]) => `
      <div class="vg-good">${renderConsumableIcon(CONSUMABLES[id], 'vg-icon')}<span><b>${count} × ${esc(CONSUMABLES[id].name)}</b><small>${esc(CONSUMABLES[id].desc)}</small></span></div>`);
    const captain = getCaptain(run);
    const { name, summary } = CAPTAIN_AURAS[captain];
    const whim = getWhimById(run.whim);
    this.ui.openDialog('voyage-dialog satchel', `
      <h2>What They Carry</h2>
      <div class="vg-satchel" tabindex="0">
        <h3>Keepsakes</h3>
        ${keepsakes.length > 0 ? `<div class="vg-tags many">${keepsakes.join('')}</div>` : '<p>Not a single one. They travel light.</p>'}
        <h3>Cards <small>${plural(countCards(run), 'card')}${run.asleep.length > 0 ? `, ${run.asleep.length} asleep until the next fire` : ''}</small></h3>
        <div class="vg-cards many">${cards.join('')}</div>
        <h3>Pouch</h3>
        ${supplies.length > 0 ? `<div class="vg-shelf supply">${supplies.join('')}</div>` : '<p>Crumbs.</p>'}
        <h3>Company</h3>
        <p><b>⚑ ${esc(firstName(captain))}, ${esc(name)}.</b> ${esc(summary)}</p>
        ${this.renderBonds()}
        ${whim ? `<p>Tonight: “${esc(whim.line)}”</p>` : ''}
      </div>
      <div class="dialog-actions"><button class="btn-primary" value="close" autofocus>Close it</button></div>`);
  }

  async askToLeave() {
    const answer = await this.ui.openDialog('voyage-dialog', `
      <h2>${esc(PAUSE.ask)}</h2>
      <p>The tale waits exactly where you leave it.</p>
      <div class="dialog-actions">
        <button class="vg-quiet" value="stay">One more page</button>
        <button class="btn-primary" value="tomorrow" autofocus>Tomorrow, then</button>
      </div>
      <button class="vg-for-good" value="home">${esc(PAUSE.forGood)} <small>Ends this tale for good</small></button>`);
    if (answer === 'tomorrow') this.goHome();
    else if (answer === 'home') await this.turnForHome();
  }

  async turnForHome() {
    const isSure = await this.ui.confirm({
      title: 'Turn for home?', text: 'Then this tale is told, and nobody can go on with it.', confirmLabel: 'Turn for home', cancelLabel: 'Not yet',
    });
    if (!isSure) return;
    this.isPeeking = false;
    this.change(turnHome(this.run), 'chapterCard');
  }

  // =========================================================================
  // THE BOOK
  // =========================================================================
  openBook() {
    this.view = 'book';
    this.show('open');
  }

  closeBook() {
    this.view = 'fireside';
    this.show('close');
  }

  buildBook() {
    // The tales under way have shown something already, too.
    const { run, daily } = this.campaign.world.voyage;
    const records = [run, daily].filter(Boolean).reduce(rememberSeen, this.records);
    const { tab = 'pages' } = this.pick;
    const tabs = {
      pages: ['Pages', `${records.pages} of ${PAGE_COUNT}`, () => this.renderTruePages(records)],
      keepsakes: ['Keepsakes', `${records.seenKeepsakes.length} of ${Object.keys(KEEPSAKES).length}`, () => this.renderAllKeepsakes(records)],
      stories: ['Stories', `${Object.keys(records.seenEvents).length} of ${VOYAGE_EVENTS.length}`, () => this.renderStories(records)],
      tellings: ['Tellings', String(records.voyages), () => this.renderTellings(records)],
    };
    const heads = Object.entries(tabs).map(([id, [name, count]]) => `<button role="tab" data-book-tab="${id}" data-nth aria-selected="${tab === id}">${name} <small>${count}</small></button>`);
    return {
      ...CAMPFIRE, className: 'book',
      html: `
        <div class="vg-paper vg-book">
          <header><h1>The Book</h1><nav class="vg-tabs" role="tablist">${heads.join('')}</nav>${renderQuiet('data-close-book="" data-default', 'Close it')}</header>
          <div class="vg-book-page ${tab}" data-scrolls tabindex="0">${tabs[tab][2]()}</div>
        </div>`,
    };
  }

  renderTruePages({ pages }) {
    const promise = (wind) => `Told to the end with ${wind === 0 ? 'a fair wind' : `the wind ${formatWind(wind)}`}, this page will not stay blank.`;
    const items = TRUE_PAGES.map((text, i) => `
      <li class="${i < pages ? '' : 'blank'}"><small>${i + 1}</small><p>${i < pages ? esc(text) : i === pages ? esc(promise(i)) : ''}</p></li>`);
    return `<ol class="vg-true-pages">${items.join('')}</ol>`;
  }

  renderAllKeepsakes({ seenKeepsakes }) {
    const unseen = (rarity) => `
      <div class="vg-tag unseen ${rarity}"><span class="vg-tag-icon">?</span><strong>Nobody has seen it yet</strong><small class="vg-rarity">${RARITY_WORDS[rarity]}</small></div>`;
    const tags = Object.keys(KEEPSAKES).map((id) => (seenKeepsakes.includes(id) ? this.renderKeepsake(id) : unseen(KEEPSAKES[id].rarity)));
    return `<div class="vg-tags many">${tags.join('')}</div>`;
  }

  renderStories({ seenEvents }) {
    const met = VOYAGE_EVENTS.filter(({ id }) => seenEvents[id]);
    if (met.length === 0) return '<p class="vg-empty">Nothing odd has happened yet. Give it time.</p>';
    const stories = met.map(({ id, title, painting, answers }) => {
      const tried = answers.map(({ label }, i) => (seenEvents[id].includes(i) ? `<li class="tried">${esc(label)}</li>` : '<li>What if …?</li>'));
      return `<li><img src="./assets/${painting}.jpg" alt="" loading="lazy" draggable="false" /><div><strong>${esc(title)}</strong><ul>${tried.join('')}</ul></div></li>`;
    });
    return `<ul class="vg-stories">${stories.join('')}</ul>`;
  }

  renderTellings({ tellings, voyages, wins }) {
    if (tellings.length === 0) return '<p class="vg-empty">Not one tale has been told to its end yet. Or to any other place.</p>';
    const items = tellings.map(({ dateKey, kind, wind, crew, isWon, trail, keepsakes }) => `
      <li>
        <div><strong>${formatDateKey(dateKey)}</strong><small>${kind === 'daily' ? 'Tonight’s tale' : esc(formatWind(wind))}</small></div>
        <div class="vg-row">${crew.map((id) => this.renderFace(faceOf(id))).join('')}</div>
        <div><b>${isWon ? 'To the edge of the sky' : 'Turned for home'}</b><div class="vg-trail" role="img" aria-label="${plural(trail.length, 'stop')}">${renderTrail(trail)}</div></div>
        ${renderKeepsakeRow(keepsakes)}
      </li>`);
    return `
      <p class="vg-small">${plural(voyages, 'tale')} told, ${wins} to the edge of the sky.${voyages > tellings.length ? ` These are the last ${tellings.length}.` : ''}</p>
      <ul class="vg-tellings">${items.join('')}</ul>`;
  }

  // =========================================================================
  // INPUT
  // =========================================================================
  handleClick(e) {
    const button = e.target.closest('button');
    // Behind the curtain the old page still has the focus, and Enter would close a tale that is already closed
    if (!button || this.isSailing || this.ui.cutscene?.isCurtainMoving) return;
    const name = Object.keys(button.dataset).find((key) => key in CLICKS);
    if (name) CLICKS[name](this, button.dataset[name]);
  }

  /** Whether the keys belong to a page of the voyage right now. */
  hasKeys(e) {
    const { ui, game } = this;
    const isShown = ui.worldUI?.mode === 'voyage' && game.screen === 'camp' && this.root?.isConnected;
    const isCovered = game.dialogueActive || ui.elCamp.inert || ui.openDialogCount > 0 || ui.cutscene?.isCurtainMoving || this.isSailing;
    return isShown && !isCovered && !(e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey);
  }

  /** Numbers choose, arrows walk from choice to choice, Enter goes on, Escape leaves. */
  handleKey(e) {
    if (!this.hasKeys(e)) return;
    if (e.repeat && !e.key.startsWith('Arrow')) return; // a key held down counts once
    const action = this.findKeyAction(e);
    if (!action) return;
    e.preventDefault();
    action();
  }

  findKeyAction({ key }) {
    const page = this.root.querySelector('.vg-page');
    const focused = document.activeElement;
    const choices = [...page.querySelectorAll('[data-nth]:not(:disabled)')];
    if (/^[1-9]$/.test(key)) {
      const choice = page.querySelectorAll('[data-nth]')[Number(key) - 1];
      return choice && !choice.disabled && (() => (choice.focus(), choice.click()));
    }
    if (key.startsWith('Arrow') && choices.length > 0) {
      const step = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
      const at = choices.indexOf(focused);
      const next = at < 0 ? 0 : (at + step + choices.length) % choices.length;
      return () => choices[next].focus();
    }
    if (key === 'Enter') {
      // On a choice that is made already Enter means “go on”; the space bar takes it back.
      const isMade = ['aria-pressed', 'aria-checked', 'aria-selected'].some((name) => focused.getAttribute(name) === 'true');
      if (page.contains(focused) && focused.matches('button') && !isMade) return null; // the browser presses it
      const forward = page.querySelector('[data-default]');
      return () => (forward ? forward.click() : choices[0]?.focus());
    }
    if (key === 'Escape') {
      const back = page.querySelector('[data-back]'); // one step back, before anybody is asked about going home
      if (back) return () => back.click();
      if (this.view === 'tale' && this.run.step !== 'ended') return () => this.askToLeave();
      return { book: () => this.closeBook(), fireside: () => this.goHome() }[this.view];
    }
    return key.toLowerCase() === 'c' && this.view === 'tale' && this.run.step !== 'ended' ? () => this.openSatchel() : null;
  }
}
