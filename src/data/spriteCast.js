// Who is painted where: the illustrated figures on the sheets in assets/, and the cast that is made from them.
// src/sprites.js cuts the figures out and turns them into sprites and portraits.
import {
  TOWNSPEOPLE_CAST,
  TOWNSPEOPLE_FIGURES,
  TOWNSPEOPLE_PORTRAITS,
  TOWNSPEOPLE_SHEETS,
} from './townspeopleArt.js';

// =========================================================================
// FIGURES ON THE SHEETS
// =========================================================================
export const SHEETS = {
  partyA: 'party_sprites_a.jpg',
  partyB: 'party_sprites_b.jpg',
  vaan: 'party_sprite_vaan.jpg',
  dorian: 'party_sprite_dorian.jpg',
  old_tomas: 'npc_sprite_old_tomas.jpg',
  mina: 'npc_sprite_mina.jpg',
  lola_sabel: 'npc_sprite_lola_sabel.jpg',
  amihan: 'npc_sprite_amihan.jpg',
  ...TOWNSPEOPLE_SHEETS,
  hybrid: 'spritesheet_hybrid.jpg',
  overlord: 'spritesheet_uo.jpg',
  classic: 'spritesheet.jpg',
};

// Where each figure stands, in sheet pixels: its columns, the way it looks and `head`, the square its portrait
// shows, as [x, y, size]. Optional: `rows`, for figures taller than the others; `feet`, the middle of the stance, for
// figures whose weapon or cape would push them off their tile; `isNeighbour(x, y)` marks what reaches in from next
// door; `maxMagenta(x, y)` drains paint that caught the colour of the sheet; `seams` join cloth across a gap, each
// from a point above to one below it.
export const FIGURES = {
  tala: { sheet: 'partyA', x0: 0, x1: 363, faces: 'right', head: [90, 210, 170] },
  kaelen: { sheet: 'partyA', x0: 363, x1: 659, faces: 'right', head: [440, 196, 150] },
  astrid: { sheet: 'partyA', x0: 659, x1: 1001, faces: 'right', head: [750, 208, 150] },
  lucian: { sheet: 'partyA', x0: 1001, x1: 1344, faces: 'right', head: [1100, 200, 150] },
  corvus: { sheet: 'partyB', x0: 0, x1: 457, faces: 'right', head: [112, 130, 220] },
  elowen: { sheet: 'partyB', x0: 457, x1: 887, faces: 'right', head: [570, 170, 180] },
  vaan: { sheet: 'vaan', x0: 336, x1: 1008, rows: [90, 706], faces: 'right', head: [584, 98, 180] },
  dorian: { sheet: 'dorian', x0: 440, x1: 904, faces: 'right', head: [580, 146, 180], feet: 664 },
  old_tomas: { sheet: 'old_tomas', x0: 490, x1: 850, faces: 'right', head: [610, 180, 150], feet: 688 },
  mina: { sheet: 'mina', x0: 490, x1: 854, faces: 'right', head: [586, 178, 168], feet: 654 },
  lola_sabel: { sheet: 'lola_sabel', x0: 480, x1: 864, faces: 'right', head: [592, 204, 176], feet: 696 },
  amihan: { sheet: 'amihan', x0: 460, x1: 884, faces: 'right', head: [552, 210, 185], feet: 632 },
  alaric: { sheet: 'partyB', x0: 887, x1: 1344, faces: 'left', head: [1010, 140, 190] },

  soldier: {
    sheet: 'hybrid', x0: 954, x1: 1344, faces: 'left', head: [1096, 150, 190],
    isNeighbour: (x, y) => (x < 985 && y > 290) || (x < 1015 && y > 393),
  },
  ranger: {
    sheet: 'hybrid', x0: 692, x1: 1011, faces: 'right', head: [734, 196, 180],
    isNeighbour: (x, y) => x > 956 && y < 296,
    maxMagenta: () => 24,
  },
  arcanist: {
    sheet: 'hybrid', x0: 347, x1: 692, faces: 'right', head: [420, 188, 180],
    isNeighbour: (x, y) => x < 397 && y < 424,
  },
  lion_knight: {
    sheet: 'hybrid', x0: 20, x1: 386, faces: 'right', head: [96, 188, 180], feet: 181,
    isNeighbour: (x, y) => x > 340 && y > 400,
    maxMagenta: () => 24,
  },

  // The knight's blade lies across the sorceress' cape: he keeps what is between its edges, her cape is mended.
  knight: {
    sheet: 'overlord', x0: 10, x1: 440, faces: 'right', head: [128, 184, 142], feet: 196,
    isNeighbour: (x, y) =>
      x > 343 &&
      (y < Math.max(442 + (x - 343) * 0.634, 510 + (x - 437) * 1.09) ||
        y > Math.min(461 + (x - 343) * 0.635, 511 + (x - 437) * 0.275)),
    maxMagenta: () => 24,
  },
  sorceress: {
    sheet: 'overlord', x0: 343, x1: 672, faces: 'right', head: [448, 200, 136],
    isNeighbour: (x, y) => y > 436 && y < 468 && x < 360 - (y - 452) * 0.55,
    maxMagenta: (x) => (x > 590 ? 10 : 255), // the lantern's glow is painted over the magenta
    seams: [
      [361, 450, 352, 470], [373, 459, 367, 479], [392, 470, 387, 491], [411, 482, 407, 503],
      [421, 489, 415, 507], [428, 495, 425, 511], [437, 506, 437, 514],
    ],
  },
  huntress: {
    sheet: 'overlord', x0: 690, x1: 992, faces: 'right', head: [756, 203, 124], feet: 823,
    isNeighbour: (x, y) => x > 910 && y > 505 - (x - 920) * 0.72,
    maxMagenta: () => 24,
  },
  halberdier: {
    sheet: 'overlord', x0: 908, x1: 1332, faces: 'right', head: [1076, 183, 158], feet: 1157,
    isNeighbour: (x, y) => x < 992 && y < 505 - (x - 920) * 0.72,
  },

  classic_knight: { sheet: 'classic', x0: 34, x1: 363, faces: 'right' },
  hooded_sage: { sheet: 'classic', x0: 363, x1: 685, faces: 'right', head: [440, 240, 130], feet: 504 },
  bowman: { sheet: 'classic', x0: 685, x1: 981, faces: 'right' },
  pikeman: { sheet: 'classic', x0: 981, x1: 1344, faces: 'left', head: [1104, 240, 130] },
  ...TOWNSPEOPLE_FIGURES,
  tilda: { ...TOWNSPEOPLE_FIGURES.marta, head: [574, 150, 164] }, // without the steam of Marta's soup
};

