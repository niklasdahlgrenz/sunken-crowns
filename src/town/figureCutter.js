import { cutFigure } from './figureCut.js';
import { createCanvas } from './fill.js';

// Every figure is cut apart once and kept for the next visit. That takes a tenth of a second or more, and people come into a
// town while Tala walks through it, so a few workers do it. Where a worker cannot paint, the cut is made on the spot.

const KEPT = 48; // figures
const CREW_SIZE = Math.min(3, Math.ceil((globalThis.navigator?.hardwareConcurrency ?? 1) / 4)); // seventeen people wait at the gate of a town
const CREW_IDLE_MS = 10000;
const PATIENCE_MS = 6000; // without an answer, while the crew has something to do

const cuts = new Map(); // key -> { canvas, rows }, the one used last at the end
const waiting = new Set(); // keys of those that the workers have
let canWorkerPaint = typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function';
const crew = [];
let nextInCrew = 0;
let idleTimer = null;
let lastNews = 0; // when the crew answered, or got its first order after a rest

const ids = new WeakMap(); // picture or rig -> a number that is its name in the keys
let lastId = 0;
function idOf(thing) {
  if (!thing) return 0;
  if (!ids.has(thing)) ids.set(thing, ++lastId);
  return ids.get(thing);
}

function keep(key, cut) {
  cuts.delete(key);
  cuts.set(key, cut);
  if (cuts.size > KEPT) cuts.delete(cuts.keys().next().value);
  return cut;
}

function dismissCrew() {
  for (const worker of crew.splice(0)) worker?.terminate(); // the next one may have begun in the middle
}

/** From now on every figure is cut on the spot, also those that the workers still owe. */
function giveUpOnWorkers(reason) {
  console.warn('Figures are cut without workers:', reason);
  canWorkerPaint = false;
  waiting.clear();
  dismissCrew();
}

function receive({ data: { id: key, error, rows, width, height, buffer } }) {
  if (!waiting.delete(key)) return;
  lastNews = performance.now();
  if (error) {
    giveUpOnWorkers(error);
    return;
  }
  const canvas = createCanvas(width, height);
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buffer), width, height), 0, 0);
  keep(key, { canvas, rows });
  if (waiting.size === 0) idleTimer = setTimeout(dismissCrew, CREW_IDLE_MS);
}

function startWorker() {
  const worker = new Worker(new URL('./figureCutWorker.js', import.meta.url), { type: 'module' });
  worker.addEventListener('message', receive);
  worker.addEventListener('error', ({ message }) => giveUpOnWorkers(message));
  return worker;
}

async function order(key, source, rig, load) {
  if (waiting.size === 0) lastNews = performance.now();
  waiting.add(key);
  clearTimeout(idleTimer);
  try {
    const pictures = await Promise.all([source, load].map((picture) => picture && createImageBitmap(picture)));
    if (!waiting.has(key)) return;
    nextInCrew = (nextInCrew + 1) % CREW_SIZE;
    crew[nextInCrew] ??= startWorker();
    crew[nextInCrew].postMessage({ id: key, source: pictures[0], rig, load: pictures[1] }, pictures.filter(Boolean));
  } catch (err) {
    giveUpOnWorkers(err?.message);
  }
}

/** The sheet with the parts of a figure, { canvas, rows }, or null while it is being cut: ask again in the next frame. */
export function getFigureCut(source, rig, load) {
  const key = `${idOf(source)}:${idOf(rig)}:${idOf(load)}`;
  if (cuts.has(key)) return keep(key, cuts.get(key));
  if (waiting.size > 0 && performance.now() - lastNews > PATIENCE_MS) giveUpOnWorkers('no answer');
  if (!canWorkerPaint) return keep(key, cutFigure(source, rig, load));
  if (!waiting.has(key)) order(key, source, rig, load);
  return null;
}

/** Whether somebody's cut is still on its way. */
export const isCutting = () => waiting.size > 0;
