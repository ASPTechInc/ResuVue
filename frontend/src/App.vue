<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { BROWSER_ONLY } from './resumes.js';
import { signOut, user } from './session.js';

const router = useRouter();
const error = ref('');

async function leave() {
  error.value = '';
  try {
    // Leave the page first, so that the editor can save its last changes
    await router.push('/');
    if (router.currentRoute.value.path !== '/') return; // the user chose to stay
    await signOut();
    await router.push('/sign-in');
  } catch (reason) {
    error.value = reason.message;
  }
}
</script>

<template>
  <header class="topbar">
    <RouterLink to="/" class="brand"><img src="/icon.svg" alt="" width="28" height="28" /> ResuVue</RouterLink>
    <nav aria-label="Application">
      <RouterLink to="/settings">Settings</RouterLink>
      <RouterLink to="/about">About</RouterLink>
    </nav>
    <button v-if="user && !BROWSER_ONLY" type="button" @click="leave">Sign out</button>
  </header>
  <p v-if="error" class="error page-error" role="alert">{{ error }}</p>
  <RouterView v-slot="{ Component, route }">
    <!-- The key starts each address afresh, so nothing is left over from the last résumé -->
    <component :is="Component" :key="route.path" />
  </RouterView>
</template>
