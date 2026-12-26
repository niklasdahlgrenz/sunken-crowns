<!-- Written by docs/areas/make-guides.mjs from order.mjs and figures.mjs: change it there. -->

# Figures that are still missing

The fifteen figures that would help most, in this order. Who is listed here wears somebody else’s body today.

|  | Who | Where one meets them | What they look like today |
| --- | --- | --- | --- |
| 1 | Pip of the harbor | Port Solis, runs across the market all day | the same boy with the red vest as in Banaue, Mist-Hollow, Stormwall and at the Watchtower |
| 2 | Alma of the harbor | Port Solis, always one step behind Pip | the same girl with the yellow dress as in four other towns |
| 3 | Magister Orsolo | the contract “Endless Night”, the captain of the Observatory | the plain arcanist, whom the player fights in many other battles |
| 4 | Captain Varo | the boss of Chapter I and in its story scenes, the first real enemy of the game | the plain halberdier, line for line the same picture as Warden Malrik and the Storm Halberdiers, although his portrait shows somebody else |
| 5 | Warden Malrik | the boss of Chapter II and in its story scenes | the same picture as Captain Varo |
| 6 | Pip of the Watchtower | the Weeping Watchtower, playing Dragoon; the leading part in the planned story “From the Big One” | the girl with the yellow dress from Banaue, in a garrison in the desert |
| 7 | Runa of the Watchtower | beside Pip, in the same story | the boy with the red vest from Banaue |
| 8 | Queen Ysolde, drowned | the boss of Chapter IV and in its story scenes | a green recoloring of the Tide Sorceress who is summoned in the same battle, so that two of the same stand side by side |
| 9 | The Sovereign Core | the last boss of the story, Chapter VII, and its story scenes | the knight of the Drowned Guards, dyed yellow |
| 10 | Echo of the First Falconer | the boss of the Mythic Trial in Mist-Hollow, and in its scenes | the forest ranger, dyed gold all over |
| 11 | Tilda | Mist-Hollow, the wife whom old Oswin waits for in the planned story “Half a Joke” | she does not exist yet; the story would have to use a recolored ranger |
| 12 | Arch-Mage Ignis | the bounty at the Watchtower | the ordinary Synod Pyromancer, several of whom stand around him |
| 13 | Captain Brass | the bounty “Corsair’s Cove” in Port Solis | an ordinary Crimson Lancer in armor, on a pier, as a pirate captain |
| 14 | Bo of the bastion | Stormwall, playing windmill in the square | the girl with the yellow dress from Banaue, under lightning |
| 15 | Liv of the bastion | Stormwall, counting the seconds after each flash | the boy with the red vest from Banaue |

## How every figure is painted

- 1344 × 756 pixels, one figure, background flat pure magenta `#FF00FF`. The game cuts out what is not magenta, so nothing pink or purple-red may touch the outline, and there is no shadow on the ground.
- The figure is 484 pixels high: top of the hair or hat at y 152, soles at y 636, in the middle at x 672, nothing outside of x 440 to 900. A child fills the same height; the game makes it smaller.
- It faces right, in three-quarter view. Both legs can be seen from the knee down and stand slightly apart, with magenta between them. Nothing hangs in front of the legs: no weapon, bag, long hem or cloak. The walking legs are cut out along them.
- About three heads high, watercolor with a thin dark ink outline, like `assets/npc_sprite_tam.jpg` (children, townspeople) and `assets/npc_sprite_archon_valerius.jpg` (armor), which go along as image 1.

Negative list for all of them:

```text
second figure, character sheet, several poses, cropped head or feet, crossed legs, legs hidden by a long robe or cloak, pure side view, back view, ground, shadow, gradient or textured background, halo, smoke, sparks or loose particles, frame, text, signature, pink, purple, photograph, 3D render, pixel art, realistic proportions
```

## 1. Pip of the harbor

