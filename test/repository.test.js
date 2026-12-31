// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// Checks the documentation. Run with `npm test`.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

const ROOT = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");
const DOCS = [
  "README.md",
  "CHANGELOG.md",
  "CODE_OF_CONDUCT.md",
  "CONTRIBUTING.md",
  "PRIVACY_POLICY.md",
  "SECURITY.md",
  "docs/DEVELOPER_NOTES.md",
  "docs/FOSS_PROJECTS.md",
];

const withoutCode = markdown => markdown.replace(/^\s*```[\s\S]*?^\s*```/gm, "");

const slug = heading =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");

const headings = markdown => [...withoutCode(markdown).matchAll(/^#{1,6} (.+)$/gm)].map(match => slug(match[1]));

const anchors = markdown => [
  ...headings(markdown),
  ...[...markdown.matchAll(/<a id="([^"]+)"/g)].map(match => match[1]),
];

for (const doc of DOCS) {
  test(`${doc}: local links point to real files and headings`, () => {
    for (const [, target] of withoutCode(read(doc)).matchAll(/\]\(([^)\s]+)[^)]*\)/g)) {
      if (/^[a-z]+:/i.test(target)) continue;
      const [file, anchor] = target.split("#");
      const resolved = !file ? doc : file.startsWith("/") ? file.slice(1) : path.join(path.dirname(doc), file);
      assert.ok(fs.existsSync(path.join(ROOT, resolved)), `missing file: ${target}`);
      if (anchor) assert.ok(anchors(read(resolved)).includes(anchor), `missing heading: ${target}`);
    }
  });
}

test("README.md: the table of contents lists every section, in order", () => {
  const readme = read("README.md");
  const [, toc] = readme.match(/^## Table of contents\n([\s\S]*?)^---$/m);
  const listed = [...toc.matchAll(/\]\(#([^)]+)\)/g)].map(match => match[1]);
  const sections = headings(readme).slice(1); // without the title
  assert.deepEqual(
    listed,
    sections.filter(section => section !== "table-of-contents"),
  );
});

test("the container image has the same name wherever it is mentioned", () => {
  const image = "ghcr.io/asptechinc/resuvue";
  assert.ok(read("compose.yaml").includes(`:-${image}}`));
  assert.ok(read("README.md").includes(image));
  const { homepage } = JSON.parse(read("package.json"));
  assert.equal(new URL(homepage).pathname.toLowerCase(), image.replace("ghcr.io", ""));
});

test("README.md: every npm script it mentions exists", () => {
  const { scripts } = JSON.parse(read("package.json"));
  for (const doc of ["README.md", "CONTRIBUTING.md", "docs/DEVELOPER_NOTES.md"]) {
    for (const [, name] of read(doc).matchAll(/npm run ([a-z0-9:]+)/g))
      assert.ok(scripts[name], `${doc}: npm run ${name}`);
  }
});

test("the API and the browser store offer the same functions", () => {
  const names = (file, object) => {
    const [, body] = read(file).match(new RegExp(`const ${object} = \\{\\n([\\s\\S]*?)\\n\\};`));
    return [...body.matchAll(/^ {2}(?:async )?(\w+)[(:]/gm)].map(match => match[1]).sort();
  };
  assert.deepEqual(
    names("frontend/src/resumes.js", "serverStore"),
    names("frontend/src/browserStore.js", "browserStore"),
  );
});

test("README.md: every image exists and every screenshot is used", () => {
  const images = [...read("README.md").matchAll(/src="(assets\/[^"]+)"/g)].map(match => match[1]);
  for (const image of images) assert.ok(fs.existsSync(path.join(ROOT, image)), `missing image: ${image}`);
  for (const theme of ["dark-theme", "light-theme"]) {
    for (const file of fs.readdirSync(path.join(ROOT, "assets/screenshots", theme))) {
      assert.ok(images.includes(`assets/screenshots/${theme}/${file}`), `unused screenshot: ${theme}/${file}`);
    }
  }
});

test("the newest version in CHANGELOG.md is the version of every package", () => {
  const [, version] = read("CHANGELOG.md").match(/^# \[v(\d+\.\d+\.\d+)\]\(\S+\/tree\/v\1\) \(\d{4}-\d\d-\d\d\)$/m);
  for (const folder of [".", "shared", "backend", "frontend"]) {
    assert.equal(JSON.parse(read(`${folder}/package.json`)).version, version, folder);
  }
});

test("the documentation has no emojis", () => {
  for (const doc of DOCS) assert.doesNotMatch(read(doc), /\p{Emoji_Presentation}|\uFE0F/u, doc);
});

test("GitHub Actions are pinned to a commit and no job with write access runs npm", () => {
  const folder = ".github/workflows";
  for (const file of fs.readdirSync(path.join(ROOT, folder))) {
    const workflow = read(`${folder}/${file}`);
    for (const [, action] of workflow.matchAll(/uses: (\S+)/g)) assert.match(action, /@[0-9a-f]{40}$/, file);
    const [top, jobs] = workflow.split(/^jobs:$/m);
    assert.doesNotMatch(top, /: write/, `${file}: write access for every job`);
    for (const job of jobs.split(/^ {2}(?=[\w-]+:$)/m)) {
      if (/^ +[\w-]+: write$/m.test(job)) assert.doesNotMatch(job, /\b(npm|npx|node) /, file);
    }
  }
});

test("compose.yaml: the updater passes on every setting of the application", () => {
  const compose = read("compose.yaml");
  const service = name => compose.match(new RegExp(`^ {2}${name}:\\n([\\s\\S]*?)(?=^ {0,2}\\S)`, "m"))[1];
  const settings = text => new Set([...text.matchAll(/\$\{(\w+)/g)].map(match => match[1]));
  const passedOn = settings(service("updater"));
  assert.ok(settings(service("app")).size >= 6);
  for (const name of settings(service("app"))) assert.ok(passedOn.has(name), name);
});
