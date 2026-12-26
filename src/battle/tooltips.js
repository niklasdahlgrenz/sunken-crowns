// Sunken Crowns — Rich Interactive Battle Tooltip System
//
// Instant hover & click-to-pin explanations for status effects, abilities, unit stats,
// passives, runes, gear sets, weather, terrain, elemental surfaces, kegs, chests, and turn order.

export const STATUS_TOOLTIPS = {
  aegis: {
    icon: '🛡',
    label: 'Aegis',
    kicker: 'DEFENSIVE BUFF',
    accent: '#7cc8ff',
    short: 'Takes 25% less damage',
    detail: 'Reduces all incoming physical and magical damage by 25% while active. Counts down by 1 at the start of the unit’s turn.',
  },
  taunt: {
    icon: '⚔',
    label: 'Taunt',
    kicker: 'VANGUARD PROVOKE',
    accent: '#ffbe54',
    short: 'Draws enemy attacks away from allies',
    detail: 'Forces all enemies who can reach this hero to target them instead of fragile allies, and draws advancing foes toward them.',
  },
  marked: {
    icon: '🎯',
    label: 'Marked',
    kicker: 'VULNERABILITY DEBUFF',
    accent: '#f07be0',
    short: 'Next hit deals +25% damage',
    detail: 'Target is exposed — the very next attack against them deals +25% bonus damage and consumes the Mark. Also triggers Corvus’s Forbidden Resonance (+25%).',
  },
  burn: {
    icon: '🔥',
    label: 'Burn',
    kicker: 'FIRE AILMENT',
    accent: '#ff8a3c',
    short: 'Loses 10 HP at start of turn',
    detail: 'Scorches the target for 10 damage at the start of each turn. Can be cleansed by Sanctuary Cure, Panacea Tonic, or Formation Rally.',
  },
  chill: {
    icon: '❄',
    label: 'Chill',
    kicker: 'FROST AILMENT',
    accent: '#8fe6ff',
    short: 'Moves 2 tiles less',
    detail: 'Reduces movement range (MOV) by 2 tiles (minimum 1). Hitting a Chilled foe with Fire triggers Thermal Shatter (+20% bonus damage)!',
  },
};

export const STAT_TOOLTIPS = {
  atk: {
    title: 'ATK · Physical Attack',
    kicker: 'COMBAT STAT',
    accent: '#ffad66',
    body: 'Scales physical strikes, lances, bows, gunblades, and falcon arts. Mitigated by the target’s DEF. High ground adds +20%, Flank +15%, Backstab +30%.',
  },
  mag: {
    title: 'MAG · Arcane & Healing Power',
    kicker: 'COMBAT STAT',
    accent: '#c29bff',
    body: 'Scales spells, Triad card arts, and healing power. Offensive magic is mitigated by the target’s RES and ignores elevation penalties.',
  },
  def: {
    title: 'DEF · Physical Defense',
    kicker: 'COMBAT STAT',
    accent: '#8ac8ff',
    body: 'Reduces incoming physical damage (ATK-based attacks). Stone ruins and shrines grant an extra +10% physical damage reduction.',
  },
  res: {
    title: 'RES · Magic Resistance',
    kicker: 'COMBAT STAT',
    accent: '#9cf5e0',
    body: 'Reduces incoming magical damage (MAG-based spells & card arts).',
  },
  spd: {
    title: 'SPD · Speed & Turn Order',
    kicker: 'CT TIMELINE STAT',
    accent: '#ffe066',
    body: 'Controls how quickly Charge Time (CT) fills to 100. Higher SPD acts earlier and gets more turns over a long fight.',
  },
  mov: {
    title: 'MOV · Movement Range',
    kicker: 'MOBILITY STAT',
    accent: '#7ef7b4',
    body: 'Number of tiles this unit can traverse in a single turn. Reduced by 2 while Chilled and by 1 when starting on Frozen ice.',
  },
  timeline: {
    title: '⚡ Speed-Based Turn Order (CT)',
    kicker: 'BATTLE MECHANIC',
    accent: '#ffe066',
    body: 'Every unit fills a 0–100 Charge Time (CT) gauge based on SPD. Click any portrait to inspect that unit. Ending a turn without acting (Focus) preserves CT and restores MP.',
  },
};

