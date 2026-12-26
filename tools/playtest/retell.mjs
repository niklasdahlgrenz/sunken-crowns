// A battle in words, one line per deed, to check a finding by reading how it came about.

import { CONSUMABLES, VALOR_ORDERS } from '../../src/data/runes.js';

const nameOf = (unit) => (unit.heroId ? unit.name.split(' ')[0] : `${unit.archetype}#${unit.id.split('_')[1]}`);
const lifeOf = (unit) => `${unit.hp}/${unit.stats.maxHp}`;

function retellEvent({ type, unit, amount, hp, crit, killed, source, status, phase, mp, buff, cleansed, tag, text, to, ally, actor }) {
  switch (type) {
    case 'damage':
    case 'assist':
    case 'reaction': {
      const by = ally || actor ? ` by ${nameOf(ally || actor)}` : source === 'skill' ? '' : ` (${source})`;
      return `${nameOf(unit)} -${amount}${crit ? '!' : ''}${by}${killed ? ' KO' : ` → ${hp}`}`;
    }
    case 'heal':
      return `${nameOf(unit)} +${amount} HP${mp ? ` +${mp} MP` : ''}${buff ? ` ${buff}` : ''}${cleansed ? ' cleansed' : ''} (${source})`;
    case 'status':
    case 'buff':
      return `${nameOf(unit)} ${status}`;
    case 'phase':
      return `** ${nameOf(unit)} enters ${phase.name || 'a new phase'}`;
    case 'summon':
      return `** ${nameOf(unit)} arrives`;
    case 'revive':
      return `${nameOf(unit)} is back with ${hp} HP`;
    case 'knockback':
      return `${nameOf(unit)} pushed to ${to.gx},${to.gz}`;
    case 'passive':
      return `${nameOf(unit)}: ${tag} ${text}`;
    case 'keg':
      return 'a keg blows up';
    default:
      return null; // bonds, MP and stolen gold would only fill the page
  }
}

/** One line for a deed of the battle, or null when there is nothing to tell. */
export function retellDeed({ round, unit, kind, events, path, skill, gx, gz, itemId, orderId, loot, mpGain }) {
  const what = events.map(retellEvent).filter(Boolean).join('; ');
  const who = `R${round} ${nameOf(unit).padEnd(20)} ${lifeOf(unit).padStart(8)} HP ${String(unit.mp).padStart(3)} MP`;
  switch (kind) {
    case 'start':
      return what ? `${who}  turn starts: ${what}` : null;
    case 'walk':
      return `${who}  walks ${path[0].gx},${path[0].gz} → ${path.at(-1).gx},${path.at(-1).gz}${loot ? ` and opens a chest: ${loot}` : ''}${what ? `: ${what}` : ''}`;
    case 'skill':
      return `${who}  ${skill.name} at ${gx},${gz}: ${what || 'nothing'}`;
    case 'item':
      return `${who}  uses ${CONSUMABLES[itemId].name}: ${what}`;
    case 'order':
      return `${who}  VALOR ${VALOR_ORDERS[orderId].name}: ${what}`;
    default:
      return `${who}  waits${mpGain ? `, +${mpGain} MP` : ''}`;
  }
}

/** The sheet at the start: everybody with level, place and numbers. */
export function retellCast(units) {
  return units.map(
    (u) =>
      `${nameOf(u).padEnd(22)} Lv.${String(u.level).padStart(2)} at ${u.gx},${u.gz}  HP ${u.stats.maxHp} MP ${u.stats.maxMp} ` +
      `ATK ${u.stats.atk} MAG ${u.stats.mag} DEF ${u.stats.def} RES ${u.stats.res} SPD ${u.stats.spd} CRIT ${u.stats.crit}  ${[u.basicSkill, ...u.skills].join(' ')}`
  );
}
