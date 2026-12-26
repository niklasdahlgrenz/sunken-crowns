// Aerie Triad — the card table, the deck & album, the rivals' ledger and the Card-Mod Forge

import {
  BOOSTER_PACKS,
  CARD_MOD_ELIXIRS,
  DECK_MASTERY_TIERS,
  ELEMENTS,
  TALE_RULES,
  TRIAD_CARDS,
  TRIAD_CARD_ORDER,
  TRIAD_CHALLENGERS,
  TRIAD_RULES,
  TRIAD_TOURNAMENTS,
  chooseTriadAIMove,
  computeTriadScores,
  countCardsToTide,
  doesLowerWin,
  evaluateTriadPlacement,
  formatRank,
  generateElementalBoard,
  getActiveRules,
  getDeckFormatLabel,
  getDeckStars,
  getEffectiveRank,
  getElementModifier,
  getShownRanks,
  getSuddenDeathHands,
  getTableRules,
  getTightestCap,
  getTournamentRound,
  getTriadContacts,
  getTriadThread,
  isDeckLegalForCap,
  isLowTide,
  settleTriadBoard,
} from './data/triad.js';
import { findWay } from './data/areas.js';
import { CHAPTERS } from './data/chapters.js';
import { getCityScenes, getCitySpots } from './data/cityScenes.js';
import { CONTRACTS } from './data/contracts.js';
import { ITEMS } from './data/items.js';
import { HERO_DEFS } from './data/roster.js';
import { QUESTS, WORLD_CITIES, WORLD_SHOPS } from './data/worldData.js';
import { music } from './music.js';
import { prefersReducedMotion, settings } from './settings.js';
import { sfx } from './sfx.js';
import { voice } from './voice.js';

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// =========================================================================
// ART DRAWN IN CODE: CARD EMBLEMS, ELEMENT SIGILS, RULE PICTURES
// =========================================================================
const EMBLEM_SVGS = {
  eagle: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><path d="M32 10 L36 16 L40 13 L38 20 C46 18 55 15 60 19 C54 24 49 27 44 29 C50 30 55 32 57 35 C49 36 43 35 38 34 L36 45 L42 53 L32 49 L22 53 L28 45 L26 34 C21 35 15 36 7 35 C9 32 14 30 20 29 C15 27 10 24 4 19 C9 15 18 18 26 20 L24 13 L28 16 Z" fill="currentColor" opacity="0.94"/><polygon points="32,20 35,25 32,27 29,25" fill="#ffe48a"/></svg>`,
  feather: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><path d="M48 10 C32 14 20 28 14 54 L20 50 C34 44 48 30 52 14 Z" fill="currentColor" opacity="0.92"/><line x1="15" y1="53" x2="46" y2="16" stroke="#fff6d6" stroke-width="2.5"/></svg>`,
  spear: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><line x1="14" y1="54" x2="46" y2="18" stroke="#ffe48a" stroke-width="3.5" stroke-linecap="round"/><polygon points="52,10 46,28 36,18" fill="currentColor"/></svg>`,
  paw: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><ellipse cx="32" cy="40" rx="14" ry="11" fill="currentColor"/><circle cx="18" cy="25" r="5" fill="currentColor"/><circle cx="28" cy="18" r="5" fill="currentColor"/><circle cx="39" cy="18" r="5" fill="currentColor"/><circle cx="48" cy="26" r="5" fill="currentColor"/></svg>`,
  lantern: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><rect x="23" y="20" width="18" height="26" rx="6" fill="currentColor" opacity="0.92"/><rect x="20" y="16" width="24" height="5" rx="2" fill="#c99c42"/><rect x="20" y="45" width="24" height="5" rx="2" fill="#c99c42"/><circle cx="32" cy="33" r="6" fill="#fffbe6"/></svg>`,
  sail: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><path d="M34 8c11 7 17 18 17 30H34z" fill="currentColor"/><path d="M30 13c-9 7-15 16-17 25h17z" fill="currentColor" opacity="0.72"/><path d="M32 6v36" stroke="#ffe48a" stroke-width="2.6" stroke-linecap="round"/><path d="M8 42h48c-2 8-7 13-13 13H23C16 55 10 50 8 42z" fill="#c99c42"/><path d="M38 20c4 4 6 8 7 13" stroke="#fff" stroke-width="2" opacity="0.55" fill="none" stroke-linecap="round"/><path d="M7 59.5q5-4 10 0t10 0 10 0 10 0 10 0" stroke="#5ef0e0" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`,
  flame: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><path d="M32 8 C44 22 50 32 46 44 C42 54 22 54 18 44 C14 32 22 22 32 8 Z" fill="currentColor"/><path d="M32 24 C38 32 40 39 36 46 C32 50 28 48 26 42 C24 36 28 30 32 24 Z" fill="#fff2a6"/></svg>`,
  moon: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><path d="M40 12 A20 20 0 1 0 50 46 A16 16 0 1 1 40 12 Z" fill="currentColor"/><circle cx="44" cy="22" r="3" fill="#ffe48a"/></svg>`,
  rose: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><path d="M32 3l5 9H27zM60 24l-7 7-3-10zM4 24l10-3-3 10zM49 57l-10-3 8-6zM15 57l2-9 8 6z" fill="#59b86b"/><g fill="currentColor"><circle cx="32" cy="18.5" r="10.5"/><circle cx="46" cy="28.8" r="10.5"/><circle cx="40.6" cy="45.2" r="10.5"/><circle cx="23.4" cy="45.2" r="10.5"/><circle cx="18" cy="28.8" r="10.5"/></g><g fill="#fff3c4" opacity="0.7"><circle cx="32" cy="25" r="6"/><circle cx="39.6" cy="30.6" r="6"/><circle cx="36.7" cy="39.5" r="6"/><circle cx="27.3" cy="39.5" r="6"/><circle cx="24.4" cy="30.6" r="6"/></g><circle cx="32" cy="33" r="5.4" fill="#c99c42"/></svg>`,
  compass: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" stroke-width="3.5"/><polygon points="32,12 38,32 32,52 26,32" fill="#ffe48a"/><circle cx="32" cy="32" r="4" fill="#182236"/></svg>`,
  crown: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><polygon points="10,46 14,20 26,32 32,14 38,32 50,20 54,46" fill="currentColor"/><rect x="10" y="46" width="44" height="6" rx="2" fill="#ffe48a"/></svg>`,
  halo: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><circle cx="32" cy="32" r="18" fill="none" stroke="currentColor" stroke-width="4"/><polygon points="32,6 36,24 54,32 36,40 32,58 28,40 10,32 28,24" fill="#ffe48a" opacity="0.9"/></svg>`,
  crystal: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><polygon points="32,6 46,28 32,58 18,28" fill="currentColor" opacity="0.92"/><polygon points="32,6 46,28 32,34" fill="#ffffff" opacity="0.38"/><ellipse cx="32" cy="30" rx="22" ry="6" fill="none" stroke="#ffe48a" stroke-width="2.5"/></svg>`,
  arch: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><path d="M9 52 V23 H55 V52 H43 V37 A11 11 0 0 0 21 37 V52 Z" fill="currentColor" opacity="0.92"/><rect x="7" y="16" width="50" height="7" rx="2" fill="#ffe48a"/><path d="M12 28 H52 M12 36 H20 M44 36 H52 M12 44 H20 M44 44 H52" stroke="#182236" stroke-width="1.8" opacity="0.45"/><path d="M23 50 Q32 46 41 50" stroke="#5ef0e0" stroke-width="2.5" fill="none"/></svg>`,
  halberd: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><line x1="20" y1="54" x2="44" y2="10" stroke="#ffe48a" stroke-width="4" stroke-linecap="round"/><path d="M36 14 L52 22 L40 34 Z" fill="currentColor"/><path d="M24 22 L12 16 L18 32 Z" fill="currentColor" opacity="0.8"/></svg>`,
  shield: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><path d="M32 8 L50 15 V33 C50 45 41 53 32 57 C23 53 14 45 14 33 V15 Z" fill="currentColor" opacity="0.9"/><path d="M32 14 V50 M20 28 H44" stroke="#ffe48a" stroke-width="3.5"/></svg>`,
  star: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><polygon points="32,4 38,24 58,32 38,40 32,60 26,40 6,32 26,24" fill="currentColor"/><circle cx="32" cy="32" r="7" fill="#fff8dc"/></svg>`,
  koi: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><path d="M5 57c2-6 8-7 11-3 3-6 11-6 14 0 4-5 11-4 13 1 4-4 11-3 13 2z" fill="#fff" opacity="0.4"/><path d="M22 43C15 40 9 43 6 50c6-1 9 0 11 4 2-5 5-7 9-8z" fill="currentColor" opacity="0.8"/><path d="M20 43C21 29 32 16 46 12c6-1 10 3 9 9-3 13-16 24-32 25z" fill="currentColor"/><path d="M29 24c-2-7 2-13 10-15-1 4 1 6 4 6z" fill="#ffe48a"/><path d="M37 37c1 7 6 11 13 11 0-5-3-9-8-13z" fill="#ffe48a"/><path d="M28 35c0-5 4-9 9-10 2 4-2 11-9 10zM43 17c3-2 6-1 7 1-1 4-5 6-9 5 0-2 0-4 2-6z" fill="#fff" opacity="0.75"/><circle cx="50.5" cy="17.5" r="1.8" fill="#182236"/></svg>`,
  lighthouse: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><path d="M28 20 4 11v15l24-3zM36 20l24-9v15l-24-3z" fill="#ffe48a" opacity="0.55"/><path d="M26 52l2.6-27h6.8L38 52z" fill="currentColor"/><path d="M27.8 33h8.4l.6 6h-9.6zM26.6 45h10.8l.6 6h-12z" fill="#182236" opacity="0.4"/><rect x="28" y="17" width="8" height="7" fill="#fffbe6"/><path d="M26 17l6-8 6 8z" fill="#c99c42"/><rect x="25" y="23" width="14" height="3" rx="1.2" fill="#c99c42"/><path d="M13 57c2-6 8-8 13-5h12c5-3 11-1 13 5z" fill="#c99c42"/><path d="M5 59q4.5-4 9 0t9 0 9 0 9 0 9 0 9 0" stroke="#5ef0e0" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`,
  matriarch: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><path d="M35 18C34 10 30 5 23 2c4 6 5 11 5 17zM29 21C25 13 18 9 10 9c6 4 9 9 11 15zM23 27c-5-6-11-8-18-7 6 3 10 7 13 12zM19 36c-5-4-10-4-16-1 6 1 10 5 13 9z" fill="#c99c42"/><path d="M13 58c0-13 2-24 8-32 6-8 17-10 25-6 4 2 7 6 7 11-8-1-13 2-13 8 0 7 3 13 8 19z" fill="currentColor"/><path d="M45 20c9-1 16 5 16 14 0 4-1 7-3 10-1-5-5-9-11-9-3 0-5 0-7 1 3-4 6-9 5-16z" fill="#8fb4d4"/><path d="M34 22c4-2 8-2 12 0" stroke="#182236" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="40.5" cy="27" r="3.4" fill="#8fd0ff"/><circle cx="41" cy="27" r="1.7" fill="#182236"/><path d="M20 44c3 2 7 2 10 0M18 51c5 3 11 3 15 0M24 37c2 1 5 1 7 0" stroke="#c99c42" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  tidecrown: `<svg viewBox="0 0 64 64" class="card-emblem-svg"><g transform="rotate(-9 32 34)"><path d="M10 46 13 19l11 12 8-19 8 19 11-12 3 27z" fill="currentColor"/><path d="M12 38h40v6H12z" fill="#ffe48a"/><path d="M32 20c4 5 5 7 5 10a5 5 0 0 1-10 0c0-3 1-5 5-10z" fill="#fffbe6"/><circle cx="13" cy="17" r="3.2" fill="#ffe48a"/><circle cx="32" cy="10" r="3.6" fill="#ffe48a"/><circle cx="51" cy="17" r="3.2" fill="#ffe48a"/></g><path d="M3 47q5-6 10 0t10 0 10 0 10 0 10 0 8 0v13H3z" fill="#1f8fb0"/><path d="M3 47q5-6 10 0t10 0 10 0 10 0 10 0 8 0" stroke="#c9fbff" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M9 54q4-3 8 0t8 0M36 55q4-3 8 0t8 0" stroke="#c9fbff" stroke-width="1.8" opacity="0.6" fill="none" stroke-linecap="round"/></svg>`,
};

