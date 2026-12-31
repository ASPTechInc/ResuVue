// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { normaliseDocument } from '@resuvue/shared';
import { onBeforeUnmount, ref, watch } from 'vue';
import { resumes } from './resumes.js';

const DELAY = 800;

/** Loads a résumé and saves it shortly after every change. */
export function useResume(id) {
  const resume = ref();
  const status = ref('loading'); // loading, saved, unsaved, saving or error
  const error = ref('');
  let timer;
  let saving;
  // Counted, so that typing during a save is noticed: the two differ until everything is stored
  let edits = 0;
  let savedEdits = 0;
  let stopWatching;

  function show(data) {
    // Otherwise filling in the loaded résumé would count as an edit
    stopWatching?.();
    clearTimeout(timer);
    resume.value = { ...data, document: normaliseDocument(data.document) };
    savedEdits = edits;
    status.value = 'saved';
    error.value = '';
    stopWatching = watch(
      resume,
      () => {
        edits += 1;
        status.value = 'unsaved';
        clearTimeout(timer);
        timer = setTimeout(() => save().catch(() => {}), DELAY);
      },
      { deep: true, flush: 'sync' },
    );
  }

  let revision;
  async function sendEdits() {
    // Again if the user typed while the last save was on its way
    while (savedEdits !== edits) {
      const sending = edits;
      status.value = 'saving';
      const { title, document } = resume.value;
      ({ revision } = await resumes.save(id, { title, document, revision }));
      savedEdits = sending;
    }
    status.value = 'saved';
    error.value = '';
  }

  /** Saves any changes now. Rejects if they could not be saved. */
  function save() {
    clearTimeout(timer);
    // One save at a time. Two would send the same revision and the second would be refused.
    saving ??= sendEdits()
      .catch(reason => {
        status.value = 'error';
        error.value = reason.message;
        throw reason;
      })
      .finally(() => (saving = undefined));
    return saving;
  }

  function replace(data) {
    revision = data.revision;
    show(data);
  }

  async function load() {
    try {
      replace(await resumes.read(id));
    } catch (reason) {
      status.value = 'error';
      error.value = reason.message;
    }
  }

  // Makes the browser ask before closing a tab with unsaved changes
  const warnIfUnsaved = event => {
    if (savedEdits !== edits) event.preventDefault();
  };
  addEventListener('beforeunload', warnIfUnsaved);
  onBeforeUnmount(() => {
    removeEventListener('beforeunload', warnIfUnsaved);
    clearTimeout(timer);
  });

  load();
  return { resume, status, error, save, replace };
}