- Save as `assets/npc_sprite_solis_pip.jpg`; sprite key `solis_pip`.
- Image 1, style: `assets/npc_sprite_child_boy.jpg`.
- Today: the same boy with the red vest as in Banaue, Mist-Hollow, Stormwall and at the Watchtower.
- Afterwards: in `src/data/towns/portSolis.js` the children get `spriteKeys: ['solis_pip', 'solis_alma']`.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Pip, a harbor child of eight: wiry, sun-freckled light brown skin, sandy blond hair bleached by the sun that sticks out under a much too large navy blue captain’s cap; a faded sea-green and white striped shirt with one sleeve rolled up, brown knee breeches held by a piece of rope, bare feet, a small brass spyglass on a cord at the hip.
Pose: about to run off, leaning a little forward, one arm stretched out as if pointing at a ship, mouth open with excitement; both feet still on the ground, a step apart.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: the cap hides the eyes, or the child looks like Tam (flat brown cap, red vest).

## 2. Alma of the harbor

- Save as `assets/npc_sprite_solis_alma.jpg`; sprite key `solis_alma`.
- Image 1, style: `assets/npc_sprite_child_girl.jpg`.
- Today: the same girl with the yellow dress as in four other towns.
- Afterwards: together with Pip, see there.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Alma, a harbor child of six: small and round, deep brown skin, short black curls with a coral red hair band, a gap between her front teeth; a sky-blue sailor dress with a white collar that ends above the knees, white knee socks, one of them slipped down, brown buckle shoes.
Pose: both arms spread like the wings of an airship, laughing; both feet on the ground, clearly apart.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: she has braids or a yellow dress.

## 3. Magister Orsolo

- Save as `assets/npc_sprite_magister_orsolo.jpg`; sprite key `magister_orsolo`.
- Image 1, style: `assets/npc_sprite_bertram.jpg`.
- Today: the plain arcanist, whom the player fights in many other battles.
- Afterwards: in `src/data/roster.js` the archetype `magister_orsolo` gets `spriteKey: 'magister_orsolo'`. A portrait would be welcome as well.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Magister Orsolo, keeper of the great orrery, seventy, a tall thin man with a slight stoop: olive skin, long narrow face, sleepless kind gray eyes, a silver goatee, silver hair tied back, a dark blue nightcap-like scholar’s hat with a brass star; a midnight-blue coat with brass gears embroidered at the hem that ends at the knees, a cream waistcoat, dark trousers, soft gray slippers. In his left hand a long staff that ends in a small brass armillary sphere, held upright at his side, away from the legs; in the right hand an open pocket watch.
Pose: upright and offended, he holds up the watch as if somebody were four minutes late.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: he is a wizard with a long white beard and pointed hat, or fat and bald like Bertram.

## 4. Captain Varo

- Save as `assets/npc_sprite_captain_varo.jpg`; sprite key `captain_varo`.
- Image 1, style: `assets/npc_sprite_archon_valerius.jpg`. Image 2, the person: `assets/portrait_varo.jpg`.
- Today: the plain halberdier, line for line the same picture as Warden Malrik and the Storm Halberdiers, although his portrait shows somebody else.
- Afterwards: nothing but the entries in `townspeopleArt.js`: the key `captain_varo` stays the same, and so does his portrait.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Captain Varo as in image 2: forty, broad shoulders, tousled black hair, stubble, a stern, tired look; a crimson breastplate with golden borders, one large golden pauldron, a red cloth draped over the other shoulder that falls down his back only and ends above the knees, dark trousers, steel greaves and boots.
Pose: feet planted, chin up; the right hand holds a long halberd upright beside the body, well away from the legs, the left fist rests on the hip.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: face or armor do not match the portrait, or the cloth hangs in front of a leg.

## 5. Warden Malrik