const ELEMENT_SIGILS = {
  wind: `<path d="M3 9h11.5a3 3 0 1 0-3-3M3 13.5h15a3.2 3.2 0 1 1-3.2 3.2M3 18h7.5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>`,
  fire: `<path d="M12.6 1.8c.6 4.6 6.4 6.6 6.4 12.6a7 7 0 0 1-14 .2c0-3.4 2.3-4.9 2.6-8.1 1.8.8 2.9 2.2 3.1 4 1.5-2.3 2.1-5.3 1.9-8.7z" fill="currentColor"/><path d="M12 12.5c1.9 2 2.9 3.3 2.9 5a2.9 2.9 0 0 1-5.8 0c0-1.7 1-3 2.9-5z" fill="#fff6d0"/>`,
  light: `<circle cx="12" cy="12" r="4.6" fill="currentColor"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3M4.8 4.8l2.1 2.1M17.1 17.1l2.1 2.1M4.8 19.2l2.1-2.1M17.1 6.9l2.1-2.1" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
  earth: `<path d="M1.5 20 9 6.5l4.6 7.5 2.4-3.5L22.5 20z" fill="currentColor"/><path d="M9 6.5l2.8 4.6-2 1.4-1.6-1.3-1.8.5z" fill="#fff" opacity="0.75"/>`,
  water: `<path d="M12 1.8c4.7 5.5 7.2 9 7.2 12.8a7.2 7.2 0 0 1-14.4 0c0-3.8 2.5-7.3 7.2-12.8z" fill="currentColor"/><path d="M8.2 14.6a3.9 3.9 0 0 0 3.4 3.9" stroke="#fff" stroke-width="1.9" fill="none" opacity="0.8" stroke-linecap="round"/>`,
};

const sigil = (element) => `<svg viewBox="0 0 24 24" class="el-sigil" aria-hidden="true">${ELEMENT_SIGILS[element]}</svg>`;

// One picture per rule. A card is [x, y, side, numbers by edge, captured], a mark is [x, y, text] on a touching edge.
const RULE_PICTURES = {
  capture: {
    cards: [[20, 24, 'yours', { right: 7 }], [62, 24, 'theirs', { left: 4 }, true]],
    marks: [[58, 41, '>']],
  },
  same: {
    cards: [
      [20, 46, 'yours', { top: 5, right: 7 }],
      [20, 4, 'theirs', { bottom: 5 }, true],
      [62, 46, 'theirs', { left: 7 }, true],
    ],
    marks: [[37, 42, '='], [58, 63, '=']],
  },
  sameWall: {
    cards: [[20, 14, 'yours', { top: 10, right: 6 }], [62, 14, 'theirs', { left: 6 }, true]],
    marks: [[37, 11, '='], [58, 31, '=']],
    scene: '<path class="rp-rim" d="M8 5h104"/>',
  },
  plus: {
    cards: [
      [20, 46, 'yours', { top: 3, right: 4 }],
      [20, 4, 'theirs', { bottom: 6 }, true],
      [62, 46, 'theirs', { left: 5 }, true],
    ],
    marks: [[37, 42, '9'], [58, 63, '9']],
  },
  combo: {
    cards: [
      [2, 24, 'yours', { right: 5 }],
      [43, 24, 'theirs', { left: 5, right: 8 }, true],
      [84, 24, 'theirs', { left: 3 }, true],
    ],
    marks: [[39.5, 41, '='], [80.5, 41, '>']],
  },
  elemental: {
    cards: [[12, 26, 'yours', {}], [74, 26, 'yours', {}]],
    marks: [[46, 26, '+1'], [108, 26, '−1']],
    scene: `
      <g class="rp-tile"><rect x="6" y="20" width="46" height="46" rx="8"/><rect x="68" y="20" width="46" height="46" rx="8"/></g>`,
    sigils: [[19, 33, 'fire'], [81, 33, 'water']],
  },
  fallenAce: {
    cards: [[20, 24, 'yours', { right: 1 }], [62, 24, 'theirs', { left: 10 }, true]],
    marks: [[58, 41, '>']],
  },
  tide: {
    cards: [[20, 12, 'yours', { right: 2 }], [62, 12, 'theirs', { left: 8 }, true]],
    marks: [[58, 29, '>']],
    scene: '<path class="rp-water" d="M4 62q7-7 14 0t14 0 14 0 14 0 14 0 14 0 14 0 14 0v16H4z"/>',
  },
  suddenDeath: {
    cards: [[14, 24, 'yours', { center: 5 }], [72, 24, 'theirs', { center: 5 }]],
    marks: [],
    scene: '<path class="rp-again" d="M51 32a10 10 0 1 1-1 16M51 25v8h8"/>',
  },
  lowWins: {
    cards: [[20, 24, 'yours', { right: 3 }], [62, 24, 'theirs', { left: 8 }, true]],
    marks: [[58, 41, '<']],
  },
  nearSame: {
    cards: [
      [20, 46, 'yours', { top: 5, right: 7 }],
      [20, 4, 'theirs', { bottom: 6 }, true],
      [62, 46, 'theirs', { left: 7 }, true],
    ],
    marks: [[37, 42, '≈'], [58, 63, '=']],
  },
  nailed: {
    cards: [[20, 24, 'yours', { right: 2 }], [62, 24, 'theirs', { left: 9 }]],
    marks: [[37, 24, '📌']],
  },
  threads: {
    cards: [[14, 24, 'yours', { center: 3 }], [72, 24, 'yours rp-sewn', { center: 5 }]],
    marks: [[60, 41, '+2']],
  },
};

const EDGE_SPOTS = { top: [17, 9], right: [26, 18.5], bottom: [17, 25.5], left: [8, 18.5], center: [17, 17.5] };

function buildRulePicture(ruleId) {
  const { cards, marks, scene = '', sigils = [] } = RULE_PICTURES[ruleId];
  const cardsSvg = cards.map(([x, y, side, numbers, captured]) => {
    const digits = Object.entries(numbers).map(([edge, rank]) => {
      const [dx, dy] = EDGE_SPOTS[edge];
      return `<text x="${x + dx}" y="${y + dy}">${formatRank(rank)}</text>`;
    });
    return `<g class="rp-${side} ${captured ? 'rp-won' : ''}">
      <rect x="${x}" y="${y}" width="34" height="34" rx="5"/>${digits.join('')}</g>`;
  });
  const marksSvg = marks.map(([x, y, text]) => {
    const width = 8 + text.length * 6;
    return `<g class="rp-mark"><rect x="${x - width / 2}" y="${y - 6}" width="${width}" height="12" rx="6"/>
      <text x="${x}" y="${y}">${esc(text)}</text></g>`;
  });
  const sigilsSvg = sigils.map(([x, y, element]) =>
    `<svg x="${x}" y="${y}" width="20" height="20" viewBox="0 0 24 24" color="${ELEMENTS[element].color}">
      ${ELEMENT_SIGILS[element]}</svg>`
  );
  return `<svg viewBox="0 0 120 84" class="rule-picture" aria-hidden="true">
    ${scene}${cardsSvg.join('')}${sigilsSvg.join('')}${marksSvg.join('')}</svg>`;
}

const CITY_PAINTINGS = {
  banaue_aerie: './assets/city_banaue.jpg',
  port_solis: './assets/city_solis.jpg',
  watchtower_outpost: './assets/city_watchtower.jpg',
  observatory_quarter: './assets/city_observatory.jpg',
  mist_hollow: './assets/city_mist_hollow.jpg',
  stormwall_bastion: './assets/city_stormwall.jpg',
};

// =========================================================================
// SMALL HELPERS
// =========================================================================

// How long each beat of a match lasts, in milliseconds.
const PACE = {
  spin: 760,
  opening: 320,
  think: 340,
  choose: 200,
  fly: 260,
  wave: 400,
  tide: 760,
  suddenDeath: 1300,
  settle: 240,
  outcome: 950,
  veil: 350,
  claim: 460,
};

const HAND_SIZE = 5;
const MIDDLE = 4; // the cell of the board where a card can be nailed down
const ARROW_STEPS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const OUTCOMES = {
  win: { callout: 'Victory!', word: 'Victory', sound: () => sfx.cardWin() },
  draw: { callout: 'A draw', word: 'Draw', sound: () => sfx.cardDraw() },
  lose: { callout: 'Defeat', word: 'Defeat', sound: () => sfx.cardLose() },
};

const rivalOf = (side) => (side === 'player' ? 'opponent' : 'player');
const cardName = (cardId) => TRIAD_CARDS[cardId].name;
const cityName = (cityId) => WORLD_CITIES.find((city) => city.id === cityId)?.name || 'the city';

/** Where a challenger sits: the city, and before it the area if it is outside the first painting. */
function getSeatName({ id, cityId }) {
  const scene = getCityScenes(cityId).find(({ spots }) => spots.some((spot) => spot.challengerId === id));
  return !scene || scene.id === cityId ? cityName(cityId) : `${scene.name}, ${cityName(cityId)}`;
}
const rankSum = (cardId) => TRIAD_CARDS[cardId].ranks.reduce((sum, rank) => sum + rank, 0);
const byStrength = (a, b) => rankSum(b) - rankSum(a) || TRIAD_CARDS[b].level - TRIAD_CARDS[a].level;
const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

function buildStars(rating) {
  const n = Math.max(0, Math.min(4, Math.round(Number(rating) || 0)));
  const stars = `${'★'.repeat(n)}<s>${'★'.repeat(4 - n)}</s>`;
  return `<span class="triad-stars" role="img" aria-label="${plural(n, 'star')} of 4">${stars}</span>`;
}

function createElement(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

function animate(element, keyframes, options) {
  if (!prefersReducedMotion()) element.animate(keyframes, options);
}

/** Tips the card under the pointer toward it (rAF-throttled to avoid layout thrashing on fast sweeps). */
let tiltPending = null;
let tiltRaf = 0;
function tiltCard(e) {
  if (e.pointerType === 'touch') return;
  const card = e.target.closest?.('button.triad-card');
  if (!card) return;
  tiltPending = { card, clientX: e.clientX, clientY: e.clientY };
  if (tiltRaf) return;
  tiltRaf = requestAnimationFrame(() => {
    tiltRaf = 0;
    const job = tiltPending;
    tiltPending = null;
    if (!job?.card?.isConnected) return;
    const box = job.card.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x = (job.clientX - box.left) / box.width;
    const y = (job.clientY - box.top) / box.height;
    job.card.style.setProperty('--tilt-x', `${((0.5 - y) * 18).toFixed(1)}deg`);
    job.card.style.setProperty('--tilt-y', `${((x - 0.5) * 18).toFixed(1)}deg`);
    job.card.style.setProperty('--glare', `${(x * 100).toFixed(0)}% ${(y * 100).toFixed(0)}%`);
  });
}

/** A match before the first card lies. `hand` and `deck` are the cards of the player and of the opponent. */
function createMatch({ rules, hand, deck, starter, random = Math.random, tileElements = null, ...given }) {
  return {
    cityId: null,
    cup: null,
    cupResult: null,
    maxStars: null,
    ...given,
    rules: { ...rules },
    random,
    board: Array(9).fill(null),
    tileElements: tileElements ?? generateElementalBoard(rules.elemental, random),
    playerHand: [...hand],
    opponentHand: [...deck],
    opponentOriginalDeck: [...deck],
    lastLaid: {}, // { player, opponent }: the card that each side has laid last
    captures: [], // { owner, by, card }: `owner` has turned `card` by laying `by`
    selectedHandIdx: 0,
    starter,
    turn: starter,
    busy: true, // the table is being set, a card is moving, or the opponent is thinking
    underway: false, // the player has laid a card, so leaving gives the match away
    replays: 0, // Sudden Death boards so far
    finished: false,
    outcome: null, // 'win' | 'lose' | 'draw'
    scores: null,
    masteryBefore: 0,
    rewardClaimed: false,
    rewardSummary: null,
  };
}

/** Who begins when nobody says it: a slight edge for the player. */
const drawStarter = (random = Math.random) => (random() < 0.6 ? 'player' : 'opponent');

/** The steps in which the board plays a placement back. Links that are equally far along a Combo chain share one. */
function groupIntoWaves(triggers) {
  const linkOf = new Map();
  const waves = [];
  for (const trigger of triggers) {
    const link = trigger.kind === 'COMBO' ? linkOf.get(trigger.from) + 1 : 0;
    for (const cell of trigger.cells) linkOf.set(cell, link);
    const last = waves.at(-1);
    if (last?.kind === trigger.kind && last.link === link) last.captures.push(trigger);
    else waves.push({ kind: trigger.kind, link, captures: [trigger] });
  }
  return waves;
}

/** A selector that finds the same control again after its panel was rebuilt. Its first data attribute names it. */
function describeControl(control) {
  const data = [...control.attributes].find(({ name }) => name.startsWith('data-'));
  if (data) return `[${data.name}="${data.value}"]`;
  return control.id ? `#${control.id}` : null;
}

/**
 * Opens a guest match to look at it without a voyage. All parameters are optional:
 *   ?preview=guest_match&rules=same+plus+nearSame+nailed+threads&stars=3&starter=opponent&seed=7&in=page
 * `in=page` puts the table into the camp's page instead of over it.
 */
export function openGuestPreview(game, params) {
  const { ui } = game;
  const wanted = (params.get('rules') ?? 'same nearSame nailed threads').split(/[\s+,]+/).filter(Boolean);
  const rules = Object.fromEntries(wanted.map((id) => [id, id === 'nailed' || id === 'nearSame' ? 'player' : true]));
  if (rules.threads) {
    rules.threads = {
      player: { village_sparrow: [2, 2, 2, 2], cloud_koi: [0, 1, 0, 0] },
      opponent: { chrono_monk_card: [1, 1, 1, 1] },
    };
  }
  let dice = Number(params.get('seed')) || 7;
  game.openCamp();
  const isInPage = params.get('in') === 'page';
  if (isInPage) {
    ui.worldUI.mode = 'triad_match';
    ui.worldUI.render();
  }
  ui.triad.startGuestMatch({
    challenger: {
      name: 'The First Falconer',
      title: 'Who Never Finished the Map',
      spriteKey: 'first_falconer',
      quote: '“I have not sat across from anyone in six hundred years. Do you play?”',
    },
    hand: ['village_sparrow', 'cloud_koi', 'haribon', 'lion_templar', 'sky_poacher'],
    deck: ['haribon_matriarch', 'aether_valkyrie_card', 'chrono_monk_card', 'haribon', 'first_falconer_card'],
    rules,
    difficulty: Number(params.get('stars')) || 3,
    starter: params.get('starter'),
    random: () => (dice = (dice * 16807) % 2147483647) / 2147483647,
    venue: { name: 'One hand of cards', place: 'The Painted Edge' },
    stakes: { win: 'She will have to sit out a turn.', draw: 'Both sides are a little safer now.', lose: 'She stands up stronger.' },
    host: isInPage ? document.getElementById('world-triad-host') : null,
    onExit: ({ outcome, quit }) => {
      if (isInPage) {
        ui.worldUI.mode = 'city';
        ui.worldUI.render();
      }
      ui.showToast(`The table is closed: ${outcome}${quit ? ', by leaving' : ''}.`);
    },
  });
}

