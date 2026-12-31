<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { changePassword, deleteAccount, signOutOthers, user } from "../session.js";
import { useAction } from "../useAction.js";

const router = useRouter();
const { busy, error, message, run } = useAction();
const current = ref("");
const next = ref("");
const deletePassword = ref("");

const change = () =>
  run(async () => {
    await changePassword(current.value, next.value);
    current.value = next.value = "";
    return "Your password is changed and your other devices are signed out.";
  });

const signOutElsewhere = () =>
  run(async () => {
    const ended = await signOutOthers();
    if (ended === 0) return "You are not signed in anywhere else.";
    return `Signed out of ${ended} other ${ended === 1 ? "device" : "devices"}.`;
  });

function remove() {
  if (!confirm("Delete your account and every résumé in it? This cannot be undone.")) return;
  run(async () => {
    await deleteAccount(deletePassword.value);
    await router.push("/sign-in");
  });
}
</script>

<template>
  <section class="card">
    <h2>Account</h2>
    <p>Signed in as {{ user?.email }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p role="status">{{ message }}</p>

    <h3>Change password</h3>
    <form @submit.prevent="change">
      <div class="fields">
        <label class="field">
          <span>Current password</span>
          <input v-model="current" type="password" autocomplete="current-password" required />
        </label>
        <label class="field">
          <span>New password</span>
          <input v-model="next" type="password" autocomplete="new-password" minlength="10" maxlength="200" required />
          <small>At least 10 characters. This signs out your other devices.</small>
        </label>
      </div>
      <button :disabled="busy">Change password</button>
    </form>

    <h3>Other devices</h3>
    <p class="hint">Use this if you left yourself signed in somewhere or lost a device.</p>
    <button type="button" :disabled="busy" @click="signOutElsewhere">Sign out other devices</button>

    <h3>Delete account</h3>
    <form @submit.prevent="remove">
      <label class="field">
        <span>Password, to delete your account</span>
        <input v-model="deletePassword" type="password" autocomplete="current-password" required />
      </label>
      <button class="danger" :disabled="busy">Delete account</button>
    </form>
  </section>
</template>
