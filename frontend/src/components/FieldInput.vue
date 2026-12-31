<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { parseDate, safeUrl } from '@resuvue/shared';
import { computed } from 'vue';

const props = defineProps({ field: { type: Object, required: true } });
const model = defineModel({ type: [String, Array], required: true });

// A list is typed as one item per line
const lines = computed({
  get: () => model.value.join('\n'),
  set: value => (model.value = value === '' ? [] : value.split('\n')),
});
// Only a hint. What was typed is kept, as it may be half finished.
const problem = computed(() => {
  if (!model.value) return '';
  if (props.field.type === 'date' && !parseDate(model.value)) return 'Use a year or a year and month, such as 2024-05';
  if (props.field.type === 'url' && !safeUrl(model.value)) return 'Enter a web address, such as example.org';
  return '';
});
</script>

<template>
  <label class="field" :class="`field-${field.type}`">
    <span>{{ field.label }}</span>
    <textarea v-if="field.type === 'list'" v-model="lines" rows="3"></textarea>
    <textarea v-else-if="field.type === 'long'" v-model="model" rows="4" maxlength="10000"></textarea>
    <input
      v-else
      v-model="model"
      :autocomplete="field.autocomplete ?? 'off'"
      :inputmode="field.type === 'url' ? 'url' : undefined"
      :placeholder="field.type === 'date' ? 'YYYY-MM' : undefined"
      :maxlength="field.type === 'date' ? 10 : 500"
      :aria-invalid="problem ? true : undefined"
    />
    <small v-if="problem" class="problem">{{ problem }}</small>
  </label>
</template>
