// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { ref } from 'vue';
import { api } from './api.js';
import { BROWSER_ONLY } from './resumes.js';

/**
 * The signed-in user, null when signed out or undefined before the first check.
 * The browser-only version has no accounts, so whoever opens it counts as signed in.
 */
export const user = ref(BROWSER_ONLY ? {} : undefined);

export async function loadUser() {
  if (user.value !== undefined) return;
  try {
    user.value = await api.get('/auth/me');
  } catch (error) {
    // 401 only means that nobody is signed in
    if (error.status !== 401) throw error;
    user.value = null;
  }
}

export async function signIn(mode, credentials) {
  user.value = await api.post(`/auth/${mode}`, credentials);
}

export async function signOut() {
  await api.post('/auth/logout');
  user.value = null;
}

/** False when whoever runs the server has closed sign-up. */
export const registrationOpen = async () => (await api.get('/auth/options')).registration;

export const changePassword = (password, newPassword) => api.put('/auth/password', { password, newPassword });

/** Returns how many sessions were ended. */
export const signOutOthers = async () => (await api.post('/auth/logout-others')).signedOut;

export async function deleteAccount(password) {
  await api.delete('/auth/me', { password });
  user.value = null;
}
