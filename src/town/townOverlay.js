// Words over a living town. Nothing is written on the stage until Tala comes close (or the mouse points at it): one
// name, one hint, and what people say.

const BUBBLES = 3;

function createElement(className, parent) {
  const element = document.createElement('div');
  element.className = className;
  parent.append(element);
  return element;
}

function move(element, x, y) {
  element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
}

export class TownOverlay {
  constructor(stage) {
    this.root = createElement('town-overlay', stage);
    this.plate = createElement('town-plate', this.root);
    this.name = createElement('town-plate-name', this.plate);
    this.role = createElement('town-plate-role', this.plate);
    this.tag = createElement('town-plate-tag', this.plate);
    this.prompt = createElement('town-prompt', this.root);
    this.bubbles = Array.from({ length: BUBBLES }, () => {
      const root = createElement('town-bubble', this.root);
      return { root, name: createElement('town-bubble-name', root), text: createElement('town-bubble-text', root), speech: null };
    });
    this.width = 1000;
  }

  resize(width) {
    this.width = width;
  }

  /** `label` is { name, role, tag, x, y } or null; `prompt` is { text, x, y } or null. */
  update(label, prompt, voices) {
    this.plate.classList.toggle('show', !!label);
    if (label) {
      if (this.shown !== label.key) {
        this.shown = label.key;
        this.name.textContent = label.name;
        this.role.textContent = label.role || '';
        this.tag.textContent = label.tag?.text || '';
        this.tag.style.background = label.tag?.bg || '';
        this.tag.style.color = label.tag?.fg || '';
        this.half = this.plate.offsetWidth / 2;
      }
      move(this.plate, this.keepInside(label.x, this.half), Math.max(120, label.y));
    }
    this.prompt.classList.toggle('show', !!prompt);
    if (prompt) {
      if (this.prompt.textContent !== prompt.text) this.prompt.textContent = prompt.text;
      move(this.prompt, prompt.x, prompt.y);
    }
    this.bubbles.forEach((bubble, i) => {
      const voice = voices[i];
      bubble.root.classList.toggle('show', !!voice && voice.speech.age < voice.speech.seconds - 0.25);
      if (!voice) return;
      if (bubble.speech !== voice.speech) {
        bubble.speech = voice.speech;
        bubble.name.textContent = voice.name;
        bubble.text.textContent = voice.speech.text;
        bubble.half = bubble.root.offsetWidth / 2;
      }
      move(bubble.root, this.keepInside(voice.x, bubble.half), Math.max(130, voice.y));
    });
  }

  keepInside(x, half) {
    return Math.min(this.width - half - 10, Math.max(half + 10, x));
  }

  clear() {
    this.update(null, null, []);
  }

  remove() {
    this.root.remove();
  }
}
