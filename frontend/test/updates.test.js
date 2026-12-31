// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const page = file => `<!doctype html><script type="module" src="${file}"></script><div id="app"></div>`;
let served;

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  document.head.innerHTML = '<script type="module" src="/assets/index-old.js"></script>';
  served = page("/assets/index-old.js");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(served)),
  );
});
afterEach(() => {
  document.head.innerHTML = "";
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const load = () => import("../src/updates.js");

test("finds a new version by the files the page loads", async () => {
  const { available, checkForUpdates } = await load();
  expect(await checkForUpdates()).toBe(false);
  served = page("/assets/index-new.js");
  expect(await checkForUpdates()).toBe(true);
  expect(available.value).toBe(true);
});

test("reports an answer that is not ResuVue and a server that cannot be reached", async () => {
  const { checkForUpdates } = await load();
  served = "<h1>Sign in to this Wi-Fi</h1>";
  await expect(checkForUpdates()).rejects.toThrow("Could not check for updates");
  fetch.mockRejectedValueOnce(new TypeError("offline"));
  await expect(checkForUpdates()).rejects.toThrow("Could not check for updates");
});

test("is off at first and then never checks by itself; when on, it checks every hour", async () => {
  vi.useFakeTimers();
  const { autoUpdate, startUpdates } = await load();
  startUpdates({ afterEach: () => {} });
  expect(autoUpdate.value).toBe(false);
  await vi.advanceTimersByTimeAsync(3 * 60 * 60 * 1000);
  expect(fetch).not.toHaveBeenCalled();

  autoUpdate.value = true;
  await vi.advanceTimersByTimeAsync(2 * 60 * 60 * 1000);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(localStorage.getItem("resuvue-auto-update")).toBe("on");
});

test("the choice is remembered", async () => {
  localStorage.setItem("resuvue-auto-update", "on");
  const { autoUpdate, startUpdates } = await load();
  expect(autoUpdate.value).toBe(true);
  startUpdates({ afterEach: () => {} });
  await flushPromises();
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("a new version is loaded on the way to another page and tried only once", async () => {
  // jsdom cannot reload, so stand in for the page's address
  const reload = vi.fn();
  vi.stubGlobal("location", { reload });
  sessionStorage.clear();
  const { autoUpdate, checkForUpdates, startUpdates } = await load();
  let navigate;
  startUpdates({ afterEach: callback => (navigate = callback) });
  served = page("/assets/index-new.js");
  await checkForUpdates();
  navigate();
  expect(reload).not.toHaveBeenCalled(); // automatic updates are off

  autoUpdate.value = true;
  navigate({}, {}, new Error("the user stayed on the page"));
  expect(reload).not.toHaveBeenCalled();
  navigate();
  navigate();
  expect(reload).toHaveBeenCalledOnce();
});
