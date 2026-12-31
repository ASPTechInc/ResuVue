// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

const js = require("@eslint/js");
const prettier = require("eslint-config-prettier");
const vue = require("eslint-plugin-vue");
const globals = require("globals");

module.exports = [
  { ignores: ["**/dist/", "**/dist-pages/", "**/coverage/", "test-results/", "playwright-report/"] },
  js.configs.recommended,
  ...vue.configs["flat/recommended"],
  prettier,
  { files: ["**/*.js", "**/*.mjs"], languageOptions: { globals: globals.node } },
  { files: ["*.js", "test/**/*.js"], languageOptions: { sourceType: "commonjs" } },
  { files: ["frontend/src/**", "frontend/test/**", "test/e2e/**"], languageOptions: { globals: globals.browser } },
  {
    files: ["frontend/src/components/**"],
    // The editor's panels change the résumé they are given; useResume watches it and saves it
    rules: { "vue/no-mutating-props": "off" },
  },
];
