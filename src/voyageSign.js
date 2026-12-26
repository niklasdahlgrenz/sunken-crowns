// Lola Sabel's fire as it is seen on the sky map, before anybody sits down at it. Her pages (voyageUI.js) and everything that a tale
// needs are loaded with the first visit, see SunkenCrownsGame.loadVoyage().

import { PAUSE } from './data/voyage/tales.js';
import { isVoyageOpen } from './voyage/entrance.js';
import { PAGE_COUNT, getDailyState } from './voyage/results.js';
import { getStopNumber } from './voyage/route.js';
import { getRegion } from './voyage/stops.js';
import { getDateKey } from './voyage/winds.js';

const NOT_YET = 'Opens after the lantern feast (Chapter III).';
export const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (text) => String(text ?? '').replace(/[&<>"]/g, (char) => ESCAPES[char]);
export const formatPoints = (points) => `${points.toLocaleString('en-US')} points`;

export function renderFace(ui, spriteKey, { cls = '', mood = 'neutral' } = {}) {
  const url = ui.getPortraitUrl(spriteKey, mood);
  return `<img class="vg-face ${cls}" data-face="${spriteKey}" data-mood="${mood}" ${url ? `src="${url}"` : ''} alt="" draggable="false" />`;
}

/** Fills in the faces that had not been cut out of their sheets yet when the page was written. */
export function refreshFaces(ui, host) {
  for (const face of host?.querySelectorAll('img[data-face]:not([src])') ?? []) {
    const url = ui.getPortraitUrl(face.dataset.face, face.dataset.mood);
    if (url) face.src = url;
  }
}

/** The card of the sky map that opens all this. */
export function buildMapCardHTML(ui) {
  const { campaign } = ui.game;
  const heading = '<div class="panel-heading">✦ The Endless Sky</div>';
  if (!isVoyageOpen(campaign)) {
    return `<div class="arena-card voyage-card locked">${heading}<div class="arena-sub">${NOT_YET}</div></div>`;
  }
  const { run, records } = campaign.world.voyage;
  const { pages, openWind, dailyLast } = records;
  const tonight = {
    new: 'not heard yet', 'under way': 'half told', old: 'an old one is still open', told: `heard, ${formatPoints(dailyLast?.points ?? 0)}`,
  }[getDailyState(campaign.world.voyage, getDateKey())];
  const told = run
    ? `${PAUSE.welcomeBack}<br /><b>${esc(getRegion(run).name)}, stop ${Math.max(1, getStopNumber(run))}</b>`
    : `Lola Sabel has one more story.<br />Pages found: <b>${pages} of ${PAGE_COUNT}</b>${openWind > 0 ? ` · Strongest wind: <b>${ROMAN[openWind]}</b>` : ''}`;
  return `
    <div class="arena-card voyage-card unlocked">
      ${heading}
      <div class="voyage-card-told">${renderFace(ui, 'lola_sabel')}<div class="arena-sub">${told}</div></div>
      ${run ? '<button class="btn-primary btn-sm" id="btn-voyage" data-voyage="tale">Go on with the tale</button>' : ''}
      <button class="${run ? 'btn-secondary' : 'btn-primary'} btn-sm" id="btn-voyage-fire" data-voyage="fire">Sit down by the fire</button>
      <div class="voyage-card-tonight">Tonight’s tale: ${tonight}</div>
    </div>`;
}

/** Her fire on the sky map itself, for whoever looks there and not at the panel beside it. */
export function buildMapFireHTML(ui) {
  const { campaign } = ui.game;
  if (!isVoyageOpen(campaign)) return '';
  ui.game.spriteBank?.ensureReady?.(['lola_sabel']).then(() => refreshFaces(ui, document)); // on the map she may be early
  const { run, records } = campaign.world.voyage;
  const words = run ? 'The tale goes on' : 'One more story';
  return `
    <button class="map-voyage-fire ${records.voyages === 0 && !run ? 'new' : ''}" data-voyage="${run ? 'tale' : 'fire'}">
      ${renderFace(ui, 'lola_sabel')}
      <span class="island-caption"><strong>Lola Sabel’s Fire</strong><span>✦ ${words}</span></span>
    </button>`;
}
