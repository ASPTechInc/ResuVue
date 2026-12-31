// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// @vitest-environment node

import { afterEach, expect, test, vi } from "vitest";
import { build } from "vite";

afterEach(() => vi.unstubAllEnvs());

/** Builds in memory, so that the folders with a real build are left alone. */
async function files(mode) {
  const { output } = await build({ mode, logLevel: "silent", build: { write: false } });
  return Object.fromEntries(output.map(file => [file.fileName, String(file.code ?? file.source)]));
}
const scripts = built => Object.keys(built).filter(name => name.endsWith(".js"));
const contains = (built, text) => scripts(built).some(name => built[name].includes(text));

test("GitHub Pages: works in any folder and comes with compose.yaml", { timeout: 60_000 }, async () => {
  const built = await files("pages");
  expect(built["compose.yaml"]).toContain("ghcr.io/asptechinc/resuvue");
  expect(built["index.html"]).not.toMatch(/(src|href)="\//);
  expect(contains(built, "resuvue-auto-update")).toBe(true);
});

test("RESUVUE_NO_UPDATER=1 leaves the updater out completely", { timeout: 60_000 }, async () => {
  vi.stubEnv("RESUVUE_NO_UPDATER", "1");
  const built = await files("production");
  expect(scripts(built).length).toBeGreaterThan(0);
  expect(contains(built, "resuvue-auto-update")).toBe(false);
  expect(contains(built, "Update automatically")).toBe(false);
});
