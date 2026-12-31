<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { onMounted, ref } from "vue";
import { DOCUMENTS } from "../documents.js";

const props = defineProps({ name: { type: String, required: true } });

const { title, html, text } = DOCUMENTS[props.name];
const content = ref("");
const error = ref("");

onMounted(async () => {
  try {
    content.value = await (html ?? text)();
  } catch {
    error.value = "This page could not be loaded. Check your connection.";
  }
});
</script>

<template>
  <main class="about">
    <p><RouterLink to="/about">← About</RouterLink></p>
    <h1>{{ title }}</h1>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <!-- eslint-disable-next-line vue/no-v-html -- made from this repository's own files at build time -->
    <div v-else-if="html" class="prose" v-html="content"></div>
    <pre v-else tabindex="0">{{ content }}</pre>
  </main>
</template>