- Save as `assets/npc_sprite_warden_malrik.jpg`; sprite key `warden_malrik`.
- Image 1, style: `assets/npc_sprite_archon_valerius.jpg`. Image 2, the person: `assets/portrait_malrik.jpg`.
- Today: the same picture as Captain Varo.
- Afterwards: nothing but the entries in `townspeopleArt.js`; the key stays the same.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Warden Malrik as in image 2: fifty, massive, heavier than any other knight; dark hair with gray streaks, a dark iron helm that leaves the face open, a scar on the cheek, clenched jaw; blackened steel armor with heavy pauldrons, brass tubes along the shoulders, a short dark red scarf-cloak that ends at the waist, thick greaves.
Pose: standing broadly like a gate; both hands hold the shaft of a huge square war hammer with golden runes that rests on his right shoulder, its head behind the neck, far away from the legs.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: he could be mistaken for Varo in silhouette, or the hammer stands on the ground in front of him.

## 6. Pip of the Watchtower

- Save as `assets/npc_sprite_watchtower_pip.jpg`; sprite key `watchtower_pip`.
- Image 1, style: `assets/npc_sprite_child_girl.jpg`.
- Today: the girl with the yellow dress from Banaue, in a garrison in the desert.
- Afterwards: in `src/data/towns/watchtowerOutpost.js` the children get `spriteKeys: ['watchtower_pip', 'watchtower_runa']`.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Pip, seven, the smallest Dragoon of the canyon, deliberately without a clear sign whether boy or girl: tiny and determined, warm brown skin, short dark red hair standing up on all sides, a plaster on the nose; a copper cooking pot worn as a helmet with two spoons tied to it as horns, a little blue blanket knotted as a cape that ends at the waist, an oversized sand-colored shirt with a belt, short trousers, dusty knees, laced boots of two different colors.
Pose: knees slightly bent, ready to jump, fists on the hips, utterly convinced; the boots clearly apart.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: the pot covers the eyes, or the child holds a real weapon.

## 7. Runa of the Watchtower

- Save as `assets/npc_sprite_watchtower_runa.jpg`; sprite key `watchtower_runa`.
- Image 1, style: `assets/npc_sprite_child_boy.jpg`.
- Today: the boy with the red vest from Banaue.
- Afterwards: together with Pip, see there.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Runa, eight, also deliberately without a clear sign whether boy or girl: lanky, all knees and elbows, pale brown skin, shoulder-length straight black hair with a blue thread braided into one strand, a calm skeptical look; a faded brick-red canyon tunic with a pattern of small triangles at the hem, wrapped sleeves, long sand-colored trousers tucked into soft boots, a wooden practice spear with a cloth ball instead of a point.
Pose: relaxed, weight on one leg, the harmless spear held upright at the side, away from the legs, the other hand lifted as if to say “wait.”
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: the spear has a blade, or crosses the legs.

## 8. Queen Ysolde, drowned

- Save as `assets/npc_sprite_drowned_queen.jpg`; sprite key `drowned_queen`.
- Image 1, style: `assets/npc_sprite_ysolde.jpg`. Image 2, the person: `assets/cards/card_drowned_queen_card.jpg`.
- Today: a green recoloring of the Tide Sorceress who is summoned in the same battle, so that two of the same stand side by side.
- Afterwards: nothing but the entries in `townspeopleArt.js`; the key stays the same. After the chapter the peaceful Ysolde has her own figure already.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Queen Ysolde before she finds peace, recognizably the woman of image 1 and image 2: very pale, long silver hair that floats as if under water, tired sea-green eyes, a crown of coral and pearls; a torn deep-teal gown with golden borders and wet, heavy sleeves, its skirt open at the front above the knees and longer at the back, thin silver sandals. In her right hand she holds a small bronze bell on a chain, away from the body.
Pose: standing straight and cold, the left hand stretched out as if to keep somebody from leaving.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: she looks like a monster or a zombie, or the skirt hides the legs. The hair may be silver or blue-green, never lilac.

## 9. The Sovereign Core