// Heroes, bosses and key NPCs have a painted portrait: tight face-focused framing in fractions of artwork size.
export const PAINTED_PORTRAITS = {
  tala: { art: 'art_tala.jpg', left: 0.58, top: 0.02, right: 0.91, bottom: 0.47 },
  kaelen: { art: 'art_kaelen.jpg', left: 0.61, top: 0.03, right: 0.87, bottom: 0.47 },
  astrid: { art: 'art_astrid_lucian.jpg', left: 0.24, top: 0.06, right: 0.38, bottom: 0.31 },
  lucian: { art: 'art_astrid_lucian.jpg', left: 0.64, top: 0.04, right: 0.78, bottom: 0.29 },
  corvus: { art: 'art_corvus_elowen.jpg', left: 0.21, top: 0.03, right: 0.37, bottom: 0.31 },
  elowen: { art: 'art_corvus_elowen.jpg', left: 0.635, top: 0.08, right: 0.765, bottom: 0.31 },
  vaan: { art: 'art_vaan.jpg', left: 0.6, top: 0.03, right: 0.85, bottom: 0.46 },
  alaric: { art: 'art_alaric.jpg', left: 0.61, top: 0.02, right: 0.86, bottom: 0.45 },
  captain_varo: { art: 'portrait_varo.jpg', left: 0.16, top: 0.06, right: 0.85, bottom: 0.75 },
  warden_malrik: { art: 'portrait_malrik.jpg', left: 0.15, top: 0.06, right: 0.85, bottom: 0.76 },
  dorian: { art: 'portrait_vance.jpg', left: 0.12, top: 0.04, right: 0.84, bottom: 0.76 },
  archon_valerius: { art: 'portrait_valerius.jpg', left: 0.14, top: 0.06, right: 0.84, bottom: 0.76 },
  inquisitor_vespera: { art: 'portrait_vespera.jpg', left: 0.14, top: 0.02, right: 0.84, bottom: 0.72 },
  old_tomas: { art: 'portrait_old_tomas.jpg', left: 0.11, top: 0.02, right: 0.87, bottom: 0.78 },
  mina: { art: 'portrait_mina.jpg', left: 0.1, top: 0.04, right: 0.9, bottom: 0.84 },
  lola_sabel: { art: 'portrait_lola_sabel.jpg', left: 0.1, top: 0.04, right: 0.9, bottom: 0.84 },
  amihan: { art: 'portrait_amihan.jpg', left: 0.1, top: 0.04, right: 0.9, bottom: 0.84 },
  ...TOWNSPEOPLE_PORTRAITS,
  warlord_hadrik: TOWNSPEOPLE_PORTRAITS.hadrik,
};

