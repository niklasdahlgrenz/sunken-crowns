// Haribon Roost: the highest cliff of Banaue above the sea of clouds, where the great eagles nest. See ../areas.js.

const cleared = (chapterId) => (campaign) => campaign.completedChapters.includes(chapterId);
const not = (check) => (campaign) => !check(campaign);

const THINGS = [
  {
    name: 'boulder', base: 90.5, edge: 4,
    shape: [
      [8.5, 85], [10.5, 81], [13.5, 79.2], [17.5, 80.5], [20.8, 83.2], [22.2, 87.2],
      [21.5, 90.5], [16, 91.2], [11, 90.2], [8.6, 88.2],
    ],
  },
  {
    name: 'swing', base: 61, swing: [48.8, 32], sway: 0.45, edge: 2, shadow: false,
    shape: [
      [46.5, 32], [51.2, 32], [51.8, 56], [52.2, 59.5], [48.5, 61.6], [46, 60.5], [46.3, 56],
    ],
  },
  {
    name: 'perch-cloth', base: 59, flutter: 0.55, edge: 2, shadow: false,
    shape: [
      [84.6, 45.4], [86.8, 46.2], [89.8, 47.4], [90.2, 49.4], [88.6, 51.4], [85.8, 50.6], [84.6, 48],
    ],
  },
  {
    name: 'bell', base: 58.2, swing: [16.4, 45.5], sway: 0.55, edge: 2, shadow: false,
    shape: [
      [16, 45.4], [16.8, 45.4], [17.2, 48.2], [16.4, 49.2], [15.6, 48.2],
    ],
  },
  {
    name: 'hut', base: 58.6, edge: 3,
    shape: [
      [6.4, 43.2], [9.5, 31], [19.2, 26.8], [21.6, 26.8], [23.6, 31], [27.4, 43.2],
      [26.4, 55.6], [19.6, 59], [14, 59], [8, 55.4],
    ],
  },
  {
    name: 'canopy-left', base: 65, sway: 0.45, edge: 3, shadow: false,
    shape: [
      [36.8, 30.8], [39.5, 25], [44.8, 24.5], [46.5, 29.5], [44, 34.8], [39.5, 35.6],
    ],
  },
  {
    name: 'canopy-mid', base: 65, sway: 0.4, edge: 3, shadow: false,
    shape: [
      [42.4, 19.5], [45.8, 12.2], [51.6, 10.6], [56.8, 15.2], [56.5, 22.8], [49.5, 24.4], [43.5, 23.2],
    ],
  },
  {
    name: 'canopy-right', base: 65, sway: 0.4, edge: 3, shadow: false,
    shape: [
      [61.8, 13.5], [66.8, 6.2], [74.5, 5.8], [79.8, 12.2], [84.8, 20.4], [85.2, 27.6],
      [79.2, 31.4], [73.5, 28], [67.2, 24], [62.2, 19.5],
    ],
  },
];