- Save as `assets/npc_sprite_sovereign_echo.jpg`; sprite key `sovereign_echo`.
- Image 1, style: `assets/npc_sprite_archon_valerius.jpg`. Image 2, the person: `assets/cards/card_sovereign_core_card.jpg`.
- Today: the knight of the Drowned Guards, dyed yellow.
- Afterwards: nothing but the entries in `townspeopleArt.js`; the key stays the same.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
The guardian of the first crown, a suit of ancient ceremonial armor with nobody inside: tall and slender, pale gold and ivory plates with fine engraved rings; where the chest should be, two brass rings turn around a bright hexagonal crystal of warm white light as in image 2; a smooth mask without a mouth, a crown of seven floating golden points above it; between the plates one sees dark blue emptiness with a few stars; long narrow greaves and pointed iron shoes.
Pose: perfectly upright, calm, arms a little spread, the palms open like scales; the legs a foot’s width apart.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: it looks like a robot or a man in armor, or loose points of light float around it (the game would cut them off).

## 10. Echo of the First Falconer

- Save as `assets/npc_sprite_first_falconer.jpg`; sprite key `first_falconer`.
- Image 1, style: `assets/npc_sprite_sky_queen.jpg`. Image 2, the person: `assets/cards/card_first_falconer_card.jpg`.
- Today: the forest ranger, dyed gold all over.
- Afterwards: nothing but the entries in `townspeopleArt.js`; the key stays the same. Do not take anything from Tala’s own design: this is the first of all falconers, not a second Tala.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
The First Falconer of the highlands, a memory made of light, the person of image 2, but without the eagle: a strong man of the mountains with brown skin, short dark hair under a head band with three upright feathers, a collar of golden feathers around the shoulders, a pale gold cloak that falls down his back only; an ivory tunic with golden woven diamond patterns that ends above the knees, a broad woven belt, wrapped calves, soft golden boots; a leather falconer’s glove on the raised left arm, the right hand empty and open. All colors are warm ivory and gold, as if lit from inside, but with firm ink outlines and no transparent parts.
Pose: proud and friendly, the gloved arm lifted as if an eagle were about to land; feet firmly apart.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: the figure looks like Tala, wears a feathered war bonnet, or has an eagle on it.

## 11. Tilda

- Save as `assets/npc_sprite_tilda.jpg`; sprite key `tilda`.
- Image 1, style: `assets/npc_sprite_oswin.jpg`.
- Today: she does not exist yet; the story would have to use a recolored ranger.
- Afterwards: a new entry; nobody uses the key yet. A portrait in the style of `assets/portrait_oswin.jpg` belongs to it.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Tilda, eighty, small, round and sturdy: rosy light skin with laugh lines, white hair in a loose bun with a pencil in it, lively dark eyes; a moss-green travel coat with many mended pockets that ends at the knees, a mustard-yellow scarf, thick gray stockings, heavy walking shoes; on her left arm a small basket with yellow pears, held high at the side.
Pose: she has just arrived, one hand on the hip, head tilted, half scolding and half laughing.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: she looks like Lola Sabel or Maud, or the basket hangs in front of the legs.

## 12. Arch-Mage Ignis

- Save as `assets/npc_sprite_arch_mage_ignis.jpg`; sprite key `arch_mage_ignis`.
- Image 1, style: `assets/npc_sprite_ansgar.jpg`.
- Today: the ordinary Synod Pyromancer, several of whom stand around him.
- Afterwards: in `src/data/roster.js` his archetype and in `src/data/chapters.js` his line get `spriteKey: 'arch_mage_ignis'`.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Arch-Mage Ignis, sixty, gaunt and vain: copper-brown skin, shaved head, thin black mustache and pointed beard, eyebrows painted like flames; a stiff high collar of black iron plates, a sleeveless ember-orange and charcoal robe, slit at both sides and ending at mid-calf, black metal bracers, pointed iron shoes. In the right hand a short black iron scepter with a cage in which a small orange flame burns, held high at the side.
Pose: theatrical, the free arm swept back, chin raised, as if waiting for applause; feet apart.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: he wears a hood, or the flame has loose sparks around it.

## 13. Captain Brass

