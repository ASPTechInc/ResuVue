<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { nextTick, ref } from "vue";
import { VueDraggable } from "vue-draggable-plus";
import FieldInput from "./FieldInput.vue";
import MoveButtons from "./MoveButtons.vue";

const props = defineProps({
  fields: { type: Array, required: true },
  itemName: { type: String, required: true },
  newItem: { type: Function, required: true },
});
const items = defineModel({ type: Array, required: true });
const root = ref();

async function add() {
  items.value.push(props.newItem());
  // The new fields exist after the next update; put the cursor in the first one
  await nextTick();
  root.value.querySelector(".item:last-child input")?.focus();
}
</script>

<template>
  <div ref="root">
    <VueDraggable v-model="items" handle=".item-handle" :animation="150">
      <fieldset v-for="(item, index) in items" :key="index" class="item">
        <legend class="visually-hidden">{{ itemName }} {{ index + 1 }}</legend>
        <div class="item-bar">
          <span class="handle item-handle" aria-hidden="true">⠿</span>
          <MoveButtons :list="items" :index="index" :name="`${itemName} ${index + 1}`" />
          <button type="button" :aria-label="`Remove ${itemName} ${index + 1}`" @click="items.splice(index, 1)">
            Remove
          </button>
        </div>
        <div class="fields">
          <FieldInput v-for="field in fields" :key="field.key" v-model="item[field.key]" :field="field" />
        </div>
      </fieldset>
    </VueDraggable>
    <button type="button" @click="add">Add {{ itemName }}</button>
  </div>
</template>
