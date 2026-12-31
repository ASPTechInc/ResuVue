// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { normaliseDocument } from './document.js';
import { BASICS_FIELDS, CUSTOM_SECTION, SECTION_TYPES } from './sections.js';

const NUL = String.fromCharCode(0);
// Plenty for a résumé and enough to stop someone storing a huge file
const LIMITS = { text: 500, url: 2000, date: 30, long: 10_000 };
// PostgreSQL cannot store NUL characters
const string = max =>
  z
    .string()
    .max(max)
    .transform(value => value.replaceAll(NUL, ''));
// Other programs often write null for a value that was left blank
const optional = schema => z.preprocess(value => value ?? undefined, schema.optional());
const list = (schema, max = 100) => optional(z.array(schema).max(max));

const FIELD_SCHEMAS = {
  ...Object.fromEntries(Object.entries(LIMITS).map(([type, max]) => [type, optional(string(max))])),
  list: list(string(1000)),
};
const itemSchema = fields => z.object(Object.fromEntries(fields.map(({ key, type }) => [key, FIELD_SCHEMAS[type]])));
const { text, url } = FIELD_SCHEMAS;

// Unknown properties are dropped. Half-typed dates and links are accepted, because the form saves
// while the user is typing; they are left out when the résumé is shown.
const documentSchema = z.object({
  basics: optional(
    itemSchema(BASICS_FIELDS).extend({
      location: optional(z.object({ address: text, postalCode: text, city: text, region: text, countryCode: text })),
      profiles: list(z.object({ network: text, username: text, url })),
    }),
  ),
  ...Object.fromEntries(SECTION_TYPES.map(({ id, fields }) => [id, list(itemSchema(fields))])),
  meta: optional(
    z.object({
      resuvue: optional(
        z.object({
          template: text,
          accent: text,
          sections: list(
            z.object({
              id: z.string().max(60),
              title: text,
              visible: optional(z.boolean()),
              items: list(itemSchema(CUSTOM_SECTION.fields)),
            }),
            60,
          ),
        }),
      ),
    }),
  ),
});

const resumeTitle = string(200).pipe(z.string().trim().min(1, 'Enter a title'));

export const resumeSchemas = {
  createResume: z.object({ title: resumeTitle, document: documentSchema.optional() }),
  updateResume: z.object({ title: resumeTitle, document: documentSchema, revision: z.int() }),
  createVersion: z.object({ label: string(200).pipe(z.string().trim().min(1, 'Enter a name for the version')) }),
};

/** Returns the checked data. Calls `fail` with a message for the user, which must throw, if it is invalid. */
export function validate(schema, body, fail) {
  const result = schema.safeParse(body ?? {});
  if (!result.success) {
    const [{ path, message }] = result.error.issues;
    fail(path.length > 1 ? `${path.join('.')}: ${message}` : message);
  }
  if (result.data.document) result.data.document = normaliseDocument(result.data.document);
  return result.data;
}