- Save as `assets/npc_sprite_captain_brass.jpg`; sprite key `captain_brass`.
- Image 1, style: `assets/npc_sprite_captain_reyna.jpg`.
- Today: an ordinary Crimson Lancer in armor, on a pier, as a pirate captain.
- Afterwards: in `src/data/roster.js` the archetype `corsair_captain` and in `src/data/chapters.js` his line get `spriteKey: 'captain_brass'`.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Captain Brass, fifty-five, a barrel of a man: sunburned skin, huge ginger whiskers, one brass tooth in a broad grin, a brass-rimmed monocle; a wine-red naval coat with far too many brass buttons that ends at the knees, unbuttoned over a big belly in a cream shirt, a black two-cornered hat with a brass rose, white breeches, black boots with turned-down tops; a short thick brass pistol in the right hand, pointing up.
Pose: chest out, the pistol raised as if to start a race, the left thumb in the belt.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: the coat is so blue-red that it comes close to magenta: it has to be a warm, brownish red.

## 14. Bo of the bastion

- Save as `assets/npc_sprite_stormwall_bo.jpg`; sprite key `stormwall_bo`.
- Image 1, style: `assets/npc_sprite_child_boy.jpg`.
- Today: the girl with the yellow dress from Banaue, under lightning.
- Afterwards: in `src/data/towns/stormwallBastion.js` the children get `spriteKeys: ['stormwall_bo', 'stormwall_liv']`.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Bo, a bastion child of seven: chubby, very fair skin with red cheeks, white-blond hair cut like a bowl; an oversized yellow oilcloth rain jacket with a brass clasp that ends at the hips, dark blue knitted trousers, big black rubber-like boots, a knitted gray scarf that the wind blows backward, in one hand a paper windmill on a stick, held high.
Pose: leaning into the wind, one arm stretched out like a windmill’s blade; the boots wide apart.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: the scarf crosses the legs, or the child looks like Tam (flat cap).

## 15. Liv of the bastion

- Save as `assets/npc_sprite_stormwall_liv.jpg`; sprite key `stormwall_liv`.
- Image 1, style: `assets/npc_sprite_child_girl.jpg`.
- Today: the boy with the red vest from Banaue.
- Afterwards: together with Bo, see there.

```text
Paint one single full-body character for a storybook role-playing game, by the same painter as image 1: traditional watercolor with a thin, uneven dark sepia ink outline, soft shading, chibi proportions about three heads high, a clear, readable face. Wide format 16:9, 1344 x 756. The background is one perfectly flat pure magenta, hex FF00FF, without gradient, ground or shadow.
Liv, a bastion child of nine: tall for her age, light brown skin, a long black plait over the shoulder, serious eyebrows and a small smile; a slate-blue felt dress with copper buttons over gray leggings, the dress ending above the knees, a brown leather apron belt with a tiny wrench, sturdy brown lace-up boots, copper goggles without lenses pushed up on the forehead.
Pose: one finger raised, listening and counting, the other hand on the belt; feet apart.
The figure stands exactly in the middle and fills 64 percent of the picture’s height: its highest point is 20 percent from the top, the soles are 84 percent from the top. Three-quarter view, facing right. Both legs are completely visible from the knees down and stand slightly apart, with magenta between them; nothing hangs or is held in front of the legs. All outlines are closed. No pink, purple or magenta in hair, clothes, things or light. No text.
```

Reject it if: she looks like Wren, who also wears goggles: Liv’s are toy-like, and she has no scarf.

## Accept or reject, for every figure

- [ ] One figure, completely in the picture, nothing else, no ground, no shadow.
- [ ] The magenta is the same everywhere, right up to the ink line; none of it is in the clothes.
- [ ] It faces right, and both feet stand on the same line, a foot’s width apart or a little more.
- [ ] Covering everything above the knee with a hand, one still sees two separate legs.
- [ ] As a black silhouette it cannot be mistaken for anybody else in the same town.
- [ ] Beside image 1 the head has the same size, and the ink line the same width.

## From picture to person

