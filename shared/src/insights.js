// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { formatPeriod, toMonths } from "./dates.js";

const MAX_YEARS = 20;

// The sections whose items take place over time
const KINDS = [
  { id: "work", label: "Experience", name: item => item.position || item.name, detail: item => item.name },
  {
    id: "education",
    label: "Education",
    name: item => [item.studyType, item.area].filter(Boolean).join(" ") || item.institution,
    detail: item => item.institution,
  },
  { id: "projects", label: "Projects", name: item => item.name, detail: () => "" },
];

export const TIMELINE_KINDS = KINDS.map(({ id, label }) => ({ id, label }));

/** Jobs, courses and projects with a valid start date, newest first. Months count from year 0. */
export function timeline(document, now = new Date()) {
  const thisMonth = now.getFullYear() * 12 + now.getMonth();
  return KINDS.flatMap(kind =>
    document[kind.id].flatMap(item => {
      const start = toMonths(item.startDate);
      const end = item.endDate ? toMonths(item.endDate, true) : Math.max(thisMonth, start ?? 0);
      if (start === undefined || end === undefined || end < start) return [];
      const name = kind.name(item) || "Untitled";
      const detail = kind.detail(item);
      return [
        {
          kind: kind.id,
          name,
          detail: detail === name ? "" : detail,
          period: formatPeriod(item.startDate, item.endDate),
          start,
          end: end + 1, // up to the end of the last month
          item,
        },
      ];
    }),
  ).sort((a, b) => b.end - a.end || b.start - a.start);
}

// Whole words only, so "Java" is not found in "JavaScript", nor "C" in "C++"
const mentions = (text, term) => {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}+#])`, "iu").test(text);
};

/**
 * For every skill and year, how many of that year's jobs, courses and projects mention the skill or
 * one of its related tools. Covers at most the latest 20 years.
 */
export function skillHeatmap(document, now = new Date()) {
  const entries = timeline(document, now).map(entry => ({
    from: Math.floor(entry.start / 12),
    to: Math.floor((entry.end - 1) / 12),
    name: entry.name,
    text: Object.entries(entry.item)
      .filter(([key]) => key !== "url")
      .flatMap(([, value]) => value)
      .join("\n"),
  }));
  const skills = document.skills.filter(skill => skill.name.trim());
  if (entries.length === 0 || skills.length === 0) return { years: [], rows: [], max: 0 };

  const last = Math.max(...entries.map(entry => entry.to));
  const first = Math.max(Math.min(...entries.map(entry => entry.from)), last - MAX_YEARS + 1);
  const years = Array.from({ length: last - first + 1 }, (_, index) => first + index);
  const rows = skills.map(skill => {
    const terms = [skill.name, ...skill.keywords].map(term => term.trim()).filter(Boolean);
    const matching = entries.filter(entry => terms.some(term => mentions(entry.text, term)));
    return {
      skill: skill.name.trim(),
      cells: years.map(year => {
        const names = matching.filter(entry => entry.from <= year && year <= entry.to).map(entry => entry.name);
        return { year, count: names.length, names };
      }),
    };
  });
  return { years, rows, max: Math.max(...rows.flatMap(row => row.cells.map(cell => cell.count))) };
}
