<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
// Keyboard and screen reader alternative to dragging
const props = defineProps({
  list: { type: Array, required: true },
  index: { type: Number, required: true },
  name: { type: String, required: true },
});

function move(offset) {
  // The list is shared with the parent on purpose: it is part of the résumé being edited
  const { list, index } = props;
  list.splice(index + offset, 0, ...list.splice(index, 1));
}
</script>

<template>
  <button type="button" class="icon" :disabled="index === 0" :aria-label="`Move ${name} up`" @click="move(-1)">
    ↑
  </button>
  <button
    type="button"
    class="icon"
    :disabled="index === list.length - 1"
    :aria-label="`Move ${name} down`"
    @click="move(1)"
  >
    ↓
  </button>
</template>
