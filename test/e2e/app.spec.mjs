// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import fs from "node:fs";
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { sampleDocument } from "../../shared/test/fixtures.js";
import { accounts, importSample, installNewVersion, start } from "./helpers.mjs";

const saved = page => expect(page.locator(".status")).toHaveText("Saved");

async function download(page, name) {
  const waiting = page.waitForEvent("download");
  await page.getByRole("button", { name }).click();
  const file = await waiting;
  return { name: file.suggestedFilename(), content: fs.readFileSync(await file.path()) };
}

test("writes a résumé, which is still there after a reload", async ({ page }, testInfo) => {
  await start(page, testInfo);
  await page.getByLabel("New résumé").fill("My CV");
  await page.getByRole("button", { name: "Create" }).click();
  await page.getByLabel("Full name").fill("Ada Example");
  await expect(page.locator(".paper h1")).toHaveText("Ada Example");
  await saved(page);
  await page.reload();
  await expect(page.locator(".paper h1")).toHaveText("Ada Example");
});

test("downloads a PDF in every template", async ({ page }, testInfo) => {
  await start(page, testInfo);
  await importSample(page);
  await page.getByRole("button", { name: "Design" }).click();
  for (const template of ["Classic", "Modern", "Compact"]) {
    await page.getByRole("radio", { name: template }).check();
    const { name, content } = await download(page, "Download PDF");
    expect(name).toBe("Sample.pdf");
    expect(content.subarray(0, 5).toString()).toBe("%PDF-");
  }
});

test("moves a section by dragging it", async ({ page }, testInfo) => {
  await start(page, testInfo);
  await importSample(page);
  const sections = page.locator(".section");
  const titles = () => page.locator(".section-title").allTextContents();
  const [first, second] = await titles();
  await sections.nth(1).locator(".section-handle").scrollIntoViewIfNeeded();
  const from = await sections.nth(1).locator(".section-handle").boundingBox();
  const to = await sections.nth(0).boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2, to.y + 4, { steps: 12 });
  await page.mouse.up();
  await expect.poll(async () => (await titles()).slice(0, 2)).toEqual([second, first]);
  await saved(page);
});

