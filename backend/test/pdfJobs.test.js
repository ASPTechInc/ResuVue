// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normaliseDocument } from '@resuvue/shared';
import { sampleDocument } from '../../shared/test/fixtures.js';
import { pdfJobs } from '../src/pdfJobs.js';

const sample = normaliseDocument(sampleDocument);
const huge = normaliseDocument({
  work: Array(90).fill({ position: 'x', highlights: Array(100).fill('a b c d e f ') }),
});

test('PDF jobs: more people than places all get their PDF', async () => {
  const make = pdfJobs({ atOnce: 1 });
  const pdfs = await Promise.all(['a', 'b', 'c'].map(user => make(user, sample, 'CV')));
  for (const pdf of pdfs) assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
});

test('PDF jobs: too little time or memory is explained and the next one works', async () => {
  await assert.rejects(pdfJobs({ memory: 40 })('a', huge, 'CV'), { status: 413 });
  const make = pdfJobs({ timeout: 100, atOnce: 1 });
  await assert.rejects(make('a', huge, 'CV'), { status: 413 });
  await assert.rejects(make('a', huge, 'CV'), { status: 413 }); // the place was given back
});
