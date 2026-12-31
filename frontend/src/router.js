// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router';
import { DOCUMENTS } from './documents.js';
import DashboardPage from './pages/DashboardPage.vue';
import SignInPage from './pages/SignInPage.vue';
import { BROWSER_ONLY } from './resumes.js';
import { loadUser, user } from './session.js';

export const router = createRouter({
  // GitHub Pages answers 404 for any path that is not a file, so that version keeps its routes after #
  history: BROWSER_ONLY ? createWebHashHistory() : createWebHistory(),
  // public: opens without signing in. signedIn: a public page that is also for people who have.
  routes: [
    { path: '/', component: DashboardPage, meta: { title: 'Your résumés' } },
    { path: '/sign-in', component: SignInPage, props: { mode: 'login' }, meta: { public: true, title: 'Sign in' } },
    {
      path: '/register',
      component: SignInPage,
      props: { mode: 'register' },
      meta: { public: true, title: 'Create an account' },
    },
    {
      path: '/resumes/:id',
      component: () => import('./pages/EditorPage.vue'),
      props: true,
      meta: { title: 'Edit résumé' },
    },
    {
      path: '/about',
      component: () => import('./pages/AboutPage.vue'),
      meta: { public: true, signedIn: true, title: 'About' },
    },
    {
      path: '/settings',
      component: () => import('./pages/SettingsPage.vue'),
      meta: { public: true, signedIn: true, title: 'Settings' },
    },
    ...Object.entries(DOCUMENTS).map(([name, { title }]) => ({
      path: `/about/${name}`,
      component: () => import('./pages/DocumentPage.vue'),
      props: { name },
      meta: { public: true, signedIn: true, title },
    })),
    { path: '/:path(.*)', redirect: '/' },
  ],
});

router.beforeEach(async to => {
  try {
    await loadUser();
  } catch {
    if (!to.meta.public) return '/sign-in'; // the server is down; signing in shows why
  }
  if (!to.meta.public && !user.value) return '/sign-in';
  if (to.meta.public && !to.meta.signedIn && user.value) return '/';
});

router.afterEach(to => {
  document.title = `${to.meta.title} · ResuVue`;
});
