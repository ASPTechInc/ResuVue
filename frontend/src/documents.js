// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

async function thirdPartyLicences() {
  const response = await fetch(`${import.meta.env.BASE_URL}licenses.txt`);
  const text = await response.text();
  // The development server has no such file and answers with the page itself
  return response.ok && !text.startsWith("<") ? text : "This list is made when ResuVue is built.";
}

/** Pages under About. They show the repository's own files, so nothing is loaded from GitHub. */
export const DOCUMENTS = {
  "whats-new": { title: "What's new", html: async () => (await import("../../CHANGELOG.md")).default },
  privacy: { title: "Privacy policy", html: async () => (await import("../../PRIVACY_POLICY.md")).default },
  licence: { title: "Licence", text: async () => (await import("../../LICENSE?raw")).default },
  "included-software": { title: "Licences of included software", text: thirdPartyLicences },
};
