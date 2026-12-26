// Where the battles of The Endless Sky are fought. The maps are those of the campaign (battleMaps.js and Chapter I); a tale
// only sets them up anew.

/** The three regions in the order of the tale. `boss` is an id of `BOSSES`, `music` a track of src/music.js. */
export const REGIONS = [
  {
    id: 'shallow_sky', name: 'The Shallow Sky', painting: './assets/cg_banaue_dawn.jpg', music: 'city:banaue_aerie',
    battlefields: ['bridge_ruins', 'terrace_fields', 'sky_dock', 'watchtower_gorge'], bossField: 'corsair_docks', boss: 'reyna',
  },
  {
    id: 'red_weather', name: 'The Red Weather', painting: './assets/cg_ch5_stormwall.jpg', music: 'city:stormwall_bastion',
    battlefields: ['red_gorge', 'ashen_ridge', 'mist_causeway', 'orrery_court'], bossField: 'stormwall_ramparts', boss: 'hadrik',
  },
  {
    id: 'painted_edge', name: 'The Painted Edge', painting: './assets/cg_ch6_sky_vault.jpg', music: 'omen_crown',
    battlefields: ['drowned_throne', 'crown_citadel', 'sky_vault', 'mist_sanctum'], bossField: 'sovereign_summit', boss: 'falconer',
  },
];

/** Where the company may stand, where foes stand, and the far tile for the goal “reach”. */
export const FIELD_TILES = {
  bridge_ruins: { heroes: [[3, 5], [4, 6], [3, 6], [2, 6]], foes: [[5, 2], [7, 2], [6, 1], [5, 0], [7, 4], [2, 2]] },
  terrace_fields: { heroes: [[3, 7], [5, 8], [2, 7], [6, 8]], foes: [[3, 4], [7, 4], [5, 2], [2, 2], [7, 0]] },
  sky_dock: { heroes: [[4, 7], [6, 7], [3, 8], [5, 8]], foes: [[3, 3], [8, 2], [5, 1], [4, 0], [9, 1], [2, 3]] },
  watchtower_gorge: { heroes: [[2, 4], [2, 6], [3, 3], [1, 5]], foes: [[7, 2], [8, 6], [11, 0], [9, 3], [10, 1], [10, 2]] },
  corsair_docks: { heroes: [[2, 4], [2, 6], [1, 2], [1, 5]], foes: [[9, 1], [9, 6], [11, 2], [11, 5], [12, 0]] },
  red_gorge: { heroes: [[3, 7], [5, 7], [5, 8], [3, 8]], foes: [[4, 3], [8, 3], [7, 4], [3, 1], [2, 3], [8, 1]] },
  ashen_ridge: { heroes: [[4, 10], [5, 10], [5, 9], [3, 10]], foes: [[2, 6], [6, 5], [1, 3], [6, 2], [3, 1], [5, 1]] },
  mist_causeway: { heroes: [[3, 8], [4, 8], [3, 9], [5, 8]], foes: [[4, 5], [1, 5], [6, 5], [3, 3], [6, 4], [2, 1]] },
  orrery_court: { heroes: [[4, 7], [6, 7], [4, 8], [6, 8]], foes: [[3, 3], [7, 3], [5, 1], [1, 3], [9, 3], [4, 1]] },
  stormwall_ramparts: { heroes: [[6, 7], [7, 7], [5, 7], [8, 7]], foes: [[6, 1], [5, 3], [8, 3], [2, 1], [11, 1], [8, 1]] },
  drowned_throne: { heroes: [[5, 8], [6, 8], [4, 9], [3, 9]], foes: [[5, 1], [5, 4], [6, 4], [1, 3], [10, 3], [3, 2]] },
  crown_citadel: { heroes: [[5, 9], [5, 8], [6, 9], [4, 9]], foes: [[4, 3], [6, 3], [0, 4], [10, 4], [6, 1], [5, 1]] },
  sky_vault: { heroes: [[4, 10], [5, 10], [3, 10], [4, 9]], foes: [[4, 1], [4, 5], [5, 5], [1, 4], [8, 4], [5, 2]] },
  mist_sanctum: { heroes: [[5, 8], [6, 8], [4, 8], [5, 9]], foes: [[4, 4], [6, 4], [1, 5], [9, 5], [4, 1], [5, 1]] },
  sovereign_summit: { heroes: [[6, 9], [6, 8], [5, 9], [7, 10]], foes: [[6, 2], [5, 5], [7, 5], [1, 5], [11, 5], [5, 2]] },
};
