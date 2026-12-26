// Lantern Fen: the quiet dusk marsh below Mist-Hollow Shrine, where lanterns of the lost float and return. See ../areas.js.

const cleared = (chapterId) => (campaign) => campaign.completedChapters.includes(chapterId);
const not = (check) => (campaign) => !check(campaign);

const FEN_BACK = [[0, 48], [52, 48], [46, 68], [0, 74]];
const FEN_FRONT_LEFT = [[0, 86], [29, 82], [39, 100], [0, 100]];
const FEN_FRONT_RIGHT = [[46, 76], [76, 80], [99, 90], [99, 100], [61, 100]];

const THINGS = [
  {
    name: 'ferry', base: 95, rock: { angle: 0.012, at: [14, 92] }, edge: 2, shadow: false,
    shape: [
      [4.8, 91.2], [11.5, 87.2], [18.5, 83], [22.2, 83.2], [22.8, 86.2], [19.8, 92.6],
      [13.2, 97.4], [6.5, 97.8],
    ],
  },
  {
    name: 'reeds-front', base: 83, sway: 0.52, fine: true, shadow: false,
    shape: [
      [55.5, 73], [59.8, 69.5], [63, 73.5], [62, 83.2], [57, 83.6],
    ],
  },
  {
    name: 'stone-lantern', base: 82.5, edge: 2,
    shape: [
      [76.2, 74.8], [78.8, 71.4], [81.4, 74.8], [80.8, 82.6], [76.6, 82.6],
    ],
  },
  {
    name: 'lantern-rack', base: 71.5, edge: 2,
    shape: [
      [34.3, 60.2], [40.2, 59.5], [40.2, 71.2], [34.3, 71.6],
    ],
  },
  {
    name: 'hut', base: 70, edge: 3,
    shape: [
      [13.4, 49.5], [16.5, 36.2], [30.2, 36.2], [34.4, 50.2], [33.8, 65.5], [27, 70], [15, 70], [14.4, 59.5],
    ],
  },
  {
    name: 'willow-canopy', base: 63.5, sway: 0.42, edge: 3, shadow: false,
    shape: [
      [50, 34], [52.5, 17.5], [60, 7.2], [69.5, 5.6], [79.5, 11.5], [86.8, 25], [87.6, 40.5],
      [82.8, 52.8], [76.5, 48], [67, 46], [59, 51], [52.5, 49.5],
    ],
  },
];

