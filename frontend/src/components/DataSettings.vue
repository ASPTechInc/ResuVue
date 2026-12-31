<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { ref } from "vue";
import { downloadBlob } from "../api.js";
import { createBackup, decryptBackup, encryptBackup, isEncrypted, readBackup, restoreBackup } from "../backup.js";
import { BROWSER_ONLY, resumes } from "../resumes.js";
import { useAction } from "../useAction.js";

const { busy, error, message, run } = useAction();
const password = ref("");
const repeated = ref("");
const locked = ref(); // an encrypted backup that was chosen and waits for its password
const unlockPassword = ref("");
const count = number => `${number} ${number === 1 ? "résumé" : "résumés"}`;

const backUp = () =>
  run(async () => {
    // A typing mistake here would make the backup useless
    if (password.value !== repeated.value) throw new Error("The two passwords are not the same.");
    const backup = await createBackup(resumes);
    if (backup.resumes.length === 0) return "There are no résumés to back up yet.";
    const contents = password.value ? await encryptBackup(backup, password.value) : backup;
    // Calling it JSON could make a browser change the ending of the file name
    const file = new Blob([JSON.stringify(contents)], { type: "application/octet-stream" });
    downloadBlob(file, `resuvue-${backup.createdAt.slice(0, 10)}.backup`);
    const how = password.value ? "with a password. Keep it safe: nobody can open the file without it" : "unencrypted";
    password.value = repeated.value = "";
    return `Backed up ${count(backup.resumes.length)}, ${how}.`;
  });

const restore = async backup => `Restored ${count(await restoreBackup(resumes, backup))} from the backup.`;

function choose(event) {
  const [file] = event.target.files;
  event.target.value = ""; // so that the same file can be chosen again
  if (!file) return;
  locked.value = undefined;
  unlockPassword.value = "";
  run(async () => {
    const backup = readBackup(await file.text());
    if (!isEncrypted(backup)) return restore(backup);
    locked.value = backup;
  });
}

const unlock = () =>
  run(async () => {
    const backup = await decryptBackup(locked.value, unlockPassword.value);
    locked.value = undefined;
    unlockPassword.value = "";
    return restore(backup);
  });
</script>

<template>
  <section class="card">
    <h2>Backup</h2>
    <p v-if="BROWSER_ONLY" class="hint">
      Your résumés are kept only in this browser and are never uploaded. Clearing the browser's data deletes them, so
      back them up now and then.
    </p>
    <p class="hint">
      A .backup file holds every résumé with its versions. Restore it here or in any other ResuVue. Restoring adds to
      the résumés you have and replaces none.
    </p>
    <form @submit.prevent="backUp">
      <div class="fields">
        <label class="field">
          <span>Backup password (recommended)</span>
          <input v-model="password" type="password" autocomplete="new-password" maxlength="200" />
        </label>
        <label class="field">
          <span>Repeat the backup password</span>
          <input v-model="repeated" type="password" autocomplete="new-password" maxlength="200" />
        </label>
      </div>
      <p class="hint">Encrypts the file. Without a password, anyone who gets the file can read your résumés.</p>
      <div class="actions">
        <button class="primary" :disabled="busy">Download backup</button>
        <label class="button">
          Restore backup
          <input type="file" accept=".backup" class="visually-hidden" :disabled="busy" @change="choose" />
        </label>
      </div>
    </form>
    <form v-if="locked" class="unlock" @submit.prevent="unlock">
      <label class="field">
        <span>This backup is encrypted. Its password</span>
        <input v-model="unlockPassword" type="password" autocomplete="off" required />
      </label>
      <button class="primary" :disabled="busy">Unlock and restore</button>
    </form>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p role="status">{{ message }}</p>
  </section>
</template>
