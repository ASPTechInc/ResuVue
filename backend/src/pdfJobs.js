// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { Worker } from 'node:worker_threads';
import { HttpError } from './errors.js';

const WORKER = new URL('./pdfWorker.js', import.meta.url);

/** Runs one PDF in a worker, which is stopped if it takes too long or needs too much memory. */
function runWorker(workerData, { timeout, memory }) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(WORKER, { workerData, resourceLimits: { maxOldGenerationSizeMb: memory } });
    const tooLarge = () => reject(new HttpError(413, 'This résumé is too long to make a PDF of. Shorten it first.'));
    const timer = setTimeout(() => {
      tooLarge();
      worker.terminate();
    }, timeout);
    worker.once('message', pdf => resolve(Buffer.from(pdf)));
    worker.once('error', error => (error.code === 'ERR_WORKER_OUT_OF_MEMORY' ? tooLarge() : reject(error)));
    worker.once('exit', () => {
      clearTimeout(timer);
      reject(new Error('The PDF worker stopped without an answer')); // has no effect after an answer
    });
  });
}

/**
 * Makes PDFs outside the main thread, so that a huge résumé cannot hold up everyone else. Each user
 * gets one at a time and only a few run at once; the others wait for their turn.
 */
export function pdfJobs({ timeout = 20_000, memory = 512, atOnce = 2 } = {}) {
  const users = new Set();
  const waiting = [];
  let running = 0;

  return async (userId, document, title) => {
    if (users.has(userId)) throw new HttpError(429, 'Your last PDF is still being made. Try again in a moment.');
    users.add(userId);
    // A finished job hands its place to the next in line, so `running` stays the same
    if (running < atOnce) running += 1;
    else await new Promise(resolve => waiting.push(resolve));
    try {
      return await runWorker({ document, title }, { timeout, memory });
    } finally {
      users.delete(userId);
      if (waiting.length > 0) waiting.shift()();
      else running -= 1;
    }
  };
}
