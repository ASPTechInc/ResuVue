// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { ref, watch } from "vue";

// Finds and loads new versions of this page. A build with RESUVUE_NO_UPDATER=1 leaves this file out.
const KEY = "resuvue-auto-update";
const TRIED = "resuvue-update-tried";
const INTERVAL = 60 * 60 * 1000;

function stored(storage, key) {
  try {
    return window[storage].getItem(key);
  } catch {
    return null; // storage is blocked
  }
}

function store(storage, key, value) {
  try {
    window[storage].setItem(key, value);
  } catch {
    // The choice lasts until the page is closed
  }
}

export const autoUpdate = ref(stored("localStorage", KEY) === "on");
export const available = ref(false);
let newest = "";
let lastCheck = 0;

watch(autoUpdate, on => store("localStorage", KEY, on ? "on" : "off"));

/** The built files a page loads. Their names contain a hash of the whole application. */
const files = page =>
  [...page.querySelectorAll("script[type=module][src], link[rel=stylesheet][href]")].map(
    node => node.getAttribute("src") ?? node.getAttribute("href"),
  );

/** Asks the server this page came from and no other, whether it now has another version. */
export async function checkForUpdates() {
  lastCheck = Date.now();
  let next = [];
  try {
    const response = await fetch(import.meta.env.BASE_URL, { cache: "no-store" });
    if (response.ok) next = files(new DOMParser().parseFromString(await response.text(), "text/html"));
  } catch {
    // Reported below, like any other answer that is not this page
  }
  if (next.length === 0) throw new Error("Could not check for updates. Try again later.");
  const current = files(document);
  available.value = next.some(file => !current.includes(file));
  newest = next.join();
  return available.value;
}

export function update() {
  store("sessionStorage", TRIED, newest);
  location.reload();
}

/** With automatic updates on, checks once an hour and updates when the user moves to another page. */
export function startUpdates(router) {
  const check = () => {
    if (autoUpdate.value && Date.now() - lastCheck >= INTERVAL) checkForUpdates().catch(() => {});
  };
  check();
  setInterval(check, INTERVAL / 12); // often, because the last check can be at any time
  document.addEventListener("visibilitychange", check); // timers can stop while a tab is hidden

  router.afterEach((to, from, failure) => {
    // By now the editor has saved. Trying each version once avoids endless reloads behind a stale cache.
    const tried = stored("sessionStorage", TRIED) === newest;
    if (!failure && autoUpdate.value && available.value && !tried) update();
  });
}
