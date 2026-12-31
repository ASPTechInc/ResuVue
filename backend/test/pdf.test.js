// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { TEMPLATES, normaliseDocument } from '@resuvue/shared';
import pdfmake from 'pdfmake';
import { sampleDocument } from '../../shared/test/fixtures.js';
import { renderPdf } from '../src/pdf.js';

const pageCount = pdf => pdf.toString('latin1').match(/\/Type \/Page\b/g).length;
const withTemplate = (document, template) => normaliseDocument({ ...document, meta: { resuvue: { template } } });

for (const { id } of TEMPLATES) {
  test(`${id}: renders blank, normal and long résumés`, async () => {
    assert.equal(pageCount(await renderPdf(withTemplate({}, id), 'Blank')), 1);
    assert.equal(pageCount(await renderPdf(withTemplate(sampleDocument, id), 'Sample')), 1);
    const long = {
      ...sampleDocument,
      work: Array(30).fill(sampleDocument.work[0]),
      skills: Array(60).fill({ name: 'Skill' }),
    };
    assert.ok(pageCount(await renderPdf(withTemplate(long, id), 'Long')) > 2);
  });
}

test('a PDF can never contain a file from the server or something from the web', async () => {
  const withImage = image => pdfmake.createPdf({ content: [{ image }] }).getBuffer();
  // A real image, so that only the access rule can be what stops it
  const image = path.resolve(import.meta.dirname, '../../assets/images/icon.png');
  assert.ok(fs.existsSync(image));
  await assert.rejects(withImage(image), /denied/);
  await assert.rejects(withImage('http://127.0.0.1:1/x.png'), /denied/);
});
