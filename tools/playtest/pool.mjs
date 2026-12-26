// Shares work out among a few threads and keeps the answers in the order of the questions, so that a run gives the
// same report however many threads there are.

import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';

const MAX_WORKERS = 5; // the computer still has to be of use for something else
const WORKER_FILE = new URL('./worker.mjs', import.meta.url);

const pickWorkerCount = (wanted = MAX_WORKERS) =>
  Math.max(1, Math.min(MAX_WORKERS, wanted, availableParallelism() - 1));

/** Runs jobs (see worker.mjs) and resolves to their results. The first error stops everything. */
export async function runJobs(jobs, { workers = MAX_WORKERS, onProgress = () => {} } = {}) {
  const results = Array(jobs.length);
  const count = Math.min(pickWorkerCount(workers), jobs.length);
  let next = 0;
  let done = 0;
  const threads = Array.from({ length: count }, () => new Worker(WORKER_FILE));
  const serve = (thread) =>
    new Promise((resolve, reject) => {
      let index;
      const askNext = () => {
        if (next >= jobs.length) return resolve();
        index = next++;
        thread.postMessage(jobs[index]);
      };
      thread.on('message', ({ result, error }) => {
        if (error) return reject(new Error(`${JSON.stringify(jobs[index]).slice(0, 200)}\n${error}`));
        results[index] = result;
        onProgress(++done, jobs.length);
        askNext();
      });
      thread.on('error', reject);
      askNext();
    });
  try {
    await Promise.all(threads.map(serve));
  } finally {
    await Promise.all(threads.map((thread) => thread.terminate()));
  }
  return results;
}
