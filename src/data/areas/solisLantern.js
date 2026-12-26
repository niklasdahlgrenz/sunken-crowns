// Lantern Quarter: Port Solis’s evening harbor lane beside the canal, glowing with paper lanterns at the blue hour. See ../areas.js.

const cleared = (chapterId) => (campaign) => campaign.completedChapters.includes(chapterId);
const not = (check) => (campaign) => !check(campaign);

const CANAL_BACK = [[59.5, 48], [69.5, 48], [75.5, 67.5], [60.2, 67.5]];
const CANAL_FRONT = [[61, 80.5], [81.5, 80.5], [86, 100], [63, 100]];

const THINGS = [
  {
    name: 'folding-screens', base: 96.5, edge: 3,
    shape: [
      [88, 79.2], [91.6, 80.4], [93.2, 75.8], [95.2, 80], [99.6, 81.2], [99.6, 94.8],
      [96.6, 96.8], [93.2, 95.8], [88, 91.5],
    ],
  },
  {
    name: 'bridge-rail', base: 81.5, edge: 3,
    shape: [
      [57.8, 71.2], [60.6, 71.2], [66, 70.6], [74.5, 70.6], [82.2, 71.8], [83.6, 78.6],
      [80.5, 79.4], [73.5, 77.8], [65, 78.4], [58, 80.6],
    ],
  },
  {
    name: 'great-lantern', base: 68, float: [0.16, 0.52], swing: [65, 7.2], sway: 0.22, edge: 3, shadow: false,
    glow: { color: [1, 0.64, 0.3], amount: 0.28 },
    shape: [
      [62.2, 9.8], [67.8, 9.8], [72.2, 16.2], [73.2, 24.4], [70.8, 32.8], [67.2, 36.8],
      [66, 44.8], [64.2, 44.8], [62.8, 36.8], [58.8, 32.5], [56.8, 24], [58, 16],
    ],
  },
  {
    name: 'lantern-string-left', base: 60, swing: [36, 4], sway: 0.18, edge: 2, shadow: false,
    glow: { color: [1, 0.72, 0.36], amount: 0.2 },
    shape: [
      [25.6, 12.6], [30.4, 12.6], [35.4, 11.2], [40, 8.8], [44, 6.2], [46.5, 7.2],
      [46.2, 11.8], [41.8, 14], [37.4, 16.8], [32.6, 18.2], [26.8, 18.4], [25.4, 15.6],
    ],
  },
  {
    name: 'lantern-string-right', base: 60, swing: [82, 4], sway: 0.18, edge: 2, shadow: false,
    glow: { color: [1, 0.72, 0.36], amount: 0.2 },
    shape: [
      [73.5, 7], [79.5, 9.4], [85, 11], [89.6, 11], [89.6, 15.6], [84, 16], [78.6, 14.4], [73.6, 12.2],
    ],
  },
  {
    name: 'hanging-sign', base: 65, swing: [30.1, 35.5], sway: 0.38, edge: 2, shadow: false,
    shape: [
      [28.3, 35.6], [31.6, 35.6], [31.6, 41.6], [28.3, 41.6],
    ],
  },
  {
    name: 'stage-curtain', base: 57, flutter: 0.24, edge: 2, shadow: false,
    shape: [
      [39.2, 44.5], [48.2, 44.5], [48.2, 55.4], [39.2, 55.4],
    ],
  },
];

