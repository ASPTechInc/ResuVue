<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { TIMELINE_KINDS } from '@resuvue/shared';
import { computed } from 'vue';

const props = defineProps({ entries: { type: Array, required: true } });

const kindLabel = id => TIMELINE_KINDS.find(kind => kind.id === id).label;
const kinds = computed(() => TIMELINE_KINDS.filter(({ id }) => props.entries.some(entry => entry.kind === id)));
// The axis runs from the start of the first year to the end of the last
const first = computed(() => Math.floor(Math.min(...props.entries.map(entry => entry.start)) / 12));
const last = computed(() => Math.ceil(Math.max(...props.entries.map(entry => entry.end)) / 12));
// How far along the axis a month is
const percent = months => ((months - first.value * 12) / ((last.value - first.value) * 12)) * 100;

const ticks = computed(() => {
  // About eight labels at most or they would overlap
  const step = Math.ceil((last.value - first.value) / 8);
  const years = [];
  for (let year = first.value; year < last.value; year += step) years.push({ year, left: percent(year * 12) });
  return years;
});
</script>

<template>
  <ul v-if="kinds.length > 1" class="legend">
    <li v-for="kind in kinds" :key="kind.id"><i :class="`kind-${kind.id}`"></i>{{ kind.label }}</li>
  </ul>
  <div class="timeline">
    <div class="axis" aria-hidden="true">
      <span v-for="tick in ticks" :key="tick.year" :style="{ left: `${tick.left}%` }">{{ tick.year }}</span>
    </div>
    <ul>
      <li v-for="(entry, index) in entries" :key="index">
        <p>
          <strong>{{ entry.name }}</strong><template v-if="entry.detail">, {{ entry.detail }}</template>
          <span>
            <span class="visually-hidden">{{ kindLabel(entry.kind) }}, </span>{{ entry.period }}</span
          >
        </p>
        <div class="track" :title="`${entry.name}: ${entry.period}`" aria-hidden="true">
          <i v-for="tick in ticks" :key="tick.year" class="gridline" :style="{ left: `${tick.left}%` }"></i>
          <i
            class="bar"
            :class="`kind-${entry.kind}`"
            :style="{ left: `${percent(entry.start)}%`, width: `${percent(entry.end) - percent(entry.start)}%` }"
          ></i>
        </div>
      </li>
    </ul>
  </div>
</template>
