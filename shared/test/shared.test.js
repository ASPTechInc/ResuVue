// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CUSTOM_SECTION,
  SECTION_TYPES,
  TEMPLATES,
  formatPeriod,
  normaliseDocument,
  parseDate,
  safeUrl,
  skillHeatmap,
  timeline,
  toView,
} from "../src/index.js";
import { pdfDefinition } from "../src/pdf.js";
import { resumeSchemas, validate } from "../src/validation.js";
import { sampleDocument } from "./fixtures.js";

const NOW = new Date(2026, 5, 15);

test("normaliseDocument fills in a blank résumé and is stable", () => {
  const document = normaliseDocument();
  assert.equal(document.meta.resuvue.sections.length, SECTION_TYPES.length);
  assert.deepEqual(document.work, []);
  assert.deepEqual(normaliseDocument(document), document);
});

test("normaliseDocument keeps section order, drops duplicates and unknown sections", () => {
  const { sections, template, accent } = normaliseDocument({
    meta: {
      resuvue: {
        template: "nope",
        accent: "red;}",
        sections: [
          { id: "skills", title: "Tools", visible: false },
          { id: "skills" },
          { id: "bogus" },
          { id: "custom-1" },
        ],
      },
    },
  }).meta.resuvue;
  assert.deepEqual(sections[0], { id: "skills", title: "Tools", visible: false });
  assert.deepEqual(sections[1], { id: "custom-1", title: "Custom section", visible: true, items: [] });
  assert.equal(sections.length, SECTION_TYPES.length + 1);
  assert.equal(template, "classic");
  assert.match(accent, /^#[0-9a-f]{6}$/);
});

test("dates: formats periods and rejects invalid dates", () => {
  assert.equal(formatPeriod("2021-05", "2023"), "May 2021 – 2023");
  assert.equal(formatPeriod("2021-05", ""), "May 2021 – Present");
  assert.equal(formatPeriod("2021", "2021"), "2021");
  assert.equal(formatPeriod("20", ""), "");
  assert.equal(formatPeriod("", ""), "");
  assert.equal(parseDate("2021-13"), undefined);
});

test("safeUrl only allows web and email links", () => {
  assert.equal(safeUrl("example.org/me"), "https://example.org/me");
  assert.equal(safeUrl("example.org:8080"), "https://example.org:8080");
  assert.equal(safeUrl("http://example.org"), "http://example.org");
  for (const url of [
    "javascript:alert(1)",
    "JavaScript:alert.x(1)",
    "data:text/html,x.y",
    "file:///etc/a.b",
    "word",
    "",
  ]) {
    assert.equal(safeUrl(url), undefined, url);
  }
});

test("toView leaves out hidden sections and blank items", () => {
  const document = normaliseDocument({
    ...sampleDocument,
    awards: [{ title: "  " }],
    meta: { resuvue: { sections: [{ id: "languages", visible: false }] } },
  });
  const view = toView(document);
  assert.deepEqual(
    view.sections.map(({ id }) => id),
    ["work", "education", "projects", "skills"],
  );
  assert.deepEqual(view.sections[0].entries[0].dates, "Mar 2022 – Present");
  assert.equal(view.contact.length, 5);
});

test("timeline orders entries and skips those without valid dates", () => {
  const document = normaliseDocument({
    ...sampleDocument,
    projects: [{ name: "No dates" }, { name: "Backwards", startDate: "2024", endDate: "2020" }],
  });
  const entries = timeline(document, NOW);
  assert.deepEqual(
    entries.map(({ name }) => name),
    ["Senior product designer", "UX designer", "BA Graphic Design"],
  );
  assert.equal(entries[2].end - entries[2].start, 34); // Sep 2015 to Jun 2018, both included
});

test("skillHeatmap counts entries that mention a skill or its tools, per year", () => {
  const { years, rows, max } = skillHeatmap(normaliseDocument(sampleDocument), NOW);
  assert.equal(years[0], 2015);
  assert.equal(years.at(-1), 2026);
  const counts = name =>
    Object.fromEntries(rows.find(row => row.skill === name).cells.map(cell => [cell.year, cell.count]));
  assert.equal(counts("Front-end")[2022], 3); // both jobs and the project
  assert.equal(counts("Front-end")[2016], 0);
  assert.equal(counts("Illustration")[2022], 0);
  assert.equal(max, 3);
});

test("skillHeatmap matches whole words, including names with symbols", () => {
  const rowsFor = (skill, summary) =>
    skillHeatmap(
      normaliseDocument({ skills: [{ name: skill }], work: [{ startDate: "2024", endDate: "2024", summary }] }),
      NOW,
    ).rows[0].cells[0].count;
  assert.equal(rowsFor("Java", "Wrote JavaScript"), 0);
  assert.equal(rowsFor("C", "Wrote C++ and C#"), 0);
  assert.equal(rowsFor("C++", "Wrote C++ daily"), 1);
});

test("every kind of section shows what was typed into it, in the preview and the PDF", () => {
  const typed = { text: "Typed text", long: "Typed text", list: ["Typed item"], date: "2024-05", url: "example.org" };
  const fill = fields => Object.fromEntries(fields.map(({ key, type }) => [key, typed[type]]));
  const document = normaliseDocument({
    ...Object.fromEntries(SECTION_TYPES.map(({ id, fields }) => [id, [fill(fields)]])),
    meta: { resuvue: { sections: [{ id: "custom-1", title: "Talks", items: [fill(CUSTOM_SECTION.fields)] }] } },
  });
  const { sections } = toView(document);
  assert.deepEqual(
    sections.map(({ title }) => title),
    ["Talks", ...SECTION_TYPES.map(({ title }) => title)],
  );
  for (const { id, entries } of sections) assert.match(entries[0].heading, /^Typed/, id);

  for (const { id: template } of TEMPLATES) {
    document.meta.resuvue.template = template;
    const pdf = JSON.stringify(pdfDefinition(document, "CV").content);
    for (const { title } of sections) assert.ok(pdf.includes(`"text":"${title}"`), `${template}: ${title}`);
  }
});

test("the PDF has the same links as the preview and none that run a script", () => {
  const document = normaliseDocument({
    basics: { name: "Ada", email: "ada@example.org", url: "javascript:alert(1)" },
    projects: [
      { name: "Good", url: "example.org" },
      { name: "Bad", url: "javascript:alert(2)" },
    ],
  });
  for (const { id: template } of TEMPLATES) {
    document.meta.resuvue.template = template;
    const pdf = JSON.stringify(pdfDefinition(document, "CV").content);
    const links = [...pdf.matchAll(/"link":"([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(links.sort(), ["https://example.org", "mailto:ada@example.org"], template);
  }
});

test("a file with too much in it is refused with the place of the problem", () => {
  const check = document =>
    validate(resumeSchemas.createResume, { title: "CV", document }, message => {
      throw new Error(message);
    });
  assert.throws(() => check({ basics: { name: "x".repeat(501) } }), /^Error: document\.basics\.name/);
  assert.throws(() => check({ work: Array(101).fill({}) }), /^Error: document\.work/);
  assert.equal(check({ basics: { summary: "x".repeat(10_000) } }).document.basics.summary.length, 10_000);
});

test("skillHeatmap covers the latest 20 years and is empty without skills or dates", () => {
  const heatmap = document => skillHeatmap(normaliseDocument(document), NOW);
  const work = [{ position: "Clerk", startDate: "1980" }];
  const { years } = heatmap({ skills: [{ name: "Filing" }], work });
  assert.deepEqual([years.length, years[0], years.at(-1)], [20, 2007, 2026]);
  assert.deepEqual(heatmap({ work }).rows, []);
  assert.deepEqual(heatmap({ skills: [{ name: "Filing" }] }).rows, []);
});
