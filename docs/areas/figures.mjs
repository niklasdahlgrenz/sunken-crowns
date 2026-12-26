// The figures that are still missing, in the order in which they would help most. make-guides.mjs writes figures.md from
// this file.
//
// FIGURES = [{
//   key        the new sprite key; the file is assets/npc_sprite_<key>.jpg
//   name       who it is
//   where, now where one meets them, and what they look like today
//   like       the key of an existing sprite that goes along as style reference
//   reference  a picture that shows how this person looks, if there is one
//   look, pose the heart of the prompt
//   after      what has to be changed in the game once the picture is there
//   reject     what would be wrong with this one in particular
// }]

export const FIGURE_STYLE = 'Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.';

export const FIGURE_TAIL = 'The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.';

export const FIGURE_NEGATIVE = 'second figure, character sheet, several poses, cropped head or feet, crossed legs, legs hidden by a long robe or cloak, pure side view, back view, ground, shadow, gradient or textured background, halo, smoke, sparks or loose particles, frame, text, signature, pink, purple, photograph, 3D render, pixel art, realistic proportions';

export const FIGURES = [
  {
    key: 'solis_pip', name: 'Pip of the harbor', like: 'child_boy',
    where: 'Port Solis, runs across the market all day',
    now: 'the same boy with the red vest as in Banaue, Mist-Hollow, Stormwall and at the Watchtower',
    look: 'Pip, a harbor child of eight: wiry, sun-freckled light brown skin, sandy blond hair bleached by the sun that sticks out under a much too large navy blue captain’s cap; a faded sea-green and white striped shirt with one sleeve rolled up, brown knee breeches held by a piece of rope, bare feet, a small brass spyglass on a cord at the hip.',
    pose: 'Pose: about to run off, leaning a little forward, one arm stretched out as if pointing at a ship, mouth open with excitement; both feet still on the ground, a step apart.',
    after: 'in `src/data/towns/portSolis.js` the children get `spriteKeys: [\'solis_pip\', \'solis_alma\']`.',
    reject: 'the cap hides the eyes, or the child looks like Tam (flat brown cap, red vest).',
  },
  {
    key: 'solis_alma', name: 'Alma of the harbor', like: 'child_girl',
    where: 'Port Solis, always one step behind Pip',
    now: 'the same girl with the yellow dress as in four other towns',
    look: 'Alma, a harbor child of six: small and round, deep brown skin, short black curls with a coral red hair band, a gap between her front teeth; a sky-blue sailor dress with a white collar that ends above the knees, white knee socks, one of them slipped down, brown buckle shoes.',
    pose: 'Pose: both arms spread like the wings of an airship, laughing; both feet on the ground, clearly apart.',
    after: 'together with Pip, see there.',
    reject: 'she has braids or a yellow dress.',
  },
  {
    key: 'magister_orsolo', name: 'Magister Orsolo', like: 'bertram',
    where: 'the contract “Endless Night”, the captain of the Observatory',
    now: 'the plain arcanist, whom the player fights in many other battles',
    look: 'Magister Orsolo, keeper of the great orrery, seventy, a tall thin man with a slight stoop: olive skin, long narrow face, sleepless kind gray eyes, a silver goatee, silver hair tied back, a dark blue nightcap-like scholar’s hat with a brass star; a midnight-blue coat with brass gears embroidered at the hem that ends at the knees, a cream waistcoat, dark trousers, soft gray slippers. In his left hand a long staff that ends in a small brass armillary sphere, held upright at his side, away from the legs; in the right hand an open pocket watch.',
    pose: 'Pose: upright and offended, he holds up the watch as if somebody were four minutes late.',
    after: 'in `src/data/roster.js` the archetype `magister_orsolo` gets `spriteKey: \'magister_orsolo\'`. A portrait would be welcome as well.',
    reject: 'he is a wizard with a long white beard and pointed hat, or fat and bald like Bertram.',
  },
  {
    key: 'captain_varo', name: 'Captain Varo', like: 'archon_valerius', reference: 'assets/portrait_varo.jpg',
    where: 'the boss of Chapter I and in its story scenes, the first real enemy of the game',
    now: 'the plain halberdier, line for line the same picture as Warden Malrik and the Storm Halberdiers, although his portrait shows somebody else',
    look: 'Captain Varo as in image 2: forty, broad shoulders, tousled black hair, stubble, a stern, tired look; a crimson breastplate with golden borders, one large golden pauldron, a red cloth draped over the other shoulder that falls down his back only and ends above the knees, dark trousers, steel greaves and boots.',
    pose: 'Pose: feet planted, chin up; the right hand holds a long halberd upright beside the body, well away from the legs, the left fist rests on the hip.',
    after: 'nothing but the entries in `townspeopleArt.js`: the key `captain_varo` stays the same, and so does his portrait.',
    reject: 'face or armor do not match the portrait, or the cloth hangs in front of a leg.',
  },
  {
    key: 'warden_malrik', name: 'Warden Malrik', like: 'archon_valerius', reference: 'assets/portrait_malrik.jpg',
    where: 'the boss of Chapter II and in its story scenes',
    now: 'the same picture as Captain Varo',
    look: 'Warden Malrik as in image 2: fifty, massive, heavier than any other knight; dark hair with gray streaks, a dark iron helm that leaves the face open, a scar on the cheek, clenched jaw; blackened steel armor with heavy pauldrons, brass tubes along the shoulders, a short dark red scarf-cloak that ends at the waist, thick greaves.',
    pose: 'Pose: standing broadly like a gate; both hands hold the shaft of a huge square war hammer with golden runes that rests on his right shoulder, its head behind the neck, far away from the legs.',
    after: 'nothing but the entries in `townspeopleArt.js`; the key stays the same.',
    reject: 'he could be mistaken for Varo in silhouette, or the hammer stands on the ground in front of him.',
  },
  {
    key: 'watchtower_pip', name: 'Pip of the Watchtower', like: 'child_girl',
    where: 'the Weeping Watchtower, playing Dragoon; the leading part in the planned story “From the Big One”',
    now: 'the girl with the yellow dress from Banaue, in a garrison in the desert',
    look: 'Pip, seven, the smallest Dragoon of the canyon, deliberately without a clear sign whether boy or girl: tiny and determined, warm brown skin, short dark red hair standing up on all sides, a plaster on the nose; a copper cooking pot worn as a helmet with two spoons tied to it as horns, a little blue blanket knotted as a cape that ends at the waist, an oversized sand-colored shirt with a belt, short trousers, dusty knees, laced boots of two different colors.',
    pose: 'Pose: knees slightly bent, ready to jump, fists on the hips, utterly convinced; the boots clearly apart.',
    after: 'in `src/data/towns/watchtowerOutpost.js` the children get `spriteKeys: [\'watchtower_pip\', \'watchtower_runa\']`.',
    reject: 'the pot covers the eyes, or the child holds a real weapon.',
  },
  {
    key: 'watchtower_runa', name: 'Runa of the Watchtower', like: 'child_boy',
    where: 'beside Pip, in the same story',
    now: 'the boy with the red vest from Banaue',
    look: 'Runa, eight, also deliberately without a clear sign whether boy or girl: lanky, all knees and elbows, pale brown skin, shoulder-length straight black hair with a blue thread braided into one strand, a calm skeptical look; a faded brick-red canyon tunic with a pattern of small triangles at the hem, wrapped sleeves, long sand-colored trousers tucked into soft boots, a wooden practice spear with a cloth ball instead of a point.',
    pose: 'Pose: relaxed, weight on one leg, the harmless spear held upright at the side, away from the legs, the other hand lifted as if to say “wait.”',
    after: 'together with Pip, see there.',
    reject: 'the spear has a blade, or crosses the legs.',
  },
  {
    key: 'drowned_queen', name: 'Queen Ysolde, drowned', like: 'ysolde', reference: 'assets/cards/card_drowned_queen_card.jpg',
    where: 'the boss of Chapter IV and in its story scenes',
    now: 'a green recoloring of the Tide Sorceress who is summoned in the same battle, so that two of the same stand side by side',
    look: 'Queen Ysolde before she finds peace, recognizably the woman of image 1 and image 2: very pale, long silver hair that floats as if under water, tired sea-green eyes, a crown of coral and pearls; a torn deep-teal gown with golden borders and wet, heavy sleeves, its skirt open at the front above the knees and longer at the back, thin silver sandals. In her right hand she holds a small bronze bell on a chain, away from the body.',
    pose: 'Pose: standing straight and cold, the left hand stretched out as if to keep somebody from leaving.',
    after: 'nothing but the entries in `townspeopleArt.js`; the key stays the same. After the chapter the peaceful Ysolde has her own figure already.',
    reject: 'she looks like a monster or a zombie, or the skirt hides the legs. The hair may be silver or blue-green, never lilac.',
  },
  {
    key: 'sovereign_echo', name: 'The Sovereign Core', like: 'archon_valerius', reference: 'assets/cards/card_sovereign_core_card.jpg',
    where: 'the last boss of the story, Chapter VII, and its story scenes',
    now: 'the knight of the Drowned Guards, dyed yellow',
    look: 'The guardian of the first crown, a suit of ancient ceremonial armor with nobody inside: tall and slender, pale gold and ivory plates with fine engraved rings; where the chest should be, two brass rings turn around a bright hexagonal crystal of warm white light as in image 2; a smooth mask without a mouth, a crown of seven floating golden points above it; between the plates one sees dark blue emptiness with a few stars; long narrow greaves and pointed iron shoes.',
    pose: 'Pose: perfectly upright, calm, arms a little spread, the palms open like scales; the legs a foot’s width apart.',
    after: 'nothing but the entries in `townspeopleArt.js`; the key stays the same.',
    reject: 'it looks like a robot or a man in armor, or loose points of light float around it (the game would cut them off).',
  },
  {
    key: 'first_falconer', name: 'Echo of the First Falconer', like: 'sky_queen', reference: 'assets/cards/card_first_falconer_card.jpg',
    where: 'the boss of the Mythic Trial in Mist-Hollow, and in its scenes',
    now: 'the forest ranger, dyed gold all over',
    look: 'The First Falconer of the highlands, a memory made of light, the person of image 2, but without the eagle: a strong man of the mountains with brown skin, short dark hair under a head band with three upright feathers, a collar of golden feathers around the shoulders, a pale gold cloak that falls down his back only; an ivory tunic with golden woven diamond patterns that ends above the knees, a broad woven belt, wrapped calves, soft golden boots; a leather falconer’s glove on the raised left arm, the right hand empty and open. All colors are warm ivory and gold, as if lit from inside, but with firm ink outlines and no transparent parts.',
    pose: 'Pose: proud and friendly, the gloved arm lifted as if an eagle were about to land; feet firmly apart.',
    after: 'nothing but the entries in `townspeopleArt.js`; the key stays the same. Do not take anything from Tala’s own design: this is the first of all falconers, not a second Tala.',
    reject: 'the figure looks like Tala, wears a feathered war bonnet, or has an eagle on it.',
  },
  {
    key: 'tilda', name: 'Tilda', like: 'oswin',
    where: 'Mist-Hollow, the wife whom old Oswin waits for in the planned story “Half a Joke”',
    now: 'she does not exist yet; the story would have to use a recolored ranger',
    look: 'Tilda, eighty, small, round and sturdy: rosy light skin with laugh lines, white hair in a loose bun with a pencil in it, lively dark eyes; a moss-green travel coat with many mended pockets that ends at the knees, a mustard-yellow scarf, thick gray stockings, heavy walking shoes; on her left arm a small basket with yellow pears, held high at the side.',
    pose: 'Pose: she has just arrived, one hand on the hip, head tilted, half scolding and half laughing.',
    after: 'a new entry; nobody uses the key yet. A portrait in the style of `assets/portrait_oswin.jpg` belongs to it.',
    reject: 'she looks like Lola Sabel or Maud, or the basket hangs in front of the legs.',
  },
  {
    key: 'arch_mage_ignis', name: 'Arch-Mage Ignis', like: 'ansgar',
    where: 'the bounty at the Watchtower',
    now: 'the ordinary Synod Pyromancer, several of whom stand around him',
    look: 'Arch-Mage Ignis, sixty, gaunt and vain: copper-brown skin, shaved head, thin black mustache and pointed beard, eyebrows painted like flames; a stiff high collar of black iron plates, a sleeveless ember-orange and charcoal robe, slit at both sides and ending at mid-calf, black metal bracers, pointed iron shoes. In the right hand a short black iron scepter with a cage in which a small orange flame burns, held high at the side.',
    pose: 'Pose: theatrical, the free arm swept back, chin raised, as if waiting for applause; feet apart.',
    after: 'in `src/data/roster.js` his archetype and in `src/data/chapters.js` his line get `spriteKey: \'arch_mage_ignis\'`.',
    reject: 'he wears a hood, or the flame has loose sparks around it.',
  },
  {
    key: 'captain_brass', name: 'Captain Brass', like: 'captain_reyna',
    where: 'the bounty “Corsair’s Cove” in Port Solis',
    now: 'an ordinary Crimson Lancer in armor, on a pier, as a pirate captain',
    look: 'Captain Brass, fifty-five, a barrel of a man: sunburned skin, huge ginger whiskers, one brass tooth in a broad grin, a brass-rimmed monocle; a wine-red naval coat with far too many brass buttons that ends at the knees, unbuttoned over a big belly in a cream shirt, a black two-cornered hat with a brass rose, white breeches, black boots with turned-down tops; a short thick brass pistol in the right hand, pointing up.',
    pose: 'Pose: chest out, the pistol raised as if to start a race, the left thumb in the belt.',
    after: 'in `src/data/roster.js` the archetype `corsair_captain` and in `src/data/chapters.js` his line get `spriteKey: \'captain_brass\'`.',
    reject: 'the coat is so blue-red that it comes close to magenta: it has to be a warm, brownish red.',
  },
  {
    key: 'stormwall_bo', name: 'Bo of the bastion', like: 'child_boy',
    where: 'Stormwall, playing windmill in the square',
    now: 'the girl with the yellow dress from Banaue, under lightning',
    look: 'Bo, a bastion child of seven: chubby, very fair skin with red cheeks, white-blond hair cut like a bowl; an oversized yellow oilcloth rain jacket with a brass clasp that ends at the hips, dark blue knitted trousers, big black rubber-like boots, a knitted gray scarf that the wind blows backward, in one hand a paper windmill on a stick, held high.',
    pose: 'Pose: leaning into the wind, one arm stretched out like a windmill’s blade; the boots wide apart.',
    after: 'in `src/data/towns/stormwallBastion.js` the children get `spriteKeys: [\'stormwall_bo\', \'stormwall_liv\']`.',
    reject: 'the scarf crosses the legs, or the child looks like Tam (flat cap).',
  },
  {
    key: 'stormwall_liv', name: 'Liv of the bastion', like: 'child_girl',
    where: 'Stormwall, counting the seconds after each flash',
    now: 'the boy with the red vest from Banaue',
    look: 'Liv, a bastion child of nine: tall for her age, light brown skin, a long black plait over the shoulder, serious eyebrows and a small smile; a slate-blue felt dress with copper buttons over gray leggings, the dress ending above the knees, a brown leather apron belt with a tiny wrench, sturdy brown lace-up boots, copper goggles without lenses pushed up on the forehead.',
    pose: 'Pose: one finger raised, listening and counting, the other hand on the belt; feet apart.',
    after: 'together with Bo, see there.',
    reject: 'she looks like Wren, who also wears goggles: Liv’s are toy-like, and she has no scarf.',
  },
];

