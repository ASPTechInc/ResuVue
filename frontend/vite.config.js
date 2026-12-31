// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import fs from 'node:fs';
import vue from '@vitejs/plugin-vue';
import { Marked } from 'marked';
import { defineConfig } from 'vitest/config';

const root = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const { version, homepage } = JSON.parse(root('package.json'));

/** Puts compose.yaml on the GitHub Pages site, whose About page tells people to download it. */
const composeFile = {
  name: 'compose-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'compose.yaml', source: root('compose.yaml') });
  },
};

/** Turns the changelog and the privacy policy into HTML for the pages under About. */
const markdown = {
  name: 'markdown',
  transform(source, id) {
    if (!id.endsWith('.md')) return;
    const changelog = id.endsWith('CHANGELOG.md');
    const renderer = {
      // The page has a separate main heading: a release goes below it, the policy's title is the same
      heading({ tokens, depth }) {
        if (depth === 1 && !changelog) return '';
        const level = changelog ? depth + 1 : depth;
        return `<h${level}>${this.parser.parseInline(tokens)}</h${level}>`;
      },
      // Only About links to other sites, so show addresses as text
      link({ href, tokens }) {
        const text = this.parser.parseInline(tokens);
        return changelog || text === href || !/^https?:/.test(href) ? text : `${text} (${href})`;
      },
    };
    const html = new Marked({ renderer }).parse(source);
    return { code: `export default ${JSON.stringify(html)};`, map: null, moduleType: 'js' };
  },
};

// `--mode pages` builds the version for GitHub Pages, which works without the API (see src/resumes.js)
export default defineConfig(({ mode }) => ({
  plugins: [vue(), markdown, mode === 'pages' && composeFile],
  define: {
    // RESUVUE_NO_UPDATER=1 leaves the updater out, for stores that install updates themselves
    'import.meta.env.UPDATER': JSON.stringify(!['1', 'true'].includes(process.env.RESUVUE_NO_UPDATER)),
    'import.meta.env.APP_VERSION': JSON.stringify(version),
    'import.meta.env.APP_SOURCE': JSON.stringify(homepage.split('#')[0]),
  },
  // Relative addresses work under any repository name, such as /ResuVue/
  base: mode === 'pages' ? './' : '/',
  build: {
    license: { fileName: 'licenses.txt' }, // the licences ask for their text to be included
    outDir: mode === 'pages' ? 'dist-pages' : 'dist',
    chunkSizeWarningLimit: 900, // the PDF library and its fonts, loaded on the first PDF download
  },
  server: {
    port: 5173,
    strictPort: true,
    // Keep the original Host header: the API compares it with Origin to block other sites
    proxy: { '/api': { target: `http://127.0.0.1:${process.env.PORT ?? 3000}`, changeOrigin: false } },
  },
  test: { environment: 'jsdom', include: ['test/**/*.test.js'] },
}));
