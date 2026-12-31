// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { normaliseDocument } from "@resuvue/shared";
import { Router } from "express";
import { QueryTypes } from "sequelize";
import { HttpError } from "./errors.js";
import { pdfJobs } from "./pdfJobs.js";
import { parse, schemas } from "./validation.js";

// Stops one account from filling the database
const MAX_RESUMES = 100;
const MAX_VERSIONS = 100;
const MAX_STORAGE = 50 * 1024 * 1024;
// PostgreSQL throws an error for an id in any other form, which would be a 500 instead of a 404
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Enough for the dashboard, without sending every résumé in full
const summary = resume => ({
  id: resume.id,
  title: resume.title,
  template: resume.document.meta.resuvue.template,
  accent: resume.document.meta.resuvue.accent,
  updatedAt: resume.updatedAt,
});
const full = resume => ({ ...summary(resume), document: resume.document, revision: resume.revision });
const versionInfo = ({ id, label, createdAt }) => ({ id, label, createdAt });

/** Résumé routes. Every query is limited to the signed-in user, so other people's résumés are 404. */
export function resumesRouter({ sequelize, Resume, Version }, { pdf, maxStorage = MAX_STORAGE } = {}) {
  const router = Router();
  const makePdf = pdfJobs(pdf);

  /** Refuses to add anything to a full account. Saving still works, so that a résumé can be shortened. */
  async function checkStorage(userId, transaction) {
    const [{ size }] = await sequelize.query(
      `SELECT COALESCE(SUM(pg_column_size(document)), 0)::float AS size FROM (
         SELECT document FROM resumes WHERE user_id = :userId
         UNION ALL
         SELECT v.document FROM versions v JOIN resumes r ON r.id = v.resume_id WHERE r.user_id = :userId
       ) AS documents`,
      { replacements: { userId }, type: QueryTypes.SELECT, transaction },
    );
    if (size >= maxStorage) throw new HttpError(409, "Your account is full. Delete a résumé or some versions first.");
  }

  async function findResume(req, options = {}) {
    const { id } = req.params;
    const resume = UUID.test(id) && (await Resume.findOne({ where: { id, userId: req.user.id }, ...options }));
    if (!resume) throw new HttpError(404, "Résumé not found");
    return resume;
  }

  async function findVersion(req, resume, options = {}) {
    const id = req.params.versionId;
    // Tied to the résumé or someone else's version could be opened through one of yours
    const version = UUID.test(id) && (await Version.findOne({ where: { id, resumeId: resume.id }, ...options }));
    if (!version) throw new HttpError(404, "Version not found");
    return version;
  }

  async function addVersion(resume, label, transaction) {
    if ((await Version.count({ where: { resumeId: resume.id }, transaction })) >= MAX_VERSIONS) {
      throw new HttpError(409, `A résumé can have ${MAX_VERSIONS} versions. Delete one first.`);
    }
    await checkStorage(resume.userId, transaction);
    return Version.create({ resumeId: resume.id, label, document: resume.document }, { transaction });
  }

  router.get("/", async (req, res) => {
    const resumes = await Resume.findAll({ where: { userId: req.user.id }, order: [["updatedAt", "DESC"]] });
    res.json(resumes.map(summary));
  });

  router.post("/", async (req, res) => {
    const { title, document = normaliseDocument() } = parse(schemas.createResume, req.body);
    if ((await Resume.count({ where: { userId: req.user.id } })) >= MAX_RESUMES) {
      throw new HttpError(409, `You can have ${MAX_RESUMES} résumés. Delete one first.`);
    }
    await checkStorage(req.user.id);
    res.status(201).json(full(await Resume.create({ userId: req.user.id, title, document })));
  });

  router.get("/:id", async (req, res) => res.json(full(await findResume(req))));

  router.put("/:id", async (req, res) => {
    const { title, document, revision } = parse(schemas.updateResume, req.body);
    const resume = await findResume(req);
    // The revision is part of the WHERE clause, so two saves at once cannot both succeed
    const [updated] = await Resume.update(
      { title, document, revision: revision + 1 },
      { where: { id: resume.id, revision } },
    );
    if (updated === 0) throw new HttpError(409, "This résumé was changed in another tab or device. Reload the page.");
    res.json({ revision: revision + 1 });
  });

  router.delete("/:id", async (req, res) => {
    await (await findResume(req)).destroy();
    res.status(204).end();
  });

  router.get("/:id/pdf", async (req, res) => {
    const resume = await findResume(req);
    const file = await makePdf(req.user.id, resume.document, resume.title);
    res
      // Leave out characters that Windows does not allow in file names
      .attachment(`${resume.title.replace(/[\\/:*?"<>|\p{Cc}]/gu, "-")}.pdf`)
      .type("pdf")
      .send(file);
  });

  router.get("/:id/versions", async (req, res) => {
    const resume = await findResume(req);
    const versions = await Version.findAll({ where: { resumeId: resume.id }, order: [["createdAt", "DESC"]] });
    res.json(versions.map(versionInfo));
  });

  router.get("/:id/versions/:versionId", async (req, res) => {
    const version = await findVersion(req, await findResume(req));
    res.json({ ...versionInfo(version), document: version.document });
  });

  router.post("/:id/versions", async (req, res) => {
    const { label } = parse(schemas.createVersion, req.body);
    res.status(201).json(versionInfo(await addVersion(await findResume(req), label)));
  });

  // Saves the current résumé as a version first, so that restoring can be undone
  router.post("/:id/versions/:versionId/restore", async (req, res) => {
    const restored = await sequelize.transaction(async transaction => {
      const resume = await findResume(req, { transaction, lock: transaction.LOCK.UPDATE });
      const version = await findVersion(req, resume, { transaction });
      await addVersion(resume, `Before restoring “${version.label}”`.slice(0, 200), transaction);
      return resume.update({ document: version.document, revision: resume.revision + 1 }, { transaction });
    });
    res.json(full(restored));
  });

  router.delete("/:id/versions/:versionId", async (req, res) => {
    await (await findVersion(req, await findResume(req))).destroy();
    res.status(204).end();
  });

  return router;
}