export const SOLIS_LANTERN = {
  id: 'solis_lantern',
  cityId: 'port_solis',
  name: 'Lantern Quarter',
  subtitle: 'Forty Lamps and One Too Many',
  summary: 'Tea houses, a small stage and a canal full of lights, below the harbor.',
  skyGradient: 'linear-gradient(180deg, #1f4172 0%, #3d6d94 55%, #b9938e 100%)',
  plan: { x: 22, y: 78 },
  paths: [
    { to: 'port_solis', here: { x: 1.5, y: 88 }, there: { x: 24, y: 98 } },
    { to: 'solis_undercity', here: { x: 82.5, y: 61 }, there: { x: 98.5, y: 82 } },
  ],
  spots: [
    {
      id: 'spot_lantern_maker',
      kind: 'examine',
      name: 'Lantern Maker’s Workshop',
      role: 'Paper & Silk Lamps',
      icon: '🏮',
      x: 18,
      y: 69,
      examineLines: () => [
        'Warm amber globes crowd the open shopfront: bamboo ribs, oiled mulberry paper, and tiny painted sails that turn when the candle warms.',
        'The wooden sign above the door is purposely blank — everyone in Port Solis finds the shop by the glow.',
      ],
    },
    {
      id: 'spot_lantern_stage',
      kind: 'examine',
      name: 'Playhouse Stage',
      role: 'Open-Air Theater',
      icon: '🎭',
      x: 43,
      y: 59,
      examineLines: (campaign) => (cleared(10)(campaign)
        ? [
          'Playbills on the posts announce a new farce about three captains, one goat, and an eagle who refuses to pay harbor dues.',
          'The striped curtain breathes softly in the canal breeze, waiting for tonight’s players.',
        ]
        : [
          'A knee-high timber stage framed by a striped curtain. No script is ever performed here twice the same way.',
          'Chalk marks on the boards show where the villain always trips over a bucket in Act Two.',
        ]),
    },
    {
      id: 'spot_lantern_bridge',
      kind: 'examine',
      name: 'Canal Footbridge',
      role: 'Over the Reflected Lights',
      icon: '🌉',
      x: 70,
      y: 74,
      examineLines: () => [
        'Below the low timber arch, the great amber lantern breaks into a hundred warm ripples across the dark teal water.',
        'Out past the stone piers, harbor masts rock quietly against the last peach streak of sunset.',
      ],
    },
    {
      id: 'spot_lantern_arch',
      kind: 'examine',
      name: 'Canal-Side Stone Arch',
      role: 'Steps to the Old Undercity',
      icon: '🪨',
      x: 82,
      y: 61,
      examineLines: () => [
        'Moss-rimmed stone steps curve beneath the low arch beside the tea house, smelling of sea-salt and old cellar beams.',
        'An iron grate blocks the lower turn for now — Harbor Watch locks the undercity steps after sundown.',
      ],
    },
    {
      id: 'spot_lantern_bench',
      kind: 'rest',
      name: 'Tea House Bench',
      role: 'Rest by the Canal',
      icon: '🪵',
      x: 87.5,
      y: 67.5,
      getAside: () => 'Warm jasmine steam drifts through the red lattice windows while the lanterns sway overhead.',
    },
    {
      id: 'spot_lantern_teahouse',
      kind: 'examine',
      name: 'Red-Lattice Tea House',
      role: 'Tea & Evening Cards',
      icon: '🍵',
      x: 94,
      y: 69,
      examineLines: () => [
        'Soft laughter, porcelain cups, and the crisp slap of Triad cards float out from behind the round oak door.',
        'A paper lantern hangs beside the latch — lit amber when the kettle is fresh, which is always.',
      ],
    },
  ],
  secrets: [
    {
      id: 'secret_lantern_screens',
      name: 'Nook Behind the Paper Screens',
      x: 91,
      y: 91,
      hint: 'A warm lamp glows softly behind the folded paper screens at the end of the right bank…',
      discoveryTitle: 'The Playwright’s Stash!',
      discoveryText: 'Behind the screens sits an actor’s prop trunk containing a velvet coin pouch, a spare Sky-Shard, and a crumpled note: “Remember to pay the lantern maker BEFORE opening night.”',
      rewards: { gold: 85, shards: 1, rep: 25 },
    },
  ],
  people: [],
  banter: [
    { id: 'bt_lantern_tala', speakerId: 'tala', text: 'I could stand on this bridge all evening just watching the great lantern float in the water.', when: not(cleared(10)) },
    { id: 'bt_lantern_tala_dawn', speakerId: 'tala', text: 'They hung an extra row of lamps for the peace. Even Haribon approves of the red ones.', when: cleared(10) },
    { id: 'bt_lantern_kaelen', speakerId: 'kaelen', text: 'Tea house on the right, playhouse ahead, no harbor tax collector in sight. Best lane in Solis.' },
    { id: 'bt_lantern_astrid', speakerId: 'astrid', text: 'One narrow bridge and two open banks. Charming — though I still counted every exit first.' },
    { id: 'bt_lantern_lucian', speakerId: 'lucian', text: 'Watch your spear-tip near the paper lamps. I owe the lantern maker two globes from last autumn.' },
    { id: 'bt_lantern_elowen', speakerId: 'elowen', text: 'That blue hour light makes even the cobblestones look like warm parchment.' },
    { id: 'bt_lantern_corvus', speakerId: 'corvus', text: 'A playhouse that changes its ending every night. Honestly, more reliable than Imperial chronicles.' },
    { id: 'bt_lantern_vaan', speakerId: 'vaan', text: 'Look at the size of that main lantern! You could steer an airship by it from ten miles out.' },
    { id: 'bt_lantern_dorian', speakerId: 'dorian', text: 'I played my very first serious match inside that tea house. Lost my coat, won my grin.' },
  ],
  layout: {
    image: './assets/areas/solis_lantern.jpg',
    spawn: { x: 12, y: 84, facing: 'right' },
    ground: [[
      [0, 77], [14, 74], [25, 68], [31, 61], [36, 59], [50, 59], [56, 61], [59.5, 71.5],
      [79.5, 71.5], [73, 62], [75, 59.5], [83, 61], [93, 68], [99, 71.5], [99, 78.5],
      [87.5, 79], [87.5, 92], [92.5, 96], [89.5, 99.5], [82.5, 81], [80.5, 78.5],
      [59.5, 78.5], [61, 99.5], [0, 99.5],
    ]],
    holes: [],
    covers: [
      { base: 81.5, shape: [[58, 71.5], [82.5, 71.8], [83.4, 78.6], [58, 80.6]] },
      { base: 96.5, shape: [[88, 79.2], [99.6, 81.2], [99.6, 94.8], [93.2, 95.8], [88, 91.5]] },
    ],
    shade: '24, 34, 62',
    sky: { birds: 0, eagle: false, y: [4, 24] },
    glows: [
      { x: 65, y: 24, r: 16, color: 'rgba(255, 168, 90, 0.34)' },
      { x: 11, y: 58, r: 10, color: 'rgba(255, 178, 96, 0.24)' },
    ],
    lamps: [
      [65, 24], [27, 15.5], [31.5, 15.5], [36.4, 14], [41, 11.4], [45.2, 8.8],
      [75, 9.6], [79, 12], [83.6, 13.4], [88.4, 13.4], [8, 78], [29, 65], [53, 62], [75, 61], [93, 78],
    ],
    fires: [],
    emitters: [{ kind: 'mote', area: [10, 25, 92, 92], colors: ['#ffd89b', '#ffbe82'] }],
  },
  hours: {
    painted: 'evening',
    names: { evening: 'Blue Hour' },
    sky: [0.35, 0.62, 0.9],
    nightSky: { moon: [48, 10, 4.2], stars: { area: [18, 0, 82, 24], amount: 45 } },
  },
  scene: {
    ground: [
      [-8, 36], [30, 36], [54, 36], [62, 39], [76, 36], [108, 36], [108, 108], [-8, 108],
    ],
    rim: [[-8, 108], [108, 108]],
    things: THINGS,
    waters: [
      { shape: CANAL_BACK, flow: [0, 0.22], speed: 0.42, glint: 0.75 },
      { shape: CANAL_FRONT, flow: [0, 0.28], speed: 0.45, glint: 0.8 },
    ],
    sky: { line: 34, drift: [0.0014, 0], haze: 0 },
    windows: [
      { x: 65, y: 24, w: 14, h: 24, base: 68, kind: 'lantern', glow: 1.05, pool: 9 },
      { x: 10.5, y: 58, w: 6, h: 7, base: 72, kind: 'lantern', pool: 6 },
      { x: 19.8, y: 38, w: 5.5, h: 7, base: 70, kind: 'window' },
      { x: 88, y: 31, w: 7, h: 9, base: 68, kind: 'window' },
      { x: 88, y: 56, w: 5.5, h: 9, base: 68, kind: 'window', pool: 5 },
      { x: 53, y: 62, w: 1.4, h: 2.6, base: 63.5, kind: 'lantern', pool: 4 },
      { x: 75, y: 61, w: 1.4, h: 2.6, base: 62.5, kind: 'lantern', pool: 4 },
      { x: 8, y: 78, w: 1.5, h: 2.8, base: 79.5, kind: 'lantern', pool: 4 },
      { x: 29, y: 65, w: 1.4, h: 2.6, base: 66.5, kind: 'lantern', pool: 4 },
      { x: 93, y: 78, w: 1.4, h: 2.6, base: 79.5, kind: 'lantern', pool: 4 },
    ],
    air: {
      wind: 0.42,
      motes: [
        { kind: 'mote', area: [10, 35, 92, 92], amount: 22, colors: [[1, 0.86, 0.62], [1, 0.74, 0.52]] },
        { kind: 'firefly', area: [58, 52, 86, 94], amount: 10, colors: [[1, 0.82, 0.5]] },
      ],
      glitter: [
        { shape: CANAL_BACK, amount: 22, color: [1, 0.78, 0.48] },
        { shape: CANAL_FRONT, amount: 22, color: [1, 0.78, 0.48] },
      ],
      stars: { area: [20, 0, 80, 22], amount: 24 },
    },
    evening: {
      sun: [0.64, 0.56, 0.72], shade: [0.56, 0.62, 0.82], shadow: [0.1, 0.14, 0.28, 0.34], cast: [0.4, 0.5],
      from: [65, 24], warm: [1.05, 0.99, 0.92], cool: [0.92, 0.96, 1.06], rich: 1.08, haze: [0.48, 0.58, 0.78],
      mist: [[0.72, 0.76, 0.88], [0.44, 0.54, 0.72]], bloom: 0.72, vignette: 0.28, grain: 0.45, blur: 0.5,
    },
    people: [[60, 1.35], [94, 1.85]],
    title: { top: 13, x: 42 },
    life: {
      workers: [
        {
          id: 'lantern_cora', name: 'Cora', spriteKey: 'celestine', x: 22, y: 73, facing: 'right', job: 'rest',
          lines: [
            'Fresh oiled paper on every globe before blue hour.',
            'No writing on the lanterns — let the light speak for itself.',
          ],
          hours: {
            evening: { x: 54, y: 74, facing: 'right', lines: ['Look how the great lantern doubles itself in the canal.'] },
            night: { x: 54, y: 74, facing: 'right', lines: ['Forty lamps lit, and the tea house kettle is still singing.'] },
          },
        },
      ],
    },
  },
};
