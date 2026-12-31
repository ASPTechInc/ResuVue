// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PATTERN = /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?)?$/;

/** Reads "2024", "2024-05" or "2024-05-31". Returns undefined for anything else. */
export function parseDate(value) {
  const match = PATTERN.exec(value ?? '');
  return match ? { year: Number(match[1]), month: match[2] ? Number(match[2]) : undefined } : undefined;
}

export function formatDate(value) {
  const date = parseDate(value);
  if (!date) return '';
  return date.month ? `${MONTHS[date.month - 1]} ${date.year}` : String(date.year);
}

/** "May 2021 – Present". A start date without an end date means the item is current. */
export function formatPeriod(start, end) {
  const from = formatDate(start);
  const to = formatDate(end) || (from && !end ? 'Present' : '');
  return [...new Set([from, to])].filter(Boolean).join(' – ');
}

/** Months since year 0. A year alone counts from January or to December for an end date. */
export function toMonths(value, isEnd = false) {
  const date = parseDate(value);
  return date && date.year * 12 + (date.month ?? (isEnd ? 12 : 1)) - 1;
}
