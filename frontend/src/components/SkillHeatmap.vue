<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { computed, ref } from "vue";

const props = defineProps({ heatmap: { type: Object, required: true } });

const LEVELS = 5;
// Up to five mentions, each number has a separate shade. Above that, the shades are shared out.
const level = count =>
  count === 0 ? 0 : Math.max(1, Math.ceil((count / Math.max(props.heatmap.max, LEVELS)) * LEVELS));
const legend = computed(() => Array.from({ length: props.heatmap.max + 1 }, (_, count) => count));

const active = ref();
const describe = (row, cell) =>
  `${row.skill}, ${cell.year}: ${cell.count === 0 ? "not mentioned" : cell.names.join(", ")}`;
</script>

<template>
  <div class="heatmap-scroll" tabindex="0" role="region" aria-label="Skill heatmap">
    <table class="heatmap" @mouseleave="active = undefined">
      <thead>
        <tr>
          <th scope="col">Skill</th>
          <th v-for="year in heatmap.years" :key="year" scope="col">{{ year }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in heatmap.rows" :key="index">
          <th scope="row">{{ row.skill }}</th>
          <td
            v-for="cell in row.cells"
            :key="cell.year"
            :class="`level-${level(cell.count)}`"
            :title="describe(row, cell)"
            @mouseenter="active = describe(row, cell)"
          >
            <span>{{ cell.count || "" }}<span v-if="!cell.count" class="visually-hidden">0</span></span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <div class="heatmap-foot">
    <span>{{ active ?? "Point at a square to see what it counts." }}</span>
    <span v-if="legend.length <= 8" class="heatmap-legend" aria-hidden="true">
      Mentions <i v-for="count in legend" :key="count" :class="`level-${level(count)}`">{{ count }}</i>
    </span>
  </div>
</template>
