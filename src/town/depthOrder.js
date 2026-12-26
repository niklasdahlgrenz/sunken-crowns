import { heightAlong } from './perspective.js';
import { asList } from './sheet.js';

// Who is in front of whom. Every thing of a town is drawn at its `base`, every figure at its y. That is right for a tree
// or a post, but the foot of a fence or a wall runs at an angle through the painting: whoever stands below that line is
// in front of it, whoever stands above it is behind, whatever `base` says. Otherwise stray legs stick out below a wall.

const OVERHANG = 3.2; // percent: an outline that ends this far above `base` hangs in the air, like the crown of a tree
const ELBOW = 1.4; // how far a figure reaches to both sides, in percent

/** Where the vertical line at `x` enters and leaves an outline: [top, bottom], or null beside it. */
function crossOutline(shape, x) {
  // Every figure asks this of every thing near it in every frame, so nothing is created for the corners in between.
  let top = Infinity;
  let bottom = -Infinity;
  let from = shape[shape.length - 1];
  for (const to of shape) {
    const [start, end] = from[0] <= to[0] ? [from, to] : [to, from];
    from = to;
    if (x < start[0] || x > end[0]) continue;
    const isUpright = start[0] === end[0];
    const y = isUpright ? start[1] : start[1] + ((end[1] - start[1]) * (x - start[0])) / (end[0] - start[0]);
    top = Math.min(top, y, isUpright ? end[1] : y);
    bottom = Math.max(bottom, y, isUpright ? end[1] : y);
  }
  return top <= bottom ? [top, bottom] : null;
}

export class DepthOrder {
  /** `things` as in data/townScenes.js; a shape may consist of several outlines. */
  constructor(things) {
    this.things = things.map(({ base, shape, foot }) => {
      const outlines = asList(shape);
      const xs = outlines.flat().map(([x]) => x);
      return { base, foot, outlines, left: Math.min(...xs), right: Math.max(...xs) };
    });
  }

  /** The y where a thing touches the ground at `x`. */
  static footOf({ base, foot, outlines, left, right }, x) {
    if (foot) return heightAlong(foot, x);
    const inside = Math.min(right, Math.max(left, x));
    const bottom = Math.max(...outlines.map((outline) => crossOutline(outline, inside)?.[1] ?? -Infinity));
    return base - bottom > OVERHANG ? base : Math.min(base, bottom);
  }

  /** The renderOrder of a figure. `isInside`: it belongs into the thing it stands in, such as a stall. */
  of(x, y, isInside = false) {
    let [above, below] = [-Infinity, Infinity]; // the nearest things behind and in front of it
    for (const thing of this.things) {
      if (x < thing.left - ELBOW || x > thing.right + ELBOW) continue;
      const isInFront = y > DepthOrder.footOf(thing, x) || (isInside && this.holds(thing, x, y));
      if (isInFront) above = Math.max(above, thing.base);
      else below = Math.min(below, thing.base);
    }
    // Never let a background angled wall with a higher `base` push a figure in front of a closer foreground blocker (`below`).
    if (below < Infinity && y >= below) return below - 0.02 + y * 0.0001;
    if (above > -Infinity && y <= above) {
      const pushed = above + 0.01 + y * 0.0001;
      return below < Infinity && pushed >= below ? below - 0.02 + y * 0.0001 : pushed;
    }
    return y;
  }

  holds({ outlines }, x, y) {
    return outlines.some((outline) => {
      const span = crossOutline(outline, x);
      return span && y >= span[0] && y <= span[1] + 1;
    });
  }

  /** How much of somebody standing at (x, y) is behind things, 0..1. `head` is the y of the top of the head. */
  coverAt(x, y, head) {
    const order = this.of(x, y);
    const parts = [0.3, 0.6, 0.85].map((share) => y + (head - y) * share);
    const hidden = parts.filter((part) => this.things.some((thing) => thing.base > order && this.holds(thing, x, part)));
    return hidden.length / parts.length;
  }
}
