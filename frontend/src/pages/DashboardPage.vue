<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { TEMPLATES } from "@resuvue/shared";
import { ref } from "vue";
import { useRouter } from "vue-router";
import { isBackup } from "../backup.js";
import { BROWSER_ONLY, resumes as store } from "../resumes.js";
import { useAction } from "../useAction.js";

const router = useRouter();
const resumes = ref();
const title = ref("");
const { busy, error, run } = useAction();

const templateName = id => TEMPLATES.find(template => template.id === id)?.name;
const formatDate = value => new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

async function load() {
  resumes.value = await store.list();
}

async function create(body) {
  const { id } = await store.create(body);
  await router.push(`/resumes/${id}`);
}

function importFile(event) {
  const [file] = event.target.files;
  event.target.value = ""; // so that the same file can be chosen again
  if (!file) return;
  run(async () => {
    let document;
    try {
      document = JSON.parse(await file.text());
    } catch {
      throw new Error("That file is not valid JSON.");
    }
    if (isBackup(document)) throw new Error("That file is a backup. Restore it under Settings.");
    await create({ title: file.name.replace(/\.json$/i, "").slice(0, 200) || "Imported résumé", document });
  });
}

function remove(resume) {
  if (!confirm(`Delete “${resume.title}” and all of its versions? This cannot be undone.`)) return;
  run(async () => {
    await store.remove(resume.id);
    await load();
  });
}

run(load);
</script>

<template>
  <main class="dashboard">
    <h1>Your résumés</h1>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <form class="card new-resume" @submit.prevent="run(() => create({ title }))">
      <label class="field">
        <span>New résumé</span>
        <input v-model="title" placeholder="Such as: Product designer, 2027" maxlength="200" required />
      </label>
      <button class="primary" :disabled="busy">Create</button>
      <label class="button">
        Import JSON
        <input type="file" accept=".json,application/json" class="visually-hidden" @change="importFile" />
      </label>
    </form>

    <p v-if="resumes?.length === 0" class="empty">Nothing here yet. Name your first résumé above to start.</p>
    <ul v-else-if="resumes" class="resumes">
      <li v-for="resume in resumes" :key="resume.id" class="card" :style="{ '--accent': resume.accent }">
        <RouterLink :to="`/resumes/${resume.id}`" class="resume-title">{{ resume.title }}</RouterLink>
        <p>{{ templateName(resume.template) }} template<br />Edited {{ formatDate(resume.updatedAt) }}</p>
        <div class="actions">
          <button
            type="button"
            :disabled="busy"
            :aria-label="`Download PDF of ${resume.title}`"
            @click="run(() => store.downloadPdf(resume.id))"
          >
            Download PDF
          </button>
          <button type="button" :disabled="busy" :aria-label="`Delete ${resume.title}`" @click="remove(resume)">
            Delete
          </button>
        </div>
      </li>
    </ul>

    <p v-if="BROWSER_ONLY" class="hint storage-note">
      Your résumés are kept only in this browser. <RouterLink to="/settings">Back them up</RouterLink> now and then or
      <RouterLink to="/about">run ResuVue on your server</RouterLink> to use them on any device.
    </p>
  </main>
</template>
