// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { beforeEach, expect, test, vi } from "vitest";
import { sampleDocument } from "../../shared/test/fixtures.js";
import { createBackup, decryptBackup, encryptBackup, isEncrypted, readBackup, restoreBackup } from "../src/backup.js";
import { browserStore as store } from "../src/browserStore.js";

beforeEach(() => localStorage.clear());

async function resumeWithVersions() {
  const { id, document, revision } = await store.create({ title: "CV", document: sampleDocument });
  await store.addVersion(id, "First");
  document.basics.name = "Second name";
  const saved = await store.save(id, { title: "CV", document, revision });
  await store.addVersion(id, "Second");
  document.basics.name = "Current name";
  await store.save(id, { title: "CV", document, ...saved });
}

const contents = backup =>
  backup.resumes.map(({ title, document, versions }) => ({
    title,
    document,
    versions: versions.map(version => ({ label: version.label, document: version.document })),
  }));

test("a restored backup has the same résumés and versions as the original", async () => {
  await resumeWithVersions();
  await store.create({ title: "Other" });
  const backup = readBackup(JSON.stringify(await createBackup(store)));

  localStorage.clear();
  expect(await restoreBackup(store, backup)).toBe(2);
  const restored = await createBackup(store);
  const byTitle = (a, b) => a.title.localeCompare(b.title);
  expect(contents(restored).sort(byTitle)).toEqual(contents(backup).sort(byTitle));
  expect(restored.resumes.find(({ title }) => title === "CV").versions.map(({ label }) => label)).toEqual([
    "Second",
    "First",
  ]);
});

test("restoring adds to the résumés already there", async () => {
  await resumeWithVersions();
  await restoreBackup(store, await createBackup(store));
  expect(await store.list()).toHaveLength(2);
});

test("a résumé that cannot be restored completely is left out and reported", async () => {
  await resumeWithVersions();
  const backup = await createBackup(store);
  localStorage.clear();
  vi.spyOn(store, "addVersion").mockRejectedValueOnce(new Error("Storage is full."));
  await expect(restoreBackup(store, backup)).rejects.toThrow("Restored 0 of 1 résumés. Storage is full.");
  expect(Object.keys(localStorage)).toEqual([]);
});

test("refuses files that are not backups and backups in an unknown format", async () => {
  for (const text of ["not json", "null", JSON.stringify(sampleDocument)]) {
    expect(() => readBackup(text)).toThrow("not a ResuVue backup");
  }
  await expect(restoreBackup(store, { format: "resuvue-backup", version: 3, resumes: [] })).rejects.toThrow(
    "different version",
  );
});

test("a damaged résumé in a backup is refused and those before it are kept", async () => {
  const good = { title: "Good", document: {} };
  const backup = { format: "resuvue-backup", version: 1, resumes: [{ title: "Bad", document: { work: 1 } }, good] };
  await expect(restoreBackup(store, backup)).rejects.toThrow("Restored 1 of 2 résumés. document.work");
  expect((await store.list()).map(({ title }) => title)).toEqual(["Good"]);
});

test("an encrypted backup shows nothing without its password and restores with it", async () => {
  await resumeWithVersions();
  const backup = await createBackup(store);
  const text = JSON.stringify(await encryptBackup(backup, "pässword"));
  for (const secret of ["Second name", sampleDocument.basics.email, backup.createdAt, "pässword"])
    expect(text).not.toContain(secret);

  const locked = readBackup(text);
  expect([isEncrypted(locked), isEncrypted(backup)]).toEqual([true, false]);
  await expect(decryptBackup(locked, "password")).rejects.toThrow("Wrong password");
  expect(await decryptBackup(locked, "pässword")).toEqual(backup);
  expect(await decryptBackup(locked, "pa\u0308ssword")).toEqual(backup); // the same letter from another keyboard
});

test("a changed encrypted backup is refused and two are never the same", async () => {
  const backup = await createBackup(store);
  const [one, two] = [await encryptBackup(backup, "secret"), await encryptBackup(backup, "secret")];
  expect(one.data).not.toBe(two.data);
  const changed = { ...one, data: (one.data[0] === "A" ? "B" : "A") + one.data.slice(1) };
  await expect(decryptBackup(changed, "secret")).rejects.toThrow("damaged");
  await expect(decryptBackup({ version: 2 }, "secret")).rejects.toThrow("damaged");
});
