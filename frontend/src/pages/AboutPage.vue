<!--
SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation

SPDX-License-Identifier: MIT
-->

<script setup>
import { DOCUMENTS } from '../documents.js';
import { BROWSER_ONLY } from '../resumes.js';

const SOURCE = import.meta.env.APP_SOURCE;
const VERSION = import.meta.env.APP_VERSION;
const composeUrl = new URL('compose.yaml', location.href.split('#')[0]).href;
</script>

<template>
  <main class="about">
    <h1>About ResuVue</h1>
    <p>
      ResuVue is free and open-source software under the MIT Licence. Anyone may use, study, share and change it. It has
      no advertising, analytics or tracking.
    </p>
    <p>{{ VERSION === '0.0.0' ? 'Development version' : `Version ${VERSION}` }}</p>
    <ul class="links">
      <li v-for="({ title }, name) in DOCUMENTS" :key="name">
        <RouterLink :to="`/about/${name}`">{{ title }}</RouterLink>
      </li>
      <li><a :href="SOURCE">Source code</a> (GitHub)</li>
      <li><a :href="`${SOURCE}/issues`">Report a problem</a> (GitHub)</li>
    </ul>
    <p class="hint">PDF files use the Roboto typeface, under the Apache License 2.0.</p>

    <section v-if="BROWSER_ONLY" id="self-host" class="card">
      <h2>Run it on your server</h2>
      <p>
        This site keeps résumés in your browser. To sign in from any device, run the version with accounts and a
        database. With Docker installed:
      </p>
      <pre tabindex="0"><code>mkdir resuvue &amp;&amp; cd resuvue
curl -fO {{ composeUrl }}
docker compose up --detach --wait</code></pre>
      <p>
        Then open http://localhost:3000. To bring your résumés along, download a backup under
        <RouterLink to="/settings">Settings</RouterLink> here and restore it there. The README in the source code
        explains settings, updates and HTTPS.
      </p>
      <p><a :href="composeUrl" download>Download compose.yaml</a></p>
    </section>
  </main>
</template>
