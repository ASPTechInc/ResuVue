// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { normaliseDocument } from '@resuvue/shared';
import { pdfDefinition } from '@resuvue/shared/pdf';
import { resumeSchemas, validate } from '@resuvue/shared/validation';
import { downloadBlob } from './api.js';

// Every GitHub Pages site of an account shares one localStorage, hence the prefix
const RESUME = 'resuvue:resume:';
const VERSIONS = 'resuvue:versions:';
const MAX_VERSIONS = 100;

function fail(message) {
  throw new Error(message);
}

// Even reading the name localStorage throws an error when the browser blocks storage
function storage() {
  try {
    return localStorage;
  } catch {
    return fail('This browser blocks storage for this page, so résumés cannot be saved.');
  }
}

const read = key => JSON.parse(storage().getItem(key));

function write(key, value) {
  const store = storage();
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    fail("This browser's storage is full. Delete a résumé or some versions first.");
  }
}

const findResume = id => read(RESUME + id) ?? fail('Résumé not found');
const findVersions = id => read(VERSIONS + id) ?? [];
const findVersion = (id, versionId) =>
  findVersions(id).find(item => item.id === versionId) ?? fail('Version not found');
const now = () => new Date().toISOString();
const versionInfo = ({ id, label, createdAt }) => ({ id, label, createdAt });

function summary({ id, title, document, updatedAt }) {
  const { template, accent } = document.meta.resuvue;
  return { id, title, template, accent, updatedAt };
}

function addVersion(resume, label) {
  const versions = findVersions(resume.id);
  if (versions.length >= MAX_VERSIONS) fail(`A résumé can have ${MAX_VERSIONS} versions. Delete one first.`);
  const version = { id: crypto.randomUUID(), label, createdAt: now(), document: resume.document };
  write(VERSIONS + resume.id, [version, ...versions]);
  return versionInfo(version);
}

/** Keeps résumés in this browser, with the same rules as the API (backend/src/resumes.js). */
export const browserStore = {
  async list() {
    return (
      Object.keys(storage())
        .filter(key => key.startsWith(RESUME))
        .map(key => summary(read(key)))
        // ISO dates are in the right order when sorted as text
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    );
  },

  async create(body) {
    const { title, document = normaliseDocument() } = validate(resumeSchemas.createResume, body, fail);
    const resume = { id: crypto.randomUUID(), title, document, revision: 0, updatedAt: now() };
    write(RESUME + resume.id, resume);
    return resume;
  },

  read: async id => findResume(id),

  async save(id, body) {
    const { title, document, revision } = validate(resumeSchemas.updateResume, body, fail);
    if (findResume(id).revision !== revision) fail('This résumé was changed in another tab. Reload the page.');
    write(RESUME + id, { id, title, document, revision: revision + 1, updatedAt: now() });
    return { revision: revision + 1 };
  },

  async remove(id) {
    storage().removeItem(RESUME + id);
    storage().removeItem(VERSIONS + id);
  },

  async downloadPdf(id) {
    const { title, document } = findResume(id);
    // Large, so loaded only when needed
    const [{ default: pdfmake }, { default: fonts }] = await Promise.all([
      import('pdfmake/build/pdfmake.js'),
      import('pdfmake/build/vfs_fonts.js'),
    ]);
    pdfmake.addVirtualFileSystem(fonts);
    downloadBlob(await pdfmake.createPdf(pdfDefinition(document, title)).getBlob(), `${title}.pdf`);
  },

  listVersions: async id => findVersions(id).map(versionInfo),

  readVersion: async (id, versionId) => findVersion(id, versionId),

  async addVersion(id, label) {
    return addVersion(findResume(id), validate(resumeSchemas.createVersion, { label }, fail).label);
  },

  // Saves the current résumé as a version first, so that restoring can be undone
  async restoreVersion(id, versionId) {
    const resume = findResume(id);
    const version = findVersion(id, versionId);
    addVersion(resume, `Before restoring “${version.label}”`.slice(0, 200));
    const restored = { ...resume, document: version.document, revision: resume.revision + 1, updatedAt: now() };
    write(RESUME + id, restored);
    return restored;
  },

  async removeVersion(id, versionId) {
    write(
      VERSIONS + id,
      findVersions(id).filter(version => version.id !== versionId),
    );
  },
};
