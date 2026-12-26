const CUTTER = 5; // counts up when the tool itself cuts differently, so that every town is cut again

/** What moves uncovers all that is behind it, so that has to be painted completely. */
export const uncovers = ({ spin, flutter, float, swing }) => !!(spin || flutter || float || swing);

/** A short fingerprint of everything in a scene that its cut pictures depend on; see tools/cut-town.mjs. */
export function stampOf({ ground, groundEdge, rim, things, waters = [], erase, patches, clouds }) {
  const outlines = things.map((thing) => {
    const { base, shape, holes, edge, fine, beyond, patches: own } = thing;
    return [base, shape, holes, edge, uncovers(thing), ...(fine ? ['fine'] : []), ...(beyond ? [beyond] : []), ...(own ? [own] : [])];
  });
  // Browser and Node may differ in the last digits of a calculated outline.
  const rounded = (key, value) => (typeof value === 'number' ? Math.round(value * 1000) / 1000 : value);
  const scene = [CUTTER, ground, groundEdge, rim, outlines, waters.map(({ shape }) => shape), erase, patches, ...(clouds ? [clouds] : [])];
  const text = JSON.stringify(scene, rounded);
  let sum = 5381;
  for (let i = 0; i < text.length; i++) sum = (sum * 33 + text.charCodeAt(i)) % 4294967291;
  return sum.toString(36);
}
