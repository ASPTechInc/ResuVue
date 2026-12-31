<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { ref } from 'vue';
import { resumes } from '../resumes.js';

const props = defineProps({
  id: { type: String, required: true },
  save: { type: Function, required: true },
});
const emit = defineEmits(['restored']);

const versions = ref();
const label = ref('');
const error = ref('');
const busy = ref(false);
const formatDate = value => new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

// Does something and then shows the list as it is now
async function run(action) {
  busy.value = true;
  error.value = '';
  try {
    await action();
    versions.value = await resumes.listVersions(props.id);
  } catch (reason) {
    error.value = reason.message;
  } finally {
    busy.value = false;
  }
}

// A version is a copy of the stored résumé, so save the latest changes first
const create = () =>
  run(async () => {
    await props.save();
    await resumes.addVersion(props.id, label.value);
    label.value = '';
  });

const restore = version =>
  run(async () => {
    await props.save();
    emit('restored', await resumes.restoreVersion(props.id, version.id));
  });

function remove(version) {
  if (confirm(`Delete the version “${version.label}”?`)) run(() => resumes.removeVersion(props.id, version.id));
}

run(() => {});
</script>

<template>
  <section class="card">
    <h2>Versions</h2>
    <p class="hint">Keep a copy of this résumé before a big change. Restoring one keeps your current draft too.</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <form class="inline-form" @submit.prevent="create">
      <label class="field">
        <span>Name</span>
        <input v-model="label" placeholder="Such as: Sent to Acme" maxlength="200" required />
      </label>
      <button class="primary" :disabled="busy">Save version</button>
    </form>
    <p v-if="versions?.length === 0" class="empty">No versions yet.</p>
    <ul v-else-if="versions" class="versions">
      <li v-for="version in versions" :key="version.id">
        <span
          ><strong>{{ version.label }}</strong
          ><br />{{ formatDate(version.createdAt) }}</span
        >
        <button type="button" :disabled="busy" :aria-label="`Restore ${version.label}`" @click="restore(version)">
          Restore
        </button>
        <button type="button" :disabled="busy" :aria-label="`Delete ${version.label}`" @click="remove(version)">
          Delete
        </button>
      </li>
    </ul>
  </section>
</template>
