<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { toView } from "@resuvue/shared";
import { computed } from "vue";
import PreviewSection from "./PreviewSection.vue";

const props = defineProps({ document: { type: Object, required: true } });

const view = computed(() => toView(props.document));
// Only Modern has a sidebar. The others show every section in one column.
const hasSidebar = computed(() => view.value.template === "modern");
const main = computed(() => view.value.sections.filter(section => !hasSidebar.value || !section.aside));
const aside = computed(() => view.value.sections.filter(section => hasSidebar.value && section.aside));
</script>

<template>
  <div class="paper-frame">
    <article class="paper" :class="`paper-${view.template}`" :style="{ '--accent': view.accent }">
      <header>
        <h1>{{ view.name || "Your name" }}</h1>
        <p v-if="view.label" class="paper-label">{{ view.label }}</p>
        <ul v-if="!hasSidebar" class="paper-contact">
          <li v-for="(item, index) in view.contact" :key="index">
            <a v-if="item.url" :href="item.url" target="_blank" rel="noopener noreferrer">{{ item.text }}</a>
            <template v-else>{{ item.text }}</template>
          </li>
        </ul>
      </header>
      <div class="paper-body">
        <aside v-if="hasSidebar">
          <section v-if="view.contact.length">
            <h2>Contact</h2>
            <p v-for="(item, index) in view.contact" :key="index">
              <a v-if="item.url" :href="item.url" target="_blank" rel="noopener noreferrer">{{ item.text }}</a>
              <template v-else>{{ item.text }}</template>
            </p>
          </section>
          <PreviewSection v-for="section in aside" :key="section.id" :section="section" />
        </aside>
        <div>
          <p v-if="view.summary" class="paper-text">{{ view.summary }}</p>
          <PreviewSection v-for="section in main" :key="section.id" :section="section" />
        </div>
      </div>
    </article>
  </div>
</template>
