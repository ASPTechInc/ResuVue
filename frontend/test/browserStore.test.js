// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { sampleDocument } from "../../shared/test/fixtures.js";
import { browserStore as store } from "../src/browserStore.js";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const create = () => store.create({ title: "CV", document: sampleDocument });

test("creates, lists, saves and removes a résumé", async () => {
  const { id, document, revision } = await create();
  localStorage.setItem("another-site", "not ours");
  expect(await store.list()).toMatchObject([{ id, title: "CV", template: document.meta.resuvue.template }]);

  document.basics.name = "Ada";
  await store.save(id, { title: "New name", document, revision });
  expect(await store.read(id)).toMatchObject({ title: "New name", document: { basics: { name: "Ada" } } });

  await store.addVersion(id, "One");
  await store.remove(id);
  expect(await store.list()).toEqual([]);
  expect(Object.keys(localStorage)).toEqual(["another-site"]);
});

test("a save based on an old revision does not overwrite another tab's work", async () => {
  const { id, title, document, revision } = await create();
  await store.save(id, { title: "First tab", document, revision });
  await expect(store.save(id, { title, document, revision })).rejects.toThrow("another tab");
  expect((await store.read(id)).title).toBe("First tab");
});

test("restoring a version keeps the current draft as a version", async () => {
  const { id, title, document, revision } = await create();
  const version = await store.addVersion(id, "Before");
  const name = document.basics.name;
  document.basics.name = "Changed";
  await store.save(id, { title, document, revision });

  const restored = await store.restoreVersion(id, version.id);
  expect(restored.document.basics.name).toBe(name);
  const versions = await store.listVersions(id);
  expect(versions.map(({ label }) => label)).toEqual(["Before restoring “Before”", "Before"]);
  await store.removeVersion(id, version.id);
  expect(await store.listVersions(id)).toHaveLength(1);
});

test("refuses invalid files and explains full storage", async () => {
  await expect(store.create({ title: "CV", document: { work: "not a list" } })).rejects.toThrow("work");
  expect(await store.list()).toEqual([]);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  await expect(create()).rejects.toThrow("storage is full");
});

test("says so when the browser blocks storage", async () => {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("blocked", "SecurityError");
  });
  await expect(store.list()).rejects.toThrow("blocks storage");
});