export class TriadController {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;

    this.view = 'hall'; // 'hall' | 'match'
    this.hallTab = 'deck'; // 'deck' | 'mastery' | 'cardmod'
    this.lastRenderedHallTab = null;
    this.deckSlot = null; // hand slot that waits for a card from the album
    this.albumFilter = 'all'; // 'all' | 'wind' | 'fire' | 'light' | 'earth' | 'water' | 'low' | 'ace_slayer'
    this.targetTable = null; // optional { label, maxStars, cityId, returnModal } when adjusting a hand for a capped table
    this.inspectedCard = null;
    this.modHeroId = 'tala';

    this.match = null;
    this.onMatchResult = null;
    this.onMatchExit = null;
    this.els = null; // the parts of the arena that change during a match
    this.hoveredCell = null;
    this.timers = new Set();
    this.pageEvents = null; // AbortController of the listeners a match puts on the page
  }

  get camp() {
    return this.game.campaign;
  }

  getPortrait(spriteKey) {
    return this.ui.getPortraitUrl(spriteKey);
  }

  render(container) {
    this.container = container;
    if (this.view === 'match' && this.match) {
      this.renderMatch();
    } else {
      this.view = 'hall';
      this.renderHall();
    }
  }

  cleanup() {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    this.pageEvents?.abort();
    this.hoveredCell = null;
  }

  /** Resolves after `ms`. cleanup() drops the timer and whatever waits for it, so a closed match simply stops. */
  wait(ms) {
    return new Promise((resolve) => {
      const id = setTimeout(() => {
        this.timers.delete(id);
        resolve();
      }, ms);
      this.timers.add(id);
    });
  }

  // =========================================================================
  // CARD VISUAL RENDERER (FF8 4-WAY COMPASS RANKS + ART + ELEMENT)
  // =========================================================================
  /**
   * With `clickableAttr` the card is a button that carries those attributes. `thread` is its embroidery as
   * [top, right, bottom, left]: the raised numbers are shown in gold thread.
   */
  renderCardHTML(
    cardId,
    {
      owner = 'player',
      selected = false,
      flipped = false,
      placed = false,
      tileEl = null,
      mini = false,
      lazy = false,
      badgeText = '',
      clickableAttr = '',
      thread = null,
      nailed = false,
    } = {}
  ) {
    const card = TRIAD_CARDS[cardId];
    if (!card) return '';
    const element = ELEMENTS[card.element];
    const shown = getShownRanks(cardId, thread);
    const [top, right, bottom, left] = shown.map(formatRank);
    const isRaised = shown.map((rank, side) => rank > card.ranks[side]);
    const isSewn = isRaised.includes(true);
    const mod = tileEl ? getElementModifier(cardId, tileEl) : 0;
    const extras = `${isSewn ? ' Embroidered.' : ''}${nailed ? ' Nailed down.' : ''}`;
    const spoken = `${card.name}. Top ${top}, right ${right}, bottom ${bottom}, left ${left}. ${element.label}.${extras}`;
    const tag = clickableAttr ? 'button' : 'span';
    const attrs = clickableAttr ? `type="button" ${clickableAttr}` : 'role="img"';
    const cls = [
      'triad-card',
      `owner-${owner}`,
      `lvl-${card.level}`,
      selected && 'selected',
      flipped && 'just-flipped',
      placed && 'on-board',
      mini && 'mini',
      isSewn && 'sewn',
    ].filter(Boolean);
    const rank = (edge, value, side) =>
      `<span class="rk rk-${edge} ${value === 'A' ? 'ace' : ''} ${isRaised[side] ? 'raised' : ''}">${value}</span>`;

    return `
      <${tag} class="${cls.join(' ')}" ${attrs} data-card="${cardId}" aria-label="${esc(spoken)}">
        <span class="tc-art">${this.buildCardArt(card, lazy)}</span>
        <span class="tc-ranks">${rank('t', top, 0)}${rank('l', left, 3)}${rank('r', right, 1)}${rank('b', bottom, 2)}</span>
        <span class="tc-elem" style="color:${element.color}" title="${element.label}">${sigil(card.element)}</span>
        ${mod ? `<span class="tc-mod ${mod > 0 ? 'up' : 'down'}">${mod > 0 ? '+1' : '−1'}</span>` : ''}
        ${nailed ? '<span class="tc-nail" title="Nailed down: nobody can turn it">📌</span>' : ''}
        ${badgeText ? `<span class="tc-badge">${esc(badgeText)}</span>` : ''}
        <span class="tc-name"><span class="tc-level">${'<i></i>'.repeat(card.level)}</span>${esc(card.name)}</span>
      </${tag}>
    `;
  }

  buildCardArt(card, lazy = false) {
    const imgAttrs = lazy ? ' loading="lazy" decoding="async"' : ' decoding="async"';
    if (card.cardArt) {
      return `<img class="tc-art-img tc-card-illus" src="${card.cardArt}" alt=""${imgAttrs} />`;
    }
    if (card.artType === 'portrait') {
      const url = this.getPortrait(card.spriteKey);
      return url ? `<img class="tc-art-img" src="${url}" alt=""${imgAttrs} />` : '';
    }
    const svg = EMBLEM_SVGS[card.emblem] || EMBLEM_SVGS.star;
    return `<span class="tc-emblem" style="--accent:${card.accent}">${svg}</span>`;
  }

  // =========================================================================
  // VIEW 1: TRIAD HALL (DECK & ALBUM · MASTERY & RIVALS · CARD-MOD FORGE)
  // =========================================================================
  /** A hand is built for a table in this town. After a journey nobody can be sent back to it. */
  forgetDistantTable() {
    if (this.targetTable && this.targetTable.cityId !== this.camp.world.currentCityId) this.targetTable = null;
  }

  renderHall() {
    this.forgetDistantTable();
    const { wins, draws, losses, ownedCards } = this.camp.triad;
    const { uniqueCount } = this.camp.getTriadMasteryBonuses();
    const spares = Object.values(ownedCards).reduce((sum, count) => sum + Math.max(0, count - 1), 0);
    const forgeIcon = this.camp.world.cardModUnlocked ? '✦' : '🔒';
    const tabs = [
      ['deck', `🃏 Deck &amp; Album (${uniqueCount}/${TRIAD_CARD_ORDER.length})`],
      ['mastery', '★ Mastery &amp; Rivals'],
      ['cardmod', `${forgeIcon} Card-Mod Forge ${spares > 0 ? `(${spares})` : ''}`],
    ];
    const builders = {
      deck: () => this.buildDeckBuilderHTML(),
      mastery: () => this.buildMasteryAndRivalsHTML(),
      cardmod: () => this.buildCardModHTML(),
    };

    const prevScroll = this.lastRenderedHallTab === this.hallTab ? this.container.scrollTop : 0;
    this.lastRenderedHallTab = this.hallTab;
    const focused = this.container.contains(document.activeElement) ? describeControl(document.activeElement) : null;
    this.container.innerHTML = `
      <div class="triad-hall">
        <div class="triad-subbar">
          <div class="triad-subtabs">
            ${tabs
              .map(([id, label]) => {
                const active = id === this.hallTab;
                return `<button class="filter-pill ${active ? 'active' : ''}" data-triad-sub="${id}"
                  aria-pressed="${active}">${label}</button>`;
              })
              .join('')}
          </div>
          <div class="triad-record">
            <span>Record: <b>${wins}W</b> · ${draws}D · ${losses}L</span>
            <button class="btn-ghost" data-triad-help>How to play</button>
          </div>
        </div>
        ${builders[this.hallTab]()}
      </div>
    `;
    this.container.scrollTop = prevScroll;
    if (focused) this.container.querySelector(focused)?.focus({ preventScroll: true });
    this.bindHallEvents();
  }

  bindHallEvents() {
    const hall = this.container.querySelector('.triad-hall');
    hall.addEventListener('click', (e) => {
      const control = e.target.closest('button');
      if (control) this.onHallClick(control);
    });
    hall.addEventListener('pointermove', tiltCard);
    for (const type of ['mouseover', 'focusin']) {
      hall.addEventListener(type, (e) => {
        const cardId = e.target.closest('.deck-builder button[data-card]')?.dataset.card;
        if (cardId) this.inspectCard(cardId);
      });
    }
  }

  onHallClick(control) {
    const { triadSub, deckSlot, albumAdd, albumFilter, loadoutSlot, modHero, modGold, modElixir } = control.dataset;
    if (triadSub) {
      sfx.select();
      this.hallTab = triadSub;
      this.renderHall();
    } else if (loadoutSlot !== undefined) {
      if (this.camp.selectTriadDeckSlot(Number(loadoutSlot))) {
        this.deckSlot = null;
        sfx.cardPick();
        this.renderHall();
      }
    } else if (albumFilter) {
      sfx.select();
      this.albumFilter = albumFilter;
      this.renderHall();
    } else if ('returnTable' in control.dataset) {
      sfx.select();
      this.returnToTargetTable();
    } else if ('clearTarget' in control.dataset) {
      sfx.select();
      this.targetTable = null;
      this.renderHall();
    } else if (modHero) {
      sfx.select();
      this.modHeroId = modHero;
      this.renderHall();
    } else if (deckSlot) this.pickDeckSlot(Number(deckSlot));
    else if (albumAdd) this.addToDeck(albumAdd);
    else if (modGold) this.refineCard(modGold);
    else if (modElixir) this.infuseCard(modElixir);
    else if ('triadHelp' in control.dataset) this.showRules(Object.values(TRIAD_RULES), 'How Aerie Triad is played');
  }

  returnToTargetTable() {
    const target = this.targetTable;
    this.targetTable = null;
    if (target?.returnModal && this.ui.worldUI) {
      this.ui.worldUI.mode = 'city';
      this.ui.worldUI.modal = target.returnModal;
      this.ui.worldUI.render();
      return;
    }
    this.renderHall();
  }

  // --- Deck & album ---

  countInHand(cardId) {
    return this.camp.triad.deck.filter((id) => id === cardId).length;
  }

  /** Copies outside the active hand. */
  countFree(cardId) {
    return (this.camp.triad.ownedCards[cardId] || 0) - this.countInHand(cardId);
  }

  findWeakestSlot() {
    const strengths = this.camp.triad.deck.map(rankSum);
    return strengths.indexOf(Math.min(...strengths));
  }

  matchesAlbumFilter(cardId) {
    const filter = this.albumFilter || 'all';
    if (filter === 'all') return true;
    const card = TRIAD_CARDS[cardId];
    if (filter === 'low') return card.level <= 2;
    if (filter === 'ace_slayer') return card.ranks.some((r) => r <= 2);
    return card.element === filter;
  }

  describeDeckEligibility(stars) {
    const cap = getTightestCap(stars);
    if (!cap) return 'Open Format tables only (swap in Lv.1–2 cards for Star-Capped tables)';
    if (cap <= 10) return `Qualifies for ★${cap}+ Commoner, Tactician & Open tables`;
    if (cap <= 12) return `Qualifies for ★${cap}+ Tactician, Port Solis Cup & Open tables`;
    return `Qualifies for ★${cap}+ Elite & Open tables`;
  }

  buildDeckBuilderHTML() {
    const { deck, ownedCards, deckSlots = [], activeDeckSlot = 0 } = this.camp.triad;
    const strength = deck.reduce((sum, cardId) => sum + rankSum(cardId), 0);
    const stars = getDeckStars(deck);
    const waiting = this.deckSlot;
    const target = this.targetTable;
    const targetLegal = target ? isDeckLegalForCap(deck, target.maxStars) : true;
    const slots = deck.map((cardId, idx) =>
      this.renderCardHTML(cardId, {
        mini: true,
        selected: idx === waiting,
        badgeText: `#${idx + 1}`,
        clickableAttr: `data-deck-slot="${idx}" aria-pressed="${idx === waiting}"`,
      })
    );
    const hint =
      waiting === null
        ? 'Pick a slot, then pick a card from your album below to place there—or click any card to replace your lowest-ranked slot.'
        : `Slot ${waiting + 1} is waiting: pick a card from your album, or another slot to swap places.`;

    const loadoutTabs = deckSlots
      .map((slot, idx) => {
        const slotStars = getDeckStars(slot.cards);
        const active = idx === activeDeckSlot;
        const capMark = target?.maxStars ? (slotStars <= target.maxStars ? ' ✓' : ' ⚠') : '';
        return `
          <button type="button" class="loadout-tab ${active ? 'active' : ''}" data-loadout-slot="${idx}" aria-pressed="${active}">
            <span class="lt-name">${esc(slot.name)}</span>
            <span class="lt-stars">★${slotStars}${capMark}</span>
          </button>
        `;
      })
      .join('');

    const targetBanner = target
      ? `
        <div class="deck-target-banner ${targetLegal ? 'legal' : 'over'}">
          <div class="dtb-info">
            <strong>⚖ Building Hand for ${esc(target.label)}</strong>
            <span>${
              targetLegal
                ? `Your hand weighs ★${stars} / ★${target.maxStars} Cap — Ready to duel!`
                : `Your hand weighs ★${stars} / ★${target.maxStars} Cap — swap in lower-level cards to drop ${stars - target.maxStars}★.`
            }</span>
          </div>
          <div class="dtb-actions">
            <button type="button" class="btn-primary" data-return-table>← Back to ${esc(target.label)}</button>
            <button type="button" class="btn-ghost" data-clear-target aria-label="Dismiss target">✕</button>
          </div>
        </div>
      `
      : '';

    const filters = [
      ['all', 'All Cards'],
      ['low', '★1–2 Light'],
      ['ace_slayer', '⚔ 2-Edge (Fallen Ace)'],
      ...Object.values(ELEMENTS).map((el) => [el.id, `${el.icon} ${el.label}`]),
    ];
    const filterBar = `
      <div class="album-filters" role="group" aria-label="Filter album cards">
        ${filters
          .map(([id, label]) => {
            const active = this.albumFilter === id;
            return `<button type="button" class="filter-pill ${active ? 'active' : ''}" data-album-filter="${id}" aria-pressed="${active}">${label}</button>`;
          })
          .join('')}
      </div>
    `;

    const levels = [1, 2, 3, 4, 5]
      .map((level) => {
        const ids = TRIAD_CARD_ORDER.filter((cardId) => TRIAD_CARDS[cardId].level === level && this.matchesAlbumFilter(cardId));
        if (ids.length === 0) return '';
        const found = ids.filter((cardId) => ownedCards[cardId] > 0).length;
        return `
          <h3 class="album-level">Level ${level} (★${level} each) <span>${found} of ${ids.length}</span></h3>
          <div class="album-grid">${ids.map((cardId) => this.buildAlbumCardHTML(cardId)).join('')}</div>
        `;
      })
      .filter(Boolean);

    return `
      <div class="deck-builder">
        <div>
          ${targetBanner}
          <div class="deck-active-strip">
            ${loadoutTabs ? `<div class="deck-loadout-bar" role="group" aria-label="Saved deck loadouts">${loadoutTabs}</div>` : ''}
            <div class="deck-strip-head">
              <div>
                <div class="panel-heading">Active 5-Card Battle Hand
                  <span class="deck-stars-pill ${target && !targetLegal ? 'over' : ''}">★${stars}${target?.maxStars ? ` / ★${target.maxStars}` : ' Stars'}</span>
                  <span class="deck-strength">Strength ${strength}</span>
                </div>
                <div class="deck-format-strip">${esc(this.describeDeckEligibility(stars))}</div>
                <div class="deck-hint">${hint}</div>
              </div>
            </div>
            <div class="deck-five-row">${slots.join('')}</div>
          </div>
          <div class="panel-heading album-heading">Collector’s Card Album
            (${this.camp.getUniqueTriadCardCount()} / ${TRIAD_CARD_ORDER.length} Discovered)</div>
          ${filterBar}
          ${levels.length > 0 ? levels.join('') : '<div class="empty-note">No cards match that filter yet.</div>'}
        </div>
        <aside class="card-inspector">${this.buildInspectorHTML(this.inspectedCard || deck[0])}</aside>
      </div>
    `;
  }

  buildAlbumCardHTML(cardId) {
    const owned = this.camp.triad.ownedCards[cardId] || 0;
    if (owned === 0) {
      return `
        <button type="button" class="triad-card card-back mini" data-album-peek data-card="${cardId}"
          aria-label="Undiscovered card, level ${TRIAD_CARDS[cardId].level}">
          <span class="cb-emblem">✦</span>
          <span class="tc-name">???</span>
        </button>
      `;
    }
    const free = this.countFree(cardId) > 0;
    return this.renderCardHTML(cardId, {
      owner: free ? 'player' : 'muted',
      mini: true,
      lazy: true,
      badgeText: free ? `×${owned}` : 'In hand',
      clickableAttr: free ? `data-album-add="${cardId}"` : 'data-album-peek',
    });
  }

  inspectCard(cardId) {
    if (cardId === this.inspectedCard) return;
    this.inspectedCard = cardId;
    this.container.querySelector('.card-inspector').innerHTML = this.buildInspectorHTML(cardId);
  }

  buildInspectorHTML(cardId) {
    const card = TRIAD_CARDS[cardId];
    const element = ELEMENTS[card.element];
    const owned = this.camp.triad.ownedCards[cardId] || 0;
    const copies = `${plural(owned, 'copy', 'copies')}, ${this.countInHand(cardId) || 'none'} in your hand`;
    const sources = `
      <h4>Where to find ${owned > 0 ? 'more' : 'it'}</h4>
      <ul>${this.listCardSources(cardId).map((source) => `<li>${esc(source)}</li>`).join('')}</ul>
    `;
    if (owned === 0) {
      return `
        <span class="triad-card card-back"><span class="cb-emblem">✦</span><span class="tc-name">???</span></span>
        <h3>Undiscovered</h3>
        <div class="ci-traits"><span>Level ${card.level}</span></div>
        ${sources}
      `;
    }
    return `
      ${this.renderCardHTML(cardId)}
      <h3>${esc(card.name)}</h3>
      <div class="ci-traits">
        <span>Level ${card.level}</span>
        <span style="color:${element.color}">${sigil(card.element)} ${element.label}</span>
        <span>Strength ${rankSum(cardId)}</span>
      </div>
      <p>${esc(card.flavor)}</p>
      <div class="ci-copies">${copies}</div>
      ${sources}
    `;
  }

  /** People and stalls the player can walk up to right now. */
  listVisibleSpots() {
    return WORLD_CITIES.filter((city) => this.camp.isCityUnlocked(city.id))
      .flatMap((city) => getCitySpots(city.id).map((spot) => ({ ...spot, cityName: city.name })))
      .filter((spot) => !spot.isHiddenUntil || spot.isHiddenUntil(this.camp));
  }

  /** Whether a challenger, cup or battle has opened to the player: its region, and its own condition if any. */
  isOpen({ cityId, isUnlocked }) {
    return (!cityId || this.camp.isCityUnlocked(cityId)) && (!isUnlocked || isUnlocked(this.camp));
  }

  /** Whether the player can have met this challenger: the region is open, and nothing keeps them from their seat. */
  isChallengerKnown(challenger) {
    if (!this.isOpen(challenger)) return false;
    const seat = getCitySpots(challenger.cityId).find((spot) => spot.challengerId === challenger.id);
    return !seat?.isHiddenUntil || seat.isHiddenUntil(this.camp);
  }

  listCardSources(cardId) {
    const holds = (list) => (list || []).some((entry) => entry.id === cardId);
    const visibleSpots = this.listVisibleSpots();
    const stalls = visibleSpots
      .filter((spot) => holds(WORLD_SHOPS[spot.shopId]?.cards))
      .map((spot) => `${WORLD_SHOPS[spot.shopId].name}, ${spot.cityName}`);
    const visiblePackIds = new Set(
      visibleSpots.flatMap((spot) => (WORLD_SHOPS[spot.shopId]?.packs || []).map((entry) => entry.id))
    );
    const packs = Object.values(BOOSTER_PACKS)
      .filter((pack) => visiblePackIds.has(pack.id) && holds(pack.pool))
      .map((pack) => pack.name);
    const tables = TRIAD_CHALLENGERS.filter((ch) => ch.deck.includes(cardId) && this.isChallengerKnown(ch))
      .map((ch) => `Won from ${ch.name}, ${getSeatName(ch)}`);
    const cups = TRIAD_TOURNAMENTS.filter((cup) => cup.prizeCard === cardId && this.isOpen(cup))
      .map((cup) => `Prize of the ${cup.name}`);
    const battles = [...CHAPTERS, ...CONTRACTS]
      .filter((battle) => battle.rewards.card === cardId && this.isOpen(battle))
      .map(({ title }) => `Trophy of “${title}”`);
    const quests = Object.values(QUESTS)
      .filter((q) => q.rewards?.card === cardId && (!q.cityId || this.camp.isCityUnlocked(q.cityId)))
      .map((q) => `Quest “${q.title}” (${cityName(q.cityId)})`);
    const secrets = WORLD_CITIES.filter((city) => this.camp.isCityUnlocked(city.id))
      .flatMap((city) => getCityScenes(city.id).filter((scene) => findWay(city.id, scene.id, this.camp)))
      .filter((scene) => this.camp.getSceneSecrets(scene.id).some((secret) => secret.rewards.card === cardId))
      .map((scene) => `Hidden discovery in ${scene.name}`);
    const sources = [...packs, ...stalls, ...tables, ...cups, ...battles, ...quests, ...secrets];
    return sources.length > 0 ? sources.slice(0, 5) : ['Somewhere beyond the islands you know'];
  }

  pickDeckSlot(idx) {
    const waiting = this.deckSlot;
    this.deckSlot = null;
    if (waiting === null) {
      sfx.cardPick();
      this.deckSlot = idx;
    } else if (waiting !== idx) {
      const deck = [...this.camp.triad.deck];
      [deck[waiting], deck[idx]] = [deck[idx], deck[waiting]];
      this.camp.setTriadDeck(deck);
      sfx.cardPlace();
    } else {
      sfx.undo();
    }
    this.renderHall();
  }

  addToDeck(cardId) {
    const deck = [...this.camp.triad.deck];
    const slot = this.deckSlot ?? this.findWeakestSlot();
    const leaving = deck[slot];
    deck[slot] = cardId;
    if (!this.camp.setTriadDeck(deck)) return;
    this.deckSlot = null;
    sfx.cardPlace();
    this.ui.showToast(`${cardName(cardId)} takes the place of ${cardName(leaving)}.`);
    this.renderHall();
  }

  // --- Mastery & rivals ---

  buildMasteryAndRivalsHTML() {
    const { uniqueCount } = this.camp.getTriadMasteryBonuses();
    const total = TRIAD_CARD_ORDER.length;
    const nextTier = DECK_MASTERY_TIERS.find((tier) => uniqueCount < tier.needed);
    const tiers = DECK_MASTERY_TIERS.map((tier) => {
      const unlocked = uniqueCount >= tier.needed;
      return `
        <div class="mastery-tier ${unlocked ? 'unlocked' : ''} ${tier === nextTier ? 'next' : ''}">
          <div class="mt-top">
            <strong>${unlocked ? '✦' : '🔒'} ${esc(tier.name)}</strong>
            <span class="mt-req">${tier.needed} Cards</span>
          </div>
          <div class="mt-bonus">${esc(tier.summary)}</div>
        </div>
      `;
    });

    return `
      <div class="triad-chall-layout">
        <div class="ledger-column">
          <section class="opp-ledger-panel">
            <div class="panel-heading">Archipelago Challengers Ledger (Explore Cities to Duel!)</div>
            <div class="opp-ledger-list">${TRIAD_CHALLENGERS.map((ch) => this.buildLedgerRowHTML(ch)).join('')}</div>
          </section>
          <section class="opp-ledger-panel">
            <div class="panel-heading">Cups of the Archipelago</div>
            <div class="opp-ledger-list">${TRIAD_TOURNAMENTS.map((cup) => this.buildCupRowHTML(cup)).join('')}</div>
          </section>
        </div>
        <aside class="mastery-panel">
          <div class="panel-heading">Company Deck Mastery</div>
          <p class="mastery-desc">Collecting unique Aerie Triad cards grants <b>permanent stat bonuses</b>
            to every hero in tactical battles!</p>
          <div class="mastery-bar-row">
            <div class="mastery-bar"><i style="width:${Math.round((uniqueCount / total) * 100)}%"></i></div>
            <span>${uniqueCount} / ${total}</span>
          </div>
          <div class="mastery-list">${tiers.join('')}</div>
        </aside>
      </div>
    `;
  }

  buildLedgerRowHTML(ch) {
    if (!this.isChallengerKnown(ch)) {
      const place = this.camp.isCityUnlocked(ch.cityId) ? `Someone in ${cityName(ch.cityId)}` : 'Undiscovered Region';
      return `
        <div class="opp-ledger-row locked">
          <span>🔒 ??? (${esc(place)})</span>${buildStars(ch.rating)}
        </div>
      `;
    }
    const { beatenChallengers, ownedCards } = this.camp.triad;
    const beaten = beatenChallengers.includes(ch.id);
    const badge = beaten
      ? '<span class="badge badge-clear">✓ Defeated</span>'
      : '<span class="badge badge-open">Find in City</span>';
    const hand = ch.deck.map((cardId) =>
      ownedCards[cardId] > 0
        ? `<span class="chall-card-chip owned">${esc(cardName(cardId))}</span>`
        : `<span class="chall-card-chip new">✦ ${esc(cardName(cardId))}</span>`
    );
    return `
      <div class="opp-ledger-row ${beaten ? 'beaten' : ''}">
        <img src="${this.getPortrait(ch.spriteKey)}" alt="" />
        <div class="olr-main">
          <strong>${esc(ch.name)} ${buildStars(ch.rating)}</strong>
          <span>${esc(ch.title)} · ${esc(getSeatName(ch))}</span>
          <div class="olr-rules">${this.buildCapChipHTML(ch.maxStars)}${this.buildRuleChipsHTML(ch.rules)}</div>
          <div class="chip-row">${hand.join('')}</div>
        </div>
        ${badge}
      </div>
    `;
  }

  buildCupRowHTML(cup) {
    const { triad, world } = this.camp;
    const won = world.tournamentsWon.includes(cup.id);
    const open = this.isOpen(cup);
    let [badge, status] = ['open', 'Open'];
    if (won) [badge, status] = ['clear', '✓ Champion'];
    else if (!open) [badge, status] = ['lock', 'Not yet open'];
    else if (world.reputation < cup.minRep) [badge, status] = ['lock', `${cup.minRep} Rep needed`];
    const about = open ? cup.rulesLabel : cup.lockText || 'Beyond the islands you know';
    const prizeClass = triad.ownedCards[cup.prizeCard] > 0 ? 'owned' : 'new';
    const prize = open ? cardName(cup.prizeCard) : '???';
    return `
      <div class="opp-ledger-row ${won ? 'beaten' : ''}">
        <span class="cup-mark" aria-hidden="true">🏆</span>
        <div class="olr-main">
          <strong>${esc(cup.name)}</strong>
          <span>${esc(cityName(cup.cityId))} · ${esc(about)}</span>
          <div class="chip-row"><span class="chall-card-chip ${prizeClass}">Prize: ${esc(prize)}</span></div>
        </div>
        <span class="badge badge-${badge}">${status}</span>
      </div>
    `;
  }

  // --- Card-Mod Forge ---

  buildCardModHTML() {
    const { camp } = this;
    if (!camp.world.cardModUnlocked) {
      return `
        <div class="empty-note forge-locked">
          <div class="tt-kicker">🔒 LOCKED SYSTEM — FF8 CARD-MOD FORGE</div>
          <h3>Ancient Card Transmutation Awaits</h3>
          <p>Discover the hidden <b>Cracked Obelisk Rune</b> at <b>Weeping Watchtower</b> — or reach
            <b>Silver Tactician Reputation (110 Rep)</b> — to unlock the Card-Mod Forge and refine duplicate
            cards into permanent Hero Stat Elixirs &amp; Gold!</p>
        </div>
      `;
    }
    if (!camp.unlockedHeroes.includes(this.modHeroId)) this.modHeroId = camp.unlockedHeroes[0] || 'tala';
    const heroes = camp.unlockedHeroes.map((heroId) => this.buildForgeHeroHTML(heroId));
    const spareCards = TRIAD_CARD_ORDER.filter((cardId) => (camp.triad.ownedCards[cardId] || 0) > 1);
    const rows =
      spareCards.length > 0
        ? spareCards.map((cardId) => this.buildForgeRowHTML(cardId)).join('')
        : `<div class="empty-note">No duplicate cards ready to refine yet! Spare copies come from the challengers
            in the cities and from booster packs. Your last copy of every card is always kept safe for your
            Collection &amp; Mastery bonuses.</div>`;

    return `
      <section>
        <div class="panel-heading">1. Choose Hero to Receive Permanent Stat Infusions (FF8 Card-Mod)</div>
        <div class="mod-hero-strip">${heroes.join('')}</div>
        <div class="panel-heading">2. Transmute Duplicate Cards (${spareCards.length} available)</div>
        <div class="cardmod-list">${rows}</div>
      </section>
    `;
  }

  buildForgeHeroHTML(heroId) {
    const hero = HERO_DEFS[heroId];
    const bonuses = Object.entries(this.camp.triad.heroStatBonuses[heroId] || {})
      .filter(([, amount]) => amount > 0)
      .map(([stat, amount]) => `+${amount} ${stat === 'maxHp' ? 'HP' : stat.toUpperCase()}`);
    const active = heroId === this.modHeroId;
    return `
      <button class="mod-hero-pill ${active ? 'active' : ''}" data-mod-hero="${heroId}" aria-pressed="${active}">
        <img src="${this.getPortrait(hero.spriteKey)}" alt="" />
        <span>
          <span class="mhp-name">${esc(hero.name)}</span>
          <span class="mhp-sub">${bonuses.join(' · ') || 'No elixirs yet'}</span>
        </span>
      </button>
    `;
  }

  buildForgeRowHTML(cardId) {
    const card = TRIAD_CARDS[cardId];
    const owned = this.camp.triad.ownedCards[cardId];
    const spares = plural(owned - 1, 'spare copy', 'spare copies');
    const elixir = CARD_MOD_ELIXIRS[card.modElixir];
    const heroName = esc(HERO_DEFS[this.modHeroId].name);
    const isSated = this.camp.getElixirDosesLeft?.(this.modHeroId, card.modElixir) === 0;
    const infuse = isSated ? `${heroName} has had enough of this` : `✦ Infuse ${esc(elixir.label)} → ${heroName}`;
    const warning =
      this.countFree(cardId) === 0
        ? '<div class="cm-warning">Every copy is in your hand, so another card will step in.</div>'
        : '';
    return `
      <div class="cardmod-row">
        ${this.renderCardHTML(cardId, { mini: true, badgeText: `×${owned}` })}
        <div class="cm-info">
          <div class="cm-title">${esc(card.name)} <span class="muted">(${spares})</span></div>
          <div class="cm-elixir-desc"><b>${esc(elixir.name)}:</b> ${esc(elixir.desc)}</div>
          ${warning}
          <div class="cm-actions">
            <button class="btn-primary" data-mod-elixir="${cardId}" ${isSated ? 'disabled' : ''}>${infuse}</button>
            <button class="btn-secondary" data-mod-gold="${cardId}">🪙 Refine → +${card.modGold} G</button>
          </div>
        </div>
      </div>
    `;
  }

  refineCard(cardId) {
    const gold = this.camp.modCardToGold(cardId);
    if (!gold) return;
    sfx.coin();
    this.reportForge(`Refined ${cardName(cardId)} into +${gold} Gold!`);
  }

  infuseCard(cardId) {
    const elixir = this.camp.modCardToElixir(cardId, this.modHeroId);
    if (!elixir) return;
    sfx.levelUp();
    this.reportForge(`Card-Mod! ${HERO_DEFS[this.modHeroId].name} permanently gained ${elixir.label}!`);
  }

  /** The forge changes gold and can finish quests and feats, so the whole camp screen is drawn again. */
  reportForge(message) {
    this.ui.worldUI.render();
    this.ui.showToast(message);
  }

  // =========================================================================
  // THE RULES, EXPLAINED WHERE THEY MATTER
  // =========================================================================
  buildCapChipHTML(maxStars) {
    if (!maxStars) return '<span class="rule-chip cap-chip open">★ Open<span class="rule-tip">Any 5 cards may enter this table with no star limit.</span></span>';
    return `<span class="rule-chip cap-chip">⚖ ${getDeckFormatLabel(maxStars)}<span class="rule-tip">Your 5 cards’ combined star levels cannot exceed ★${maxStars}. Mix Lv.1–2 cards with Aces!</span></span>`;
  }

  buildRuleChipsHTML(rules) {
    const active = getActiveRules(rules);
    return (active.length > 0 ? active : [TRIAD_RULES.capture])
      .map(({ id, label, text }) =>
        `<span class="rule-chip ${TALE_RULES[id] ? 'tale-chip' : ''}">${label}<span class="rule-tip">${text}</span></span>`
      )
      .join('');
  }

  showRules(rules, title) {
    const entries = rules.map(
      (rule) => `<li>${buildRulePicture(rule.id)}<div><h3>${rule.label}</h3><p>${rule.text}</p></div></li>`
    );
    const dialog = createElement(`
      <dialog class="triad-rules-dialog">
        <form method="dialog">
          <h2>${title}</h2>
          <p>You and your rival lay cards in turn. When all nine cells are full, whoever holds more cards wins.</p>
          <ul>${entries.join('')}</ul>
          <button class="btn-primary">Back to the cards</button>
        </form>
      </dialog>
    `);
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => dialog.remove());
    document.body.append(dialog);
    sfx.open();
    dialog.showModal();
  }

  showTableRules() {
    this.showRules(getTableRules(this.match.rules), 'The rules at this table');
  }

  // =========================================================================
  // VIEW 2: THE MATCH — LIFE CYCLE
  // =========================================================================
  /** Asks first when leaving would forfeit a cup round or a guest match. Resolves to false when the player stays. */
  async confirmLeave() {
    const m = this.match;
    if (!m || m.finished || !(m.cup || m.isGuest)) return true;
    if (m.isGuest) {
      return this.ui.confirm({
        title: 'Leave the table?',
        text: 'Whoever gets up in the middle of a game has lost it.',
        confirmLabel: 'Leave and lose',
        cancelLabel: 'Keep playing',
      });
    }
    return this.ui.confirm({
      title: 'Leave the table?',
      text: `Walking away forfeits this round of the ${m.cup.tournament.name}.`,
      confirmLabel: 'Forfeit',
      cancelLabel: 'Keep playing',
    });
  }

  /** Ends the match, if one is open. An unfinished one counts as lost; a spoil card still on the table is taken. */
  leaveMatch() {
    const m = this.match;
    this.cleanup();
    this.onMatchExit = null;
    this.match = null;
    this.view = 'hall';
    if (m?.isGuest) this.clearGuestTable(m);
    else if (m?.finished) this.takeBestSpoil(m);
    else if (m) this.forfeit(m);
    return m;
  }

  /** Closes the match from its own buttons and tells the host screen how it went. */
  closeMatch() {
    const notifyHost = this.onMatchExit;
    const ended = this.leaveMatch();
    if (!ended) return;
    const { finished, outcome, cupResult, scores, captures, lastLaid } = ended;
    if (ended.isGuest) notifyHost?.({ outcome: finished ? outcome : 'lose', quit: !finished, scores, captures, lastLaid });
    else if (notifyHost) notifyHost({ outcome: finished ? outcome : 'quit', cupResult });
    else this.renderHall();
  }

  forfeit(m) {
    if (!m.cup && !m.underway) return;
    this.camp.recordTriadMatch(m.challenger.id, 'lose', { cityId: m.cityId });
    if (m.cup) m.cupResult = this.camp.finishTournamentRound('lose');
    else this.ui.showToast(`You leave the table. The match goes to ${m.challenger.name}.`);
  }

  /** `cityId` is where the match is played, `cup` the run from campaign.getTournamentRun() if it is a cup match. */
  startMatch(challengerId, { cityId = null, cup = null } = {}) {
    this.cleanup();
    const challenger = TRIAD_CHALLENGERS.find((c) => c.id === challengerId) || TRIAD_CHALLENGERS[0];
    const { rules, rulesLabel, deck, difficulty, rating, maxStars = null } = cup
      ? getTournamentRound(cup.tournament, cup.round)
      : challenger;

    this.view = 'match';
    this.match = createMatch({
      challenger,
      cityId,
      cup,
      maxStars,
      rules,
      rulesLabel,
      difficulty,
      rating,
      hand: this.camp.triad.deck,
      deck,
      starter: drawStarter(),
    });

    if (cup && cup.round === cup.tournament.rounds.length - 1) music.play('triad_final');
    this.renderMatch();
    this.bindPageEvents();
    this.openMatch();
  }

  /**
   * A match somewhere else than in the hall, for instance inside a voyage's tale. The caller brings the hands, the rules
   * and the dice and gets the outcome. Nothing is read from the campaign and nothing is paid into it.
   *
   *   challenger    { name, spriteKey, title, quote, winQuote, drawQuote, loseQuote }; only the first two are needed
   *   hand, deck    five card ids each: the player's and the challenger's
   *   rules         as in TRIAD_CHALLENGERS, and what TALE_RULES adds: { lowWins, nearSame, nailed, threads }
   *   difficulty    1 to 4 stars
   *   random        dice for everything the match draws. The same dice and the same moves give the same match.
   *   starter, tileElements   'player' or 'opponent', and nine elements or nulls; drawn with `random` if missing
   *   host          an element to play in; it is empty again afterward. Without one the table covers the whole page.
   *   player        { name, spriteKey } of whoever sits at the table for the company
   *   venue, painting         { name, place } for the bar, and the picture behind the table
   *   stakes        { win, draw, lose }: a sentence each, shown with the result
   *   onResult      gets { outcome, scores, captures, lastLaid } the moment the last card lies, so that the caller can write it down
   *                 before the player looks at it. A match that is left has no result.
   *   onExit        gets { outcome: 'win' | 'draw' | 'lose', quit, scores, captures, lastLaid } once the table is gone. Leaving
   *                 counts as lost. `captures` are { owner, by, card }, `lastLaid` is { player, opponent }.
   *
   * Music is the caller's. leaveMatch() clears the table without calling onExit, as for every other match.
   */
  startGuestMatch({
    challenger,
    hand,
    deck,
    rules = {},
    difficulty = 2,
    random = Math.random,
    starter = null,
    tileElements = null,
    host = null,
    player = { name: 'Tala', spriteKey: 'tala' },
    venue = { name: 'A game of cards', place: 'Inside the tale' },
    painting = './assets/interior_sable_cards.jpg',
    stakes = {},
    backLabel = 'Back to the tale',
    onResult = null,
    onExit = null,
  }) {
    for (const cards of [hand, deck]) {
      if (cards?.length !== HAND_SIZE || !cards.every((id) => TRIAD_CARDS[id])) {
        throw new Error(`A guest match needs five known cards on each side, not: ${cards}`);
      }
    }
    this.cleanup();
    this.view = 'match';
    this.match = createMatch({
      isGuest: true,
      challenger,
      rules,
      difficulty,
      rating: difficulty, // no table of the hall, where the two were measured one by one
      hand,
      deck,
      random,
      starter: starter ?? drawStarter(random),
      tileElements,
      player,
      venue,
      painting,
      stakes,
      backLabel,
      host,
      layer: null, // the element that covers the page if there is no host
      containerBefore: this.container,
    });
    this.onMatchResult = onResult;
    this.onMatchExit = onExit;
    this.setGuestTable();
    this.renderMatch();
    this.bindPageEvents();
    this.openMatch();
  }

  /** Puts the match into its host, or over the whole page. The screens below then take no focus and no keys. */
  setGuestTable() {
    const m = this.match;
    if (!m.host) {
      m.layer = createElement('<div class="voyage-table" role="dialog" aria-label="A game of cards"></div>');
      document.body.append(m.layer);
      this.ui.setScreensInert(true);
    }
    this.container = m.host ?? m.layer;
  }

  clearGuestTable({ host, layer, containerBefore }) {
    this.container = containerBefore;
    if (!layer) {
      host.replaceChildren();
      return;
    }
    layer.remove();
    this.ui.setScreensInert(false);
  }

  playCardAt(owner, handIdx, cellIdx) {
    const m = this.match;
    if (!m || m.finished || m.board[cellIdx]) return;
    const hand = owner === 'player' ? m.playerHand : m.opponentHand;
    const cardId = hand[handIdx];
    if (!cardId) return;

    const before = m.board;
    const { nextBoard, triggers } = evaluateTriadPlacement(before, m.tileElements, m.rules, cellIdx, cardId, owner);
    m.busy = true;
    m.board = nextBoard;
    m.turn = rivalOf(owner);
    hand.splice(handIdx, 1);
    m.lastLaid[owner] = cardId;
    const turned = nextBoard.filter((cell, i) => before[i] && cell.owner !== before[i].owner);
    m.captures.push(...turned.map((cell) => ({ owner, by: cardId, card: cell.cardId })));
    if (owner === 'player') {
      m.underway = true;
      m.selectedHandIdx = Math.min(m.selectedHandIdx, Math.max(0, hand.length - 1));
    }
    if (!nextBoard.includes(null)) this.settleBoard();
    this.presentPlacement({ owner, handIdx, cellIdx, cardId, triggers, before, after: nextBoard });
  }

  /** Scores a full board. A draw under Sudden Death deals the next one, anything else ends the match on the spot. */
  settleBoard() {
    const m = this.match;
    const scores = computeTriadScores(m.board, m.playerHand.length, m.opponentHand.length);
    const outcome = settleTriadBoard(scores, m.rules, m.replays);
    if (outcome !== 'replay') {
      this.recordOutcome(outcome, scores);
      return;
    }
    Object.assign(m, getSuddenDeathHands(m.board, m.playerHand, m.opponentHand));
    m.board = Array(9).fill(null);
    m.replays += 1;
    m.starter = rivalOf(m.starter);
    m.turn = m.starter;
    m.selectedHandIdx = 0;
  }

  /** Everything the match earns is paid the moment the last card lies, so no way out of it can lose the result. */
  recordOutcome(outcome, scores) {
    const m = this.match;
    m.finished = true;
    m.outcome = outcome;
    m.scores = scores;
    m.busy = false;
    m.rewardClaimed = m.isGuest === true || outcome !== 'win';
    if (m.isGuest) {
      this.onMatchResult?.({ outcome, scores, captures: m.captures, lastLaid: m.lastLaid }); // whoever opened the table settles it
      return;
    }
    m.masteryBefore = this.camp.getTriadMasteryBonuses().unlockedTiers.length;
    m.rewardSummary = this.camp.recordTriadMatch(m.challenger.id, outcome, { cityId: m.cityId });
    if (m.cup) m.cupResult = this.camp.finishTournamentRound(outcome);
    if (outcome === 'win' || outcome === 'lose') {
      const cat = outcome === 'win' ? 'triadWin' : 'triadLose';
      const line = voice.pickCompanyReaction(this.camp.unlockedHeroes, cat);
      if (line) this.ui.showVoiceBark(line, { mood: outcome === 'win' ? 'happy' : 'surprised', durationMs: 3400 });
    }
  }

  takeSpoil(m, cardId) {
    m.rewardClaimed = true;
    m.rewardSummary.cardEarned = cardId;
    m.rewardSummary.cardConvertedGold = !this.camp.canGainCard(cardId) ? TRIAD_CARDS[cardId].modGold : 0;
    this.camp.addTriadCard(cardId);
  }

  /** Unique cards join the album only once. If that rules out the whole hand, any card may be taken for its gold. */
  getClaimable(m) {
    const free = m.opponentOriginalDeck.filter((cardId) => this.camp.canGainCard(cardId));
    return free.length > 0 ? free : [...m.opponentOriginalDeck];
  }

  /** Picks for a player who leaves without choosing: a card the album misses if there is one, then the strongest. */
  takeBestSpoil(m) {
    if (m.rewardClaimed) return;
    const isOwned = (cardId) => this.camp.triad.ownedCards[cardId] > 0;
    const [best] = this.getClaimable(m).sort((a, b) => isOwned(a) - isOwned(b) || byStrength(a, b));
    this.takeSpoil(m, best);
    this.ui.showToast(`You take ${cardName(best)} along as your prize.`);
  }

  // =========================================================================
  // VIEW 2: THE MATCH — THE TABLE
  // =========================================================================
  renderMatch() {
    const m = this.match;
    const tide = m.rules.tide ? `data-tide="${isLowTide(m.board) ? 'low' : 'high'}"` : '';
    const painting = m.painting || CITY_PAINTINGS[m.cityId] || CITY_PAINTINGS.banaue_aerie;
    const gems = '<i></i>'.repeat(HAND_SIZE);
    this.container.innerHTML = `
      <div class="tt-arena ${m.isGuest ? 'guest' : ''}" ${tide}>
        <div class="tt-backdrop" style="background-image:url('${painting}')"></div>
        <header class="tt-bar">
          ${this.buildVenueHTML()}
          <div class="tt-rules" aria-label="Rules at this table">${m.isGuest ? '' : this.buildCapChipHTML(m.maxStars)}${this.buildRuleChipsHTML(m.rules)}</div>
          <div class="tt-controls">
            <button class="btn-ghost" data-triad-rules>Rules</button>
            <button class="btn-ghost" id="btn-triad-exit">Leave match</button>
          </div>
        </header>
        <div class="tt-table">
          ${this.buildSideHTML('player')}
          <div class="tt-center">
            <div class="tt-score">
              <b class="tt-count player"></b>
              <span class="tt-gems">${gems}<span class="tt-arrow"></span>${gems}</span>
              <b class="tt-count opponent"></b>
            </div>
            <div class="tt-board">
              ${m.rules.tide ? '<div class="tt-water"></div>' : ''}
              ${m.board.map((_, cellIdx) => this.buildCellHTML(cellIdx)).join('')}
              <div class="tt-callouts"></div>
            </div>
            <div class="tt-foot"></div>
          </div>
          ${this.buildSideHTML('opponent')}
        </div>
        <div class="tt-result" hidden></div>
        <div class="tt-live" aria-live="polite"></div>
      </div>
    `;

    const find = (selector) => this.container.querySelector(selector);
    const findAll = (selector) => [...this.container.querySelectorAll(selector)];
    this.els = {
      arena: find('.tt-arena'),
      exit: find('#btn-triad-exit'),
      hands: { player: find('.tt-side.player .tt-hand'), opponent: find('.tt-side.opponent .tt-hand') },
      counts: { player: find('.tt-count.player'), opponent: find('.tt-count.opponent') },
      gems: findAll('.tt-gems i'),
      arrow: find('.tt-arrow'),
      board: find('.tt-board'),
      cells: findAll('.tt-cell'),
      callouts: find('.tt-callouts'),
      foot: find('.tt-foot'),
      result: find('.tt-result'),
      live: find('.tt-live'),
    };
    this.showScore(computeTriadScores(m.board, m.playerHand.length, m.opponentHand.length));
    this.fillHands();
    this.updateFoot();
    this.bindArenaEvents();
    if (m.finished) this.showResult();
  }

  buildVenueHTML() {
    const { cup, cityId, venue } = this.match;
    if (venue) {
      return `<div class="tt-venue"><strong>${esc(venue.name)}</strong><span>${esc(venue.place)}</span></div>`;
    }
    if (!cup) {
      return `<div class="tt-venue"><strong>Friendly match</strong><span>${esc(cityName(cityId))}</span></div>`;
    }
    const { name, rounds } = cup.tournament;
    const pips = rounds.map((_, i) => `<i class="${i < cup.round ? 'won' : i === cup.round ? 'now' : ''}"></i>`);
    return `
      <div class="tt-venue">
        <strong>${esc(name)}</strong>
        <span>Round ${cup.round + 1} of ${rounds.length} <span class="tt-rounds">${pips.join('')}</span></span>
      </div>
    `;
  }

  buildSideHTML(side) {
    const { challenger, rating, player = { name: 'Tala', spriteKey: 'tala' } } = this.match;
    const seat =
      side === 'player'
        ? { hand: 'Your hand', face: player.spriteKey, name: player.name, line: 'Pick a card, then a cell', turn: 'Your turn' }
        : {
            hand: `${challenger.name}’s hand`,
            face: challenger.spriteKey,
            name: challenger.name,
            line: `${buildStars(rating)} ${esc(challenger.title)}`.trim(),
            turn: 'Thinking<i>.</i><i>.</i><i>.</i>',
          };
    const aside =
      side === 'player'
        ? `<span><kbd>1</kbd>–<kbd>5</kbd> pick</span>
           <span><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> aim</span>
           <span><kbd>Enter</kbd> lay</span>
           <span><kbd>R</kbd> rules</span>`
        : esc(challenger.quote);
    return `
      <section class="tt-side ${side}" aria-label="${esc(seat.hand)}">
        <div class="tt-seat">
          <img src="${this.getPortrait(seat.face)}" alt="" />
          <div class="tt-who"><strong>${esc(seat.name)}</strong><span>${seat.line}</span></div>
          <span class="tt-turn">${seat.turn}</span>
        </div>
        <div class="tt-hand">${'<div class="tt-slot"></div>'.repeat(HAND_SIZE)}</div>
        <p class="tt-aside">${aside}</p>
      </section>
    `;
  }

  buildCellHTML(cellIdx) {
    const { board, tileElements, rules } = this.match;
    const element = ELEMENTS[tileElements[cellIdx]];
    const laid = board[cellIdx];
    const nail =
      rules.nailed && cellIdx === MIDDLE
        ? `<span class="tt-nail">📌<small>Stays ${rules.nailed === 'player' ? 'yours' : 'theirs'}</small></span>`
        : '';
    const tile = element
      ? `<span class="tt-tile" style="color:${element.color}">
          ${sigil(element.id)}<small>${element.label}</small></span>`
      : '';
    return `<button type="button" class="tt-cell">
      ${tile}${nail}${laid ? this.buildLaidCardHTML(laid, cellIdx) : ''}</button>`;
  }

  buildLaidCardHTML({ cardId, owner, thread, nailed }, cellIdx) {
    return this.renderCardHTML(cardId, { owner, thread, nailed, placed: true, tileEl: this.match.tileElements[cellIdx] });
  }

  listHandCards(side) {
    return [...this.els.hands[side].querySelectorAll('.triad-card')];
  }

  /** Deals the hands into their slots. Later the cards that are left stay put, so nothing moves under the cursor. */
  fillHands() {
    const { rules, playerHand, opponentHand } = this.match;
    for (const [side, hand] of [['player', playerHand], ['opponent', opponentHand]]) {
      const shown = this.listHandCards(side).map((card) => card.dataset.card);
      if (shown.join() === hand.join()) continue;
      const clickableAttr = side === 'player' ? 'data-pick-hand' : '';
      [...this.els.hands[side].children].forEach((slot, i) => {
        const thread = getTriadThread(rules, side, hand[i]);
        slot.innerHTML = hand[i] ? this.renderCardHTML(hand[i], { owner: side, clickableAttr, thread }) : '';
      });
    }
  }

  showScore(scores) {
    this.shownScores = scores;
    this.els.counts.player.textContent = scores.player;
    this.els.counts.opponent.textContent = scores.opponent;
    this.els.gems.forEach((gem, i) => gem.classList.toggle('player', i < scores.player));
  }

  /**
   * The line under the board: the tide while it runs, or the first rule the player has not met yet. A guest match knows
   * nothing about the player, so it tells one of its rules after the other.
   */
  updateFoot() {
    const m = this.match;
    if (m.rules.tide) {
      const cards = countCardsToTide(m.board);
      const change = cards > 0 ? `It turns after ${plural(cards, 'more card')}.` : 'It stays until the end.';
      const name = isLowTide(m.board) ? 'Low tide' : 'High tide';
      const winner = doesLowerWin(m.board, m.rules) ? 'lower' : 'higher';
      this.els.foot.innerHTML = `<p><b>${name}: the ${winner} number wins.</b> ${change}</p>`;
      return;
    }
    if (m.isGuest) {
      this.els.foot.innerHTML = `<p>${this.describeGuestTable()}</p>`;
      return;
    }
    const known = TRIAD_CHALLENGERS.filter((ch) => this.camp.triad.beatenChallengers.includes(ch.id))
      .flatMap((ch) => [TRIAD_RULES.capture, ...getActiveRules(ch.rules)]);
    const fresh = [TRIAD_RULES.capture, ...getActiveRules(m.rules)].find((rule) => !known.includes(rule));
    this.els.foot.innerHTML = fresh ? `<p><b>${fresh.label}:</b> ${fresh.text}</p>` : '';
  }

  /** What the numbers do here is said all the time, because forgetting it loses the game. The rules take turns. */
  describeGuestTable() {
    const { rules, board } = this.match;
    // Capturing first, then what no other table has, then the rest.
    const rank = ({ id }) => (id === 'capture' ? 0 : TALE_RULES[id] ? 1 : 2);
    const others = getTableRules(rules).filter(({ id }) => id !== 'lowWins').sort((a, b) => rank(a) - rank(b));
    const turn = Math.floor(board.filter(Boolean).length / 2);
    const rule = others[turn % others.length];
    const told = rule ? `<b>${rule.label}:</b> ${rule.text}` : '';
    return rules.lowWins ? `<b>The lower number wins here.</b> ${told}` : told;
  }

  labelCells() {
    const { board, tileElements } = this.match;
    this.els.cells.forEach((cell, i) => {
      const element = ELEMENTS[tileElements[i]];
      const laid = board[i];
      const content = laid
        ? `${cardName(laid.cardId)}, ${laid.owner === 'player' ? 'yours' : 'your rival’s'}${laid.nailed ? ', nailed down' : ''}`
        : `empty${element ? `, ${element.label} tile` : ''}`;
      cell.setAttribute('aria-label', `Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${content}`);
      cell.toggleAttribute('data-place-cell', !laid);
    });
  }

  announce(text) {
    this.els.live.textContent = text;
  }

  // =========================================================================
  // VIEW 2: THE MATCH — PLAYING BY MOUSE, TOUCH AND KEYBOARD
  // =========================================================================
  bindArenaEvents() {
    const { arena } = this.els;
    arena.addEventListener('click', (e) => this.onArenaClick(e));
    arena.addEventListener('pointermove', tiltCard);
    arena.addEventListener('mouseover', (e) => {
      if (e.target.closest('[data-pick-hand]') && !e.relatedTarget?.closest?.('[data-pick-hand]')) sfx.hover();
    });
    this.els.cells.forEach((cell, cellIdx) => {
      cell.addEventListener('mouseenter', () => this.showPreview(cellIdx));
      cell.addEventListener('focus', () => this.showPreview(cellIdx));
      cell.addEventListener('mouseleave', () => this.showPreview(null));
      cell.addEventListener('blur', () => this.showPreview(null));
    });
  }

  bindPageEvents() {
    this.pageEvents = new AbortController();
    const { signal } = this.pageEvents;
    document.addEventListener(
      'keydown',
      (e) => {
        this.onMatchKey(e);
        // Below a guest match lies another screen, or even a battle, that listens to the same keys at the window.
        if (this.match.isGuest && !e.altKey && !e.ctrlKey && !e.metaKey) e.stopPropagation();
      },
      { signal }
    );
    window.addEventListener(
      'pagehide',
      () => {
        if (!this.match.finished || this.match.rewardClaimed) return;
        this.takeBestSpoil(this.match);
        this.showResult();
      },
      { signal }
    );
  }

  canPlay() {
    const m = this.match;
    return m.turn === 'player' && !m.busy && !m.finished;
  }

  async onArenaClick(e) {
    const control = e.target.closest('button');
    if (!control) return;
    const cellIdx = this.els.cells.indexOf(control);
    if (cellIdx >= 0) this.tryCell(cellIdx);
    else if ('pickHand' in control.dataset) this.selectCard(this.listHandCards('player').indexOf(control));
    else if ('triadRules' in control.dataset) this.showTableRules();
    else if (control === this.els.exit) {
      sfx.select();
      if (await this.confirmLeave()) this.closeMatch();
    } else this.onResultClick(control);
  }

  onMatchKey(e) {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.closest?.('dialog') ||
      this.ui.openDialogCount > 0 ||
      this.ui.cutscene?.isCurtainMoving
    ) {
      return;
    }
    const digit = /^(?:Digit|Numpad)([1-5])$/.exec(e.code)?.[1];
    if (digit) this.pickByNumber(Number(digit) - 1);
    else if (ARROW_STEPS[e.key]) this.moveCursor(...ARROW_STEPS[e.key]);
    else if (e.code === 'KeyR' && this.els.result.hidden) this.showTableRules();
    else return;
    e.preventDefault();
  }

  pickByNumber(slotIdx) {
    if (!this.els.result.hidden) {
      this.els.result.querySelectorAll('[data-claim-card]')[slotIdx]?.focus();
      return;
    }
    const card = this.els.hands.player.children[slotIdx].firstElementChild;
    if (card) this.selectCard(this.listHandCards('player').indexOf(card));
  }

  /** Arrow keys walk over the board, or along the buttons of the result. Enter then presses what has the focus. */
  moveCursor(rows, columns) {
    if (!this.els.result.hidden) {
      const buttons = [...this.els.result.querySelectorAll('button:not(:disabled)')];
      if (!buttons.length) return;
      const cur = buttons.indexOf(document.activeElement);
      const next = cur < 0 ? 0 : Math.max(0, Math.min(buttons.length - 1, cur + rows + columns));
      buttons[next]?.focus();
      return;
    }
    const at = this.els.cells.indexOf(document.activeElement);
    if (at < 0) {
      this.els.cells[this.match.board[4] ? this.match.board.indexOf(null) : 4]?.focus();
      return;
    }
    const row = Math.floor(at / 3) + rows;
    const column = (at % 3) + columns;
    if (row >= 0 && row < 3 && column >= 0 && column < 3) this.els.cells[row * 3 + column].focus();
  }

  selectCard(handIdx) {
    const m = this.match;
    if (!this.canPlay() || !m.playerHand[handIdx]) return;
    sfx.cardPick();
    m.selectedHandIdx = handIdx;
    this.markSelection();
    this.showPreview(this.hoveredCell);
  }

  markSelection() {
    this.listHandCards('player').forEach((card, i) => {
      const selected = this.canPlay() && i === this.match.selectedHandIdx;
      card.classList.toggle('selected', selected);
      card.setAttribute('aria-pressed', selected);
    });
  }

  tryCell(cellIdx) {
    if (!this.canPlay()) return;
    if (!this.match.board[cellIdx]) {
      this.playCardAt('player', this.match.selectedHandIdx, cellIdx);
      return;
    }
    sfx.error();
    this.shake(this.els.cells[cellIdx]);
  }

  /** Shows what the chosen card would do in a cell: the card itself, every contact, and the cards it would win. */
  showPreview(cellIdx) {
    const m = this.match;
    this.clearPreview();
    this.hoveredCell = cellIdx;
    if (cellIdx === null || !this.canPlay() || m.board[cellIdx]) return;
    const cardId = m.playerHand[m.selectedHandIdx];
    const { nextBoard, flippedCells, triggers } = evaluateTriadPlacement(
      m.board, m.tileElements, m.rules, cellIdx, cardId, 'player'
    );
    const special = triggers.filter(({ kind }) => kind === 'SAME' || kind === 'PLUS').map(({ kind }) => kind);
    const words = [...special, `+${flippedCells.length}`].join(' ');
    const gain = flippedCells.length > 0 ? `<span class="tt-gain">${words}</span>` : '';
    const signs = this.listContactSigns(cellIdx, cardId, 'player', m.board, triggers);
    this.els.cells[cellIdx].insertAdjacentHTML('beforeend', `
      <span class="tt-ghost">${this.buildLaidCardHTML(nextBoard[cellIdx], cellIdx)}</span>
      ${this.buildContactSignsHTML(signs)}${gain}
    `);
    for (const idx of flippedCells) this.els.cells[idx].classList.add('would-flip');
  }

  clearPreview() {
    this.els.board.querySelectorAll('.tt-ghost, .tt-contact, .tt-gain').forEach((el) => el.remove());
    this.els.board.querySelectorAll('.would-flip').forEach((el) => el.classList.remove('would-flip'));
  }

  /**
   * What a card meets on its four sides, as signs for the edges of its cell: = for Same (≈ where nearly the same is
   * enough), the sum for Plus, or the two numbers against each other. `wins` marks the sides that capture, `nailed` a
   * rival card that cannot be turned.
   */
  listContactSigns(cellIdx, cardId, owner, board, triggers) {
    const { tileElements, rules } = this.match;
    const thread = getTriadThread(rules, owner, cardId);
    const find = (wanted) => triggers.find(({ kind }) => kind === wanted);
    const [same, plus, basic] = [find('SAME'), find('PLUS'), find('BASIC')];
    const signs = getTriadContacts(board, cellIdx, cardId, owner, thread).map((contact) => {
      const { side, cell, rival, sum } = contact;
      if (same?.sides.includes(side)) return { side, text: contact.mine === contact.theirs ? '=' : '≈', wins: true };
      if (plus?.sides.includes(side)) return { side, text: `${sum}`, wins: true };
      if (!rival) return null;
      if (board[cell].nailed) return { side, text: '📌', wins: false, nailed: true };
      const mine = getEffectiveRank(cardId, side, tileElements[cellIdx], thread);
      const theirs = getEffectiveRank(board[cell].cardId, (side + 2) % 4, tileElements[cell], board[cell].thread);
      const relation = mine === theirs ? '=' : mine > theirs ? '>' : '<';
      const text = `${formatRank(mine)} ${relation} ${formatRank(theirs)}`;
      return { side, text, wins: basic?.cells.includes(cell) === true };
    });
    const met = signs.filter(Boolean);
    const walls = (same?.sides || []).filter((side) => !met.some((sign) => sign.side === side));
    const isAce = (side) => formatRank(getShownRanks(cardId, thread)[side]) === 'A';
    return [...met, ...walls.map((side) => ({ side, text: isAce(side) ? '=' : '≈', wins: true }))];
  }

  buildContactSignsHTML(signs) {
    return signs
      .map(({ side, text, wins }) =>
        `<span class="tt-contact side-${side} ${wins ? 'wins' : 'holds'}">${esc(text)}</span>`
      )
      .join('');
  }

  // =========================================================================
  // VIEW 2: THE MATCH — WHAT HAPPENS, SHOWN STEP BY STEP
  // =========================================================================
  /** The arrow spins and settles on whoever begins. */
  async openMatch() {
    const { turn, challenger, board, rules } = this.match;
    const target = turn === 'player' ? 180 : 0;
    this.els.arena.dataset.aim = turn;
    animate(
      this.els.arrow,
      [{ transform: `rotate(${target - 1260}deg)` }, { transform: `rotate(${target}deg)` }],
      { duration: PACE.spin, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
    );
    await this.wait(PACE.spin);
    const beginner = turn === 'player' ? 'You go first!' : `${challenger.name} goes first!`;
    this.showCallout(beginner, turn, doesLowerWin(board, rules) ? 'And the lower number wins' : '');
    await this.wait(PACE.opening);
    this.beginTurn();
  }

  beginTurn() {
    const m = this.match;
    m.busy = m.turn === 'opponent';
    this.els.arena.dataset.turn = m.turn;
    this.els.arena.dataset.aim = m.turn;
    this.fillHands();
    this.labelCells();
    this.markSelection();
    if (m.isGuest) this.updateFoot();
    if (m.busy) this.takeOpponentTurn();
    else this.showPreview(this.hoveredCell);
  }

  async takeOpponentTurn() {
    await this.wait(PACE.think);
    const { board, tileElements, rules, opponentHand, playerHand, difficulty, random } = this.match;
    const move = chooseTriadAIMove(board, tileElements, rules, opponentHand, difficulty, { playerHand, random });
    this.listHandCards('opponent')[move.handIdx]?.classList.add('selected');
    await this.wait(PACE.choose);
    this.playCardAt('opponent', move.handIdx, move.cellIdx);
  }

  async presentPlacement({ owner, handIdx, cellIdx, cardId, triggers, before, after }) {
    const m = this.match;
    try {
      this.clearPreview();
      this.flyCard(handIdx, cellIdx, after[cellIdx]);
      await this.wait(PACE.fly);
      if (this.match !== m) return;
      sfx.cardPlace();
      const telling = this.listContactSigns(cellIdx, cardId, owner, before, triggers).filter((s) => s.wins || s.nailed);
      this.els.cells[cellIdx].insertAdjacentHTML('beforeend', this.buildContactSignsHTML(telling));
      for (const wave of groupIntoWaves(triggers)) await this.playWave(wave, owner);
      if (this.match !== m) return;
      this.clearPreview();
      this.announcePlacement(owner, cellIdx, cardId);

      const boardIsFull = !after.includes(null);
      if (m.rules.tide && !boardIsFull) await this.updateTide(isLowTide(before) !== isLowTide(after));
      if (this.match !== m) return;
      if (m.finished) this.presentOutcome();
      else if (boardIsFull) this.presentSuddenDeath();
      else this.beginTurn();
    } catch (err) {
      console.error('Triad placement presentation failed:', err);
      if (this.match === m && !m.finished) m.busy = false;
    }
  }

  announcePlacement(owner, cellIdx, cardId) {
    const { player, opponent } = this.shownScores;
    const who = owner === 'player' ? 'You lay' : `${this.match.challenger.name} lays`;
    const place = `row ${Math.floor(cellIdx / 3) + 1}, column ${(cellIdx % 3) + 1}`;
    this.announce(`${who} ${cardName(cardId)} at ${place}. ${player} to ${opponent}.`);
  }

  /** Lays the real card on the board and lets it start from where the hand held it. */
  flyCard(handIdx, cellIdx, laid) {
    const held = this.listHandCards(laid.owner)[handIdx];
    const cell = this.els.cells[cellIdx];
    const card = createElement(this.buildLaidCardHTML(laid, cellIdx));
    cell.append(card);
    cell.removeAttribute('data-place-cell');
    if (!held) return;
    const from = held.getBoundingClientRect();
    const to = card.getBoundingClientRect();
    held.remove();
    if (!from.width || !to.width || !to.height) return;
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    animate(
      card,
      [
        { transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})`, zIndex: 9 },
        { transform: `translate(${x * 0.12}px, ${y * 0.12}px) scale(1.14)`, zIndex: 9, offset: 0.72 },
        { transform: 'none', zIndex: 9 },
      ],
      { duration: PACE.fly, easing: 'cubic-bezier(0.35, 0.1, 0.4, 1)' }
    );
  }

  async playWave({ kind, link, captures }, owner) {
    if (kind === 'BASIC') sfx.cardFlip();
    else {
      sfx.cardCombo();
      const label = { SAME: 'Same!', PLUS: 'Plus!', COMBO: link > 1 ? `Combo ×${link}!` : 'Combo!' }[kind];
      this.showCallout(label, owner);
      if (kind === 'COMBO') this.shake(this.els.board);
    }
    const cells = captures.flatMap((capture) => capture.cells);
    for (const { from, cells: taken } of captures) for (const cell of taken) this.flipCard(cell, from);
    await this.wait(PACE.wave / 2);
    for (const cell of cells) {
      const card = this.els.cells[cell].querySelector('.triad-card');
      card.classList.replace(`owner-${rivalOf(owner)}`, `owner-${owner}`);
    }
    const gained = owner === 'player' ? cells.length : -cells.length;
    const { player, opponent } = this.shownScores;
    this.showScore({ player: player + gained, opponent: opponent - gained });
    await this.wait(PACE.wave / 2);
  }

  /** Turns a card away from the one that takes it. playWave() changes its color while it stands on edge. */
  flipCard(cellIdx, from) {
    const axis = Math.abs(cellIdx - from) === 3 ? 'X' : 'Y';
    const away = (cellIdx > from) === (axis === 'Y') ? 1 : -1;
    const pose = (degrees, scale) => `perspective(700px) rotate${axis}(${degrees * away}deg) scale(${scale})`;
    animate(
      this.els.cells[cellIdx].querySelector('.triad-card'),
      [
        { transform: pose(0, 1), filter: 'brightness(1)', zIndex: 5 },
        { transform: pose(90, 1.16), filter: 'brightness(2)', zIndex: 5, offset: 0.5 },
        { transform: pose(-90, 1.16), filter: 'brightness(2)', zIndex: 5, offset: 0.5 },
        { transform: pose(0, 1), filter: 'brightness(1)', zIndex: 5 },
      ],
      { duration: PACE.wave, easing: 'ease-in-out' }
    );
  }

  shake(element) {
    if (!settings.get('screenShake')) return;
    const steps = [0, -5, 4, -3, 2, 0].map((x) => ({ transform: `translateX(${x}px)` }));
    animate(element, steps, { duration: 240 });
  }

  /** Big words over the board. `tone` colors them: whose doing it is, 'tide', or 'gold'. */
  showCallout(text, tone, detail = '') {
    this.els.callouts.replaceChildren(
      createElement(`<div class="tt-callout ${tone}">${esc(text)}${detail && `<small>${esc(detail)}</small>`}</div>`)
    );
  }

  async updateTide(turns) {
    this.updateFoot();
    if (!turns) return;
    const { board, rules } = this.match;
    this.els.arena.dataset.tide = isLowTide(board) ? 'low' : 'high';
    sfx.tide();
    this.showCallout('The tide turns', 'tide', `Now the ${doesLowerWin(board, rules) ? 'lower' : 'higher'} number wins`);
    await this.wait(PACE.tide);
  }

  /** A drawn board under Sudden Death: every card goes back to the hand that holds it, and the other side begins. */
  async presentSuddenDeath() {
    const { challenger, turn } = this.match;
    const { arena, board } = this.els;
    arena.dataset.turn = 'over';
    arena.dataset.aim = turn;
    const beginner = turn === 'player' ? 'You begin' : `${challenger.name} begins`;
    this.showCallout('Sudden Death!', 'gold', `Each side takes its cards back. ${beginner}.`);
    sfx.cardDraw();
    await this.wait(PACE.suddenDeath);
    const cards = board.querySelectorAll('.triad-card');
    for (const card of cards) {
      const way = card.classList.contains('owner-player') ? -1 : 1;
      animate(card, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${way * 320}px)`, opacity: 0 }], {
        duration: PACE.fly,
        easing: 'ease-in',
        fill: 'forwards',
      });
    }
    await this.wait(PACE.fly);
    cards.forEach((card) => card.remove());
    this.showScore({ player: HAND_SIZE, opponent: HAND_SIZE });
    if (this.match.rules.tide) await this.updateTide(arena.dataset.tide === 'low');
    this.beginTurn();
  }

  /** Leaves the finished board in view for a moment before the result covers it. */
  async presentOutcome() {
    const { outcome, scores } = this.match;
    this.els.arena.dataset.turn = 'over';
    this.els.exit.hidden = true;
    this.labelCells();
    await this.wait(PACE.settle);
    const { callout, sound } = OUTCOMES[outcome];
    sound();
    this.showCallout(callout, outcome === 'win' ? 'gold' : 'opponent', `${scores.player} to ${scores.opponent}`);
    await this.wait(PACE.outcome);
    // The veil comes before the result, so a hurried click on the board cannot pick a prize.
    this.els.result.hidden = false;
    await this.wait(PACE.veil);
    this.showResult();
  }

  // =========================================================================
  // VIEW 2: THE MATCH — RESULT AND SPOILS
  // =========================================================================
  showResult() {
    const m = this.match;
    const { result } = this.els;
    if (m.isGuest) result.innerHTML = this.buildGuestResultHTML();
    else result.innerHTML = m.rewardClaimed ? this.buildSummaryHTML() : this.buildSpoilsHTML();
    result.hidden = false;
    result.querySelector('.tt-result-box').scrollIntoView(); // in a small window the last card lay far below it
    result.querySelector('.btn-primary, [data-claim-card]').focus({ preventScroll: true });
    if (!m.isGuest) this.refreshHeader();
  }

  /** Gold, reputation, shards and album count in the camp's top bar. */
  refreshHeader() {
    this.ui.elCampGold.textContent = `${this.camp.gold} G`;
    this.ui.worldUI.renderShell?.(this.camp);
  }

  onResultClick(control) {
    if (control.dataset.claimCard) this.claimSpoil(control);
    else if (control.id === 'btn-triad-hall') {
      sfx.select();
      this.closeMatch();
    } else if (control.id === 'btn-triad-rematch') {
      sfx.cardPick();
      this.startMatch(this.match.challenger.id, { cityId: this.match.cityId });
    }
  }

  /** The chosen card steps forward while the others fade. The summary follows. */
  async claimSpoil(chosen) {
    const cardId = chosen.dataset.claimCard;
    const isNew = !(this.camp.triad.ownedCards[cardId] > 0);
    this.takeSpoil(this.match, cardId);
    sfx.cardReveal(isNew ? 'rare' : 'common');
    for (const card of this.els.result.querySelectorAll('[data-claim-card]')) {
      card.disabled = true;
      card.parentElement.classList.add(card === chosen ? 'chosen' : 'passed');
    }
    await this.wait(PACE.claim);
    this.showResult();
  }

  buildPurseHTML() {
    const { goldEarned, repEarned, shardsEarned, itemEarned } = this.match.rewardSummary;
    const item = ITEMS[itemEarned];
    const pills = [
      goldEarned > 0 && `<span class="gold-pill">🪙 +${goldEarned} Gold</span>`,
      repEarned > 0 && `<span class="loot-pill">★ +${repEarned} Reputation</span>`,
      shardsEarned > 0 && `<span class="loot-pill rarity-epic">💎 +${plural(shardsEarned, 'Sky-Shard')}</span>`,
      item && `<span class="loot-pill rarity-${item.rarity}">🎁 First-Win Relic: ${esc(item.name)}</span>`,
    ].filter(Boolean);
    return pills.length > 0 ? `<div class="tt-purse">${pills.join('')}</div>` : '';
  }

  buildSpoilsHTML() {
    const { challenger, opponentOriginalDeck, scores } = this.match;
    const { ownedCards } = this.camp.triad;
    const claimable = this.getClaimable(this.match);
    const spoils = opponentOriginalDeck.map((cardId) => {
      const owned = ownedCards[cardId] || 0;
      const isBlocked = !claimable.includes(cardId);
      const note = !this.camp.canGainCard(cardId)
        ? `★ Unique${isBlocked ? '' : ` · 🪙 ${TRIAD_CARDS[cardId].modGold} G`}`
        : owned > 0 ? `Owned ×${owned}` : '✦ New!';
      return `
        <div class="tt-spoil ${isBlocked ? 'blocked' : ''}">
          ${this.renderCardHTML(cardId, { owner: 'opponent', clickableAttr: isBlocked ? '' : `data-claim-card="${cardId}"` })}
          <span class="${owned > 0 ? '' : 'new'}">${note}</span>
        </div>
      `;
    });
    return `
      <div class="tt-result-box win" role="dialog" aria-label="Victory">
        <div class="tt-kicker">★ AERIE TRIAD VICTORY (${scores.player} – ${scores.opponent}) ★</div>
        <h2>Claim 1 Card from ${esc(challenger.name)}!</h2>
        <p class="tt-says">${esc(challenger.winQuote)}</p>
        ${this.buildPurseHTML()}
        <div class="tt-spoils">${spoils.join('')}</div>
      </div>
    `;
  }

  buildSummaryHTML() {
    const { challenger, outcome, scores, rewardSummary, cup } = this.match;
    const card = rewardSummary.cardEarned;
    const convertedGold = rewardSummary.cardConvertedGold || 0;
    const title = {
      win: () =>
        convertedGold > 0
          ? `${esc(cardName(card))} (Duplicate Unique) → +${convertedGold} G!`
          : `${esc(cardName(card))} joins your album!`,
      draw: () => 'Deadlocked Board!',
      lose: () => `${esc(challenger.name)} Wins`,
    }[outcome]();
    const quote = outcome === 'win' ? '' : `<p class="tt-says">${esc(challenger[`${outcome}Quote`])}</p>`;
    const friendlyStakes = outcome === 'win' ? '' : 'Friendly stakes — none of your cards were lost!';
    const stakes = cup ? this.describeCupResult() : friendlyStakes;
    return `
      <div class="tt-result-box ${outcome}" role="dialog" aria-label="${OUTCOMES[outcome].word}">
        <div class="tt-kicker">${OUTCOMES[outcome].word.toUpperCase()} (${scores.player} – ${scores.opponent})</div>
        <h2>${title}</h2>
        ${quote}
        ${card ? `<div class="tt-prize">${this.renderCardHTML(card)}</div>${this.buildAlbumProgressHTML()}` : ''}
        ${outcome === 'win' ? '' : this.buildPurseHTML()}
        ${stakes ? `<p class="tt-stakes">${stakes}</p>` : ''}
        <div class="tt-actions">
          ${cup ? '' : '<button class="btn-secondary" id="btn-triad-rematch">↺ Play Again</button>'}
          <button class="btn-primary" id="btn-triad-hall">▸ Continue Adventure</button>
        </div>
      </div>
    `;
  }

  /** Says how a guest match went and what the caller makes of it. The only way on is back. */
  buildGuestResultHTML() {
    const { challenger, outcome, scores, stakes, backLabel } = this.match;
    const title = {
      win: 'You win the game!',
      draw: 'Nobody wins.',
      lose: `${esc(challenger.name)} wins.`,
    }[outcome];
    const quote = challenger[`${outcome}Quote`];
    const stake = stakes?.[outcome];
    return `
      <div class="tt-result-box ${outcome}" role="dialog" aria-label="${OUTCOMES[outcome].word}">
        <div class="tt-kicker">${OUTCOMES[outcome].word.toUpperCase()} (${scores.player} – ${scores.opponent})</div>
        <h2>${title}</h2>
        ${quote ? `<p class="tt-says">${esc(quote)}</p>` : ''}
        ${stake ? `<p class="tt-stakes">${esc(stake)}</p>` : ''}
        <div class="tt-actions">
          <button class="btn-primary" id="btn-triad-hall">▸ ${esc(backLabel)}</button>
        </div>
      </div>
    `;
  }

  describeCupResult() {
    const { status, tournament, round } = this.match.cupResult;
    const name = `<b>${esc(tournament.name)}</b>`;
    if (status === 'champion') return `You are the champion of the ${name}! Your prize is waiting.`;
    if (status === 'replay') return `A draw decides nothing in the ${name}. This round is played again.`;
    if (status === 'eliminated') {
      return `You are out of the ${name}, and the entry fee of ${tournament.entryFee} G stays in the pot.`;
    }
    const next = getTournamentRound(tournament, round);
    const { name: nextName } = TRIAD_CHALLENGERS.find((ch) => ch.id === next.challenger);
    return `On to round ${round + 1} of the ${name}: <b>${esc(nextName)}</b> waits with ${esc(next.rulesLabel)}.`;
  }

  buildAlbumProgressHTML() {
    const { uniqueCount, unlockedTiers } = this.camp.getTriadMasteryBonuses();
    const reached = unlockedTiers.slice(this.match.masteryBefore);
    if (reached.length > 0) {
      const names = reached.map((tier) => `<b>${esc(tier.name)}</b> (${esc(tier.summary)})`);
      return `<p class="tt-mastery">✦ Deck Mastery reached: ${names.join(', ')}</p>`;
    }
    const next = DECK_MASTERY_TIERS.find((tier) => uniqueCount < tier.needed);
    const goal = next ? ` · ${next.needed - uniqueCount} more until ${esc(next.name)}` : '';
    return `<p class="tt-stakes">Album ${uniqueCount} / ${TRIAD_CARD_ORDER.length}${goal}</p>`;
  }
}
