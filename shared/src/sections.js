// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// The sections a résumé can have. Résumés follow the JSON Resume schema
// (https://jsonresume.org/schema); settings that only ResuVue has are kept in `meta.resuvue`.
//
// Each section lists its form fields and says how an item is shown (`view`). The form, the API's
// validation, the live preview and the PDF are all driven by this list.

const text = (key, label, extra = {}) => ({ key, label, type: 'text', ...extra });
const long = (key, label) => ({ key, label, type: 'long' });
const list = (key, label) => ({ key, label, type: 'list' });
const date = (key, label) => ({ key, label, type: 'date' });
const url = { key: 'url', label: 'Website', type: 'url' };
const period = [date('startDate', 'Start'), date('endDate', 'End (blank if current)')];

// Sections with `aside` go in the sidebar of the Modern template.
export const SECTION_TYPES = [
  {
    id: 'work',
    title: 'Experience',
    item: 'job',
    fields: [
      text('position', 'Job title'),
      text('name', 'Employer'),
      text('location', 'Location'),
      url,
      ...period,
      long('summary', 'Summary'),
      list('highlights', 'Achievements (one per line)'),
    ],
    view: item => ({
      heading: item.position || item.name,
      sub: [item.position && item.name, item.location],
      text: item.summary,
      bullets: item.highlights,
    }),
  },
  {
    id: 'education',
    title: 'Education',
    item: 'course',
    fields: [
      text('institution', 'School or university'),
      text('studyType', 'Qualification'),
      text('area', 'Subject'),
      text('score', 'Grade'),
      url,
      ...period,
      list('courses', 'Modules (one per line)'),
    ],
    view: item => ({
      heading: [item.studyType, item.area].filter(Boolean).join(' ') || item.institution,
      sub: [(item.studyType || item.area) && item.institution, item.score],
      bullets: item.courses,
    }),
  },
  {
    id: 'projects',
    title: 'Projects',
    item: 'project',
    fields: [
      text('name', 'Name'),
      url,
      ...period,
      long('description', 'Description'),
      list('highlights', 'Highlights (one per line)'),
      list('keywords', 'Technologies (one per line)'),
    ],
    view: item => ({ heading: item.name, text: item.description, bullets: item.highlights, tags: item.keywords }),
  },
  {
    id: 'skills',
    title: 'Skills',
    item: 'skill',
    aside: true,
    fields: [text('name', 'Skill'), text('level', 'Level'), list('keywords', 'Related tools (one per line)')],
    view: item => ({ heading: item.name, sub: [item.level], tags: item.keywords }),
  },
  {
    id: 'languages',
    title: 'Languages',
    item: 'language',
    aside: true,
    fields: [text('language', 'Language'), text('fluency', 'Fluency')],
    view: item => ({ heading: item.language, sub: [item.fluency] }),
  },
  {
    id: 'certificates',
    title: 'Certificates',
    item: 'certificate',
    aside: true,
    fields: [text('name', 'Name'), text('issuer', 'Issuer'), date('date', 'Date'), url],
    view: item => ({ heading: item.name, sub: [item.issuer] }),
  },
  {
    id: 'volunteer',
    title: 'Volunteering',
    item: 'role',
    fields: [
      text('position', 'Role'),
      text('organization', 'Organisation'),
      url,
      ...period,
      long('summary', 'Summary'),
      list('highlights', 'Achievements (one per line)'),
    ],
    view: item => ({
      heading: item.position || item.organization,
      sub: [item.position && item.organization],
      text: item.summary,
      bullets: item.highlights,
    }),
  },
  {
    id: 'awards',
    title: 'Awards',
    item: 'award',
    fields: [text('title', 'Title'), text('awarder', 'Awarded by'), date('date', 'Date'), long('summary', 'Summary')],
    view: item => ({ heading: item.title, sub: [item.awarder], text: item.summary }),
  },
  {
    id: 'publications',
    title: 'Publications',
    item: 'publication',
    fields: [
      text('name', 'Title'),
      text('publisher', 'Publisher'),
      date('releaseDate', 'Date'),
      url,
      long('summary', 'Summary'),
    ],
    view: item => ({ heading: item.name, sub: [item.publisher], text: item.summary }),
  },
  {
    id: 'interests',
    title: 'Interests',
    item: 'interest',
    aside: true,
    fields: [text('name', 'Interest'), list('keywords', 'Details (one per line)')],
    view: item => ({ heading: item.name, tags: item.keywords }),
  },
  {
    id: 'references',
    title: 'References',
    item: 'reference',
    fields: [text('name', 'Name'), long('reference', 'Reference')],
    view: item => ({ heading: item.name, text: item.reference }),
  },
];

export const CUSTOM_SECTION = {
  item: 'entry',
  fields: [
    text('name', 'Heading'),
    ...period,
    long('description', 'Description'),
    list('highlights', 'Points (one per line)'),
  ],
  view: item => ({ heading: item.name, text: item.description, bullets: item.highlights }),
};

const TYPES_BY_ID = new Map(SECTION_TYPES.map(type => [type.id, type]));

export const isCustom = id => id.startsWith('custom-');
export const sectionType = id => (isCustom(id) ? CUSTOM_SECTION : TYPES_BY_ID.get(id));

export const BASICS_FIELDS = [
  text('name', 'Full name', { autocomplete: 'name' }),
  text('label', 'Professional title'),
  text('email', 'Email', { autocomplete: 'email' }),
  text('phone', 'Phone', { autocomplete: 'tel' }),
  { ...url, autocomplete: 'url' },
  long('summary', 'Profile'),
];

export const LOCATION_FIELDS = [text('city', 'Town or city'), text('region', 'Region'), text('countryCode', 'Country')];

export const PROFILE_FIELDS = [text('network', 'Network, such as GitHub'), text('username', 'Username'), url];

export const TEMPLATES = [
  { id: 'classic', name: 'Classic', description: 'One column with ruled headings' },
  { id: 'modern', name: 'Modern', description: 'Skills and contact details in a coloured sidebar' },
  { id: 'compact', name: 'Compact', description: 'Small margins, to fit more on a page' },
];

export const ACCENTS = ['#1f5fae', '#0f766e', '#7c3aed', '#b4235a', '#9a4a10', '#333333'];