test("a backup brings every résumé and version back", async ({ page }, testInfo) => {
  await start(page, testInfo);
  await importSample(page);
  await page.getByRole("button", { name: "Versions" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Sent to Acme");
  await page.getByRole("button", { name: "Save version" }).click();
  await expect(page.getByText("Sent to Acme")).toBeVisible();

  await page.getByRole("link", { name: "Settings" }).click();
  const { name, content } = await download(page, "Download backup");
  expect(name).toMatch(/^resuvue-\d{4}-\d\d-\d\d\.backup$/);

  page.on("dialog", dialog => dialog.accept());
  await page.getByRole("link", { name: "ResuVue", exact: true }).click();
  await page.getByRole("button", { name: "Delete Sample" }).click();
  await expect(page.getByText("Nothing here yet")).toBeVisible();
  await page.getByRole("link", { name: "Settings" }).click();
  const file = { name, mimeType: "application/octet-stream", buffer: content };
  await page.getByLabel("Restore backup").setInputFiles(file);
  await expect(page.getByText("Restored 1 résumé from the backup.")).toBeVisible();
  await page.getByRole("link", { name: "ResuVue", exact: true }).click();
  await page.getByRole("link", { name: "Sample" }).click();
  await expect(page.locator(".paper h1")).toHaveText(sampleDocument.basics.name);
  await page.getByRole("button", { name: "Versions" }).click();
  await expect(page.getByText("Sent to Acme")).toBeVisible();
});

test("an exported résumé can be imported again with the same content and design", async ({ page }, testInfo) => {
  await start(page, testInfo);
  await importSample(page);
  await page.getByRole("button", { name: "Design" }).click();
  await page.getByRole("radio", { name: "Modern" }).check();
  await saved(page);
  const preview = await page.locator(".paper").innerHTML();
  const { name, content } = await download(page, "Export JSON");
  expect(name).toBe("Sample.json");
  expect(JSON.parse(content).basics.name).toBe(sampleDocument.basics.name);

  await page.getByRole("link", { name: "ResuVue", exact: true }).click();
  await page
    .getByLabel("Import JSON")
    .setInputFiles({ name: "Copy.json", mimeType: "application/json", buffer: content });
  await expect(page.getByLabel("Résumé name")).toHaveValue("Copy");
  expect(await page.locator(".paper").innerHTML()).toBe(preview);
});

test("restoring a version brings the old text back and can be undone", async ({ page }, testInfo) => {
  await start(page, testInfo);
  await importSample(page);
  const name = page.locator(".paper h1");
  await page.getByRole("button", { name: "Versions" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Original");
  await page.getByRole("button", { name: "Save version" }).click();
  await expect(page.getByRole("button", { name: "Restore Original" })).toBeVisible();
  await page.getByRole("button", { name: "Content" }).click();
  await page.getByLabel("Full name").fill("Someone Else");
  await page.getByRole("button", { name: "Versions" }).click();
  await page.getByRole("button", { name: "Restore Original" }).click();
  await expect(name).toHaveText(sampleDocument.basics.name);
  await page.getByRole("button", { name: "Restore Before restoring" }).click();
  await expect(name).toHaveText("Someone Else");
});

test("a second tab cannot overwrite the first one's changes", async ({ page, context }, testInfo) => {
  await start(page, testInfo);
  await importSample(page);
  const second = await context.newPage();
  await second.goto(page.url());
  await expect(second.locator(".paper h1")).toHaveText(sampleDocument.basics.name);
  await page.getByLabel("Full name").fill("First Tab");
  await saved(page);
  await second.getByLabel("Full name").fill("Second Tab");
  await expect(second.getByRole("alert")).toContainText("changed in another tab");
  await page.reload();
  await expect(page.locator(".paper h1")).toHaveText("First Tab");
});

test("nothing is requested from another site", async ({ page }, testInfo) => {
  const origins = new Set();
  // blob: and data: addresses stay inside the browser
  page.on("request", request => /^(http|ws)/.test(request.url()) && origins.add(new URL(request.url()).origin));
  await start(page, testInfo);
  await importSample(page);
  await download(page, "Download PDF");
  await page.getByRole("button", { name: "Insights" }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Check for updates" }).click();
  await expect(page.getByText("You have the newest version.")).toBeVisible();
  await page.getByRole("link", { name: "About", exact: true }).click();
  await page.getByRole("link", { name: "What's new" }).click();
  await expect(page.getByRole("main")).toContainText("PDF export");
  expect([...origins]).toEqual([new URL(testInfo.project.use.baseURL).origin]);
});

test("the browser-only version stores nothing outside this browser", async ({ page, context }, testInfo) => {
  test.skip(accounts(testInfo), "this version stores résumés on its server");
  const sent = [];
  page.on("request", request => request.method() !== "GET" && sent.push(request.url()));
  await start(page, testInfo);
  await importSample(page);
  await page.getByLabel("Full name").fill("Private Person");
  await saved(page);
  expect(sent).toEqual([]);
  expect(await context.cookies()).toEqual([]);
});

test("an encrypted backup needs its password", async ({ page }, testInfo) => {
  await start(page, testInfo);
  await importSample(page);
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByLabel("Backup password (recommended)").fill("open sesame");
  await page.getByRole("button", { name: "Download backup" }).click();
  await expect(page.getByRole("alert")).toHaveText("The two passwords are not the same.");
  await page.getByLabel("Repeat the backup password").fill("open sesame");
  const { name, content } = await download(page, "Download backup");
  expect(content.toString()).not.toContain(sampleDocument.basics.email);

  const file = { name, mimeType: "application/octet-stream", buffer: content };
  await page.getByLabel("Restore backup").setInputFiles(file);
  await page.getByLabel("This backup is encrypted").fill("wrong");
  await page.getByRole("button", { name: "Unlock and restore" }).click();
  await expect(page.getByRole("alert")).toContainText("Wrong password");
  await page.getByLabel("This backup is encrypted").fill("open sesame");
  await page.getByRole("button", { name: "Unlock and restore" }).click();
  await expect(page.getByText("Restored 1 résumé from the backup.")).toBeVisible();
  await page.getByRole("link", { name: "ResuVue", exact: true }).click();
  await expect(page.locator(".resumes li")).toHaveCount(2);
});

test("a new password works and signs out another browser", async ({ page, browser }, testInfo) => {
  test.skip(!accounts(testInfo), "this version has no accounts");
  await start(page, testInfo);
  await page.getByRole("link", { name: "Settings" }).click();
  const email = (await page.getByText("Signed in as").textContent()).replace("Signed in as ", "").trim();
  const context = await browser.newContext({ baseURL: testInfo.project.use.baseURL });
  const other = await context.newPage();
  const signIn = async password => {
    await other.goto("/sign-in");
    await other.getByLabel("Email").fill(email);
    await other.getByLabel("Password").fill(password);
    await other.getByRole("button", { name: "Sign in" }).click();
  };
  await signIn("correct horse battery");
  await expect(other.getByRole("heading", { name: "Your résumés" })).toBeVisible();

  await page.getByLabel("Current password").fill("correct horse battery");
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Your password is changed")).toBeVisible();
  await other.reload();
  await expect(other).toHaveURL(/\/sign-in$/);
  await signIn("a brand new password");
  await expect(other.getByRole("heading", { name: "Your résumés" })).toBeVisible();
  await context.close();
});

test("a deleted account can no longer sign in", async ({ page }, testInfo) => {
  test.skip(!accounts(testInfo), "this version has no accounts");
  await start(page, testInfo);
  await page.getByRole("link", { name: "Settings" }).click();
  const email = (await page.getByText("Signed in as").textContent()).replace("Signed in as ", "").trim();
  page.on("dialog", dialog => dialog.accept());
  await page.getByLabel("Password, to delete").fill("not my password");
  await page.getByRole("button", { name: "Delete account" }).click();
  await expect(page.getByRole("alert")).toHaveText("Wrong password");
  await page.getByLabel("Password, to delete").fill("correct horse battery");
  await page.getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct horse battery");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toHaveText("Wrong email or password");
});

test("About shows the documents in the application and links outside only for the source and problems", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await page.getByRole("link", { name: "About" }).click();
  const outside = page.locator('main a[href^="http"]:not([download])');
  await expect(outside).toHaveText(["Source code", "Report a problem"]);
  for (const [name, content] of [
    ["What's new", "PDF export"],
    ["Privacy policy", "Who holds your data"],
    ["Licence", "Permission is hereby granted"],
    ["Licences of included software", "vue-router"],
  ]) {
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByRole("main")).toContainText(content);
    await page.getByRole("link", { name: "← About" }).click();
  }

  const compose = page.getByRole("link", { name: "Download compose.yaml" });
  if (accounts(testInfo)) {
    await expect(compose).toHaveCount(0);
  } else {
    const file = await page.request.get(await compose.getAttribute("href"));
    expect(await file.text()).toBe(fs.readFileSync("compose.yaml", "utf8"));
  }
});

test("the theme can be changed and is remembered", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Settings" }).click();
  const background = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  await page.getByRole("radio", { name: "Light" }).check();
  const light = await background();
  await page.getByRole("radio", { name: "Dark" }).check();
  const dark = await background();
  expect(dark).not.toBe(light);
  await page.reload();
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  await page.getByRole("radio", { name: "System" }).check();
  await page.emulateMedia({ colorScheme: "light" });
  expect(await background()).toBe(light);
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await background()).toBe(dark);
});

const mark = page => page.evaluate(() => (window.notReloaded = true));
// Retries, because the page cannot be asked anything at the moment it reloads
const reloaded = page =>
  expect(async () => expect(await page.evaluate(() => window.notReloaded)).toBeUndefined()).toPass({ timeout: 10_000 });

test("updates when asked", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Check for updates" }).click();
  await expect(page.getByText("You have the newest version.")).toBeVisible();
  await installNewVersion(page);
  await page.getByRole("button", { name: "Check for updates" }).click();
  await expect(page.getByText("A new version is available.")).toBeVisible();
  await mark(page);
  await page.getByRole("button", { name: "Update now" }).click();
  await reloaded(page);
});

