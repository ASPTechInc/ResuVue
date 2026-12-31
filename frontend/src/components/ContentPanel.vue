<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import {
  BASICS_FIELDS,
  LOCATION_FIELDS,
  PROFILE_FIELDS,
  blankItem,
  isCustom,
  itemsOf,
  sectionType,
} from '@resuvue/shared';
import { computed } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import FieldInput from './FieldInput.vue';
import ItemList from './ItemList.vue';
import MoveButtons from './MoveButtons.vue';

// Edited in place: useResume watches the document and saves it
const props = defineProps({ document: { type: Object, required: true } });

const sections = computed({
  get: () => props.document.meta.resuvue.sections,
  set: value => (props.document.meta.resuvue.sections = value),
});

function addSection() {
  // The prefix is what marks a section as custom; the rest only has to be unique
  const id = `custom-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  sections.value.push({ id, title: 'New section', visible: true, items: [blankItem(id)] });
}

function removeSection(index) {
  const { title, items } = sections.value[index];
  if (items.length > 0 && !confirm(`Remove the section “${title}” and what is in it?`)) return;
  sections.value.splice(index, 1);
}

// Custom sections hold separate items. The others are lists in the JSON Resume document.
function setItems(section, items) {
  if (isCustom(section.id)) section.items = items;
  else props.document[section.id] = items;
}
</script>

<template>
  <section class="card">
    <h2>About you</h2>
    <div class="fields">
      <FieldInput v-for="field in BASICS_FIELDS" :key="field.key" v-model="document.basics[field.key]" :field="field" />
      <FieldInput
        v-for="field in LOCATION_FIELDS"
        :key="field.key"
        v-model="document.basics.location[field.key]"
        :field="field"
      />
    </div>
    <h3>Online profiles</h3>
    <ItemList
      v-model="document.basics.profiles"
      :fields="PROFILE_FIELDS"
      item-name="profile"
      :new-item="() => ({ network: '', username: '', url: '' })"
    />
  </section>

  <h2>Sections</h2>
  <p class="hint">Drag a section by its handle or use the arrows to change its place in the résumé.</p>
  <VueDraggable v-model="sections" handle=".section-handle" :animation="150">
    <details v-for="(section, index) in sections" :key="section.id" class="card section">
      <summary>
        <span class="handle section-handle" aria-hidden="true">⠿</span>
        <span class="section-title">{{ section.title }}</span>
        <span class="count">{{ section.visible ? itemsOf(document, section).length : 'Hidden' }}</span>
      </summary>
      <div class="section-bar">
        <label class="field">
          <span>Section heading</span>
          <input v-model="section.title" maxlength="100" />
        </label>
        <label class="checkbox"><input v-model="section.visible" type="checkbox" /> Show in résumé</label>
        <MoveButtons :list="sections" :index="index" :name="section.title" />
        <button v-if="isCustom(section.id)" type="button" @click="removeSection(index)">Remove section</button>
      </div>
      <ItemList
        :model-value="itemsOf(document, section)"
        :fields="sectionType(section.id).fields"
        :item-name="sectionType(section.id).item"
        :new-item="() => blankItem(section.id)"
        @update:model-value="setItems(section, $event)"
      />
    </details>
  </VueDraggable>
  <button type="button" @click="addSection">Add a custom section</button>
</template>
