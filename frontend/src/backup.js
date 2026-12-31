// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// Version 1 is plain and version 2 is encrypted. Use a new number if a change would stop older versions from reading the file
const FORMAT = "resuvue-backup";

// What OWASP recommends for PBKDF2 with SHA-256. Slow on purpose, to make guessing the password slow too.
const ITERATIONS = 600_000;

export const isBackup = data => data?.format === FORMAT;
export const isEncrypted = backup => backup.version === 2;

const toBase64 = bytes => {
  let text = "";
  // In parts, because a call can only take so many arguments
  for (let at = 0; at < bytes.length; at += 0x8000) text += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  return btoa(text);
};
const fromBase64 = text => Uint8Array.from(atob(text), character => character.charCodeAt(0));

async function deriveKey(password, salt, usage) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password.normalize("NFKC")),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    [usage],
  );
}

/** Puts a whole backup, titles and dates included, inside one that only the password opens. */
export async function encryptBackup(backup, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, "encrypt");
  const plain = new TextEncoder().encode(JSON.stringify(backup));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  return {
    format: FORMAT,
    version: 2,
    encryption: "PBKDF2-SHA256-600000, AES-256-GCM",
    salt: toBase64(salt),
    iv: toBase64(iv),
    data: toBase64(data),
  };
}

export async function decryptBackup({ salt, iv, data }, password) {
  try {
    const key = await deriveKey(password, fromBase64(salt), "decrypt");
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(iv) }, key, fromBase64(data));
    return readBackup(new TextDecoder().decode(plain));
  } catch (error) {
    // AES-GCM notices any change to the file, but cannot tell that from a wrong password
    throw new Error("Wrong password or the file is damaged.", { cause: error });
  }
}

/** Reads the text of a .backup file, which is JSON. */
export function readBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    // Reported below
  }
  if (!isBackup(data)) throw new Error("That file is not a ResuVue backup.");
  return data;
}

/** Every résumé with its versions, newest version first. */
export async function createBackup(store) {
  const resumes = [];
  for (const { id } of await store.list()) {
    const { title, document } = await store.read(id);
    const versions = [];
    for (const version of await store.listVersions(id)) versions.push(await store.readVersion(id, version.id));
    resumes.push({
      title,
      document,
      versions: versions.map(({ label, createdAt, document }) => ({ label, createdAt, document })),
    });
  }
  return { format: FORMAT, version: 1, createdAt: new Date().toISOString(), resumes };
}

async function restoreResume(store, { title, document, versions = [] }) {
  // Go through the versions from the oldest, saving each as the draft it was
  const drafts = [...versions].reverse();
  let { id, revision } = await store.create({ title, document: drafts[0]?.document ?? document });
  try {
    for (const draft of drafts) {
      ({ revision } = await store.save(id, { title, document: draft.document, revision }));
      await store.addVersion(id, draft.label);
    }
    await store.save(id, { title, document, revision });
  } catch (error) {
    await store.remove(id); // rather than leave half a résumé
    throw error;
  }
}

/** Adds the résumés in a backup to those already there and returns how many. */
export async function restoreBackup(store, backup) {
  if (backup.version !== 1 || !Array.isArray(backup.resumes)) {
    throw new Error("This backup was made by a different version of ResuVue.");
  }
  let restored = 0;
  try {
    // The list shows the last edited first, so add them in the opposite order
    for (const resume of [...backup.resumes].reverse()) {
      await restoreResume(store, resume);
      restored += 1;
    }
  } catch (error) {
    throw new Error(`Restored ${restored} of ${backup.resumes.length} résumés. ${error.message}`, { cause: error });
  }
  return restored;
}