- `src/data/townspeopleArt.js` has four lists that need an entry with the new key: `TOWNSPEOPLE_SHEETS` (the file), `TOWNSPEOPLE_FIGURES` (`x0`, `x1`: the columns around the figure; `head`: left, top and size of the square around the head; `feet`: the middle between the feet), `TOWNSPEOPLE_CAST`, and `TOWNSPEOPLE_RIGS` (the outlines of both legs in percent of the cut-out picture; copy a neighbor with the same clothes and correct it).
- With a portrait of 512 × 512 pixels, `assets/portrait_<key>.jpg`, also `TOWNSPEOPLE_PORTRAITS`. Without one the game shows the head of the figure.
- `TOWNSPEOPLE_CAST` is spread into `CAST` last, so an entry there replaces an older one with the same key. A figure with a new key also has to be named where the person appears: see “Afterwards” above.
- `node --test tests/sprite-cast.test.mjs` checks files, keys, both legs, and that nobody in a town shares a figure.
- Then look at the figure walking: `node tools/look-at-town.mjs <city id> <folder> bare put,<x>,<y> wait,900 shot,a`.

## Who shares a figure today

| Figure | Worn by |
| --- | --- |
| `child_boy`, `child_girl` | the two children of five towns: Isko and Luz (Banaue), Pip and Alma (Port Solis), Nilo and Wisp (Mist-Hollow), Bo and Liv (Stormwall), Pip and Runa (Watchtower). With the fifteen, only Banaue and Mist-Hollow still share them |
| `halberdier` | Captain Varo, Warden Malrik, Storm Halberdier, Aether Valkyrie |
| `arcanist` | Magister Orsolo, Arch-Mage Ignis, Synod Pyromancer, Mist Arcanist, Sky-Alchemist |
| `knight` | The Sovereign Core, Drowned Guard, Anchor Sentinel, Forge-Guard Captain |
| `hooded_sage` | Synod Acolyte, Chrono Monk |
| `ranger` | Echo of the First Falconer, Sky Poacher, Imperial Marksman |
| `sorceress` | the drowned Queen Ysolde, Tide Sorceress |
| `pikeman` | Dock Reaver, Stormwall Sapper |
| `soldier` | Crimson Lancer, Captain Brass |

## Who has no painted portrait

They have a figure of their own, and the game shows its head enlarged. In the order in which a portrait would help (512 × 512, cream paper, like `assets/portrait_suri.jpg`):

- Dalisay, Bayani, Nila the water carrier (`banaue_dalisay`, `banaue_bayani`, `banaue_nila`): the planned story “The Crooked Stripe” is theirs
- Marisol and Old Benno (`marisol`, `benno`)
- Dragoon Hale, Dragoon Senna, Lookout Osk (`dragoon_hale`, `dragoon_senna`, `osk`)
- Wick of the stairs, Odile, Bertram, Ansel (`obs_wick`, `odile`, `bertram`, `obs_ansel`)
- Osric, Tam, Brother Ansgar (`osric`, `tam`, `ansgar`)
- Bram the pilgrim, Pell the pupil, Sage Tamsin (`mist_bram`, `mist_pell`, `tamsin`)
- Jory, Smith Bram and Ansel of the Watchtower, Brenna (`jory`, `bram_smith`, `ansel_wt`, `brenna`)
- Hanna, Nando, Teo the porter, Ines (`hanna`, `nando`, `solis_porter`, `ines`)
- Signe, Holt, Mirabel (`signe`, `holt`, `mirabel`)
- the children, and all enemies without a name

## After the fifteen

- Aether Valkyrie, Forge-Guard Captain, Anchor Sentinel, Tempest Harpy, Stormwall Sapper, Sky-Alchemist, Chrono Monk: each has a splendid card in `assets/cards`, and stands on the battlefield as a recolored soldier.
- Edda, Marta’s guest in the planned story “One Bed Left”: tall, gray braid, ink on her cuffs, a large umbrella.
- Nobody may stand in an area and in the city’s first painting at the same time, and nobody is idle. Each new area needs two to four residents of its own. The most wanted: the harbor master of Sky-Dock Nine (often mentioned, never seen), the ferryman of the fen, the keeper of the roost, the cook at the Kettle, the librarian, the tea seller of the canyon, the lantern maker, the lighthouse keeper.
- A young haribon sitting, in two poses, for the roost and for the fence in Banaue.
