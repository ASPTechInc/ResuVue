<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { ACCENTS, TEMPLATES } from '@resuvue/shared';

defineProps({ settings: { type: Object, required: true } });
</script>

<template>
  <fieldset class="card">
    <legend>Template</legend>
    <label v-for="template in TEMPLATES" :key="template.id" class="template">
      <input v-model="settings.template" type="radio" name="template" :value="template.id" />
      <span class="thumb" :class="`thumb-${template.id}`" :style="{ '--accent': settings.accent }" aria-hidden="true">
        <i></i><i></i><i></i><i></i>
      </span>
      <span>
        <strong>{{ template.name }}</strong><br />{{ template.description }}
      </span>
    </label>
  </fieldset>

  <fieldset class="card">
    <legend>Colour</legend>
    <div class="swatches">
      <label v-for="(accent, index) in ACCENTS" :key="accent" class="swatch" :style="{ background: accent }">
        <input v-model="settings.accent" type="radio" name="accent" :value="accent" />
        <span class="visually-hidden">
          {{ ['Blue', 'Teal', 'Violet', 'Raspberry', 'Brown', 'Charcoal'][index] }}
        </span>
      </label>
      <!-- lazy: waits until a colour is chosen instead of following every move in the picker -->
      <label class="custom-colour">Custom <input v-model.lazy="settings.accent" type="color" /></label>
    </div>
  </fieldset>
</template>