// =========================================================================
// DYES: PALETTE VARIANTS OF THE PAINTED GARMENTS
// =========================================================================
const smoothstep = (from, to, v) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * A dye recolours one garment and leaves skin, metal, leather and gold alone, because they have other hues.
 * `hues` is the garment's range in degrees; `tones` maps brightness (0-255) to the new colour, so the painted
 * light and shade stay; `where(x, y)` limits the dye to a part of the sheet. The dye changes `rgb` in place.
 */
function dye(hues, tones, { where, maxSaturation = 1, strength = 1 } = {}) {
  const [from, to] = hues;
  const stops = Object.entries(tones).map(([luma, hex]) => [Number(luma), hex >> 16, (hex >> 8) & 255, hex & 255]);
  const span = (to - from + 360) % 360;
  return (rgb, x, y) => {
    const [r, g, b] = rgb;
    const max = Math.max(r, g, b);
    const chroma = max - Math.min(r, g, b);
    if (chroma < 4 || (where && !where(x, y))) return;
    const sector = max === r ? (g - b) / chroma : max === g ? 2 + (b - r) / chroma : 4 + (r - g) / chroma;
    const intoRange = (sector * 60 - from + 720) % 360;
    if (intoRange > span) return;
    const saturation = chroma / max;
    const amount =
      strength *
      smoothstep(0, 8, Math.min(intoRange, span - intoRange)) *
      smoothstep(0.07, 0.18, saturation) *
      smoothstep(4, 11, chroma) *
      (1 - smoothstep(maxSaturation, maxSaturation + 0.08, saturation));
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    let k = 1;
    while (k < stops.length - 1 && luma > stops[k][0]) k++;
    const t = Math.min(1, Math.max(0, (luma - stops[k - 1][0]) / (stops[k][0] - stops[k - 1][0])));
    for (let c = 0; c < 3; c++) {
      const tone = stops[k - 1][c + 1] + (stops[k][c + 1] - stops[k - 1][c + 1]) * t;
      rgb[c] += (tone - rgb[c]) * amount;
    }
  };
}

/** The Imperial Marksman's crimson: the ranger's greens with red and green swapped. */
function imperialGreens(rgb) {
  const [r, g, b] = rgb;
  if (g <= r + 14 || g <= b + 12) return;
  rgb[0] = Math.round(g * 1.18 + 18);
  rgb[1] = Math.round(r * 0.62);
  rgb[2] = Math.round(b * 0.68);
}

/** The Synod Pyromancer's crimson: the arcanist's indigo with its channels turned around. */
function imperialIndigos(rgb) {
  const [r, g, b] = rgb;
  if (b <= r + 10 || b <= g + 8) return;
  rgb[0] = Math.round(b * 1.24 + 16);
  rgb[1] = Math.round(g * 0.56);
  rgb[2] = Math.round(r * 0.72);
}

/** For `where`: everything but these rectangles [left, top, right, bottom], usually the face and hands. */
function except(...boxes) {
  return (x, y) => !boxes.some(([left, top, right, bottom]) => x > left && x < right && y > top && y < bottom);
}

