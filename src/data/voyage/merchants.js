// Who sells what in The Endless Sky. Everything is paid in buttons, because the children count in buttons.

export const MERCHANTS = [
  { id: 'mina', name: 'Mina', title: 'The Shop in the Hull of a Ship', line: '“Everything is from a wreck. Not from this wreck. This one is fine.”' },
  { id: 'lysa', name: 'Lysa', title: 'The Shop at the End of the Rope', line: '“Mind the drop. The drop is not for sale.”' },
  { id: 'juno', name: 'Juno', title: 'The Shop That Is Closing', line: '“Closing down! Everything must go! I have been closing for nineteen years.”' },
  { id: 'qm_hal', name: 'Quartermaster Hal', title: 'The Shop with a Form', line: '“Sign here. And here. That one was a receipt for the pen.”' },
];

export const PRICES = {
  keepsake: { common: 40, uncommon: 60, rare: 90 }, // a great one is never for sale
  card: { 1: 15, 2: 25, 3: 45, 4: 70, 5: 110 },
  supply: { healing_draught: 12, remedy_herb: 8, aether_phial: 14, gale_draught: 16, phoenix_feather: 30 },
  soup: 15,
};
export const SHELF = { keepsakes: 3, cards: 3, supplies: 2 };
export const SOUP_HEAL = 0.2;
export const CARD_BUYBACK = 10; // what a merchant pays for a card the company lets go
