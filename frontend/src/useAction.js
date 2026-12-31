// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { ref } from 'vue';

/** Runs one action at a time for a page and keeps what to tell the user about it. */
export function useAction() {
  const busy = ref(false);
  const error = ref('');
  const message = ref('');

  async function run(action) {
    busy.value = true;
    error.value = '';
    message.value = '';
    try {
      message.value = (await action()) ?? '';
    } catch (reason) {
      error.value = reason.message;
    } finally {
      busy.value = false;
    }
  }

  return { busy, error, message, run };
}
