// Sunken Crowns — Dedicated Open-World Items & Compendium Screen (Battle Pouch · Equipment Satchel · Runes & Relics · Compendium)

import { getCityAreas } from './data/areas.js';
import { CHAPTERS } from './data/chapters.js';
import { CONTRACTS } from './data/contracts.js';
import { renderConsumableIcon, renderItemBadge, renderItemSvg } from './data/itemIcons.js';
import { ARMOR_TYPES, ITEMS, WEAPON_TYPES, getItemTypeMeta, getUpgradedItemStats } from './data/items.js';
import { HERO_DEFS, SKILLS } from './data/roster.js';
import { AETHER_RUNES, CONSUMABLES, CONSUMABLE_ORDER, GEAR_SETS, RUNE_ORDER } from './data/runes.js';
import { DECK_MASTERY_TIERS, TRIAD_CHALLENGERS } from './data/triad.js';
import { QUESTS, WORLD_CITIES, WORLD_SHOPS } from './data/worldData.js';
import { sfx } from './sfx.js';

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const STAT_LABELS = [
  ['atk', 'ATK'],
  ['mag', 'MAG'],
  ['def', 'DEF'],
  ['res', 'RES'],
  ['maxHp', 'HP'],
  ['maxMp', 'MP'],
  ['spd', 'SPD'],
  ['mov', 'MOV'],
  ['jmp', 'JMP'],
  ['crit', '% CRIT'],
];

function formatStatChips(stats = {}) {
  return STAT_LABELS.filter(([k]) => stats[k])
    .map(([k, label]) => `<span class="stat-chip">+${stats[k]}${k === 'crit' ? '' : ' '}${label}</span>`)
    .join('');
}

const CITY_NAMES = Object.fromEntries(WORLD_CITIES.map((c) => [c.id, c.name]));

/** Builds non-spoiler regional acquisition hints for every item in ITEMS so the Compendium guides exploration. */
function buildItemHintIndex() {
  const hints = {};
  const add = (id, text) => {
    if (id && ITEMS[id] && !hints[id]) hints[id] = text;
  };
  for (const [hid, hero] of Object.entries(HERO_DEFS)) {
    for (const iid of Object.values(hero.defaultEquip || {})) {
      add(iid, `Carried by ${hero.name.split(' ')[0]} upon joining`);
    }
  }
  for (const ch of CHAPTERS) {
    for (const iid of ch.rewards?.items || []) {
      add(iid, `Earned by clearing ${ch.code}: ${ch.title}`);
    }
  }
  for (const shop of Object.values(WORLD_SHOPS)) {
    const city = CITY_NAMES[shop.cityId] || 'the Archipelago';
    for (const entry of shop.items || []) {
      const repNote = entry.minRep > 0 ? ` (${entry.minRep}+ Rep)` : '';
      add(entry.id, `Sold in ${city} · ${shop.name}${repNote}`);
    }
  }
  for (const q of Object.values(QUESTS)) {
    const items = q.rewards?.items || (q.rewards?.item ? [q.rewards.item] : []);
    const city = CITY_NAMES[q.cityId] || 'the Archipelago';
    for (const iid of items) {
      add(iid, q.id.startsWith('rq_') ? `Hero Relic Quest · ${q.title}` : `Quest reward in ${city}`);
    }
  }
  for (const ctr of CONTRACTS) {
    for (const iid of ctr.rewards?.items || []) {
      const city = CITY_NAMES[ctr.cityId] || 'the Archipelago';
      add(iid, `Bounty Board contract in ${city}`);
    }
  }
  for (const chall of TRIAD_CHALLENGERS) {
    if (chall.firstWinItem) {
      const city = CITY_NAMES[chall.cityId] || 'the Archipelago';
      add(chall.firstWinItem, `First-win Triad prize against ${chall.name} (${city})`);
    }
  }
  for (const city of WORLD_CITIES) {
    const hidden = [city.secretSpot, ...city.extraSecrets, ...getCityAreas(city.id).flatMap((area) => area.secrets ?? [])];
    for (const sec of hidden) {
      if (sec.rewards?.item) add(sec.rewards.item, `Hidden discovery in ${city.name}`);
    }
  }
  return hints;
}

const ITEM_HINTS = buildItemHintIndex();

const RELIC_QUEST_BY_ITEM = Object.fromEntries(
  Object.values(QUESTS)
    .filter((q) => q.rewards?.item && ITEMS[q.rewards.item]?.isRelic)
    .map((q) => [q.rewards.item, q])
);

const SATCHEL_FILTERS = [
  ['all', 'All Gear'],
  ['pack', 'Spare in Pack'],
  ['weapon', '⚔ Weapons'],
  ['cloth', '🧵 Cloth'],
  ['leather', '🦺 Leather'],
  ['mail', '⛓ Mail'],
  ['plate', '🛡 Plate'],
  ['accessory', '💍 Accessories'],
  ['sets', '✦ Gear Sets'],
];

const COMPENDIUM_FILTERS = [
  ['all', 'All Entries'],
  ['discovered', '✓ Discovered'],
  ['undiscovered', '🔒 Undiscovered'],
  ['weapon', '⚔ Weapons'],
  ['armor', '🛡 Armor'],
  ['accessory', '💍 Accessories'],
  ['supplies', '🧪 Pouch & Runes'],
];