export const SHARED = [
  ['`child_boy`, `child_girl`', 'the two children of five towns: Isko and Luz (Banaue), Pip and Alma (Port Solis), Nilo and Wisp (Mist-Hollow), Bo and Liv (Stormwall), Pip and Runa (Watchtower). With the fifteen, only Banaue and Mist-Hollow still share them'],
  ['`halberdier`', 'Captain Varo, Warden Malrik, Storm Halberdier, Aether Valkyrie'],
  ['`arcanist`', 'Magister Orsolo, Arch-Mage Ignis, Synod Pyromancer, Mist Arcanist, Sky-Alchemist'],
  ['`knight`', 'The Sovereign Core, Drowned Guard, Anchor Sentinel, Forge-Guard Captain'],
  ['`hooded_sage`', 'Synod Acolyte, Chrono Monk'],
  ['`ranger`', 'Echo of the First Falconer, Sky Poacher, Imperial Marksman'],
  ['`sorceress`', 'the drowned Queen Ysolde, Tide Sorceress'],
  ['`pikeman`', 'Dock Reaver, Stormwall Sapper'],
  ['`soldier`', 'Crimson Lancer, Captain Brass'],
];

export const NO_PORTRAIT = [
  'Dalisay, Bayani, Nila the water carrier (`banaue_dalisay`, `banaue_bayani`, `banaue_nila`): the planned story “The Crooked Stripe” is theirs',
  'Marisol and Old Benno (`marisol`, `benno`)',
  'Dragoon Hale, Dragoon Senna, Lookout Osk (`dragoon_hale`, `dragoon_senna`, `osk`)',
  'Wick of the stairs, Odile, Bertram, Ansel (`obs_wick`, `odile`, `bertram`, `obs_ansel`)',
  'Osric, Tam, Brother Ansgar (`osric`, `tam`, `ansgar`)',
  'Bram the pilgrim, Pell the pupil, Sage Tamsin (`mist_bram`, `mist_pell`, `tamsin`)',
  'Jory, Smith Bram and Ansel of the Watchtower, Brenna (`jory`, `bram_smith`, `ansel_wt`, `brenna`)',
  'Hanna, Nando, Teo the porter, Ines (`hanna`, `nando`, `solis_porter`, `ines`)',
  'Signe, Holt, Mirabel (`signe`, `holt`, `mirabel`)',
  'the children, and all enemies without a name',
];

export const RESERVE = [
  'Aether Valkyrie, Forge-Guard Captain, Anchor Sentinel, Tempest Harpy, Stormwall Sapper, Sky-Alchemist, Chrono Monk: each has a splendid card in `assets/cards`, and stands on the battlefield as a recolored soldier.',
  'Edda, Marta’s guest in the planned story “One Bed Left”: tall, gray braid, ink on her cuffs, a large umbrella.',
  'Nobody may stand in an area and in the city’s first painting at the same time, and nobody is idle. Each new area needs two to four residents of its own. The most wanted: the harbor master of Sky-Dock Nine (often mentioned, never seen), the ferryman of the fen, the keeper of the roost, the cook at the Kettle, the librarian, the tea seller of the canyon, the lantern maker, the lighthouse keeper.',
  'A young haribon sitting, in two poses, for the roost and for the fence in Banaue.',
];