export const MIST_FEN = {
  id: 'mist_fen',
  cityId: 'mist_hollow',
  name: 'Lantern Fen',
  subtitle: 'Every Light Has a Name',
  summary: 'Boardwalks through quiet water, where the lanterns of the lost are looked after.',
  music: 'lanterns_remember',
  skyGradient: 'linear-gradient(180deg, #8b82aa 0%, #c8a8bc 48%, #e8c7b6 100%)',
  plan: { x: 18, y: 52 },
  paths: [
    { to: 'mist_hollow', here: { x: 98, y: 84 }, there: { x: 1.5, y: 86 } },
    { to: 'mist_chapel', here: { x: 1.5, y: 79 }, there: { x: 1.5, y: 80 } },
    { to: 'mist_sanctum', here: { x: 48, y: 98 }, there: { x: 34, y: 97.5 } },
  ],
  spots: [
    {
      id: 'spot_fen_hut',
      kind: 'examine',
      name: 'Ferryman’s Hut',
      role: 'Workshop on Stilts',
      icon: '🏡',
      x: 25,
      y: 66,
      examineLines: () => [
        'Through the small round window in the plank door glow tidy shelves of dried reeds, rice paste, and mended paper lanterns.',
        'A kettle hums softly on the stove inside. Whoever tends the fen keeps the light burning even when out on the water.',
      ],
    },
    {
      id: 'spot_fen_rack',
      kind: 'examine',
      name: 'Lantern Drying Rack',
      role: 'Freshly Mended Lights',
      icon: '🏮',
      x: 37.5,
      y: 72,
      examineLines: () => [
        'Six warm paper lanterns hang in two neat rows beside the boardwalk, patched carefully with fine mulberry paper.',
        'Not one carries writing — pilgrims here remember the name in their own voice when they set the light afloat.',
      ],
    },
    {
      id: 'spot_fen_ferry',
      kind: 'examine',
      name: 'Moored Ferry Boat',
      role: 'Empty Flat Skiff',
      icon: '🚣',
      x: 16,
      y: 85,
      examineLines: () => [
        'A broad flat-bottomed skiff tied with a loose hemp bowline, a single warm lantern perched at its prow.',
        'Its benches are dry and clean, waiting patiently for the next crossing through the reeds.',
      ],
    },
    {
      id: 'spot_fen_willow',
      kind: 'examine',
      name: 'The Lantern Willow',
      role: 'Lights That Came Home',
      icon: '🌿',
      x: 63.5,
      y: 64.5,
      examineLines: (campaign) => (cleared(10)(campaign)
        ? [
          'Nearly thirty amber lanterns sway gently among the willow boughs — every one hung by someone whose lost traveler came home.',
          'High on the lowest branch hangs a fresh lantern tied with a ribbon of Banaue blue.',
        ]
        : [
          'Nearly thirty amber lanterns hang from the gnarled willow boughs, their warm reflections trembling across the violet fen.',
          'Pilgrims set a lantern on the water for everyone they miss, and hang it in the willow when they return.',
        ]),
    },
    {
      id: 'spot_fen_bench',
      kind: 'rest',
      name: 'Stone Bench under the Willow',
      role: 'Quiet Rest',
      icon: '🪵',
      x: 71.5,
      y: 68,
      getAside: () => 'Lilac twilight rests softly on the water. Nobody speaks for a long while, and everyone rises lighter.',
    },
  ],
  secrets: [
    {
      id: 'secret_fen_reeds',
      name: 'Dry Spot Behind the Reeds',
      x: 91,
      y: 68.5,
      hint: 'A dry moss shelf hides behind the tall reeds at the far back of the willow island…',
      discoveryTitle: 'The Pilgrim’s Keepsake!',
      discoveryText: 'Wrapped in oiled silk beneath a flat celadon stone lie two clear Sky-Shards, Gold for the shrine upkeep, and a pressed willow leaf still faint with beeswax.',
      rewards: { gold: 120, shards: 2, rep: 35 },
    },
  ],
  people: [],
  banter: [
    { id: 'bt_fen_tala', speakerId: 'tala', text: 'Not sad at all — just quiet enough to hear who you miss. Look how gently the lanterns drift.', when: not(cleared(10)) },
    { id: 'bt_fen_tala_dawn', speakerId: 'tala', text: 'One day I will hang a lantern in this willow for everyone who carried us here.', when: cleared(10) },
    { id: 'bt_fen_kaelen', speakerId: 'kaelen', text: 'Wide dry planks, warm lights, and nobody shouting orders. I could retire to a skiff like that.' },
    { id: 'bt_fen_astrid', speakerId: 'astrid', text: 'I hung a lantern here for my old captain three winters ago. Seeing it still lit steadies the heart.' },
    { id: 'bt_fen_lucian', speakerId: 'lucian', text: 'Even the wind walks softly in this marsh. Not a single flame flickers out.' },
    { id: 'bt_fen_elowen', speakerId: 'elowen', text: 'The ferryman mends every torn lantern before nightfall. That is a kinder craft than most.' },
    { id: 'bt_fen_corvus', speakerId: 'corvus', text: 'You can see the shrine’s round gate all the way across the reeds. A remarkable stillness.' },
    { id: 'bt_fen_vaan', speakerId: 'vaan', text: 'Whoa — walk slow on these boards, alright? I do not want to be the guy who splashes a lantern.' },
    { id: 'bt_fen_dorian', speakerId: 'dorian', text: 'Every light has a story, and none of them needs a narrator. Even I know when to stay quiet.' },
  ],
  layout: {
    image: './assets/areas/mist_fen.jpg',
    spawn: { x: 82, y: 74, facing: 'left' },
    ground: [[
      [0, 74.5], [23.5, 71.5], [23, 66.5], [28.5, 66.5], [31, 70.5], [47, 68],
      [46.5, 63], [55, 59.5], [62, 60.5], [62, 64], [72, 64], [74.5, 60.5], [84, 61.5], [91.5, 66.5], [94, 71.5],
      [99.5, 77.5], [99.5, 89], [90, 86], [82.5, 80.5], [75, 79.5], [65, 78.5], [56, 75.5], [51.5, 73.5],
      [44.5, 76], [60.5, 99.5], [39.5, 99.5], [29, 81.5], [0, 85.5],
    ]],
    holes: [
      [[34.5, 67.5], [40, 67.5], [40, 71.5], [34.5, 71.5]],
      [[67.5, 63.5], [75.5, 63.5], [75.5, 67.5], [67.5, 67.5]],
      [[76.2, 75.5], [81.2, 75.5], [81.2, 81.8], [76.2, 81.8]],
    ],
    covers: [
      { base: 82.5, shape: [[76.2, 74.8], [78.8, 71.4], [81.4, 74.8], [80.8, 82.6], [76.6, 82.6]] },
      { base: 71.5, shape: [[34.3, 60.2], [40.2, 59.5], [40.2, 71.2], [34.3, 71.6]] },
    ],
    shade: '58, 46, 78',
    sky: { birds: 0, eagle: false, y: [6, 30] },
    glows: [
      { x: 68, y: 36, r: 16, color: 'rgba(255, 188, 96, 0.24)' },
      { x: 25, y: 55, r: 9, color: 'rgba(255, 178, 96, 0.22)' },
    ],
    lamps: [
      [20.2, 85], [37.5, 65], [78.8, 77], [58.8, 46], [62.4, 42.5], [71.8, 29.5], [78.4, 43.5], [81.2, 48.5],
      [51.8, 64.5], [80, 63.5], [65.8, 91], [24.6, 91.5], [27.2, 95],
    ],
    fires: [],
    emitters: [{ kind: 'mote', area: [8, 45, 92, 94], colors: ['#ffe2a6', '#ffd296'] }],
  },
  hours: {
    painted: 'evening',
    names: { evening: 'Dusk' },
    sky: [0.58, 0.78, 0.94],
    nightSky: { moon: [38, 14, 4.6], stars: { area: [0, 0, 100, 34], amount: 60, shooting: [14, 30] } },
  },
  scene: {
    ground: [[-8, 46], [108, 46], [108, 108], [-8, 108]],
    rim: [[-8, 108], [108, 108]],
    things: THINGS,
    waters: [
      { shape: FEN_BACK, flow: [0.2, 0.03], speed: 0.32, glint: 0.65 },
      { shape: FEN_FRONT_LEFT, flow: [0.18, 0.04], speed: 0.34, glint: 0.7 },
      { shape: FEN_FRONT_RIGHT, flow: [0.18, 0.04], speed: 0.34, glint: 0.7 },
    ],
    sky: { line: 45, drift: [0.0016, 0], haze: 0 },
    mist: [
      { x: 14, y: 45, size: 24, base: 14, dense: 0.35 },
      { x: 46, y: 46, size: 28, base: 12, dense: 0.4 },
      { x: 88, y: 47, size: 22, base: 14, dense: 0.35 },
    ],
    windows: [
      { x: 17.5, y: 55.2, w: 3, h: 4.5, base: 69, kind: 'window', pool: 4 },
      { x: 29.6, y: 55.2, w: 2.8, h: 4.2, base: 69, kind: 'window', pool: 4 },
      { x: 20.2, y: 85.2, w: 1.4, h: 2.8, base: 95, kind: 'lantern', pool: 4 },
      { x: 37.5, y: 65.5, w: 4.5, h: 5.5, base: 71.5, kind: 'lantern', pool: 5 },
      { x: 78.8, y: 76.8, w: 2.2, h: 3.4, base: 82.5, kind: 'lantern', pool: 5 },
      { x: 58.8, y: 46.2, w: 1.8, h: 3.6, base: 63.5, kind: 'lantern' },
      { x: 62.4, y: 42.5, w: 1.8, h: 3.6, base: 63.5, kind: 'lantern' },
      { x: 71.8, y: 29.5, w: 1.8, h: 3.6, base: 63.5, kind: 'lantern' },
      { x: 78.4, y: 43.5, w: 1.8, h: 3.6, base: 63.5, kind: 'lantern' },
      { x: 81.2, y: 48.2, w: 1.6, h: 3.2, base: 63.5, kind: 'lantern' },
      { x: 65.8, y: 90.8, w: 1.8, h: 3.2, base: 92, kind: 'lantern', pool: 4 },
      { x: 24.6, y: 91.2, w: 1.6, h: 3, base: 92.5, kind: 'lantern', pool: 4 },
      { x: 27.2, y: 94.8, w: 1.8, h: 3.2, base: 96, kind: 'lantern', pool: 4 },
    ],
    air: {
      wind: 0.36,
      motes: [
        { kind: 'firefly', area: [10, 48, 92, 92], amount: 18, colors: [[1, 0.86, 0.52], [1, 0.78, 0.44]] },
        { kind: 'mote', area: [44, 18, 88, 72], amount: 16, colors: [[1, 0.9, 0.74]] },
      ],
      glitter: [
        { shape: FEN_BACK, amount: 16, color: [1, 0.84, 0.56] },
        { shape: FEN_FRONT_LEFT, amount: 16, color: [1, 0.84, 0.56] },
        { shape: FEN_FRONT_RIGHT, amount: 16, color: [1, 0.84, 0.56] },
      ],
      stars: { area: [0, 0, 100, 26], amount: 22 },
    },
    evening: {
      sun: [0.84, 0.72, 0.84], shade: [0.64, 0.58, 0.78], shadow: [0.16, 0.12, 0.26, 0.3], cast: [0.35, 0.45],
      from: [44, 34], warm: [1.04, 0.98, 0.94], cool: [0.94, 0.95, 1.06], rich: 1.06, haze: [0.84, 0.74, 0.86],
      mist: [[0.92, 0.84, 0.9], [0.7, 0.64, 0.8]], bloom: 0.68, vignette: 0.28, grain: 0.45, blur: 0.45,
    },
    people: [[62, 1.32], [94, 1.78]],
    title: { top: 14, x: 34 },
    life: {
      workers: [
        {
          id: 'fen_giles', name: 'Giles', spriteKey: 'bertram', x: 33, y: 75, facing: 'right', job: 'rest',
          lines: [
            'Every torn lantern gets fresh mulberry paper before dusk.',
            'Walk slowly on the boards. The water likes to keep its reflections whole.',
          ],
          hours: {
            evening: { x: 58, y: 69, facing: 'right', lines: ['Thirty lights in the willow now, and room for plenty more.'] },
            night: { x: 58, y: 69, facing: 'right', lines: ['The skiff is tied and dry. No one gets lost on this marsh.'] },
          },
        },
      ],
    },
  },
};