/** The hood and shoulder mantle of the hooded sage. */
function isMantle(x, y) {
  if (x < 505) return y < 358 + (x - 445) * 0.25;
  return y < (x < 530 ? 354 : 372 - (x - 533) * 0.85);
}

/** Dorian's hair and face; dark tones there are hair, light ones skin. */
const isHead = (x, y) => x > 576 && x < 768 && y > 140 && y < 314;

/** Dorian's scarf: around the neck, but not the throat, and its loose end behind the shoulder. */
function isScarf(x, y) {
  if (x > 604) return x < 730 && y > 296 && y < 358 && !(x > 658 && x < 714 && y < 314);
  return y > 330 && y < (x < 560 ? 442 : 390);
}

/** For `where`: what lies inside this outline, given as x, y, x, y, … */
function inside(...outline) {
  return (x, y) => {
    let isIn = false;
    for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
      const [ax, ay, bx, by] = [outline[i], outline[i + 1], outline[j], outline[j + 1]];
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) isIn = !isIn;
    }
    return isIn;
  };
}

// Innkeeper Marta's hair, around her face and behind her ear, and her shawl. All of it has the hue of her skin.
const MARTAS_HAIR = [
  inside(
    625, 212, 637, 215, 648, 198, 662, 185, 672, 177, 682, 173, 694, 176, 706, 175, 718, 180, 729, 192, 732, 204, 738, 221,
    731, 222, 727, 230, 731, 238, 727, 240, 731, 256, 728, 260, 722, 240, 721, 225, 718, 208, 712, 194, 704, 188, 697, 194,
    688, 188, 681, 190, 675, 200, 668, 211, 656, 219, 650, 228, 645, 237, 628, 238, 627, 228, 632, 221,
  ),
  inside(627, 234, 632, 240, 632, 250, 638, 258, 645, 260, 651, 268, 651, 276, 640, 272, 630, 266, 628, 256, 626, 246),
];
const isMartasShawl = inside(
  630, 274, 640, 270, 652, 274, 646, 280, 652, 288, 668, 298, 682, 308, 690, 311, 696, 309, 700, 296, 700, 286, 704, 280,
  712, 288, 722, 292, 732, 304, 742, 318, 750, 328, 748, 333, 738, 329, 716, 331, 718, 350, 716, 358, 708, 350, 702, 333,
  697, 330, 698, 340, 692, 354, 686, 364, 680, 352, 680, 334, 668, 338, 650, 346, 630, 347, 600, 345, 587, 352, 580, 350,
  586, 334, 596, 312, 612, 296,
);

