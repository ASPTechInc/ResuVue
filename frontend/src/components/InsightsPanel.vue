<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { skillHeatmap, timeline } from '@resuvue/shared';
import { computed } from 'vue';
import CareerTimeline from './CareerTimeline.vue';
import SkillHeatmap from './SkillHeatmap.vue';

const props = defineProps({ document: { type: Object, required: true } });

const entries = computed(() => timeline(props.document));
const heatmap = computed(() => skillHeatmap(props.document));
</script>

<template>
  <section class="card">
    <h2>Timeline</h2>
    <CareerTimeline v-if="entries.length" :entries="entries" />
    <p v-else class="empty">Add jobs, courses or projects with a start date to see them here.</p>
  </section>
  <section class="card">
    <h2>Skill heatmap</h2>
    <p class="hint">
      How many of each year’s jobs, courses and projects mention a skill or its related tools. An empty row is a skill
      your résumé claims but doesn’t show in use. Only you see this page.
    </p>
    <SkillHeatmap v-if="heatmap.rows.length" :heatmap="heatmap" />
    <p v-else class="empty">Add skills and at least one job, course or project with a start date.</p>
  </section>
</template>