test("updates by itself once that is turned on, after saving", async ({ page }, testInfo) => {
  await page.clock.install();
  await start(page, testInfo);
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("switch", { name: "Update automatically" }).check();
  await expect(page.getByText("You have the newest version.")).toBeVisible();
  await page.getByRole("link", { name: "ResuVue", exact: true }).click();
  await importSample(page);
  await installNewVersion(page);
  await mark(page);
  const checked = page.waitForResponse(
    response => response.request().resourceType() === "fetch" && new URL(response.url()).pathname === "/",
  );
  await page.clock.runFor("01:10:00");
  await checked;
  await page.getByLabel("Full name").fill("Written before the update");
  expect(await page.evaluate(() => window.notReloaded)).toBe(true); // never while editing
  await page.getByRole("link", { name: "ResuVue", exact: true }).click();
  await reloaded(page);
  await page.getByRole("link", { name: "Sample" }).click();
  await expect(page.locator(".paper h1")).toHaveText("Written before the update");
});

test("the server lets browsers keep built files, but not the page or the API", async ({ page }, testInfo) => {
  test.skip(!accounts(testInfo), "GitHub Pages sets the headers");
  const cacheControl = async url => (await page.request.get(url)).headers()["cache-control"];
  await page.goto("/");
  expect(await cacheControl(await page.locator("script[src]").getAttribute("src"))).toContain("immutable");
  const script = await page.locator("script[src]").getAttribute("src");
  expect((await page.request.get(script)).headers()["content-encoding"]).toMatch(/^(br|gzip)$/);
  expect(await cacheControl("/")).toBe("public, max-age=0");
  expect(await cacheControl("/api/auth/me")).toBe("no-store");
});

