// What a Triad card does when it is laid on the chart before a battle of The Endless Sky. Every card of the game has a line.
//
// kind      fields      what happens
// figure    archetype   that fighter joins the company for one battle
// weather   weather     the weather is this one
// aura      heroId      the captain aura of that hero counts as well, even if he stayed at home
// lend      skill       the captain may use this skill once, at no MP
// opening   …           something is true when the battle begins: ct, foeCt, aegis, heal, mp, mark, foeMov, jmp, crit, valor,
//                       foeHurt, rise, risesAll, late, equalHp, buttonsAfter

export const LAID_CARDS = {
  village_sparrow: { kind: 'opening', ct: 20, line: '“It woke everybody up before the foe.” Heroes start 20 CT ahead.' },
  militia_spear: { kind: 'opening', foeCt: -20, line: '“He asked every single foe for the password.” Foes start 20 CT late.' },
  terrace_hound: { kind: 'opening', mark: 'strongest', line: '“It never forgets a smell.” The strongest foe starts marked.' },
  wood_buckler: { kind: 'opening', aegis: 'all', line: '“Dented, but it was somebody’s favorite.” All heroes start with Aegis.' },
  lantern_moth: { kind: 'opening', heal: 0.2, line: '“It sat on each of them for a moment.” Everyone gets back 20% health.' },
  crimson_lancer: { kind: 'figure', archetype: 'crimson_lancer', line: '“He had always wanted to be on the other side.”' },
  imperial_archer: { kind: 'figure', archetype: 'imperial_archer', line: '“She shoots better when nobody gives orders.”' },
  cloud_koi: { kind: 'weather', weather: 'rain', line: '“It rains.” The weather is Rain.' },
  sky_poacher: { kind: 'figure', archetype: 'sky_poacher', line: '“He owed them a favor. He said so twice.”' },

  synod_mage: { kind: 'figure', archetype: 'synod_acolyte', line: '“He brought his own candle and a book.”' },
  haribon: { kind: 'lend', skill: 'sky_dive_foe', line: '“It dives once, and nobody argues.” The captain may dive once.' },
  watchtower_anchor: { kind: 'opening', foeMov: -1, line: '“Try running with that on your foot.” Foes move one tile less.' },
  banaue_arch: { kind: 'opening', jmp: 2, line: '“Steps everywhere, if you know them.” Heroes climb two steps higher.' },
  solis_skiff: { kind: 'weather', weather: 'gale', line: '“Wind!” The weather is Gale.' },
  ember_brazier: { kind: 'weather', weather: 'ashfall', line: '“It smoked for three days.” The weather is Ashfall.' },
  dusk_owl: { kind: 'weather', weather: 'eclipse', line: '“It closed one eye, and it was night.” The weather is Eclipse.' },
  harbor_lighthouse: { kind: 'weather', weather: 'clear', crit: 10, line: '“Now you can see their buttons.” Clear weather, +10 crit.' },
  dock_reaver: { kind: 'figure', archetype: 'dock_reaver', line: '“He came for the soup and stayed for the fight.”' },
  tempest_harpy_card: { kind: 'figure', archetype: 'tempest_harpy', line: '“She was only shouting because of the wind.”' },
  imperial_sapper_card: { kind: 'figure', archetype: 'imperial_sapper', line: '“Do not ask what is in the bag.”' },

  tala_card: { kind: 'aura', heroId: 'tala', line: '“Somebody whistled, far up.” Tala’s captain aura counts too.' },
  kaelen_card: { kind: 'aura', heroId: 'kaelen', line: '“You could smell the powder.” Kaelen’s captain aura counts too.' },
  astrid_card: { kind: 'aura', heroId: 'astrid', line: '“They all stood a little straighter.” Astrid’s captain aura counts too.' },
  captain_varo: { kind: 'lend', skill: 'lions_guard', line: '“He taught them one thing, and it was standing.” The captain may use Lion’s Guard once.' },
  golden_rose_crest: { kind: 'opening', rise: 0.4, line: '“Roses come back.” The first hero who falls gets up with 40% health.' },
  smuggler_compass: { kind: 'opening', buttonsAfter: 25, line: '“It points at money.” Win, and find 25 more buttons.' },
  lion_templar: { kind: 'figure', archetype: 'lion_templar', line: '“She asked whether it was a just cause. They said, mostly.”' },
  mist_arcanist_card: { kind: 'figure', archetype: 'mist_arcanist', line: '“Nobody saw him arrive. He was a little hurt by that.”' },
  captain_reyna: { kind: 'lend', skill: 'broadside', line: '“One cannon. One. And she wants it back.” The captain may fire Broadside once.' },
  sky_alchemist_card: { kind: 'figure', archetype: 'sky_alchemist', line: '“Half of it was perfume.”' },
  chrono_monk_card: { kind: 'figure', archetype: 'chrono_monk', line: '“He had already been there for an hour.”' },
  anchor_golem_card: { kind: 'figure', archetype: 'anchor_golem', line: '“It had been a doorstop until then.”' },
  storm_forge_captain_card: { kind: 'figure', archetype: 'storm_forge_captain', line: '“He mended the ship first. Then he hit people.”' },

  lucian_card: { kind: 'aura', heroId: 'lucian', line: '“Look up. No, higher.” Lucian’s captain aura counts too.' },
  elowen_card: { kind: 'aura', heroId: 'elowen', line: '“It smelled of warm milk and lamp oil.” Elowen’s captain aura counts too.' },
  warden_malrik: { kind: 'lend', skill: 'quake_slam', line: '“He knocked. Once.” The captain may use Quake Slam once.' },
  corvus_card: { kind: 'aura', heroId: 'corvus', line: '“A raven sat on the mast and took notes.” Corvus’s captain aura counts too.' },
  dorian_ace: { kind: 'aura', heroId: 'dorian', line: '“He bet on them.” Dorian’s captain aura counts too.' },
  corsair_flagship: { kind: 'opening', foeHurt: 0.15, line: '“It only wanted to say hello.” Every foe starts with 15% less health.' },
  warlord_hadrik: { kind: 'lend', skill: 'stormbreak', line: '“Borrowed thunder.” The captain may use Stormbreak once.' },
  sir_aldric_card: { kind: 'lend', skill: 'oathkeepers_verdict', line: '“He disapproved, but he came.” The captain may use Oathkeeper’s Verdict once.' },
  haribon_matriarch: { kind: 'lend', skill: 'gale_shriek', line: '“Every window in the sky rattled.” The captain may use Gale Shriek once.' },
  aether_valkyrie_card: { kind: 'figure', archetype: 'aether_valkyrie', line: '“She was between two legends and had time.”' },
  stormwall_turbine_card: { kind: 'weather', weather: 'gale', valor: 30, line: '“They forgot to switch it off.” Gale, and 30 Valor to begin with.' },
  sky_vault_gate_card: { kind: 'opening', late: 3, line: '“One of them stood outside and knocked.” The strongest foe comes three rounds late.' },

  morning_star_relic: { kind: 'opening', mp: 'full', crit: 15, line: '“It was suddenly morning.” Full MP and +15 crit.' },
  prince_alaric_card: { kind: 'lend', skill: 'radiant_sunder', line: '“He bowed first. Always.” The captain may use Radiant Sunder once.' },
  sky_queen_card: { kind: 'opening', risesAll: 0.5, line: '“She forbade them to fall.” Every hero who falls gets up once, with 50% health.' },
  first_falconer_card: { kind: 'opening', ct: 95, line: '“They began before the beginning.” All heroes act first.' },
  drowned_queen_card: { kind: 'lend', skill: 'maelstrom', line: '“The sea came along to see the sky.” The captain may use Maelstrom once.' },
  sunken_crown_relic: { kind: 'opening', equalHp: true, line: '“Under the crown they are all equal.” All foes start with the health of the weakest. Bosses do not care.' },
  vaan_card: { kind: 'aura', heroId: 'vaan', line: '“Somebody was missing a purse.” Vaan’s captain aura counts too.' },
  archon_valerius_card: { kind: 'lend', skill: 'valerius_judgment', line: '“He still thinks it was his idea.” The captain may use Valerius’s Judgment once.' },
  inquisitor_vespera_card: { kind: 'lend', skill: 'eclipse_seal', line: '“One question. She has one question.” The captain may use Eclipse Seal once.' },
  sovereign_core_card: { kind: 'lend', skill: 'crown_decree', line: '“It speaks, and then it is so.” The captain may use Crown Decree once.' },
};

/** Whether a card changes the weather and does nothing else, so that it is worth nothing where the weather cannot change. */
export function isOnlyWeather(cardId) {
  const { kind, crit = 0, valor = 0 } = LAID_CARDS[cardId];
  return kind === 'weather' && crit + valor === 0;
}
