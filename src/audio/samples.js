// The samples that instruments.js describes: each is computed once, away from the main thread, when somebody first needs it.
// The score and the sounds of the towns share them, and the one worker that makes them.

import { SAMPLE_RATE } from './synth.js';

const WORKER_IDLE_MS = 10000;

export const CAN_RENDER = typeof Worker === 'function' && typeof AudioBuffer === 'function';

const samples = new Map(); // key -> promise of an AudioBuffer
const waiting = new Map(); // key -> function that settles the promise
let worker = null;
let workerIdleTimer = null;

function scheduleWorkerIdle() {
  clearTimeout(workerIdleTimer);
  if (!worker || waiting.size > 0) return;
  workerIdleTimer = setTimeout(() => {
    if (worker && waiting.size === 0) {
      worker.terminate();
      worker = null;
    }
  }, WORKER_IDLE_MS);
}

function startWorker() {
  worker = new Worker(new URL('./sampleWorker.js', import.meta.url), { type: 'module' });
  worker.addEventListener('message', ({ data }) => {
    const resolve = waiting.get(data.key);
    waiting.delete(data.key);
    if (resolve) {
      if (data.error || !data.samples) {
        samples.delete(data.key);
        resolve(null);
      } else {
        const buffer = new AudioBuffer({ length: data.samples.length, sampleRate: SAMPLE_RATE, numberOfChannels: 1 });
        buffer.copyToChannel(data.samples, 0);
        resolve(buffer);
      }
    }
    scheduleWorkerIdle();
  });
  worker.addEventListener('error', () => {
    for (const [key, resolve] of waiting.entries()) {
      samples.delete(key);
      resolve(null);
    }
    waiting.clear();
    worker?.terminate();
    worker = null;
  });
}

/** The sample behind a key such as 'flute 72' (see sampleKey() of instruments.js), or null where it cannot be made. */
export function getSample(key) {
  if (!CAN_RENDER) return Promise.resolve(null);
  if (!samples.has(key)) {
    if (!worker) startWorker();
    clearTimeout(workerIdleTimer);
    samples.set(key, new Promise((resolve) => waiting.set(key, resolve)));
    worker.postMessage(key);
  }
  return samples.get(key);
}

/** Lets go of long loops that nobody hears any more; whoever still plays one keeps it. */
export function forgetSample(key) {
  if (!waiting.has(key)) samples.delete(key);
}
