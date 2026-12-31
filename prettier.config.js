// SPDX-FileCopyrightText: Copyright © 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// Prettier formats the code. Run `npm run format` to fix, `npm run format:check` to check.
// JavaScript uses single quotes. CSS, JSON and YAML keep double quotes.
module.exports = {
  printWidth: 120,
  arrowParens: 'avoid',
  overrides: [{ files: ['*.js', '*.mjs', '*.vue'], options: { singleQuote: true } }],
};