test("only signed-in people reach the dashboard", async ({ page }, testInfo) => {
  test.skip(!accounts(testInfo), "this version has no accounts");
  await start(page, testInfo);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
});

for (const colorScheme of ["light", "dark"]) {
  test(`has no accessibility problems and fits a phone (${colorScheme})`, async ({ page }, testInfo) => {
    test.slow(); // scans eight pages, which can take a while on a busy computer
    await page.emulateMedia({ colorScheme });
    const check = async name => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target).join(", ")}`);
      expect.soft(found, name).toEqual([]);
      await page.setViewportSize({ width: 360, height: 720 });
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect.soft(width, `${name} on a phone`).toBeLessThanOrEqual(360);
      await page.setViewportSize({ width: 1280, height: 800 });
    };
    await page.goto("/");
    if (accounts(testInfo)) await check("Sign in");
    await page.goto(accounts(testInfo) ? "/about" : "/#/about");
    await expect(page.getByRole("heading", { name: "About ResuVue" })).toBeVisible();
    await check("About");
    await page.getByRole("link", { name: "Privacy policy" }).click();
    await expect(page.getByText("Who holds your data")).toBeVisible();
    await check("Privacy policy");
    await start(page, testInfo);
    await importSample(page);
    for (const tab of ["Content", "Design", "Versions", "Insights"]) {
      await page.getByRole("button", { name: tab, exact: true }).click();
      await check(tab);
    }
    await page.getByRole("link", { name: "ResuVue", exact: true }).click();
    await expect(page.getByRole("link", { name: "Sample" })).toBeVisible();
    await check("Dashboard");
    await page.getByRole("link", { name: "Settings" }).click();
    await expect(page.getByRole("button", { name: "Check for updates" })).toBeVisible();
    await check("Settings");
  });
}
