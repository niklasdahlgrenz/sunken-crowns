// Who stands on the other side in The Endless Sky, region by region.

// The first foe is the one an elite or the goal “captain” is about.
export const ROSTERS = [
  [
    ['crimson_lancer', 'sky_poacher', 'imperial_archer', 'imperial_mage'],
    ['dock_reaver', 'crimson_lancer', 'imperial_archer', 'synod_acolyte'],
    ['crimson_lancer', 'crimson_lancer', 'sky_poacher', 'sky_poacher', 'imperial_mage'],
    ['sky_poacher', 'sky_poacher', 'sky_poacher', 'dock_reaver'],
    ['imperial_mage', 'crimson_lancer', 'crimson_lancer', 'synod_acolyte'],
    ['tempest_harpy', 'sky_poacher', 'imperial_archer', 'imperial_archer'],
  ],
  [
    ['storm_halberdier', 'dock_reaver', 'imperial_sapper', 'sky_alchemist'],
    ['anchor_golem', 'tempest_harpy', 'imperial_archer', 'synod_acolyte'],
    ['storm_halberdier', 'storm_halberdier', 'tempest_harpy', 'imperial_sapper', 'sky_alchemist'],
    ['tempest_harpy', 'tempest_harpy', 'tempest_harpy', 'storm_halberdier'],
    ['anchor_golem', 'anchor_golem', 'sky_alchemist', 'imperial_sapper'],
    ['lion_templar', 'imperial_archer', 'imperial_archer', 'synod_acolyte'],
  ],
  [
    ['chrono_monk', 'lion_templar', 'aether_valkyrie', 'tide_sorceress'],
    ['drowned_guard', 'drowned_guard', 'tide_sorceress', 'mist_arcanist'],
    ['aether_valkyrie', 'storm_forge_captain', 'chrono_monk', 'sky_alchemist', 'lion_templar'],
    ['mist_arcanist', 'mist_arcanist', 'drowned_guard', 'chrono_monk'],
    ['storm_forge_captain', 'anchor_golem', 'anchor_golem', 'tide_sorceress'],
    ['aether_valkyrie', 'aether_valkyrie', 'lion_templar', 'synod_acolyte'],
  ],
];

/** How strong the foes of a region are: in its opening battle, in columns 1 and 2, in column 3 and as elites, and its boss. */
export const FOE_LEVELS = [
  { opening: 5, second: 6, third: 8, boss: 8 },
  { opening: 9, second: 10, third: 11, boss: 12 },
  { opening: 11, second: 12, third: 13, boss: 13 },
];
