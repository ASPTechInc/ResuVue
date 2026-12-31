<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { registrationOpen, signIn } from '../session.js';

const props = defineProps({ mode: { type: String, required: true } });

const router = useRouter();
const email = ref('');
const password = ref('');
const error = ref('');
const busy = ref(false);
const registering = computed(() => props.mode === 'register');
const open = ref(true);

// If this fails, trying to sign up still gives the reason
registrationOpen().then(
  value => (open.value = value),
  () => {},
);

async function submit() {
  busy.value = true;
  error.value = '';
  try {
    await signIn(props.mode, { email: email.value, password: password.value });
    await router.push('/');
  } catch (reason) {
    error.value = reason.message;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="sign-in">
    <section class="pitch">
      <h1>Your story, on one page.</h1>
      <p>Fill in a form, watch your résumé take shape and download it as a PDF.</p>
      <ul>
        <li>Three templates and your choice of colour</li>
        <li>Drag sections into the order you want</li>
        <li>Keep versions and go back to any of them</li>
        <li>Import and export JSON Resume files</li>
      </ul>
    </section>
    <section v-if="registering && !open" class="card">
      <h2>Create an account</h2>
      <p>This server does not accept new accounts. Ask whoever runs it or host ResuVue yourself.</p>
      <p>Already have an account? <RouterLink to="/sign-in">Sign in</RouterLink></p>
    </section>
    <form v-else class="card" @submit.prevent="submit">
      <h2>{{ registering ? 'Create an account' : 'Sign in' }}</h2>
      <label class="field">
        <span>Email</span>
        <input v-model="email" type="email" autocomplete="email" required />
      </label>
      <label class="field">
        <span>Password</span>
        <input
          v-model="password"
          type="password"
          :autocomplete="registering ? 'new-password' : 'current-password'"
          :minlength="registering ? 10 : undefined"
          required
        />
        <small v-if="registering">At least 10 characters. A forgotten password cannot be reset, so keep it safe.</small>
      </label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="primary" :disabled="busy">{{ registering ? 'Create account' : 'Sign in' }}</button>
      <p v-if="registering">Already have an account? <RouterLink to="/sign-in">Sign in</RouterLink></p>
      <p v-else-if="open">New to ResuVue? <RouterLink to="/register">Create an account</RouterLink></p>
    </form>
  </main>
</template>
