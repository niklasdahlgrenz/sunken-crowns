// What the heroes of The Endless Sky carry. In a tale they are as strong as the tale needs: the same for every player, whatever the
// campaign has made of them. This is the ruler everything else is measured with, so turn any other dial first.

/** The level of every hero, by region. */
export const REGION_LEVELS = [5, 7, 9];

/** By hero and region: weapon, armor, accessory. */
export const TELLERS_KIT = {
  tala: [['iron_kampilan', 'sky_scout_tunic', null], ['wind_kampilan', 'gale_ranger_jerkin', null], ['wind_kampilan', 'gale_ranger_jerkin', 'eagle_eye_monocle']],
  kaelen: [['flintlock_saber', 'sky_scout_tunic', null], ['crimson_trigger', 'rabanastre_vest', null], ['smugglers_repeater', 'rabanastre_vest', 'corsair_spyglass']],
  astrid: [['knight_longsword', 'vanguard_halfplate', null], ['rose_greatsword', 'rose_plate_mail', null], ['rose_greatsword', 'rose_plate_mail', 'aegis_signet']],
  lucian: [['steel_dragon_lance', 'highland_chainmail', null], ['dragon_talon_lance', 'dragonscale_cuirass', null], ['dragon_talon_lance', 'dragonscale_cuirass', 'valor_medal']],
  elowen: [['birch_lantern_staff', 'sanctuary_cloak', null], ['sun_chalice_staff', 'constellation_mantle', null], ['sun_chalice_staff', 'constellation_mantle', 'amber_focus_ring']],
  corvus: [['charred_ruby_staff', 'sanctuary_cloak', null], ['mistglass_staff', 'constellation_mantle', null], ['mistglass_staff', 'constellation_mantle', 'amber_focus_ring']],
  vaan: [['knight_longsword', 'sky_scout_tunic', null], ['mythril_blade', 'rabanastre_vest', null], ['mythril_blade', 'rabanastre_vest', 'hawk_feather_charm']],
  dorian: [['ivory_triad_deck', 'sky_scout_tunic', null], ['gilded_triad_deck', 'rabanastre_vest', null], ['gilded_triad_deck', 'rabanastre_vest', 'wind_bell_charm']],
};