/** Escapes HTML attribute/body text cleanly. */
function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** Builds `data-tip-*` HTML attributes so any element automatically gains hover + click rich tooltips. */
export function tipAttrs({ title, kicker = '', body = '', meta = '', accent = '#ffe066' } = {}) {
  if (!title) return '';
  return [
    `data-tip-title="${esc(title)}"`,
    kicker ? `data-tip-kicker="${esc(kicker)}"` : '',
    body ? `data-tip-body="${esc(body)}"` : '',
    meta ? `data-tip-meta="${esc(meta)}"` : '',
    accent ? `data-tip-accent="${esc(accent)}"` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Builds structured tooltip data for a Status Effect chip. */
export function getStatusTooltipData(status, turns = 0) {
  const info = STATUS_TOOLTIPS[status];
  if (!info) return null;
  return {
    title: `${info.icon} ${info.label}`,
    kicker: `${info.kicker}${turns > 0 ? ` · ${turns} TURN${turns > 1 ? 'S' : ''} LEFT` : ''}`,
    body: info.detail,
    meta: info.short,
    accent: info.accent,
  };
}

/** Builds structured tooltip data for any Combat Skill / Basic Attack / Master Art / Relic Art. */
export function getSkillTooltipData(skill, { rank = 1, canAfford = true, isMaster = false, isRelic = false } = {}) {
  if (!skill) return null;
  const rangeStr = skill.minRange === skill.maxRange
    ? (skill.minRange === 0 ? 'Self' : `Rng ${skill.minRange}`)
    : `Rng ${skill.minRange}–${skill.maxRange}`;
  const shape = skill.aoe ? 'Cross AoE' : skill.linePierce ? 'Line Pierce' : skill.target === 'ally' ? 'Ally' : 'Single';
  const kind = isRelic
    ? '★ RELIC ART'
    : isMaster
      ? '✦ MASTER ART'
      : skill.mpCost === 0 && !skill.wasArt
        ? 'BASIC ATTACK'
        : 'COMBAT ART';
  const rankBadge = rank > 1 ? ` · RANK ${rank === 3 ? 'III' : 'II'}` : '';
  // In a voyage an art may cost nothing, and a borrowed one is gone after use.
  const freeStr = skill.isBorrowed ? 'Free, once' : skill.wasArt ? 'Free' : '+4 MP on hit';
  const costStr = skill.mpCost > 0 ? `${skill.mpCost} MP` : freeStr;

  const tags = [];
  if (skill.power > 0) {
    const stat = skill.scale === 'mag' ? 'MAG' : 'ATK';
    tags.push(`${skill.target === 'ally' ? '💚' : '⚔'} ${Math.round(skill.power * 100)}% ${stat}`);
  }
  if (skill.bonusCrit) tags.push(`★ +${skill.bonusCrit}% Crit`);
  if (skill.pierceDef) tags.push(`🗡 Pierces ${Math.round(skill.pierceDef * 100)}% DEF`);
  if (skill.ignoreLowGround) tags.push('▲ Ignores Low Ground');
  if (skill.inflict && STATUS_TOOLTIPS[skill.inflict]) {
    const st = STATUS_TOOLTIPS[skill.inflict];
    tags.push(`${st.icon} Inflicts ${st.label} (${st.short})`);
  }
  if (skill.grantTaunt) tags.push('⚔ Taunt 2T (forces foe aggro)');
  if (skill.grantBuff === 'aegis' || skill.selfBuff === 'aegis') tags.push('🛡 Grants Aegis (−25% DMG)');
  if (skill.cleanse) tags.push('✨ Cleanses Ailments');
  if (skill.allySplashHeal) tags.push(`💚 3×3 Square Heal +${skill.allySplashHeal} HP`);
  if (skill.knockback) tags.push('💥 Knockback (Wall Crush / Cliff Drop)');
  if (skill.delayCt) tags.push(`⏱ Delays Turn −${skill.delayCt} CT`);
  if (skill.grantCt) tags.push(`⚡ Grants +${skill.grantCt} CT`);
  if (skill.drain) tags.push(`🩸 Drains ${Math.round(skill.drain * 100)}% HP`);
  if (skill.chainLightning) tags.push('⚡ Chains to Adjacent Foes');
  if (skill.stealGold) tags.push(`🪙 Pilfers +${skill.stealGold} G`);
  if (!canAfford && skill.mpCost > 0) tags.push('⚠ Not enough MP — use Strike or Focus');

  return {
    title: skill.name,
    kicker: `${kind}${rankBadge} · ${costStr} · ${rangeStr} · ${shape}`,
    body: skill.desc || '',
    meta: tags.join('  ·  '),
    accent: skill.cutinColor || (skill.target === 'ally' ? '#7ef7b4' : '#ffe066'),
  };
}

/**
 * Delegated hover + click-to-pin rich tooltip popover for the entire Battle HUD.
 * Any element carrying `data-tip-title` gets an instant styled tooltip on hover, keyboard focus, or click/tap.
 */
export class BattleTooltipController {
  constructor(rootEl, tooltipEl) {
    this.root = rootEl;
    this.el = tooltipEl;
    this.activeAnchor = null;
    this.pinnedAnchor = null;
    this.showTimer = 0;
    this.hideTimer = 0;
    if (!this.root || !this.el) return;
    this.bind();
  }

  pruneDetached() {
    if ((this.pinnedAnchor && !this.pinnedAnchor.isConnected) || (this.activeAnchor && !this.activeAnchor.isConnected)) {
      this.hide();
    }
  }

  bind() {
    this.root.addEventListener('pointerover', (e) => {
      this.pruneDetached();
      if (this.pinnedAnchor) return;
      const anchor = e.target.closest?.('[data-tip-title]');
      if (!anchor || anchor === this.activeAnchor) return;
      clearTimeout(this.hideTimer);
      clearTimeout(this.showTimer);
      this.showTimer = setTimeout(() => this.show(anchor), 70);
    });

    this.root.addEventListener('pointerout', (e) => {
      this.pruneDetached();
      if (this.pinnedAnchor) return;
      const anchor = e.target.closest?.('[data-tip-title]');
      if (!anchor) return;
      const next = e.relatedTarget?.closest?.('[data-tip-title]');
      if (next === anchor) return;
      clearTimeout(this.showTimer);
      clearTimeout(this.hideTimer);
      this.hideTimer = setTimeout(() => this.hide(), 80);
    });

    this.root.addEventListener('focusin', (e) => {
      this.pruneDetached();
      if (this.pinnedAnchor) return;
      const anchor = e.target.closest?.('[data-tip-title]');
      if (anchor) this.show(anchor);
    });

    this.root.addEventListener('focusout', () => {
      this.pruneDetached();
      if (!this.pinnedAnchor) this.hide();
    });

    // Click/tap non-button tooltip targets (status chips, stats, passives, weather pill, terrain badge) to pin/toggle!
    this.root.addEventListener('click', (e) => {
      this.pruneDetached();
      const anchor = e.target.closest?.('[data-tip-title]');
      if (!anchor) {
        if (this.pinnedAnchor) this.hide();
        return;
      }
      // Don't hijack real buttons (skill clicks, inspect buttons, rotate buttons) — only pin info chips!
      if (anchor.tagName === 'BUTTON' && !anchor.hasAttribute('data-tip-pin')) return;
      e.stopPropagation();
      if (this.pinnedAnchor === anchor) {
        this.hide();
      } else {
        this.pinnedAnchor = anchor;
        this.show(anchor, { pinned: true });
      }
    });

    document.addEventListener('pointerdown', (e) => {
      this.pruneDetached();
      if (!this.pinnedAnchor) return;
      if (e.target.closest?.('#battle-tooltip') || e.target.closest?.('[data-tip-title]') === this.pinnedAnchor) return;
      this.hide();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (this.activeAnchor || this.pinnedAnchor)) this.hide();
    });
  }

  show(anchor, { pinned = false } = {}) {
    if (!anchor || !anchor.isConnected) {
      this.hide();
      return;
    }
    const { tipTitle, tipKicker, tipBody, tipMeta, tipAccent } = anchor.dataset;
    if (!tipTitle) return;
    this.activeAnchor = anchor;
    this.el.style.setProperty('--tip-accent', tipAccent || '#ffe066');
    this.el.classList.toggle('pinned', pinned);
    this.el.innerHTML = `
      ${tipKicker ? `<div class="bt-kicker">${esc(tipKicker)}</div>` : ''}
      <div class="bt-title">${esc(tipTitle)}</div>
      ${tipBody ? `<div class="bt-body">${esc(tipBody)}</div>` : ''}
      ${tipMeta ? `<div class="bt-meta">${esc(tipMeta)}</div>` : ''}
      ${pinned ? '<div class="bt-pin-hint">Click anywhere or press Esc to close</div>' : ''}
    `;
    this.el.classList.add('show');
    this.position(anchor);
  }

  position(anchor) {
    const rect = anchor.getBoundingClientRect();
    const pad = 12;
    const tipW = this.el.offsetWidth || 280;
    const tipH = this.el.offsetHeight || 110;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = rect.left + rect.width / 2 - tipW / 2;
    left = Math.max(pad, Math.min(vw - tipW - pad, left));

    // Prefer above the element; flip below if too close to the top of viewport
    let top = rect.top - tipH - 10;
    if (top < pad) top = rect.bottom + 10;
    if (top + tipH > vh - pad) top = Math.max(pad, vh - tipH - pad);

    this.el.style.left = `${Math.round(left)}px`;
    this.el.style.top = `${Math.round(top)}px`;
  }

  hide() {
    clearTimeout(this.showTimer);
    clearTimeout(this.hideTimer);
    this.activeAnchor = null;
    this.pinnedAnchor = null;
    this.el?.classList.remove('show', 'pinned');
  }
}
