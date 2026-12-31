// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { ACCENTS, SECTION_TYPES, TEMPLATES, isCustom, sectionType } from './sections.js';

const SCHEMA_URL = 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json';

/** An item with every field present, so that forms can bind to it. */
export function blankItem(sectionId) {
  return Object.fromEntries(sectionType(sectionId).fields.map(({ key, type }) => [key, type === 'list' ? [] : '']));
}

/**
 * Returns a copy of a JSON Resume document with everything ResuVue needs filled in: all sections,
 * a valid template and accent colour and each section exactly once in `meta.resuvue.sections`.
 */
export function normaliseDocument(input = {}) {
  // A copy without null or undefined properties, which would replace the defaults below
  const source = JSON.parse(JSON.stringify(input, (key, value) => value ?? undefined));
  const settings = source.meta?.resuvue ?? {};
  const document = {
    ...source,
    $schema: SCHEMA_URL,
    basics: {
      name: '',
      label: '',
      email: '',
      phone: '',
      url: '',
      summary: '',
      ...source.basics,
      location: { city: '', region: '', countryCode: '', ...source.basics?.location },
      profiles: (source.basics?.profiles ?? []).map(item => ({ network: '', username: '', url: '', ...item })),
    },
  };
  for (const { id } of SECTION_TYPES) {
    document[id] = (source[id] ?? []).map(item => ({ ...blankItem(id), ...item }));
  }

  // The order the user chose first, then any section that is missing, such as one added in a newer release
  const sections = [];
  const seen = new Set();
  for (const section of settings.sections ?? []) {
    if (seen.has(section.id) || !sectionType(section.id)) continue;
    seen.add(section.id);
    sections.push({
      id: section.id,
      title: section.title || sectionType(section.id).title || 'Custom section',
      visible: section.visible ?? true,
      ...(isCustom(section.id) && {
        items: (section.items ?? []).map(item => ({ ...blankItem(section.id), ...item })),
      }),
    });
  }
  for (const { id, title } of SECTION_TYPES) if (!seen.has(id)) sections.push({ id, title, visible: true });

  document.meta = {
    ...source.meta,
    resuvue: {
      template: TEMPLATES.some(({ id }) => id === settings.template) ? settings.template : TEMPLATES[0].id,
      accent: /^#[0-9a-f]{6}$/i.test(settings.accent ?? '') ? settings.accent : ACCENTS[0],
      sections,
    },
  };
  return document;
}

/** The items of a section: custom sections hold separate items, the others are JSON Resume arrays. */
export const itemsOf = (document, section) => (isCustom(section.id) ? section.items : document[section.id]);
