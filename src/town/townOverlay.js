// Everything written over a living town, on small slips of paper: the name of whoever is close, what [E] would do, what
// people say, and the name of the town on arrival. Until the town stands, its painting covers the stage.

const BUBBLES = 3;
const GAP = 6; // pixels between two slips
const MARGIN = 8; // and between a slip and the edge of the stage
const TAIL_ROOM = 18; // the tail of a bubble stays this far from its corners

// A fine line that ends in two scrolls, drawn from the middle outward.
const FLOURISH = `
  <svg class="town-title-line" viewBox="0 0 400 24" aria-hidden="true">
    <g><path pathLength="1" d="M188 12 C150 12 140 4 112 4 C92 4 88 19 101 19 C111 19 111 9 102 10"/>
    <path pathLength="1" d="M128 5.4 C96 10 60 12 4 12"/></g>
    <g transform="translate(400 0) scale(-1 1)"><path pathLength="1" d="M188 12 C150 12 140 4 112 4 C92 4 88 19 101 19 C111 19 111 9 102 10"/>
    <path pathLength="1" d="M128 5.4 C96 10 60 12 4 12"/></g>
    <path class="town-title-gem" d="M200 6 L206 12 L200 18 L194 12 Z"/>
  </svg>`;

const touches = (a, b) =>
  a.left < b.left + b.width + GAP && b.left < a.left + a.width + GAP &&
  a.top < b.top + b.height + GAP && b.top < a.top + a.height + GAP;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/** The place closest to `box` that lies on the stage and touches none of the boxes in `taken`. */
export function findRoom(box, taken, stage) {
  const { width, height } = box;
  const moveTo = (left, top) => ({
    left: clamp(left, MARGIN, Math.max(MARGIN, stage.width - width - MARGIN)),
    top: clamp(top, MARGIN, Math.max(MARGIN, stage.height - height - MARGIN)),
    width,
    height,
  });
  const wanted = moveTo(box.left, box.top);
  if (!taken.some((other) => touches(wanted, other))) return wanted;
  const lefts = [box.left, ...taken.flatMap((other) => [other.left - width - GAP, other.left + other.width + GAP])];
  const tops = [box.top, ...taken.flatMap((other) => [other.top - height - GAP, other.top + other.height + GAP])];
  let best = wanted;
  let shortest = Infinity;
  for (const left of lefts) {
    for (const top of tops) {
      const place = moveTo(left, top);
      const way = Math.hypot(place.left - box.left, place.top - box.top);
      if (way >= shortest || taken.some((other) => touches(place, other))) continue;
      [best, shortest] = [place, way];
    }
  }
  return best;
}

function createElement(className, parent, tag = 'div') {
  const element = document.createElement(tag);
  element.className = className;
  parent.append(element);
  return element;
}

/** Takes an element away as soon as its CSS transition or animation has ended (with a safety timer). */
function removeWhenDone(element) {
  const timer = setTimeout(() => element.remove(), 1400);
  Promise.allSettled(element.getAnimations().map((animation) => animation.finished)).then(() => {
    clearTimeout(timer);
    element.remove();
  });
}

/** One slip of paper that hangs above a point, or below it, and gives way to the others. */
class Slip {
  constructor(className, parent, isBelow = false) {
    this.root = createElement(`town-slip ${className}`, parent);
    this.isBelow = isBelow;
    this.key = null;
    this.shift = null; // how far it had to give way, in pixels
  }

  /** `fill` writes the slip; it runs only when `key` changes (resets shift so reused slots don't jump). */
  write(key, fill) {
    if (key === this.key) return;
    this.key = key;
    this.shift = null;
    fill();
    this.width = this.root.offsetWidth;
    this.height = this.root.offsetHeight;
  }

  hide() {
    this.root.classList.remove('show');
    this.shift = null;
  }

