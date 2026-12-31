// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { ref, watchEffect } from 'vue';

const KEY = 'resuvue-theme';

function readTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    return ['light', 'dark'].includes(saved) ? saved : 'system';
  } catch {
    return 'system'; // storage is blocked
  }
}

export const theme = ref(readTheme());

watchEffect(() => {
  // style.css chooses its colours by this attribute
  document.documentElement.dataset.theme = theme.value;
  try {
    localStorage.setItem(KEY, theme.value);
  } catch {
    // The choice lasts until the page is closed
  }
});