export class ItemsScreenController {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;
    this.tab = 'pouch'; // 'pouch' | 'satchel' | 'runes' | 'compendium'
    this.targetHeroId = 'tala';
    this.satchelFilter = 'all';
    this.compendiumFilter = 'all';
    this.lastRenderedTab = null;
    this.host = null;
  }

  ensureValidHero(camp) {
    if (!camp.unlockedHeroes.includes(this.targetHeroId)) {
      const wounded = camp.unlockedHeroes.find((id) => {
        const v = camp.getHeroVitals(id);
        return v.hp < v.maxHp || v.mp < v.maxMp;
      });
      this.targetHeroId = wounded || camp.unlockedHeroes[0] || 'tala';
    }
  }

  render(host) {
    const prevScroll = this.lastRenderedTab === this.tab ? host.scrollTop : 0;
    this.lastRenderedTab = this.tab;
    this.host = host;
    const camp = this.game.campaign;
    this.ensureValidHero(camp);

    const summary = camp.getItemCompendiumSummary();
    const totalPouchCarried = CONSUMABLE_ORDER.reduce((sum, id) => sum + (camp.world.consumables?.[id] || 0), 0);
    const wornCount = camp.unlockedHeroes.reduce(
      (sum, hid) => sum + Object.values(camp.heroes[hid]?.equip || {}).filter(Boolean).length,
      0
    );
    const packCount = camp.inventory.length;
    const totalRunesOwned = RUNE_ORDER.reduce((sum, id) => sum + (camp.world.ownedRunes?.[id] || 0), 0);

    const bodyHTML =
      this.tab === 'satchel'
        ? this.buildSatchelTabHTML(camp)
        : this.tab === 'runes'
          ? this.buildRunesAndRelicsTabHTML(camp)
          : this.tab === 'compendium'
            ? this.buildCompendiumTabHTML(camp, summary)
            : this.buildPouchTabHTML(camp);

    host.innerHTML = `
      <div class="items-screen" id="items-screen-root">
        <div class="items-header-card">
          <div class="ihc-stats">
            <div class="ihc-stat">
              <span class="ihc-kicker">🧪 Battle Pouch</span>
              <strong>${totalPouchCarried} Carried · ${summary.consumables.discovered}/${summary.consumables.total} Unlocked</strong>
            </div>
            <div class="ihc-stat">
              <span class="ihc-kicker">⚔ Equipment Satchel</span>
              <strong>${wornCount} Equipped · ${packCount} in Pack</strong>
            </div>
            <div class="ihc-stat">
              <span class="ihc-kicker">◈ Sky-Shards &amp; Runes</span>
              <strong>💎 ${camp.world.shards} Shards · ${totalRunesOwned} Crafted (${summary.runes.discovered}/${summary.runes.total} Tiers)</strong>
            </div>
            <div class="ihc-stat ihc-compendium">
              <div class="ihc-comp-top">
                <span class="ihc-kicker">📖 Item Compendium</span>
                <strong>${summary.discovered} / ${summary.total} (${summary.pct}%)</strong>
              </div>
              <div class="exp-track"><div class="exp-fill" style="width:${summary.pct}%"></div></div>
            </div>
          </div>

          <div class="items-subtabs" role="tablist" aria-label="Inventory Categories">
            <button class="filter-pill ${this.tab === 'pouch' ? 'active' : ''}" data-items-tab="pouch" role="tab" aria-selected="${this.tab === 'pouch'}">
              🧪 Battle Pouch (${totalPouchCarried})
            </button>
            <button class="filter-pill ${this.tab === 'satchel' ? 'active' : ''}" data-items-tab="satchel" role="tab" aria-selected="${this.tab === 'satchel'}">
              ⚔ Equipment Satchel (${wornCount + packCount})
            </button>
            <button class="filter-pill ${this.tab === 'runes' ? 'active' : ''}" data-items-tab="runes" role="tab" aria-selected="${this.tab === 'runes'}">
              ◈ Runes, Relics &amp; Key Items
            </button>
            <button class="filter-pill ${this.tab === 'compendium' ? 'active' : ''}" data-items-tab="compendium" role="tab" aria-selected="${this.tab === 'compendium'}">
              📖 Item Compendium (${summary.pct}%)
            </button>
          </div>
        </div>

        <div class="items-tab-body">${bodyHTML}</div>
      </div>
    `;

    host.querySelector('#items-screen-root')?.addEventListener('click', (e) => this.handleClick(e));
    host.querySelector('#items-screen-root')?.addEventListener('change', (e) => this.handleChange(e));
    host.scrollTop = prevScroll;
  }

  // =========================================================================
  // TAB 1: BATTLE POUCH (PROGRESSIVE CONSUMABLES + CAMP VITAL RECOVERY)
  // =========================================================================
  buildPouchTabHTML(camp) {
    const unlockedIds = CONSUMABLE_ORDER.filter((id) => camp.isConsumableUnlocked(id));
    const lockedIds = CONSUMABLE_ORDER.filter((id) => !camp.isConsumableUnlocked(id));
    const targetHero = HERO_DEFS[this.targetHeroId];
    const targetVitals = camp.getHeroVitals(this.targetHeroId);
    const restInfo = camp.getRestInfo();

    const heroStrip = camp.unlockedHeroes
      .map((hid) => {
        const def = HERO_DEFS[hid];
        const { hp, maxHp, mp, maxMp } = camp.getHeroVitals(hid);
        const hpPct = Math.round((hp / Math.max(1, maxHp)) * 100);
        const mpPct = Math.round((mp / Math.max(1, maxMp)) * 100);
        const needsCare = hp < maxHp || mp < maxMp;
        return `
          <button type="button" class="items-hero-pill ${hid === this.targetHeroId ? 'active' : ''} ${needsCare ? 'wounded' : ''}"
            data-pouch-hero="${hid}" title="Select ${esc(def.name)} for camp tonic recovery">
            <img src="${this.ui.getPortraitUrl(def.spriteKey)}" alt="" />
            <div class="ihp-meta">
              <div class="ihp-name">
                <strong>${esc(def.name.split(' ')[0])}</strong>
                <span>Lv.${camp.heroes[hid].level}</span>
              </div>
              <div class="ihp-bars">
                <span class="ihp-bar hp" title="HP ${hp}/${maxHp}"><i style="width:${hpPct}%"></i><b>HP ${hp}/${maxHp}</b></span>
                <span class="ihp-bar mp" title="MP ${mp}/${maxMp}"><i style="width:${mpPct}%"></i><b>MP ${mp}/${maxMp}</b></span>
              </div>
            </div>
          </button>`;
      })
      .join('');

    const unlockedCards = unlockedIds
      .map((cid) => {
        const item = CONSUMABLES[cid];
        const owned = camp.world.consumables?.[cid] || 0;
        const isFull = owned >= item.maxStack;
        const canBuy = !isFull && camp.gold >= item.price;
        const stackPct = Math.round((owned / item.maxStack) * 100);
        const wantsHp = (item.healHp || 0) > 0 && targetVitals.hp < targetVitals.maxHp;
        const wantsMp =
          ((item.restoreMp || 0) > 0 || item.revive) && targetVitals.mp < targetVitals.maxMp;
        const canUseInCamp = owned > 0 && (wantsHp || wantsMp);
        return `
          <div class="items-card rarity-${item.rarity || 'common'}">
            <div class="ic-top">
              <div class="ic-icon">${renderConsumableIcon(item)}</div>
              <div class="ic-title-wrap">
                <div class="ic-title">
                  <strong>${esc(item.name)}</strong>
                  <span class="badge ${owned > 0 ? 'badge-open' : ''}">${owned} / ${item.maxStack}</span>
                </div>
                <div class="exp-track ic-stack-bar"><div class="exp-fill" style="width:${stackPct}%"></div></div>
              </div>
            </div>
            <p class="ic-desc">${esc(item.desc)}</p>
            <div class="ic-actions">
              <button type="button" class="btn-secondary btn-sm" data-use-pouch="${cid}" ${canUseInCamp ? '' : 'disabled'}
                title="${
                  owned <= 0
                    ? 'None in Battle Pouch'
                    : canUseInCamp
                      ? `Use ${esc(item.name)} on ${esc(targetHero.name)}`
                      : `${esc(targetHero.name.split(' ')[0])} is already at full HP/MP for this tonic`
                }">
                ✨ Use on ${esc(targetHero.name.split(' ')[0])}
              </button>
              <button type="button" class="btn-primary btn-sm" data-restock-pouch="${cid}" ${canBuy ? '' : 'disabled'}>
                ${isFull ? '✓ Pouch Full' : `🪙 ${item.price} G · Restock`}
              </button>
            </div>
          </div>`;
      })
      .join('');

    const lockedCards = lockedIds
      .map((cid) => {
        const item = CONSUMABLES[cid];
        return `
          <div class="items-card locked-card">
            <div class="ic-top">
              <div class="ic-icon locked-icon">🔒</div>
              <div class="ic-title-wrap">
                <div class="ic-title">
                  <strong>${esc(item.name)}</strong>
                  <span class="rarity-tag rarity-${item.rarity || 'rare'}">Tier ${item.tier || 2}</span>
                </div>
                <div class="muted">Formula Not Yet Unlocked</div>
              </div>
            </div>
            <p class="ic-desc">🔒 <b>How to Unlock:</b> ${esc(item.unlockHint)}</p>
          </div>`;
      })
      .join('');

    return `
      <div class="items-pouch-banner">
        <div class="ipb-head">
          <div>
            <div class="panel-heading">Camp Readiness &amp; Recipient <span class="muted">(press [I] in battle to use tonics mid-turn)</span></div>
          </div>
          <button type="button" class="btn-mini ${restInfo.needed ? 'active' : ''}" data-items-rest="1"
            ${restInfo.needed && restInfo.canAfford ? '' : 'disabled'}>
            🔥 ${restInfo.needed ? `Rest at ${esc(restInfo.name)} (${restInfo.cost > 0 ? `${restInfo.cost} G` : 'Free'})` : 'Company Fully Rested'}
          </button>
        </div>
        <div class="items-hero-strip">${heroStrip}</div>
      </div>

      <div class="panel-heading">Unlocked Battle Pouch Tonics (${unlockedIds.length} / ${CONSUMABLE_ORDER.length})</div>
      <div class="items-card-grid">${unlockedCards}</div>

      ${
        lockedCards
          ? `<div class="panel-heading" style="margin-top:16px;">🔒 Upcoming Apothecary Discoveries (${lockedIds.length} Remaining)</div>
             <div class="items-card-grid">${lockedCards}</div>`
          : ''
      }
    `;
  }

  // =========================================================================
  // TAB 2: EQUIPMENT SATCHEL (EQUIPPED + SPARE PACK + 2-PIECE SETS + SELL)
  // =========================================================================
  buildSatchelTabHTML(camp) {
    const filterPills = SATCHEL_FILTERS.map(
      ([key, label]) => `
        <button type="button" class="filter-pill ${this.satchelFilter === key ? 'active' : ''}" data-satchel-filter="${key}">
          ${label}
        </button>`
    ).join('');

    if (this.satchelFilter === 'sets') {
      return `
        <div class="items-filter-bar">${filterPills}</div>
        ${this.buildGearSetsHTML(camp)}
      `;
    }

    const entries = [];
    if (this.satchelFilter !== 'pack') {
      for (const hid of camp.unlockedHeroes) {
        const equip = camp.heroes[hid]?.equip || {};
        for (const slot of ['weapon', 'armor', 'accessory']) {
          const itemId = equip[slot];
          if (!itemId || !ITEMS[itemId]) continue;
          entries.push({ kind: 'worn', itemId, item: ITEMS[itemId], wearerId: hid, slot });
        }
      }
    }

    // Group spare pack items by itemId while remembering their last inventory index for 1-click equip/sell
    const packGroups = new Map();
    camp.inventory.forEach((itemId, invIndex) => {
      const item = ITEMS[itemId];
      if (!item) return;
      if (!packGroups.has(itemId)) packGroups.set(itemId, { kind: 'pack', itemId, item, count: 0, invIndex });
      const g = packGroups.get(itemId);
      g.count += 1;
      g.invIndex = invIndex;
    });
    entries.push(...packGroups.values());

    const matchesFilter = ({ item }) => {
      if (this.satchelFilter === 'all' || this.satchelFilter === 'pack') return true;
      if (this.satchelFilter === 'weapon') return item.slot === 'weapon';
      if (this.satchelFilter === 'accessory') return item.slot === 'accessory';
      if (['cloth', 'leather', 'mail', 'plate'].includes(this.satchelFilter)) {
        return item.slot === 'armor' && item.itemType === this.satchelFilter;
      }
      return true;
    };

    const rarityRank = { epic: 0, rare: 1, common: 2 };
    const filtered = entries
      .filter(matchesFilter)
      .sort(
        (a, b) =>
          (a.kind === 'pack' ? 0 : 1) - (b.kind === 'pack' ? 0 : 1) ||
          (rarityRank[a.item.rarity] ?? 3) - (rarityRank[b.item.rarity] ?? 3) ||
          b.item.price - a.item.price
      );

    const cards = filtered
      .map((entry) => {
        const { item, itemId } = entry;
        const level = camp.getItemUpgradeLevel(itemId);
        const stats = getUpgradedItemStats(itemId, level);
        const meta = getItemTypeMeta(item);
        const typeClass = item.slot === 'armor' ? `type-armor-${item.itemType}` : item.slot === 'weapon' ? 'type-weapon' : 'type-acc';
        const matchingSet = Object.values(GEAR_SETS).find(
          (s) => s.weapons.includes(itemId) || s.armors.includes(itemId)
        );

        if (entry.kind === 'worn') {
          const wearer = HERO_DEFS[entry.wearerId];
          return `
            <div class="items-gear-card rarity-${item.rarity} is-worn">
              <div class="igc-head">
                ${renderItemBadge(item, 'md')}
                <div class="igc-title">
                  <div class="igc-name-row">
                    <strong>${esc(item.name)}${level > 0 ? ` <span class="badge badge-open">+${level}</span>` : ''}</strong>
                    <span class="type-pill ${typeClass}">${renderItemSvg(item, 'item-svg-inline')} ${esc(meta.label)}</span>
                  </div>
                  <div class="igc-wearer">
                    <img src="${this.ui.getPortraitUrl(wearer.spriteKey)}" alt="" />
                    <span>Equipped on <b>${esc(wearer.name)}</b></span>
                  </div>
                </div>
              </div>
              <div class="chip-row">${formatStatChips(stats)}${
                matchingSet ? `<span class="stat-chip set-tag">✦ ${esc(matchingSet.name)} Set</span>` : ''
              }</div>
              <p class="ic-desc">${esc(item.desc)}</p>
              <div class="ic-actions">
                <button type="button" class="btn-mini" data-inspect-hero-gear="${entry.wearerId}">🛡 Open in Party</button>
                ${
                  entry.slot !== 'weapon'
                    ? `<button type="button" class="btn-mini" data-satchel-unequip="${entry.wearerId}:${entry.slot}">Unequip</button>`
                    : ''
                }
              </div>
            </div>`;
        }

        const advice = camp.getItemUpgradeAdvice(itemId);
        const bestUpgrade = advice?.upgradedFor?.[0] || null;
        const eligible = advice?.unlockedEligible || [];
        const sellGold = camp.getSellPrice(itemId);
        const equipOptions = eligible
          .map((hid) => {
            const gain = advice.upgradedFor.find((u) => u.heroId === hid);
            return `<option value="${hid}" ${bestUpgrade?.heroId === hid ? 'selected' : ''}>${esc(
              HERO_DEFS[hid].name.split(' ')[0]
            )}${gain ? ' (▲ Upgrade)' : ''}</option>`;
          })
          .join('');

        return `
          <div class="items-gear-card rarity-${item.rarity}">
            <div class="igc-head">
              ${renderItemBadge(item, 'md')}
              <div class="igc-title">
                <div class="igc-name-row">
                  <strong>${esc(item.name)}${level > 0 ? ` <span class="badge badge-open">+${level}</span>` : ''}</strong>
                  ${entry.count > 1 ? `<span class="badge badge-clear">×${entry.count}</span>` : '<span class="badge">In Pack</span>'}
                  <span class="type-pill ${typeClass}">${renderItemSvg(item, 'item-svg-inline')} ${esc(meta.label)}</span>
                </div>
                <div class="muted">
                  ${
                    bestUpgrade
                      ? `<span class="upgrade-tag">▲ Upgrade for ${esc(bestUpgrade.name)}</span>`
                      : eligible.length
                        ? `Usable by: ${esc(eligible.map((h) => HERO_DEFS[h].name.split(' ')[0]).join(', '))}`
                        : 'Awaiting future companion proficiency'
                  }
                </div>
              </div>
            </div>
            <div class="chip-row">${formatStatChips(stats)}${
              matchingSet ? `<span class="stat-chip set-tag">✦ ${esc(matchingSet.name)} Set</span>` : ''
            }</div>
            <p class="ic-desc">${esc(item.desc)}</p>
            <div class="ic-actions">
              ${
                eligible.length > 0
                  ? `<div class="igc-equip-group">
                       <select class="items-hero-select" aria-label="Choose hero to equip ${esc(item.name)}" data-equip-select="${entry.invIndex}">
                         ${equipOptions}
                       </select>
                       <button type="button" class="btn-primary btn-sm" data-satchel-equip="${entry.invIndex}">⚔ Equip</button>
                     </div>`
                  : '<span class="muted">Recruit specialist hero to equip</span>'
              }
              ${
                !item.isRelic
                  ? `<button type="button" class="btn-ghost btn-sm" data-satchel-sell="${entry.invIndex}" title="Sell 1 spare copy for ${sellGold} G">
                       🪙 Sell (+${sellGold} G)
                     </button>`
                  : ''
              }
            </div>
          </div>`;
      })
      .join('');

    const commonJunk = camp.getSellableCommonSummary();
    return `
      <div class="items-filter-bar">
        ${filterPills}
        ${
          commonJunk.count > 0
            ? `<button type="button" class="btn-primary btn-sm" data-satchel-sell-common="1" style="margin-left:auto;"
                 title="Sell ${commonJunk.count} spare Common item(s) that are not upgrades">
                 🪙 Sell Spare Common (+${commonJunk.totalGold} G)
               </button>`
            : ''
        }
      </div>
      ${
        cards
          ? `<div class="items-gear-grid">${cards}</div>`
          : `<div class="empty-note">No equipment matches this filter yet — win battles, complete quests, or visit city smithies to expand your armory!</div>`
      }
    `;
  }

  buildGearSetsHTML(camp) {
    const ownedSet = new Set([
      ...camp.inventory,
      ...camp.unlockedHeroes.flatMap((hid) => Object.values(camp.heroes[hid]?.equip || {}).filter(Boolean)),
    ]);
    const setCards = Object.values(GEAR_SETS)
      .map((set) => {
        const activeHeroes = camp.unlockedHeroes.filter((hid) => {
          const eq = camp.heroes[hid]?.equip;
          return eq && set.weapons.includes(eq.weapon) && set.armors.includes(eq.armor);
        });
        const wChips = set.weapons
          .map((id) => `<span class="chall-card-chip ${ownedSet.has(id) ? 'new' : ''}">${ownedSet.has(id) ? '✓ ' : ''}${esc(ITEMS[id]?.name || id)}</span>`)
          .join('');
        const aChips = set.armors
          .map((id) => `<span class="chall-card-chip ${ownedSet.has(id) ? 'new' : ''}">${ownedSet.has(id) ? '✓ ' : ''}${esc(ITEMS[id]?.name || id)}</span>`)
          .join('');
        return `
          <div class="items-card ${activeHeroes.length ? 'rarity-epic' : 'rarity-rare'}">
            <div class="ic-title">
              <strong>🛡 ${esc(set.name)}</strong>
              ${
                activeHeroes.length
                  ? `<span class="badge badge-open">Active on ${esc(activeHeroes.map((h) => HERO_DEFS[h].name.split(' ')[0]).join(', '))}</span>`
                  : '<span class="badge">2-Piece Bonus</span>'
              }
            </div>
            <p class="ic-desc"><b>Set Bonus:</b> ${esc(set.summary)}</p>
            <div class="muted" style="font-size:11.5px;margin-bottom:4px;"><b>Eligible Weapons:</b></div>
            <div class="chip-row">${wChips}</div>
            <div class="muted" style="font-size:11.5px;margin:6px 0 4px;"><b>Eligible Armors:</b></div>
            <div class="chip-row">${aChips}</div>
          </div>`;
      })
      .join('');
    return `<div class="items-card-grid">${setCards}</div>`;
  }

  // =========================================================================
  // TAB 3: RUNES, RELICS & KEY ITEMS
  // =========================================================================
  buildRunesAndRelicsTabHTML(camp) {
    // 1. Key Items, Passports & Mastery Artifacts
    const allKeySpecs = Object.values(WORLD_SHOPS).flatMap((s) => (s.specialKeyItem ? [s.specialKeyItem] : []));
    const keyCards = allKeySpecs.map((spec) => {
      const owned = camp.world.keyItems.includes(spec.id);
      return `
        <div class="items-card ${owned ? 'rarity-epic' : 'locked-card'}">
          <div class="ic-top">
            <div class="ic-icon">${owned ? renderConsumableIcon({ id: spec.id, icon: '🗺' }) : '🔒'}</div>
            <div class="ic-title-wrap">
              <div class="ic-title">
                <strong>${owned ? esc(spec.name) : 'Uncharted Navigation Scroll'}</strong>
                <span class="badge ${owned ? 'badge-clear' : ''}">${owned ? '✓ Key Item' : 'Undiscovered'}</span>
              </div>
            </div>
          </div>
          <p class="ic-desc">${
            owned ? esc(spec.desc) : 'Whispered of in Port Solis’s back-alley tavern once you learn the smuggler’s password.'
          }</p>
        </div>`;
    });

    const cardModCard = `
      <div class="items-card ${camp.world.cardModUnlocked ? 'rarity-epic' : 'locked-card'}">
        <div class="ic-top">
          <div class="ic-icon">${camp.world.cardModUnlocked ? '🃏' : '🔒'}</div>
          <div class="ic-title-wrap">
            <div class="ic-title">
              <strong>FF8 Card-Mod Crucible</strong>
              <span class="badge ${camp.world.cardModUnlocked ? 'badge-clear' : ''}">${camp.world.cardModUnlocked ? '✓ Active' : 'Locked'}</span>
            </div>
          </div>
        </div>
        <p class="ic-desc">${
          camp.world.cardModUnlocked
            ? 'Refines duplicate Aerie Triad cards into Gold or permanent Hero Stat Elixirs inside the Triad tab.'
            : 'Unlocks upon reaching Silver Tactician (110 Rep) or discovering the Watchtower Obelisk secret.'
        }</p>
      </div>`;

    const mastery = camp.getTriadMasteryBonuses();
    const nextTier = DECK_MASTERY_TIERS.find((t) => mastery.uniqueCount < t.needed);
    const masteryCard = `
      <div class="items-card ${mastery.unlockedTiers.length ? 'rarity-rare' : ''}">
        <div class="ic-top">
          <div class="ic-icon">✦</div>
          <div class="ic-title-wrap">
            <div class="ic-title">
              <strong>Triad Album Mastery Charms</strong>
              <span class="badge badge-open">${mastery.unlockedTiers.length} / ${DECK_MASTERY_TIERS.length} Tiers</span>
            </div>
          </div>
        </div>
        <p class="ic-desc">${
          mastery.unlockedTiers.length
            ? `Active company-wide bonus from ${mastery.uniqueCount} unique cards.${
                nextTier ? ` Next charm at ${nextTier.needed} cards (${esc(nextTier.summary)}).` : ' Maximum Album Mastery achieved!'
              }`
            : `Collect ${DECK_MASTERY_TIERS[0].needed} unique Triad cards to awaken your first permanent party-wide mastery charm!`
        }</p>
        ${mastery.unlockedTiers.length ? `<div class="chip-row">${formatStatChips(mastery.totals)}</div>` : ''}
      </div>`;

    // 2. Progressive Aether Runes
    const runeCards = RUNE_ORDER.map((rid) => {
      const r = AETHER_RUNES[rid];
      const unlocked = camp.isRuneUnlocked(rid);
      if (!unlocked) {
        return `
          <div class="items-card locked-card">
            <div class="ic-top">
              <div class="ic-icon locked-icon">🔒</div>
              <div class="ic-title-wrap">
                <div class="ic-title">
                  <strong>${esc(r.name)}</strong>
                  <span class="badge">Tier ${r.tier || 1}</span>
                </div>
                <div class="muted">Aether Rune Formula Locked</div>
              </div>
            </div>
            <p class="ic-desc">🔒 <b>How to Unlock:</b> ${esc(r.unlockHint)}</p>
          </div>`;
      }
      const owned = camp.world.ownedRunes?.[rid] || 0;
      const free = camp.getFreeRuneCount(rid);
      const canCraft = camp.gold >= r.cost.gold && camp.world.shards >= r.cost.shards;
      const holders = camp.unlockedHeroes
        .flatMap((hid) => {
          const hr = camp.heroes[hid]?.runes || {};
          const tags = [];
          if (hr.weapon === rid) tags.push(`${HERO_DEFS[hid].name.split(' ')[0]} (⚔)`);
          if (hr.armor === rid) tags.push(`${HERO_DEFS[hid].name.split(' ')[0]} (🛡)`);
          return tags;
        })
        .join(', ');
      return `
        <div class="items-card rarity-${r.tier >= 3 ? 'epic' : 'rare'}">
          <div class="ic-top">
            <div class="ic-icon">${renderConsumableIcon(r)}</div>
            <div class="ic-title-wrap">
              <div class="ic-title">
                <strong>${esc(r.name)}</strong>
                <span class="badge ${owned > 0 ? 'badge-clear' : ''}">Owned ×${owned} (${free} free)</span>
              </div>
              ${holders ? `<div class="muted" style="font-size:11.5px;">Socketed: <b>${esc(holders)}</b></div>` : '<div class="muted" style="font-size:11.5px;">Socket in Party → Runes</div>'}
            </div>
          </div>
          <p class="ic-desc"><b>⚔ Weapon:</b> ${esc(r.weaponPerk)}<br/><b>🛡 Armor:</b> ${esc(r.armorPerk)}</p>
          <div class="ic-actions">
            <button type="button" class="btn-primary btn-sm" data-items-craft-rune="${rid}" ${canCraft ? '' : 'disabled'}>
              ⚒ Forge · ${r.cost.gold} G · 💎 ${r.cost.shards}
            </button>
          </div>
        </div>`;
    }).join('');

    // 3. 8 Legendary Hero Relic Weapons Tracker
    const relicItems = Object.values(ITEMS).filter((it) => it.isRelic);
    const relicCards = relicItems
      .map((item) => {
        const hero = HERO_DEFS[item.relicHero];
        const heroJoined = camp.unlockedHeroes.includes(item.relicHero);
        const isWorn = camp.heroes[item.relicHero]?.equip?.weapon === item.id;
        const inPack = camp.inventory.includes(item.id);
        const owned = isWorn || inPack;
        const quest = RELIC_QUEST_BY_ITEM[item.id];
        const art = SKILLS[item.relicSkill];
        return `
          <div class="items-card ${owned ? 'rarity-epic' : 'locked-card'}">
            <div class="ic-top">
              ${owned ? renderItemBadge(item, 'md') : '<div class="ic-icon locked-icon">★</div>'}
              <div class="ic-title-wrap">
                <div class="ic-title">
                  <strong>${owned || camp.completedChapters.includes(3) ? esc(item.name) : '??? Legendary Relic'}</strong>
                  <span class="badge ${owned ? 'badge-open' : ''}">${
                    isWorn ? `✓ Worn by ${esc(hero.name.split(' ')[0])}` : inPack ? '✓ In Pack' : 'Act II Relic'
                  }</span>
                </div>
                <div class="muted" style="font-size:11.5px;">
                  ${heroJoined ? `Signature Relic of ${esc(hero.name)}` : 'Awaiting undiscovered companion'}
                </div>
              </div>
            </div>
            ${owned ? `<div class="chip-row">${formatStatChips(item.stats)}</div>` : ''}
            <p class="ic-desc">
              ${
                owned
                  ? `<b>★ Relic Art — ${esc(art?.name || 'Sovereign Art')}:</b> ${esc(art?.desc || item.desc)}`
                  : camp.completedChapters.includes(3) && quest
                    ? `🔒 <b>Trial:</b> ${esc(quest.objectiveText)}`
                    : '🔒 Complete Act I (Chapter III) to unveil the Stormwall Relic Trials.'
              }
            </p>
          </div>`;
      })
      .join('');

    return `
      <div class="panel-heading">🗝 Key Items, Passports &amp; Mastery Relics</div>
      <div class="items-card-grid">${keyCards.join('')}${cardModCard}${masteryCard}</div>

      <div class="panel-heading" style="margin-top:16px;">◈ Progressive Aether Rune Forge (🪙 ${camp.gold} G · 💎 ${camp.world.shards} Shards)</div>
      <div class="items-card-grid">${runeCards}</div>

      <div class="panel-heading" style="margin-top:16px;">★ Eight Legendary Hero Relics</div>
      <div class="items-card-grid">${relicCards}</div>
    `;
  }

  // =========================================================================
  // TAB 4: ITEM COMPENDIUM (DISCOVERY LEDGER ACROSS ALL 93 ITEMS, TONICS & RUNES)
  // =========================================================================
  buildCompendiumTabHTML(camp, summary) {
    const discoveredSet = new Set(camp.world.discoveredItems || []);
    const filterPills = COMPENDIUM_FILTERS.map(
      ([key, label]) => `
        <button type="button" class="filter-pill ${this.compendiumFilter === key ? 'active' : ''}" data-comp-filter="${key}">
          ${label}
        </button>`
    ).join('');

    const catalog = [
      ...Object.values(ITEMS).map((item) => ({
        kind: item.slot,
        id: item.id,
        discovered: discoveredSet.has(item.id),
        name: item.name,
        rarity: item.rarity,
        categoryLabel: `${WEAPON_TYPES[item.itemType]?.label || ARMOR_TYPES[item.itemType]?.label || getItemTypeMeta(item).label}`,
        badgeHTML: renderItemBadge(item, 'sm'),
        statsHTML: formatStatChips(item.stats),
        desc: item.desc,
        hint: ITEM_HINTS[item.id] || 'Hidden across the floating archipelago',
      })),
      ...CONSUMABLE_ORDER.map((cid) => {
        const c = CONSUMABLES[cid];
        return {
          kind: 'supplies',
          id: cid,
          discovered: camp.isConsumableUnlocked(cid),
          name: c.name,
          rarity: c.rarity || 'common',
          categoryLabel: `Battle Pouch · Tier ${c.tier || 1}`,
          badgeHTML: `<div class="ic-icon sm">${renderConsumableIcon(c, 'item-icon-consumable sm')}</div>`,
          statsHTML: `<span class="stat-chip">Max ×${c.maxStack}</span><span class="stat-chip">🪙 ${c.price} G</span>`,
          desc: c.desc,
          hint: c.unlockHint,
        };
      }),
      ...RUNE_ORDER.map((rid) => {
        const r = AETHER_RUNES[rid];
        return {
          kind: 'supplies',
          id: rid,
          discovered: camp.isRuneUnlocked(rid),
          name: r.name,
          rarity: r.tier >= 3 ? 'epic' : 'rare',
          categoryLabel: `Aether Rune · Tier ${r.tier || 1}`,
          badgeHTML: `<div class="ic-icon sm">${renderConsumableIcon(r, 'item-icon-consumable sm')}</div>`,
          statsHTML: `<span class="stat-chip">🪙 ${r.cost.gold} G</span><span class="stat-chip">💎 ${r.cost.shards}</span>`,
          desc: `⚔ ${r.weaponPerk} · 🛡 ${r.armorPerk}`,
          hint: r.unlockHint,
        };
      }),
    ];

    const shown = catalog.filter((entry) => {
      if (this.compendiumFilter === 'discovered') return entry.discovered;
      if (this.compendiumFilter === 'undiscovered') return !entry.discovered;
      if (['weapon', 'armor', 'accessory', 'supplies'].includes(this.compendiumFilter)) {
        return entry.kind === this.compendiumFilter;
      }
      return true;
    });

    const cards = shown
      .map((entry) => {
        if (!entry.discovered) {
          return `
            <div class="comp-entry locked">
              <div class="ic-icon sm locked-icon">?</div>
              <div class="ce-body">
                <div class="ce-top">
                  <strong>??? · Uncharted ${esc(entry.categoryLabel)}</strong>
                  <span class="rarity-tag rarity-${entry.rarity}">${esc(entry.rarity.toUpperCase())}</span>
                </div>
                <div class="ce-hint">🔒 ${esc(entry.hint)}</div>
              </div>
            </div>`;
        }
        return `
          <div class="comp-entry rarity-${entry.rarity}">
            ${entry.badgeHTML}
            <div class="ce-body">
              <div class="ce-top">
                <strong>${esc(entry.name)}</strong>
                <span class="muted">${esc(entry.categoryLabel)}</span>
              </div>
              <div class="chip-row">${entry.statsHTML}</div>
              <div class="ce-desc">${esc(entry.desc)}</div>
            </div>
          </div>`;
      })
      .join('');

    return `
      <div class="comp-summary-row">
        <span>Equipment: <b>${summary.equipment.discovered}/${summary.equipment.total}</b></span>
        <span>Battle Pouch: <b>${summary.consumables.discovered}/${summary.consumables.total}</b></span>
        <span>Aether Runes: <b>${summary.runes.discovered}/${summary.runes.total}</b></span>
      </div>
      <div class="items-filter-bar">${filterPills}</div>
      <div class="comp-grid">${cards || '<div class="empty-note">No compendium entries in this view.</div>'}</div>
    `;
  }

  // =========================================================================
  // INTERACTIONS
  // =========================================================================
  handleChange(e) {
    const select = e.target.closest('select[data-equip-select]');
    if (select) sfx.select();
  }

  handleClick(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    const d = btn.dataset;
    const camp = this.game.campaign;

    if (d.itemsTab) {
      sfx.select();
      this.tab = d.itemsTab;
      this.ui.worldUI.render();
      return;
    }
    if (d.pouchHero) {
      sfx.select();
      this.targetHeroId = d.pouchHero;
      this.ui.worldUI.render();
      return;
    }
    if (d.itemsRest) {
      this.ui.worldUI.restAtCurrentCity();
      return;
    }
    if (d.usePouch) {
      const res = camp.useCampConsumable(d.usePouch, this.targetHeroId);
      if (!res.ok) {
        sfx.error();
        this.ui.showToast(res.reason);
        return;
      }
      sfx.heal();
      const gains = [res.hpGain > 0 && `+${res.hpGain} HP`, res.mpGain > 0 && `+${res.mpGain} MP`].filter(Boolean).join(' & ');
      this.ui.showToast(`✨ ${HERO_DEFS[res.heroId].name} used ${res.item.name} (${gains})!`);
      this.ui.worldUI.render();
      return;
    }
    if (d.restockPouch) {
      const res = camp.buyConsumable(d.restockPouch, { enforceUnlock: true });
      if (!res.ok) {
        sfx.error();
        this.ui.showToast(res.reason);
        return;
      }
      sfx.buy();
      this.ui.showToast(`🎒 Packed ${CONSUMABLES[d.restockPouch].name} (×${res.count} in Battle Pouch)!`);
      this.ui.worldUI.render();
      return;
    }
    if (d.satchelFilter) {
      sfx.select();
      this.satchelFilter = d.satchelFilter;
      this.ui.worldUI.render();
      return;
    }
    if (d.inspectHeroGear) {
      sfx.select();
      this.ui.selectedHeroId = d.inspectHeroGear;
      this.ui.worldUI.mode = 'party';
      this.ui.worldUI.render();
      return;
    }
    if (d.satchelUnequip) {
      const [hid, slot] = d.satchelUnequip.split(':');
      if (camp.unequipSlot(hid, slot)) {
        sfx.undo();
        this.ui.showToast(`Returned ${HERO_DEFS[hid].name.split(' ')[0]}’s ${slot} to the satchel.`);
        this.ui.worldUI.render();
      }
      return;
    }
    if (d.satchelEquip !== undefined) {
      const invIndex = Number(d.satchelEquip);
      const select = this.host?.querySelector(`select[data-equip-select="${invIndex}"]`);
      const heroId = select?.value || camp.getEligibleHeroes(camp.inventory[invIndex], true)[0];
      const item = ITEMS[camp.inventory[invIndex]];
      if (heroId && item && camp.equipItem(heroId, invIndex)) {
        sfx.equip();
        this.ui.showToast(`⚔ Equipped ${item.name} on ${HERO_DEFS[heroId].name}!`);
        this.ui.worldUI.render();
      } else {
        sfx.error();
      }
      return;
    }
    if (d.satchelSellCommon !== undefined) {
      const res = camp.sellAllSpareCommon();
      if (!res.ok) {
        sfx.error();
        this.ui.showToast(res.reason);
        return;
      }
      sfx.coin();
      this.ui.showToast(`🪙 Sold ${res.count} spare Common ${res.count === 1 ? 'item' : 'items'} for +${res.totalGold} G!`);
      this.ui.worldUI.render();
      return;
    }
    if (d.satchelSell !== undefined) {
      const idx = Number(d.satchelSell);
      const itemId = camp.inventory[idx];
      const item = ITEMS[itemId];
      if (!item) return;
      const level = camp.getItemUpgradeLevel(itemId);
      const sellGold = camp.getSellPrice(itemId);
      const finishSell = () => {
        const res = camp.sellInventoryItem(idx);
        if (!res.ok) {
          sfx.error();
          this.ui.showToast(res.reason);
          return;
        }
        sfx.coin();
        this.ui.showToast(`🪙 Sold ${res.item.name} for +${res.goldGain} G!`);
        this.ui.worldUI.render();
      };
      if (item.rarity !== 'common' || level > 0) {
        this.ui
          .confirm({
            title: `Sell ${item.name}${level > 0 ? ` +${level}` : ''}?`,
            text: `Sell this ${item.rarity} piece for +${sellGold} G?`,
            confirmLabel: `🪙 Sell (+${sellGold} G)`,
            cancelLabel: 'Keep It',
          })
          .then((ok) => ok && finishSell());
        return;
      }
      finishSell();
      return;
    }
    if (d.itemsCraftRune) {
      const res = camp.craftRune(d.itemsCraftRune, { enforceUnlock: true });
      if (!res.ok) {
        sfx.error();
        this.ui.showToast(res.reason);
        return;
      }
      sfx.anvil();
      this.ui.showToast(`◈ Forged ${AETHER_RUNES[d.itemsCraftRune].name}! Socket it in Party → Runes.`);
      this.ui.worldUI.render();
      return;
    }
    if (d.compFilter) {
      sfx.select();
      this.compendiumFilter = d.compFilter;
      this.ui.worldUI.render();
    }
  }
}
