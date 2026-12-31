// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { expect } from '@playwright/test';
import { sampleDocument } from '../../shared/test/fixtures.js';

export const accounts = testInfo => testInfo.project.name === 'with-accounts';
export const json = (name, data) => ({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });

/** Opens the dashboard, in a new account if this version has them. */
export async function start(page, testInfo) {
  if (accounts(testInfo)) {
    // A separate address for each test or the limit on sign-in attempts would stop them
    const address = Array.from(crypto.getRandomValues(new Uint8Array(3))).join('.');
    await page.setExtraHTTPHeaders({ 'X-Forwarded-For': `10.${address}` });
  }
  await page.goto('/');
  if (accounts(testInfo)) {
    await page.getByRole('link', { name: 'Create an account' }).click();
    await page.getByLabel('Email').fill(`${crypto.randomUUID()}@example.org`);
    await page.getByLabel('Password').fill('correct horse battery');
    await page.getByRole('button', { name: 'Create account' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Your résumés' })).toBeVisible();
}

export async function importSample(page) {
  await page.getByLabel('Import JSON').setInputFiles(json('Sample.json', sampleDocument));
  await expect(page.locator('.paper h1')).toHaveText(sampleDocument.basics.name);
}

/** Makes the server answer update checks as if another version had been installed. */
export async function installNewVersion(page) {
  await page.route('/', async route => {
    if (route.request().resourceType() !== 'fetch') return route.continue();
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace(/index-[\w-]+\.js/, 'index-new.js') });
  });
}