export const BANAUE_ROOST = {
  id: 'banaue_roost',
  cityId: 'banaue_aerie',
  name: 'Haribon Roost',
  subtitle: 'Where the Wind Learns to Fly',
  summary: 'The highest cliff of Banaue, with the old nesting tree of the haribons.',
  skyGradient: 'linear-gradient(180deg, #c997a8 0%, #f1c3a9 44%, #f4dfc2 100%)',
  plan: { x: 82, y: 24 },
  paths: [
    { to: 'banaue_terraces', here: { x: 1.5, y: 72 }, there: { x: 98.5, y: 45 } },
    { to: 'banaue_aerie', here: { x: 46, y: 98 }, there: { x: 96.5, y: 51 } },
  ],
  spots: [
    {
      id: 'spot_roost_hut',
      kind: 'examine',
      name: 'Keeper’s Hut',
      role: 'Fieldstone Shelter',
      icon: '🏡',
      x: 19,
      y: 58,
      examineLines: () => [
        'A warm fieldstone hut with a thick thatched roof and a small brass wind-bell under the eaves.',
        'Through the window sit coiled flight-lines, dried mountain pears, and a ledger of every haribon hatched here since Grandfather’s youth.',
      ],
    },
    {
      id: 'spot_roost_bench',
      kind: 'rest',
      name: 'Sun-Warmed Bench',
      role: 'Rest Above the Clouds',
      icon: '🪵',
      x: 24.5,
      y: 57,
      getAside: (campaign) => (cleared(10)(campaign)
        ? 'The whole cloud sea lies pink and quiet below. For once, nobody has to hurry down the stairs.'
        : 'The wind smells of cedar and high snow. Everyone catches their breath while the dawn light climbs the cliffs.'),
    },
    {
      id: 'spot_roost_swing',
      kind: 'examine',
      name: 'Net-Rope Swing',
      role: 'Over the Cloud Sea',
      icon: '🪢',
      x: 49,
      y: 59,
      examineLines: () => [
        'An old knotted net tied to the lowest bough by two long hemp ropes, swaying over nothing but rose clouds.',
        'Tala learned her balance here before she was tall enough to reach the seat without a crate.',
      ],
    },
    {
      id: 'spot_roost_nest',
      kind: 'examine',
      name: 'The Great Haribon Tree',
      role: 'Ancient Nesting Fork',
      icon: '🪶',
      x: 65,
      y: 67.5,
      examineLines: (campaign) => (cleared(10)(campaign)
        ? [
          'High in the twisted fork sits a nest as wide as a grain cart, lined with mountain moss and pale gold down.',
          'Haribon circles once above the crown and drops a single bright feather beside Tala’s boot.',
        ]
        : [
          'High in the twisted fork sits a nest as wide as a grain cart, woven from bleached cedar branches.',
          'Fresh white down clings to the rim. The cliff is silent, waiting for wings to come home.',
        ]),
    },
    {
      id: 'spot_roost_perches',
      kind: 'examine',
      name: 'Golden-Ring Perches',
      role: 'Cliff-Edge Roost',
      icon: '🦅',
      x: 84,
      y: 62,
      examineLines: () => [
        'Three weathered oak perches ringed with hammered brass stand right at the brink of the plateau.',
        'A pale cloth streamer snaps in the morning updraft, showing young falconers which way the thermals lift.',
      ],
    },
  ],
  secrets: [
    {
      id: 'secret_roost_hollow',
      name: 'Hollow Between the Roots',
      x: 74,
      y: 63.5,
      hint: 'A neat dry hollow hides between the gnarled back roots of the nesting tree…',
      discoveryTitle: 'The Keeper’s Weather Box!',
      discoveryText: 'Tucked deep between the cedar roots sits a waxed tin holding a brass wind-whistle, a polished Sky-Shard, and Gold left “for the next young falconer who remembers to mend the swing.”',
      rewards: { gold: 55, shards: 1, rep: 20 },
    },
  ],
  people: [],
  banter: [
    { id: 'bt_roost_tala', speakerId: 'tala', text: 'First light hits this rock ten minutes before the terraces wake up. My favorite quiet in Banaue.', when: not(cleared(10)) },
    { id: 'bt_roost_tala_dawn', speakerId: 'tala', text: 'Every peak in the archipelago is visible from here now. Look how far we flew, Haribon.', when: cleared(10) },
    { id: 'bt_roost_kaelen', speakerId: 'kaelen', text: 'A rope swing right over a thousand-foot drop? Banaue parents have nerves of iron.' },
    { id: 'bt_roost_astrid', speakerId: 'astrid', text: 'Unobstructed sightlines in every direction. One sentry up here is worth a whole battalion below.' },
    { id: 'bt_roost_lucian', speakerId: 'lucian', text: 'The thermals off this ledge could lift a full-armored dragoon. Do not tempt me.' },
    { id: 'bt_roost_elowen', speakerId: 'elowen', text: 'Listen to that little brass bell under the thatch. It rings a clear fifth with the wind.' },
    { id: 'bt_roost_corvus', speakerId: 'corvus', text: 'The air is thin enough to see yesterday’s stars. Remind me to bring a heavier cloak next time.' },
    { id: 'bt_roost_vaan', speakerId: 'vaan', text: 'Bet you ten Gold I can swing high enough to kick that cloud. Astrid, wait—put down the shield!' },
    { id: 'bt_roost_dorian', speakerId: 'dorian', text: 'Magnificent backdrop, dreadful for cards. One gust and my whole flush is halfway to Port Solis.' },
  ],
  layout: {
    image: './assets/areas/banaue_roost.jpg',
    spawn: { x: 46, y: 80, facing: 'up' },
    ground: [[
      [0, 62], [12, 60], [20, 58], [28, 56], [42, 55], [53, 56], [56, 65], [64, 67], [73, 66], [76, 61],
      [87, 60], [91, 65], [87, 73], [78, 76], [66, 76], [56, 79], [52, 84], [55, 99.5], [38, 99.5],
      [35, 86], [26, 82], [20, 78], [10, 78], [0, 81],
    ]],
    holes: [],
    covers: [
      { base: 90.5, shape: [[8.5, 85], [13.5, 79.2], [20.8, 83.2], [22.2, 87.2], [21.5, 90.5], [11, 90.2]] },
    ],
    shade: '56, 38, 58',
    sky: { birds: 1, eagle: true, y: [8, 32] },
    glows: [],
    lamps: [],
    fires: [],
    emitters: [{ kind: 'mote', area: [10, 35, 90, 82], colors: ['#ffe6cf', '#ffd2b8'] }],
  },
  hours: {
    painted: 'morning',
    sky: [0.62, 0.8, 0.96],
    nightSky: { moon: [24, 14, 4.4], stars: { area: [0, 0, 100, 34], amount: 65, shooting: [14, 30] } },
  },
  scene: {
    ground: [
      [-8, 35], [0, 35], [7, 32.5], [22, 36], [33, 34.5], [47, 39], [66, 38], [86, 37], [94, 34.5], [100, 36], [108, 36],
      [108, 108], [-8, 108],
    ],
    rim: [[-8, 108], [108, 108]],
    things: THINGS,
    sky: { line: 36, drift: [0.0022, 0], haze: 0 },
    mist: [
      { x: 10, y: 49, size: 28, base: 14, dense: 0.35 },
      { x: 46, y: 48, size: 32, base: 12, dense: 0.35 },
      { x: 84, y: 47, size: 30, base: 14, dense: 0.35 },
      { x: 94, y: 74, size: 24, base: 18, dense: 0.4 },
    ],
    windows: [],
    air: {
      wind: 1.05,
      motes: [{ kind: 'mote', area: [8, 36, 92, 84], amount: 18, colors: [[1, 0.9, 0.82], [1, 0.82, 0.74]] }],
      stars: { area: [0, 0, 100, 26], amount: 14 },
      birds: { eagle: true, x: 52, y: [10, 26], size: 0.82 },
    },
    evening: {
      sun: [0.95, 0.76, 0.68], shade: [0.68, 0.62, 0.78], shadow: [0.22, 0.16, 0.28, 0.32], cast: [0.55, 0.45],
      from: [92, 28], warm: [1.04, 0.98, 0.94], cool: [0.94, 0.96, 1.05], rich: 1.06, haze: [0.96, 0.84, 0.82],
      mist: [[1, 0.9, 0.86], [0.84, 0.76, 0.86]], bloom: 0.55, vignette: 0.24, grain: 0.45, blur: 0.45,
    },
    people: [[58, 1.38], [92, 1.85]],
    title: { top: 14, x: 26 },
    life: {
      workers: [
        {
          id: 'roost_tonio', name: 'Tonio', spriteKey: 'benno', x: 78, y: 65, facing: 'right', job: 'rest',
          lines: [
            'The morning thermal lifts right off this edge. Best hour to watch the clouds.',
            'Old Haribon never misses a feather when he comes home.',
          ],
          hours: {
            evening: { x: 28, y: 60, facing: 'right', lines: ['The brass bell sings softer once the sun drops.'] },
            night: { x: 28, y: 60, facing: 'right', lines: ['Clear stars over the nest tonight. Good wind tomorrow.'] },
          },
        },
      ],
    },
  },
};
