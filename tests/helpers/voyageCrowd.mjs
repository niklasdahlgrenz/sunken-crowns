// Many voyages at the same time, each in a worker of its own: for tools/measure-voyages.mjs and tests/voyage-balance.test.mjs.
// A job is { mode, who, wind, seed, … } and becomes one plain object, see `DO` in voyageMeasures.mjs.

import { availableParallelism } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { installStorage } from './browserless.mjs';

const HELPERS = Math.min(8, Math.max(1, availableParallelism() - 2));

/** `setup` is a module that every worker imports before its first job. The results come in no order. */
export async function measureAll(jobs, { workers = HELPERS, setup = '' } = {}) {
  const results = [];
  const shares = Array.from({ length: Math.min(workers, jobs.length) }, (_, i) => jobs.filter((_, at) => at % workers === i));
  await Promise.all(
    shares.map((share) => new Promise((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: { jobs: share, setup } });
      worker.on('message', (result) => results.push(result));
      worker.on('error', reject);
      worker.on('exit', resolve);
    }))
  );
  return results;
}

async function work() {
  installStorage();
  if (workerData.setup) await import(pathToFileURL(path.resolve(workerData.setup)));
  const { DO } = await import('./voyageMeasures.mjs');
  for (const job of workerData.jobs) parentPort.postMessage(DO[job.mode](job));
}

if (!isMainThread && workerData?.jobs) await work();
