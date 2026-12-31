<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
defineProps({ section: { type: Object, required: true } });
</script>

<template>
  <section>
    <h2>{{ section.title }}</h2>
    <div v-for="(entry, index) in section.entries" :key="index" class="entry">
      <div class="entry-head">
        <h3>
          <a v-if="entry.url" :href="entry.url" target="_blank" rel="noopener noreferrer">{{ entry.heading }}</a>
          <template v-else>{{ entry.heading }}</template>
          <span v-if="entry.sub">{{ entry.heading ? ` · ${entry.sub}` : entry.sub }}</span>
        </h3>
        <span v-if="entry.dates" class="dates">{{ entry.dates }}</span>
      </div>
      <p v-if="entry.text" class="paper-text">{{ entry.text }}</p>
      <ul v-if="entry.bullets.length">
        <li v-for="(bullet, position) in entry.bullets" :key="position">{{ bullet }}</li>
      </ul>
      <p v-if="entry.tags.length" class="tags">{{ entry.tags.join(', ') }}</p>
    </div>
  </section>
</template>
