// What the company picks up on a voyage of The Endless Sky. A keepsake changes a rule, not a number. This is the catalog; what
// each one does inside a battle stands in src/battle/tale.js, and what works on the chart or at the card table in src/voyage.
//
// rarity    common | uncommon | rare | great
// icon      a painted icon of PAINTED_ITEM_ICONS, used by no other keepsake
// acts      where it works: 'battle', 'duel' or 'voyage' (before, between and after battles)
// goesWith  keepsakes it is at its best with, for the small line under an offer

export const KEEPSAKES = {
  // === PUSHING ===
  rude_wind: { name: 'The Rude Wind', icon: 'gale_rune', rarity: 'common', acts: 'battle', text: 'Basic strikes push the foe one tile.', goesWith: ['buttered_deck', 'row_of_dominoes'] },
  row_of_dominoes: { name: 'The Row of Dominoes', icon: 'ivory_triad_deck', rarity: 'uncommon', acts: 'battle', text: 'Whoever is pushed into somebody pushes them on.', goesWith: ['rude_wind', 'buttered_deck'] },
  pocket_cliff: { name: 'A Cliff in Your Pocket', icon: 'focus_rune', rarity: 'uncommon', acts: 'battle', text: 'Whoever you push falls two steps deeper than there are.', goesWith: ['rude_wind'] },
  dancing_shoes: { name: 'The Dancing Shoes', icon: 'sky_scout_boots', rarity: 'common', acts: 'battle', text: 'Every foe you push brings your next turn closer.', goesWith: ['rude_wind', 'row_of_dominoes'] },
  buttered_deck: { name: 'The Buttered Deck', icon: 'tidal_pearl', rarity: 'uncommon', acts: 'battle', text: 'Whoever is pushed slides until something stops them.', goesWith: ['rude_wind', 'row_of_dominoes'] },

  // === FIRE ===
  friendly_flame: { name: 'The Friendly Flame', icon: 'ember_rune', rarity: 'rare', acts: 'battle', text: 'Fire and powder heal your heroes instead of hurting them.', goesWith: ['ships_cook', 'long_candle'] },
  ships_cook: { name: 'The Ship’s Cook', icon: 'flintlock_saber', rarity: 'common', acts: 'battle', text: 'Two more powder kegs stand near the foes.', goesWith: ['friendly_flame'] },
  long_candle: { name: 'The Long Candle', icon: 'birch_lantern_staff', rarity: 'common', acts: 'battle', text: 'Fire on the ground never goes out.', goesWith: ['friendly_flame', 'painters_boots'] },
  painters_boots: { name: 'The Painter’s Boots', icon: 'gale_ranger_jerkin', rarity: 'uncommon', acts: 'battle', text: 'A hero who walks three tiles or more leaves a trail of fire.', goesWith: ['friendly_flame', 'long_candle'] },

  // === TIME ===
  stolen_minute: { name: 'The Stolen Minute', icon: 'chrono_pocketwatch', rarity: 'uncommon', acts: 'battle', text: 'The fastest foe wakes up one whole turn late.', goesWith: ['broken_hourglass'] },
  after_you: { name: 'After You', icon: 'sovereign_signet', rarity: 'common', acts: 'battle', text: 'A hero who does nothing lets the nearest friend go first.', goesWith: [] },
  broken_hourglass: { name: 'The Broken Hourglass', icon: 'gale_turbine_ring', rarity: 'uncommon', acts: 'battle', text: 'Basic strikes steal 10 CT. Every CT you take from a foe is yours.', goesWith: ['stolen_minute'] },
  twelve_oclock: { name: 'Twelve O’Clock', icon: 'astral_crown_signet', rarity: 'rare', acts: 'battle', text: 'When the twelfth turn of a battle begins, everybody’s clock strikes. All heroes act.', goesWith: [] },
  loud_toast: { name: 'The Loud Toast', icon: 'starlight_elixir', rarity: 'common', acts: 'voyage', text: 'Valor left over at the end is there again in the next battle.', goesWith: ['empty_throne'] },
  empty_throne: { name: 'The Empty Throne', icon: 'sovereign_sunplate', rarity: 'rare', acts: 'battle', text: 'Sovereign Union costs 60 Valor instead of 100, and heals nobody.', goesWith: ['empty_pockets', 'loud_toast'] },

  // === WHEN SOMEBODY FALLS ===
  empty_chair: { name: 'The Empty Chair', icon: 'valor_medal', rarity: 'rare', acts: 'battle', text: 'While a hero is down, the others deal 30% more and move one tile further.', goesWith: ['dramatic_exit', 'understudy'] },
  hat_on_a_stick: { name: 'A Hat on a Stick', icon: 'shadow_broker_cloak', rarity: 'uncommon', acts: 'battle', text: 'The first blow that would fell your captain hits only the hat.', goesWith: [] },
  dramatic_exit: { name: 'The Dramatic Exit', icon: 'phoenix_feather', rarity: 'uncommon', acts: 'battle', text: 'A hero who falls goes off like a powder keg. Only foes mind.', goesWith: ['empty_chair', 'understudy'] },
  understudy: { name: 'The Understudy', icon: 'traveler_tunic', rarity: 'rare', acts: 'battle', text: 'The first time a hero falls, the one who rests steps in.', goesWith: ['empty_chair', 'dramatic_exit'] },

  // === TOGETHER ===
  long_rope: { name: 'The Long Rope', icon: 'harbor_brigandine', rarity: 'uncommon', acts: 'battle', text: 'Friends in the same row or column count as standing side by side.', goesWith: ['everybodys_elbow', 'matching_scarves'] },
  matching_scarves: { name: 'Matching Scarves', icon: 'sanctuary_cloak', rarity: 'common', acts: 'battle', text: 'Healing one hero heals the neighbors by half.', goesWith: ['long_rope'] },
  everybodys_elbow: { name: 'Everybody’s Elbow', icon: 'rose_greatsword', rarity: 'rare', acts: 'battle', text: 'Every hero beside you joins your single strikes with half a blow.', goesWith: ['long_rope'] },
  weathervane: { name: 'The Weathervane with Opinions', icon: 'wind_shaper_mantle', rarity: 'uncommon', acts: 'voyage', text: 'Before each battle you choose the weather.', goesWith: ['thunder_in_a_jar', 'moon_in_a_bucket'] },
  thunder_in_a_jar: { name: 'Thunder in a Jar', icon: 'tempest_rune', rarity: 'uncommon', acts: 'battle', text: 'In the rain basic strikes jump on to the next foe.', goesWith: ['weathervane'] },
  moon_in_a_bucket: { name: 'The Moon in a Bucket', icon: 'constellation_mantle', rarity: 'uncommon', acts: 'battle', text: 'During an eclipse your skills cost 6 MP less.', goesWith: ['weathervane'] },

  // === BUTTONS AND CARDS ===
  misers_bell: { name: 'The Miser’s Bell', icon: 'wind_bell_charm', rarity: 'uncommon', acts: 'battle', text: 'Your heroes deal 1% more for every 4 buttons you own, at most 30%.', goesWith: ['bookkeepers_delight'] },
  empty_pockets: { name: 'Empty Pockets', icon: 'worn_sky_knife', rarity: 'uncommon', acts: 'battle', text: 'With fewer than 5 buttons, every battle starts with 60 Valor.', goesWith: ['empty_throne'] },
  two_of_a_kind: { name: 'Two of a Kind', icon: 'gilded_triad_deck', rarity: 'rare', acts: 'voyage', text: 'You may lay two cards before a battle.', goesWith: ['obliging_shadow'] },
  obliging_shadow: { name: 'The Obliging Shadow', icon: 'siphon_rune', rarity: 'uncommon', acts: 'voyage', text: 'A laid figure that is still standing at the end does not fall asleep.', goesWith: ['two_of_a_kind'] },
  ace_up_a_sleeve: { name: 'An Ace up the Sleeve', icon: 'gamblers_dice', rarity: 'common', acts: 'battle', text: 'The first critical strike of each battle embroiders your weakest card.', goesWith: [] },
  upside_down_table: { name: 'The Upside-Down Table', icon: 'astral_tarot_deck', rarity: 'rare', acts: 'duel', text: 'In duels the smaller number always wins.', goesWith: [] },
  nailed_card: { name: 'The Nailed Card', icon: 'dragon_talon_lance', rarity: 'uncommon', acts: 'duel', text: 'Nobody can turn the card you lay in the middle.', goesWith: [] },
  nearly_the_same: { name: 'Nearly the Same', icon: 'relic_deck_dorian', rarity: 'rare', acts: 'duel', text: 'In duels numbers that differ by one count as equal, for you.', goesWith: [] },

  // === THE ONES PEOPLE TALK ABOUT ===
  rule_of_same: { name: 'The Rule of Same', icon: 'sovereign_rune', rarity: 'great', acts: 'battle', text: 'Foes with exactly the same health share every wound.', goesWith: [] },
  bookkeepers_delight: { name: 'The Bookkeeper’s Delight', icon: 'vespera_codex_staff', rarity: 'rare', acts: 'battle', text: 'A blow whose forecast ends in 0 counts double.', goesWith: ['misers_bell'] },
  honest_duelist: { name: 'The Honest Duelist', icon: 'knight_longsword', rarity: 'uncommon', acts: 'battle', text: 'Your heroes strike hardest face to face. From behind they feel silly.', goesWith: [] },
  polite_ghost: { name: 'The Polite Ghost’s Slippers', icon: 'vespera_eclipse_veil', rarity: 'uncommon', acts: 'battle', text: 'Your heroes walk through foes.', goesWith: ['painters_boots'] },
  parrots_beak: { name: 'The Parrot’s Beak', icon: 'hawk_feather_charm', rarity: 'great', acts: 'battle', text: 'When a foe’s skill hits a hero, that hero may say it back. Once.', goesWith: [] },
  white_handkerchief: { name: 'The White Handkerchief', icon: 'tideweave_robe', rarity: 'common', acts: 'battle', text: 'Foes below 15% health give up.', goesWith: [] },
  big_spoon: { name: 'The Big Spoon', icon: 'healing_draught', rarity: 'common', acts: 'battle', text: 'Things from the pouch are enough for everybody nearby.', goesWith: ['long_rope'] },
  other_hat: { name: 'The Captain’s Other Hat', icon: 'haribon_windcoat', rarity: 'rare', acts: 'voyage', text: 'A second hero’s captain aura counts as well.', goesWith: [] },
  cracked_compass: { name: 'The Cracked Compass', icon: 'corsair_spyglass', rarity: 'common', acts: 'voyage', text: 'Once per region you may sail to any stop of the next column.', goesWith: [] },
  heavy_crown: { name: 'The Heavy Crown', icon: 'first_falconer_crown', rarity: 'great', acts: 'battle', text: 'You deal 20% more and lay one more card. Campfires no longer heal.', goesWith: ['two_of_a_kind'] },
  glass_kampilan: { name: 'The Glass Kampilan', icon: 'starlight_kampilan', rarity: 'great', acts: 'battle', text: 'You deal three quarters more. You have a quarter less health.', goesWith: ['hat_on_a_stick'] },
};
for (const [id, keepsake] of Object.entries(KEEPSAKES)) keepsake.id = id;
