<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { defineAsyncComponent } from "vue";
import AccountSettings from "../components/AccountSettings.vue";
import DataSettings from "../components/DataSettings.vue";
import { BROWSER_ONLY } from "../resumes.js";
import { user } from "../session.js";
import { theme } from "../theme.js";

// Written so that a build without the updater does not contain it
const UpdateSettings = import.meta.env.UPDATER
  ? defineAsyncComponent(() => import("../components/UpdateSettings.vue"))
  : undefined;
const THEMES = { system: "System", light: "Light", dark: "Dark" };
</script>

<template>
  <main class="settings">
    <h1>Settings</h1>
    <fieldset class="card">
      <legend>Theme</legend>
      <div class="choices">
        <label v-for="(label, key) in THEMES" :key="key">
          <input v-model="theme" type="radio" name="theme" :value="key" /> {{ label }}
        </label>
      </div>
      <p class="hint">System follows the light or dark setting of your device.</p>
    </fieldset>
    <component :is="UpdateSettings" v-if="UpdateSettings" />
    <DataSettings v-if="user" />
    <AccountSettings v-if="user && !BROWSER_ONLY" />
    <p><RouterLink to="/about">About ResuVue</RouterLink></p>
  </main>
</template>
