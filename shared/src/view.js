// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { formatDate, formatPeriod } from './dates.js';
import { itemsOf } from './document.js';
import { sectionType } from './sections.js';

const filled = values => (values ?? []).map(value => (value || '').trim()).filter(Boolean);

/** Links in a résumé may only open web pages or an email, never run a script. */
export function safeUrl(value) {
  const url = (value ?? '').trim();
  if (!url || /\s/.test(url)) return undefined;
  if (/^(https?:\/\/|mailto:)/i.test(url)) return url;
  // Any other scheme, such as javascript:. Digits after the colon are a port: example.org:8080.
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(url)) return undefined;
  // Most people leave out https://
  return url.includes('.') ? `https://${url}` : undefined;
}

const displayUrl = url => url.replace(/^(https?:\/\/(www\.)?|mailto:)/i, '').replace(/\/$/, '');

/**
 * Everything a template needs to draw a résumé, with blank values, empty items and hidden sections
 * removed. The live preview and the PDF both use it, so they always show the same content.
 */
export function toView(document) {
  const { basics, meta } = document;
  const { template, accent, sections } = meta.resuvue;
  const { city, region, countryCode } = basics.location;
  const website = safeUrl(basics.url);

  const contact = [
    {
      text: basics.email.trim(),
      url: basics.email.includes('@') ? safeUrl(`mailto:${basics.email.trim()}`) : undefined,
    },
    { text: basics.phone.trim() },
    { text: filled([city, region, countryCode]).join(', ') },
    { text: website ? displayUrl(website) : basics.url.trim(), url: website },
    ...basics.profiles.map(profile => {
      const url = safeUrl(profile.url);
      return { text: filled([profile.network, profile.username || (url && displayUrl(url))]).join(': '), url };
    }),
  ].filter(({ text }) => text);

  return {
    template,
    accent,
    name: basics.name.trim(),
    label: basics.label.trim(),
    summary: basics.summary.trim(),
    contact,
    sections: sections
      .filter(section => section.visible)
      .map(section => {
        const type = sectionType(section.id);
        const entries = itemsOf(document, section)
          .map(item => {
            const { heading, sub, text, bullets, tags } = type.view(item);
            return {
              heading: (heading ?? '').trim(),
              url: safeUrl(item.url),
              sub: filled(sub).join(', '),
              dates: formatPeriod(item.startDate, item.endDate) || formatDate(item.date ?? item.releaseDate),
              text: (text ?? '').trim(),
              bullets: filled(bullets),
              tags: filled(tags),
            };
          })
          .filter(({ heading, sub, text, bullets, tags }) => heading || sub || text || bullets.length || tags.length);
        return { id: section.id, title: section.title, aside: Boolean(type.aside), entries };
      })
      .filter(section => section.entries.length > 0),
  };
}
