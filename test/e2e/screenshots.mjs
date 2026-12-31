// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// Takes the screenshots in README.md from the running application: npm run screenshots
import { expect, test } from '@playwright/test';
import { sampleDocument } from '../../shared/test/fixtures.js';
import { accounts, installNewVersion, json, start } from './helpers.mjs';

const PAGES_URL = 'https://asptechinc.github.io/ResuVue/';
const DESKTOP = { width: 1280, height: 860 };

const resume = (title, template, accent) => {
  const document = { ...sampleDocument, meta: { resuvue: { template, accent } } };
  return { title, document, versions: ['Sent to Northway', 'First draft'].map(label => ({ label, document })) };
};
const backup = {
  format: 'resuvue-backup',
  version: 1,
  resumes: [
    resume('Product designer', 'modern', '#1f5fae'),
    resume('Accessible design lead', 'classic', '#0f766e'),
    resume('Teaching CV', 'compact', '#7c3aed'),
  ],
};

for (const mode of ['light', 'dark']) {
  test(`${mode} theme`, async ({ page }, testInfo) => {
    const shot = name => page.screenshot({ path: `assets/screenshots/${mode}-theme/${name}-screen-${mode}.png` });
    const open = name => page.getByRole('link', { name, exact: true }).click();
    const tab = name => page.getByRole('button', { name, exact: true }).click();
    const card = async (name, height) => {
      await page.setViewportSize({ ...DESKTOP, height });
      await page
        .locator('.card')
        .filter({ has: page.getByRole('heading', { name }) })
        .evaluate(element => element.scrollIntoView({ block: 'center' }));
      await shot(name.toLowerCase().replaceAll(' ', '-'));
      await page.setViewportSize(DESKTOP);
    };

    await page.emulateMedia({ colorScheme: mode });
    await page.setViewportSize(DESKTOP);
    if (accounts(testInfo)) {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
      await shot('sign-in');
    }
    await start(page, testInfo);
    await open('Settings');
    await page.getByLabel('Restore backup').setInputFiles(json('resuvue.backup', backup));
    await expect(page.getByText('Restored 3 résumés')).toBeVisible();

    if (!accounts(testInfo)) {
      await open('ResuVue');
      await expect(page.locator('.resumes li')).toHaveCount(3);
      await shot('browser-only');
      await open('About');
      // The address people will see, not the one of this test
      await page.locator('#self-host code').evaluate((element, url) => {
        element.textContent = element.textContent.replace(/http\S+(?=compose)/, url);
      }, PAGES_URL);
      await card('Run it on your server', 560);
      return;
    }

    await card('Backup', 640);
    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole('button', { name: 'Check for updates' }).click();
    await expect(page.getByText('You have the newest version.')).toBeVisible();
    await shot('settings');
    await installNewVersion(page);
    await page.getByRole('button', { name: 'Check for updates' }).click();
    await expect(page.getByText('A new version is available.')).toBeVisible();
    await card('Updates', 560);

    await open('About');
    await shot('about');
    await open("What's new");
    await expect(page.locator('.prose li').first()).toBeVisible();
    await shot('whats-new');

    await open('ResuVue');
    await expect(page.locator('.resumes li')).toHaveCount(3);
    await shot('dashboard');
    await open('Product designer');
    await expect(page.locator('.paper h1')).toBeVisible();
    await shot('editor');
    await tab('Design');
    await shot('templates');
    await tab('Versions');
    await expect(page.getByText('First draft')).toBeVisible();
    await shot('drafts');
    await tab('Insights');
    await shot('timeline');
    await card('Skill heatmap', 400);
    await page.setViewportSize({ width: 900, height: 1000 });
    await tab('Preview');
    await page.evaluate(() => scrollTo(0, 0));
    await shot('preview');
    await page.setViewportSize({ width: 390, height: 780 });
    await tab('Content');
    await shot('phone');
  });
}
