<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { BROWSER_ONLY } from "../resumes.js";
import { autoUpdate, available, checkForUpdates, update } from "../updates.js";
import { useAction } from "../useAction.js";

const { busy, error, message, run } = useAction();

const check = () =>
  run(async () => {
    if (!(await checkForUpdates())) return "You have the newest version.";
    // With automatic updates on, there is no need to ask
    if (autoUpdate.value) update();
  });
</script>

<template>
  <section class="card">
    <h2>Updates</h2>
    <label class="switch">
      <input v-model="autoUpdate" type="checkbox" role="switch" @change="autoUpdate && check()" />
      Update automatically
    </label>
    <p class="hint">
      Checks for a new version every hour and loads it when you go to another page. Your work is saved first.
      <template v-if="!BROWSER_ONLY">New versions appear once whoever runs this server has installed them.</template>
    </p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p role="status">{{ available ? "A new version is available." : message }}</p>
    <div class="actions">
      <button v-if="available" type="button" class="primary" @click="update">Update now</button>
      <button v-else type="button" :disabled="busy" @click="check">Check for updates</button>
    </div>
  </section>
</template>
