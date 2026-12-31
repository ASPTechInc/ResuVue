// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { api, downloadFrom } from "./api.js";
import { browserStore } from "./browserStore.js";

/**
 * True in the GitHub Pages build (`npm run build:pages`). Pages cannot run the API, so that version
 * has no accounts and keeps résumés in the browser.
 */
export const BROWSER_ONLY = import.meta.env.MODE === "pages";

const serverStore = {
  list: () => api.get("/resumes"),
  create: body => api.post("/resumes", body),
  read: id => api.get(`/resumes/${id}`),
  save: (id, body) => api.put(`/resumes/${id}`, body),
  remove: id => api.delete(`/resumes/${id}`),
  downloadPdf: id => downloadFrom(`/resumes/${id}/pdf`),
  listVersions: id => api.get(`/resumes/${id}/versions`),
  readVersion: (id, versionId) => api.get(`/resumes/${id}/versions/${versionId}`),
  addVersion: (id, label) => api.post(`/resumes/${id}/versions`, { label }),
  restoreVersion: (id, versionId) => api.post(`/resumes/${id}/versions/${versionId}/restore`),
  removeVersion: (id, versionId) => api.delete(`/resumes/${id}/versions/${versionId}`),
};

/** Where résumés are kept: the API or this browser. Both offer the same functions. */
export const resumes = BROWSER_ONLY ? browserStore : serverStore;
