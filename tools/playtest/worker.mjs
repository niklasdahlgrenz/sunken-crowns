// One thread of the pool: does a job, sends the result, waits for the next.

import { parentPort } from 'node:worker_threads';
import { doJob } from './jobs.mjs';

parentPort.on('message', (job) => {
  try {
    parentPort.postMessage({ result: doJob(job) });
  } catch (error) {
    parentPort.postMessage({ error: error.stack });
  }
});