// =========================================================================
// THE CAST
// =========================================================================
// Sprite key -> figure and the dyes it wears. `classic` is the figure's counterpart on the pixel-art sheet, which
// stands in for it in Classic mode; `grain` is the number of pixels per side in Hybrid mode (68 unless given).
export const CAST = {
  tala: { figure: 'tala' },
  kaelen: { figure: 'kaelen' },
  astrid: { figure: 'astrid' },
  lucian: { figure: 'lucian' },
  corvus: { figure: 'corvus' },
  elowen: { figure: 'elowen' },
  vaan: { figure: 'vaan' },
  alaric: { figure: 'alaric' },
  captain_varo: { figure: 'halberdier' },
  warden_malrik: { figure: 'halberdier' },
  dorian: { figure: 'dorian' },
  old_tomas: { figure: 'old_tomas' },
  mina: { figure: 'mina' },
  lola_sabel: { figure: 'lola_sabel' },
  amihan: { figure: 'amihan' },
  soldier: { figure: 'soldier', classic: 'pikeman', grain: 62 },
  enemy_archer: { figure: 'ranger', classic: 'bowman', grain: 62, dyes: [imperialGreens] },
  enemy_mage: { figure: 'arcanist', classic: 'hooded_sage', grain: 62, dyes: [imperialIndigos] },

  lion_knight: { figure: 'lion_knight', classic: 'classic_knight' },
  arcanist: { figure: 'arcanist' },
  ranger: { figure: 'ranger', classic: 'bowman' },
  sorceress: { figure: 'sorceress' },
  huntress: { figure: 'huntress' },
  halberdier: { figure: 'halberdier' },
  hooded_sage: { figure: 'hooded_sage', classic: 'hooded_sage' },
  pikeman: { figure: 'pikeman', classic: 'pikeman' },

  drowned_queen: {
    figure: 'sorceress',
    dyes: [dye([222, 352], { 22: 0x04161a, 45: 0x0d3c42, 75: 0x1f6e6e, 110: 0x55b5aa, 160: 0xbdf0e0 })],
  },
  sky_queen: {
    figure: 'sorceress',
    dyes: [
      dye([325, 48], { 25: 0x3a2408, 60: 0x94691f, 100: 0xd0a03c, 145: 0xf2d27c, 200: 0xfff6d2 }, {
        where: except([506, 222, 541, 274], [424, 398, 454, 436], [602, 340, 626, 363]),
      }),
      dye([222, 325], { 18: 0x3a2f26, 35: 0xa89a84, 55: 0xdcd3c2, 85: 0xf5f0e5, 120: 0xfffdf8 }),
    ],
  },
  curator: {
    figure: 'sorceress',
    dyes: [dye([222, 352], { 22: 0x05060e, 45: 0x111838, 75: 0x233365, 110: 0x4f69a4, 160: 0xb4c8ee })],
  },
  drowned_guard: {
    figure: 'knight',
    dyes: [
      dye([195, 262], { 25: 0x04191a, 50: 0x0e4340, 80: 0x1f7568, 110: 0x58b096, 150: 0xb0e6cd }),
      dye([8, 62], { 25: 0x121c18, 60: 0x33493f, 100: 0x5f8572, 150: 0x97bda6, 215: 0xdcefdf }, {
        maxSaturation: 0.34, strength: 0.7, where: except([199, 230, 221, 261]),
      }),
    ],
  },
  mist_arcanist: {
    figure: 'arcanist',
    dyes: [dye([225, 355], { 22: 0x0d1518, 45: 0x2a3d42, 65: 0x4c686e, 100: 0x92b5b6, 140: 0xdcece9 })],
  },
  archivist: {
    figure: 'arcanist',
    dyes: [
      dye([325, 48], { 25: 0x3a2408, 60: 0x8a621e, 100: 0xc89838, 145: 0xefcd74, 200: 0xfff4cc }, {
        where: except([496, 236, 566, 330], [436, 450, 470, 497], [603, 374, 638, 410]),
      }),
      dye([225, 325], { 18: 0x33261a, 38: 0x9b8664, 58: 0xd3c29b, 88: 0xf3e9cf, 125: 0xfffaf0 }),
    ],
  },
  poacher: {
    figure: 'ranger', classic: 'bowman',
    dyes: [dye([48, 170], { 28: 0x24100a, 55: 0x5b2c17, 90: 0x97502c, 130: 0xc98352, 165: 0xe9c194 })],
  },
  fisher: {
    figure: 'ranger', classic: 'bowman',
    dyes: [dye([48, 170], { 28: 0x0a1a29, 55: 0x18425f, 90: 0x317c9f, 130: 0x7abcd4, 165: 0xcfebf2 })],
  },
  child_red: {
    figure: 'ranger', classic: 'bowman',
    dyes: [dye([48, 170], { 28: 0x2a0a0a, 55: 0x6e1f1c, 90: 0xb23c2f, 130: 0xde7b5e, 165: 0xf6c3a4 })],
  },
  child_gold: {
    figure: 'ranger', classic: 'bowman',
    dyes: [dye([48, 170], { 28: 0x2c1c06, 55: 0x7a5312, 90: 0xc48f24, 130: 0xeac157, 165: 0xfaeab0 })],
  },
  // Villagers without a weapon (see SPRITE_RIGS in figureRigs.js): grown-ups, or children at a smaller scale.
  villager_blue: {
    figure: 'ranger', classic: 'bowman',
    dyes: [dye([48, 170], { 28: 0x0e1730, 55: 0x27386e, 90: 0x4a63a8, 130: 0x8ea3d8, 165: 0xd5def6 })],
  },
  villager_russet: {
    figure: 'ranger', classic: 'bowman',
    dyes: [dye([48, 170], { 28: 0x2b1208, 55: 0x74381a, 90: 0xb8662f, 130: 0xe09c62, 165: 0xf6d6ac })],
  },
  villager_slate: {
    figure: 'ranger', classic: 'bowman',
    dyes: [dye([48, 170], { 28: 0x15181c, 55: 0x3a434c, 90: 0x69757f, 130: 0xa3aeb5, 165: 0xdde3e6 })],
  },
  villager_plum: {
    figure: 'ranger', classic: 'bowman',
    dyes: [dye([48, 170], { 28: 0x1c0c1e, 55: 0x4a2450, 90: 0x7e4585, 130: 0xb681b8, 165: 0xe6c8e4 })],
  },
  // Innkeeper Marta's painting, twenty years older, dressed for a journey and without her ladle.
  tilda: {
    figure: 'tilda',
    dyes: [
      dye([215, 335], { 30: 0x1c2018, 60: 0x3c4630, 95: 0x64704c, 130: 0x939e74, 170: 0xc8cfa8 }),
      dye([350, 60], { 25: 0x35332f, 60: 0x7d7973, 100: 0xb5b1a9, 135: 0xd8d4cc, 200: 0xf6f3ec }, {
        where: (x, y) => MARTAS_HAIR.some((isIn) => isIn(x, y)),
      }),
      dye([350, 60], { 40: 0x2e1626, 75: 0x5c2f4b, 110: 0x8a5272, 155: 0xb58a9f, 205: 0xe2cbd5 }, { where: isMartasShawl }),
    ],
  },
  // Sage Tamsin's painting in gray traveling clothes.
  edda: {
    figure: 'tamsin',
    dyes: [dye([75, 200], { 30: 0x141a26, 70: 0x33425c, 110: 0x5a6e8e, 150: 0x8ea2bd, 200: 0xcdd8e6 })],
  },
  // Dorian's painting in other clothes and with other hair, and without his cards.
  townsman_green: {
    figure: 'dorian',
    dyes: [
      dye([330, 32], { 25: 0x2e2408, 60: 0x7a5a1c, 100: 0xc2963a, 150: 0xead08a }, { where: isScarf }),
      dye([195, 262], { 20: 0x10160f, 45: 0x27331f, 75: 0x4a5f35, 110: 0x7d9458, 160: 0xc6d2a0 }),
      dye([340, 38], { 20: 0x0d0b0c, 60: 0x2a2524, 100: 0x51453f, 122: 0x6a5a50, 150: 0xc98f6c, 195: 0xecb88d, 240: 0xfbe3c8 }, {
        where: isHead,
      }),
    ],
  },
  townsman_wine: {
    figure: 'dorian',
    dyes: [
      dye([330, 32], { 25: 0x15261f, 60: 0x38564a, 100: 0x6f9280, 150: 0xc0d8c6 }, { where: isScarf }),
      dye([195, 262], { 20: 0x190b0e, 45: 0x41191f, 75: 0x6f2f35, 110: 0xa55f5c, 160: 0xe0b3a4 }),
      dye([340, 38], { 20: 0x35312e, 60: 0x77706a, 100: 0xb3aaa0, 122: 0xc8c0b6, 150: 0xc98f6c, 195: 0xecb88d, 240: 0xfbe3c8 }, {
        where: isHead,
      }),
    ],
  },
  first_falconer: {
    figure: 'ranger',
    dyes: [
      dye([48, 170], { 28: 0x15505a, 55: 0x4a9ea2, 90: 0x92d8d0, 130: 0xccf5ea, 165: 0xf4fffa }),
      dye([0, 48], { 20: 0x4a3410, 60: 0xa07a2c, 110: 0xe6c263, 170: 0xfff0b8 }),
    ],
  },
  smuggler: {
    figure: 'huntress',
    dyes: [dye([48, 170], { 28: 0x1a0a1b, 52: 0x451a40, 82: 0x7c3670, 112: 0xb669a1, 145: 0xe6b6d5 })],
  },
  storm_halberdier: {
    figure: 'halberdier',
    dyes: [dye([310, 15], { 22: 0x0a111f, 50: 0x203757, 85: 0x426a96, 125: 0x8ab0d3, 165: 0xdbeaf8 })],
  },
  // In town Hadrik holds a cup of tea (`hadrik`). To battle he wears the helmet and lance of his men, but keeps his face.
  warlord_hadrik: {
    figure: 'halberdier',
    dyes: [dye([310, 15], { 22: 0x0a111f, 50: 0x203757, 85: 0x426a96, 125: 0x8ab0d3, 165: 0xdbeaf8 })],
  },
  elder: {
    figure: 'hooded_sage', classic: 'hooded_sage',
    dyes: [dye([222, 318], { 20: 0x1f130a, 40: 0x5b3b15, 60: 0x966920, 85: 0xc9973c, 112: 0xecc976 })],
  },
  merchant: {
    figure: 'hooded_sage', classic: 'hooded_sage',
    dyes: [
      dye([222, 318], { 20: 0x07150f, 40: 0x173d29, 60: 0x2c6642, 85: 0x559467, 112: 0x9ccb9c }, {
        where: isMantle,
      }),
      dye([222, 318], { 20: 0x1a070b, 40: 0x481321, 60: 0x7a2336, 85: 0xac4654, 112: 0xdb8c8c }, {
        where: (x, y) => !isMantle(x, y),
      }),
    ],
  },
  reaver: {
    figure: 'pikeman', classic: 'pikeman',
    dyes: [dye([312, 14], { 22: 0x0b0b0d, 45: 0x1f2024, 75: 0x3a3b41, 115: 0x6a6a70, 175: 0xc2c0bf })],
  },
  smith: {
    figure: 'pikeman', classic: 'pikeman',
    dyes: [dye([312, 14], { 22: 0x1a0f08, 45: 0x432714, 75: 0x744a27, 115: 0xab7a48, 175: 0xe6c593 })],
  },
  // === ACT II · STORMWALL BASTION & SOVEREIGN EXPANSION CAST ===
  archon_valerius: {
    figure: 'halberdier',
    dyes: [dye([310, 15], { 22: 0x0b1730, 50: 0x1f437d, 85: 0x3b78bd, 125: 0x8cc2f2, 165: 0xe8f5ff })],
  },
  inquisitor_vespera: {
    figure: 'sorceress',
    dyes: [dye([222, 352], { 22: 0x1a060e, 45: 0x4b0f22, 75: 0x861e3c, 110: 0xc95272, 160: 0xf6c2d0 })],
  },
  sovereign_echo: {
    figure: 'knight',
    dyes: [dye([195, 262], { 25: 0x2b220c, 50: 0x7a6224, 80: 0xc29f3f, 110: 0xeed47d, 150: 0xfff8dc })],
  },
  tempest_harpy: {
    figure: 'huntress',
    dyes: [dye([48, 170], { 28: 0x07262d, 52: 0x145d69, 82: 0x2a94a2, 112: 0x6fd0d8, 145: 0xd0f7f8 })],
  },
  anchor_golem: {
    figure: 'knight',
    dyes: [dye([195, 262], { 25: 0x172426, 50: 0x35585c, 80: 0x5c8b91, 110: 0x97c4c9, 150: 0xdff5f6 })],
  },
  chrono_monk: {
    figure: 'hooded_sage', classic: 'hooded_sage',
    dyes: [dye([222, 318], { 20: 0x071a2d, 40: 0x154672, 60: 0x2c78b4, 85: 0x6ab4e2, 112: 0xc8ebfa })],
  },
  sky_alchemist: {
    figure: 'arcanist',
    dyes: [dye([225, 355], { 22: 0x082214, 45: 0x185832, 65: 0x2e8c52, 100: 0x72c88c, 140: 0xd2f5dc })],
  },
  imperial_sapper: {
    figure: 'pikeman', classic: 'pikeman',
    dyes: [dye([312, 14], { 22: 0x261a07, 45: 0x624312, 75: 0xa47424, 115: 0xd8a84e, 175: 0xf7e1a8 })],
  },
  aether_valkyrie: {
    figure: 'halberdier',
    dyes: [dye([310, 15], { 22: 0x1e202c, 50: 0x5c6478, 85: 0x9aa4b8, 125: 0xd2dae8, 165: 0xf7faff })],
  },
  storm_forge_captain: {
    figure: 'knight',
    dyes: [dye([195, 262], { 25: 0x2a0c0a, 50: 0x6e1f18, 80: 0xb43a2c, 110: 0xe6725a, 150: 0xffcfc0 })],
  },
  ...TOWNSPEOPLE_CAST,
};