  place(x, y, taken, stage, share) {
    const { width, height } = this;
    const wanted = { left: x - width / 2, top: this.isBelow ? y : y - height, width, height };
    const room = findRoom(wanted, taken, stage);
    const goal = { x: room.left - wanted.left, y: room.top - wanted.top };
    // It slides aside instead of jumping, except when it has only just appeared.
    this.shift = this.shift
      ? { x: this.shift.x + (goal.x - this.shift.x) * share, y: this.shift.y + (goal.y - this.shift.y) * share }
      : goal;
    const [left, top] = [wanted.left + this.shift.x, wanted.top + this.shift.y];
    this.root.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    this.root.style.setProperty('--tail', `${clamp(x - left, TAIL_ROOM, width - TAIL_ROOM).toFixed(1)}px`);
    this.root.classList.toggle('astray', Math.abs(this.shift.y) > height * 0.6);
    this.root.classList.add('show');
    taken.push(room);
  }
}

export class TownOverlay {
  constructor(stage, { onPickPin = null, onUse = null } = {}) {
    this.stage = stage;
    this.onPickPin = onPickPin;
    this.root = createElement('town-overlay', stage);
    this.pinsLayer = createElement('town-pins', this.root);
    this.pins = new Map();
    this.pinsLayer.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('.town-pin');
      if (!btn || !this.onPickPin) return;
      e.stopPropagation();
      this.onPickPin(btn.dataset.pinId);
    });
    this.words = createElement('town-words', this.root);
    this.plate = new Slip('town-plate', this.words);
    this.name = createElement('town-plate-name', this.plate.root);
    this.role = createElement('town-plate-role', this.plate.root);
    this.tag = createElement('town-plate-tag', this.plate.root);
    this.prompt = new Slip('town-prompt', this.words, true);
    this.promptKey = createElement('town-key', this.prompt.root, 'kbd');
    this.promptText = createElement('town-prompt-text', this.prompt.root, 'span');
    // Without a keyboard this is the only way to something that others stand in front of.
    this.prompt.root.addEventListener('pointerdown', () => onUse?.());
    this.bubbles = Array.from({ length: BUBBLES }, () => {
      const slip = new Slip('town-bubble', this.words);
      slip.name = createElement('town-bubble-name', slip.root);
      slip.text = createElement('town-bubble-text', slip.root);
      return slip;
    });
    this.size = { width: 1000, height: 600 };
    this.fixed = []; // boxes of the header and other things that lie over the stage anyway
  }

  resize(width, height) {
    this.size = { width, height };
    for (const slip of [this.plate, this.prompt, ...this.bubbles]) slip.key = null; // their sizes depend on the window
  }

  /** `boxes` are { left, top, width, height } in stage pixels: no slip covers them. */
  keepClearOf(boxes) {
    this.fixed = boxes;
  }

  /**
   * `label` is { key, name, role, tag, x, y } or null; `prompt` is { button, text, x, y } or null; `voices` is a list
   * of { name, speech, x, y }. Each x, y is the point a slip belongs to, in stage pixels. No slip covers the boxes in `faces`.
   */
  update(label, prompt, voices, dt, pins = [], faces = []) {
    // Batch all Slip text/layout reads BEFORE mutating pin or slip transforms to prevent forced reflows.
    this.bubbles.forEach((bubble, i) => {
      const voice = voices[i];
      if (!voice || voice.speech.age > voice.speech.seconds - 0.25) return;
      bubble.write(voice.speech, () => {
        bubble.name.textContent = voice.name;
        bubble.text.textContent = voice.speech.text;
      });
    });
    if (label) this.plate.write(label.key, () => this.writeLabel(label));
    if (prompt) {
      this.prompt.write(prompt.text, () => {
        this.promptKey.textContent = prompt.button;
        this.promptText.textContent = prompt.text;
      });
    }

    this.updatePins(pins);
    const share = 1 - Math.exp(-14 * dt);
    const taken = [...this.fixed, ...faces];
    this.bubbles.forEach((bubble, i) => {
      const voice = voices[i];
      if (!voice || voice.speech.age > voice.speech.seconds - 0.25) return bubble.hide();
      return bubble.place(voice.x, voice.y, taken, this.size, share);
    });
    if (label) this.plate.place(label.x, label.y, taken, this.size, share);
    else this.plate.hide();
    if (prompt) this.prompt.place(prompt.x, prompt.y, taken, this.size, share);
    else this.prompt.hide();
  }

  writeLabel({ name, role, tag }) {
    this.name.textContent = name;
    this.role.textContent = role || '';
    this.tag.textContent = tag?.text || '';
    this.tag.style.background = tag?.bg || '';
    this.tag.style.color = tag?.fg || '';
  }

  /** In the wide view nothing covers the town: words, header and controls fade away. */
  setSilent(isSilent) {
    this.stage.classList.toggle('town-silent', isSilent);
  }

  /** Where a badge that belongs at x ends up, so that all of its name is on the stage, and how far it reaches from there. */
  fitPin(id, x) {
    const reach = this.pins.get(id)?._reach ?? 14;
    const edge = Math.max(34, reach + 6);
    return { x: clamp(x, edge, Math.max(edge, this.size.width - edge)), reach };
  }

  updatePins(pins) {
    const active = new Set();
    for (const pin of pins) {
      active.add(pin.id);
      let el = this.pins.get(pin.id);
      const sig = `${pin.icon}|${pin.label}|${pin.tone}|${pin.title}`;
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.dataset.pinId = pin.id;
        this.pinsLayer.append(el);
        this.pins.set(pin.id, el);
      }
      if (el.dataset.sig !== sig) {
        el.dataset.sig = sig;
        el.className = `town-pin tone-${pin.tone}${pin.label ? '' : ' icon-only'}`;
        el.title = pin.title || pin.label;
        el.setAttribute('aria-label', pin.title || pin.label);
        el.innerHTML = `${pin.icon ? `<span class="tp-icon">${pin.icon}</span>` : ''}${
          pin.label ? `<span class="tp-label">${pin.label}</span>` : ''
        }`;
        el._reach = el.offsetWidth / 2;
      }
      const { x } = this.fitPin(pin.id, pin.x);
      const y = clamp(pin.y, 78, Math.max(78, this.size.height - 28));
      const rx = Math.round(x * 2) / 2;
      const ry = Math.round(y * 2) / 2;
      if (el._lastX !== rx || el._lastY !== ry) {
        el._lastX = rx;
        el._lastY = ry;
        el.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px) translate(-50%, -100%)`;
      }
      if (!el._shown) {
        el._shown = true;
        el.classList.add('show');
      }
    }
    for (const [id, el] of this.pins) {
      if (active.has(id)) continue;
      if (el._shown) {
        el._shown = false;
        el.classList.remove('show');
      }
    }
  }

  clear() {
    this.update(null, null, [], 1, []);
  }

  // =========================================================================
  // ARRIVAL
  // =========================================================================
  /** Covers the stage with the painting itself, exactly where `frame` shows it (see frameOf in townCamera.js). */
  /** `picture` is the address of a painting, a canvas, or null for a plain dark cover. */
  showPainting(picture, { x, y, wide, high }) {
    this.cover ??= createElement('town-cover', this.root);
    if (picture instanceof HTMLCanvasElement) this.cover.replaceChildren(picture);
    Object.assign(this.cover.style, {
      backgroundImage: typeof picture === 'string' ? `url("${picture}")` : '',
      width: `${100 / wide}%`,
      height: `${100 / high}%`,
      left: `${(50 - x / wide)}%`,
      top: `${(50 - y / high)}%`,
    });
  }

  fadePainting() {
    const { cover } = this;
    if (!cover) return;
    this.cover = null;
    cover.classList.add('fading');
    removeWhenDone(cover);
  }

  /** `top`: how far down the stage the name stands; `x`: where its middle is. Both in percent of the stage. */
  showTitle({ name, line, top = 11, x = 50 }) {
    const title = createElement('town-title', this.root);
    title.style.top = `${top}%`;
    title.style.left = `${Math.max(0, 2 * x - 100)}%`;
    title.style.right = `${Math.max(0, 100 - 2 * x)}%`;
    title.innerHTML = FLOURISH;
    createElement('town-title-name', title).textContent = name;
    createElement('town-title-sub', title).textContent = line;
    this.title = title;
  }

  hideTitle() {
    const { title } = this;
    if (!title) return;
    this.title = null;
    title.classList.add('leaving');
    removeWhenDone(title);
  }

  remove() {
    this.setSilent(false);
    this.root.remove();
  }
}
