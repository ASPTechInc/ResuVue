#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
# SPDX-License-Identifier: MIT

# Checks that every npm dependency in package-lock.json has a FOSS licence, as declared in its
# package.json. Run `npm install` first. Exits non-zero on a problem.

set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

node - <<'EOF'
const fs = require("node:fs");
const { packages } = require("./package-lock.json");

const FOSS = new Set([
  "0BSD", "AGPL-3.0-only", "AGPL-3.0-or-later", "Apache-2.0", "BlueOak-1.0.0", "BSD-2-Clause",
  "BSD-3-Clause", "CC0-1.0", "GPL-3.0-only", "GPL-3.0-or-later", "ISC", "LGPL-3.0-only",
  "LGPL-3.0-or-later", "MIT", "MIT-0", "MPL-2.0", "Python-2.0", "Unlicense", "Zlib",
]);

// "(MIT OR X)" needs one FOSS choice; "MIT AND X" needs every part to be FOSS.
const isFoss = licence =>
  licence
    .replace(/[()]/g, "")
    .split(" OR ")
    .some(choice => choice.split(" AND ").every(id => FOSS.has(id.trim())));

const dependencies = Object.keys(packages).filter(path => path.includes("node_modules/") && !packages[path].link);
const problems = [];
for (const path of dependencies) {
  const manifest = `${path}/package.json`;
  if (!fs.existsSync(manifest)) {
    // Optional packages for other platforms are not installed
    if (!packages[path].optional) problems.push(`${path}: not installed, run npm install`);
    continue;
  }
  const declared = JSON.parse(fs.readFileSync(manifest, "utf8")).license;
  const license = declared?.type ?? declared; // old packages use { type, url }
  if (typeof license !== "string" || !isFoss(license)) {
    problems.push(`${path}: ${JSON.stringify(license) ?? "no licence declared"}`);
  }
}

for (const problem of problems) console.error(`FAIL: ${problem}`);
if (problems.length > 0) process.exit(1);
console.log(`All ${dependencies.length} npm dependencies have a FOSS licence.`);
EOF