/** Painted faces for the moods of a story: who -> mood -> the part of a painting, in shares of its size. */
export const PAINTED_MOODS = {
  tala: {
    happy: { art: 'expr_tala.jpg', left: 0.04, top: 0.03, right: 0.48, bottom: 0.48 },
    fierce: { art: 'expr_tala.jpg', left: 0.52, top: 0.03, right: 0.96, bottom: 0.48 },
    surprised: { art: 'expr_tala.jpg', left: 0.04, top: 0.51, right: 0.48, bottom: 0.97 },
    thoughtful: { art: 'expr_tala.jpg', left: 0.52, top: 0.51, right: 0.96, bottom: 0.97 },
    sad: { art: 'expr_tala_sad.jpg', left: 0.04, top: 0.02, right: 0.92, bottom: 0.94 },
  },
  kaelen: {
    happy: { art: 'expr_kaelen.jpg', left: 0.04, top: 0.03, right: 0.48, bottom: 0.48 },
    fierce: { art: 'expr_kaelen.jpg', left: 0.52, top: 0.03, right: 0.96, bottom: 0.48 },
    surprised: { art: 'expr_kaelen.jpg', left: 0.04, top: 0.51, right: 0.48, bottom: 0.97 },
    thoughtful: { art: 'expr_kaelen.jpg', left: 0.52, top: 0.51, right: 0.96, bottom: 0.97 },
  },
  astrid: {
    fierce: { art: 'expr_astrid_lucian.jpg', left: 0.02, top: 0.03, right: 0.48, bottom: 0.49 },
    happy: { art: 'expr_astrid_lucian.jpg', left: 0.52, top: 0.03, right: 0.98, bottom: 0.49 },
  },
  lucian: {
    fierce: { art: 'expr_astrid_lucian.jpg', left: 0.02, top: 0.52, right: 0.48, bottom: 0.98 },
    happy: { art: 'expr_astrid_lucian.jpg', left: 0.52, top: 0.52, right: 0.98, bottom: 0.98 },
  },
  vaan: {
    happy: { art: 'expr_vaan_corvus.jpg', left: 0.03, top: 0.03, right: 0.48, bottom: 0.49 },
    fierce: { art: 'expr_vaan_corvus.jpg', left: 0.52, top: 0.03, right: 0.97, bottom: 0.49 },
  },
  corvus: {
    fierce: { art: 'expr_vaan_corvus.jpg', left: 0.03, top: 0.51, right: 0.48, bottom: 0.98 },
    happy: { art: 'expr_vaan_corvus.jpg', left: 0.52, top: 0.51, right: 0.97, bottom: 0.98 },
  },
  elowen: {
    happy: { art: 'expr_elowen_alaric.jpg', left: 0.03, top: 0.02, right: 0.48, bottom: 0.49 },
    fierce: { art: 'expr_elowen_alaric.jpg', left: 0.52, top: 0.02, right: 0.97, bottom: 0.49 },
    thoughtful: { art: 'expr_elowen_alaric.jpg', left: 0.03, top: 0.02, right: 0.48, bottom: 0.49 },
  },
  alaric: {
    happy: { art: 'expr_elowen_alaric.jpg', left: 0.03, top: 0.51, right: 0.48, bottom: 0.98 },
    neutral: { art: 'expr_elowen_alaric.jpg', left: 0.03, top: 0.51, right: 0.48, bottom: 0.98 },
    fierce: { art: 'expr_elowen_alaric.jpg', left: 0.52, top: 0.51, right: 0.97, bottom: 0.98 },
  },
};
