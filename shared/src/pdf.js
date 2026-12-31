// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { toView } from "./view.js";

// The live preview (.paper in frontend/src/style.css) uses the same sizes, in points
const PAGE_WIDTH = 595;
const SIDEBAR = 190;
const GREY = "#555555";
const LAYOUTS = {
  classic: { margin: 42, size: 10, gap: 7 },
  compact: { margin: 28, size: 9, gap: 4 },
  modern: { margin: 28, size: 10, gap: 7 },
};

const linked = ({ text, url }) => (url ? { text, link: url } : { text });

/** A heading and its entries. The sidebar sets `ink` for its text and `stacked` for dates below the heading. */
function sectionBlocks(section, { width, size, gap, color, ruleColor, ink, stacked }) {
  const muted = ink ?? GREY;
  const title = {
    stack: [
      { text: section.title, bold: true, fontSize: size * 1.2, color },
      {
        canvas: [{ type: "line", x1: 0, y1: 2, x2: width, y2: 2, lineWidth: 0.75, lineColor: ruleColor }],
        margin: [0, 0, 0, size * 0.4],
      },
    ],
    margin: [0, size, 0, 0],
    headlineLevel: 1,
  };
  const entries = section.entries.map(entry => {
    const heading = {
      text: [
        { ...linked({ text: entry.heading, url: entry.url }), bold: true },
        entry.sub && (entry.heading ? ` · ${entry.sub}` : entry.sub),
      ].filter(Boolean),
    };
    const dates = entry.dates && { text: entry.dates, color: muted };
    return {
      stack: [
        dates && !stacked
          ? {
              columns: [
                { ...heading, width: "*" },
                { ...dates, width: "auto" },
              ],
              columnGap: size,
            }
          : heading,
        stacked && dates,
        entry.text && { text: entry.text },
        entry.bullets.length > 0 && { ul: entry.bullets },
        entry.tags.length > 0 && { text: entry.tags.join(", "), color: muted },
      ].filter(Boolean),
      margin: [0, 0, 0, gap],
    };
  });
  return [title, ...entries];
}

/** A résumé as a pdfmake document. The server and the browser-only version both print this. */
export function pdfDefinition(document, title) {
  const view = toView(document);
  const { margin, size, gap } = LAYOUTS[view.template];
  const { accent } = view;
  const name = [
    { text: view.name || title, bold: true, fontSize: size * 2.4, color: accent },
    view.label && { text: view.label, fontSize: size * 1.2, color: GREY },
  ].filter(Boolean);
  const summary = view.summary ? [{ text: view.summary, margin: [0, size * 0.6, 0, 0] }] : [];
  const common = {
    pageSize: "A4",
    info: { title, author: view.name, creator: "ResuVue", producer: "ResuVue" },
    language: "en-GB",
    defaultStyle: { font: "Roboto", fontSize: size, lineHeight: 1.15, color: "#222222" },
    // Keep a section heading on the same page as what follows it
    pageBreakBefore: (node, { getFollowingNodesOnPage }) =>
      node.headlineLevel === 1 && getFollowingNodesOnPage().length === 0,
  };

  // The sidebar is a coloured rectangle behind every page, with two columns of text on top
  if (view.template === "modern") {
    const left = SIDEBAR + 22;
    const mainWidth = PAGE_WIDTH - left - margin;
    const asideWidth = SIDEBAR - 44;
    const asideStyle = {
      width: asideWidth,
      size,
      gap,
      color: "#ffffff",
      ruleColor: "#ffffff",
      ink: "#ffffff",
      stacked: true,
    };
    const contact = { title: "Contact", entries: [] };
    const aside = [
      ...(view.contact.length > 0
        ? [
            ...sectionBlocks(contact, asideStyle),
            ...view.contact.map(item => ({ ...linked(item), margin: [0, 0, 0, 2] })),
          ]
        : []),
      ...view.sections.filter(section => section.aside).flatMap(section => sectionBlocks(section, asideStyle)),
    ];
    const main = view.sections
      .filter(section => !section.aside)
      .flatMap(section => sectionBlocks(section, { width: mainWidth, size, gap, color: accent, ruleColor: accent }));
    return {
      ...common,
      pageMargins: [22, margin, margin, margin],
      background: (page, { height }) => ({
        canvas: [{ type: "rect", x: 0, y: 0, w: SIDEBAR, h: height, color: accent }],
      }),
      content: [
        { stack: name, margin: [left - 22, 0, 0, 0] },
        {
          columns: [
            { stack: aside, width: asideWidth, color: "#ffffff" },
            { stack: [...summary, ...main], width: "*" },
          ],
          columnGap: 44,
        },
      ],
    };
  }

  const contact = view.contact.flatMap((item, index) => [
    ...(index > 0 ? [{ text: "  |  ", color: "#999999" }] : []),
    linked(item),
  ]);
  return {
    ...common,
    pageMargins: margin,
    content: [
      ...name,
      ...(contact.length > 0 ? [{ text: contact, margin: [0, size * 0.4, 0, 0] }] : []),
      ...summary,
      ...view.sections.flatMap(section =>
        sectionBlocks(section, { width: PAGE_WIDTH - 2 * margin, size, gap, color: accent, ruleColor: accent }),
      ),
    ],
  };
}
