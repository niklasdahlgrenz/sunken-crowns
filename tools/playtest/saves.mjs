// The campaign of the real game under Node. A saved game is the text that the game itself writes into a slot, so a
// battle of the lab starts from exactly what a player would load.

import { CampaignState } from '../../src/state.js';

const SLOT = 1;

/** Runs `use` while the browser storage holds nothing but this save, and returns what the save says afterwards. */
function withSlot(text, use) {
  let content = text;
  const isSlot = (key) => key.endsWith(`_slot_${SLOT}`);
  const storage = {
    getItem: (key) => (isSlot(key) ? content : null),
    setItem: (key, value) => {
      if (isSlot(key)) content = value;
    },
    removeItem: () => {},
  };
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
  try {
    use();
  } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  }
  return content;
}

/** A new game, as after pressing New Game. Nothing in the lab is ever autosaved. */
export function startCampaign() {
  let campaign;
  withSlot(null, () => (campaign = new CampaignState()));
  campaign.persist = false;
  return campaign;
}

/** The campaign as the text of a save slot, without the time it was saved at. */
export function saveCampaign(campaign) {
  const text = withSlot(null, () => campaign.saveCopy(SLOT));
  return JSON.stringify({ ...JSON.parse(text), savedAt: 0 });
}

/** Opens what saveCampaign() returned. */
export function loadCampaign(text) {
  let campaign;
  let isOpen = false;
  withSlot(text, () => {
    campaign = new CampaignState();
    isOpen = campaign.load(SLOT);
  });
  if (!isOpen) throw new Error('The saved campaign cannot be opened');
  campaign.persist = false;
  return campaign;
}
