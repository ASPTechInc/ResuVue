// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { defineConfig, devices } from "@playwright/test";

const { CI, SCREENSHOTS, CHROMIUM_PATH, TEST_DATABASE_URL } = process.env;
const DATABASE_URL = TEST_DATABASE_URL ?? "postgres://resuvue:resuvue@127.0.0.1:5432/resuvue_test";

// Runs the same tests on both versions, as built. `npm run test:e2e` builds them first.
export default defineConfig({
  testDir: "test/e2e",
  testMatch: SCREENSHOTS ? "screenshots.mjs" : "*.spec.mjs",
  timeout: 30_000,
  forbidOnly: Boolean(CI),
  retries: CI ? 1 : 0,
  workers: CI ? 2 : "50%",
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    trace: "retain-on-failure",
    launchOptions: { executablePath: CHROMIUM_PATH }, // a browser that is already installed, if set
  },
  projects: [
    { name: "browser-only", use: { baseURL: "http://127.0.0.1:4273" } },
    { name: "with-accounts", use: { baseURL: "http://127.0.0.1:4274" } },
  ],
  webServer: [
    {
      command: "npx vite preview --mode pages --host 127.0.0.1 --port 4273 --strictPort",
      cwd: "frontend",
      url: "http://127.0.0.1:4273",
    },
    {
      command: "node backend/src/server.js",
      url: "http://127.0.0.1:4274/api/health",
      env: { DATABASE_URL, PORT: "4274", TRUST_PROXY: "1" },
    },
  ],
});
