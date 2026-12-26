// Fingers on the battlefield: one slides the island, two bring it closer or push it away. A tap stays a click.

const TREMBLE = 10; // CSS pixels a finger may move and still tap

const getSpread = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y);

/** @param {(finger: PointerEvent) => boolean} isListening whether the island may be moved at the moment */
export function bindFingers(canvas, rig, isListening) {
  const fingers = new Map(); // pointer id -> where it is, and whether it has begun to slide

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' && isListening()) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, slides: false });
  });
  canvas.addEventListener('pointermove', (e) => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    const [right, down] = [e.clientX - finger.x, e.clientY - finger.y];
    if (!finger.slides && Math.hypot(right, down) < TREMBLE) return;
    const isPinch = fingers.size === 2;
    const before = isPinch && getSpread([...fingers.values()]);
    Object.assign(finger, { x: e.clientX, y: e.clientY, slides: true });
    rig.drag(right / fingers.size, down / fingers.size);
    if (isPinch) rig.zoomBy(Math.log(Math.max(1, getSpread([...fingers.values()])) / Math.max(1, before)));
  });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, (e) => fingers.delete(e.pointerId));
}
