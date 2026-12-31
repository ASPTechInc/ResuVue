<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { computed, ref } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import { downloadBlob } from '../api.js';
import ContentPanel from '../components/ContentPanel.vue';
import DesignPanel from '../components/DesignPanel.vue';
import InsightsPanel from '../components/InsightsPanel.vue';
import ResumePreview from '../components/ResumePreview.vue';
import VersionsPanel from '../components/VersionsPanel.vue';
import { resumes } from '../resumes.js';
import { useResume } from '../useResume.js';

const props = defineProps({ id: { type: String, required: true } });

const TABS = { content: 'Content', design: 'Design', versions: 'Versions', insights: 'Insights', preview: 'Preview' };
const STATUS = {
  loading: 'Loading…',
  saved: 'Saved',
  unsaved: 'Unsaved changes',
  saving: 'Saving…',
  error: 'Not saved',
};

const { resume, status, error, save, replace } = useResume(props.id);
const tab = ref('content');
const document = computed(() => resume.value?.document);

const pdfError = ref('');

// The PDF is made from the stored résumé, so save first
async function downloadPdf() {
  pdfError.value = '';
  try {
    await save();
  } catch {
    return; // The error is already on the page
  }
  try {
    await resumes.downloadPdf(props.id);
  } catch (reason) {
    pdfError.value = `The PDF could not be made: ${reason.message}`;
  }
}

// Includes the design, so importing the file brings back the same résumé
function downloadJson() {
  const file = new Blob([JSON.stringify(document.value, null, 2)], { type: 'application/json' });
  downloadBlob(file, `${resume.value.title}.json`);
}

// Save on the way out and only ask if that fails
onBeforeRouteLeave(async () => {
  if (!resume.value) return true;
  try {
    await save();
    return true;
  } catch {
    return confirm('Your latest changes could not be saved. Leave and lose them?');
  }
});
</script>

<template>
  <main class="editor">
    <p v-if="error || pdfError" class="error" role="alert">{{ error || pdfError }}</p>
    <template v-if="resume">
      <h1 class="visually-hidden">Edit {{ resume.title }}</h1>
      <div class="editor-bar">
        <label class="field title-field">
          <span class="visually-hidden">Résumé name</span>
          <input v-model="resume.title" maxlength="200" required />
        </label>
        <span class="status" role="status">{{ STATUS[status] }}</span>
        <button type="button" @click="downloadJson">Export JSON</button>
        <button type="button" class="primary" @click="downloadPdf">Download PDF</button>
      </div>

      <nav class="tabs" aria-label="Editor">
        <button
          v-for="(label, key) in TABS"
          :key="key"
          type="button"
          :class="[`tab-${key}`]"
          :aria-current="tab === key ? 'page' : undefined"
          @click="tab = key"
        >
          {{ label }}
        </button>
      </nav>

      <div class="workspace" :class="{ wide: tab === 'insights', 'preview-only': tab === 'preview' }">
        <div class="panel">
          <ContentPanel v-if="tab === 'content'" :document="document" />
          <DesignPanel v-else-if="tab === 'design'" :settings="document.meta.resuvue" />
          <VersionsPanel v-else-if="tab === 'versions'" :id="id" :save="save" @restored="replace" />
          <InsightsPanel v-else-if="tab === 'insights'" :document="document" />
        </div>
        <section v-if="tab !== 'insights'" class="preview-pane" aria-label="Live preview">
          <ResumePreview :document="document" />
        </section>
      </div>
    </template>
  </main>
</template>
