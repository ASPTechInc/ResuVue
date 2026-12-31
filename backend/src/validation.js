// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { resumeSchemas, validate } from "@resuvue/shared/validation";
import { z } from "zod";
import { HttpError } from "./errors.js";

const newPassword = z.string().min(10, "Use at least 10 characters for the password").max(200);

export const schemas = {
  ...resumeSchemas,
  register: z.object({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address")),
    password: newPassword,
  }),
  // No minimum length: a short password is simply wrong and gets the same answer as any other
  login: z.object({ email: z.string().trim().toLowerCase().max(254), password: z.string().max(200) }),
  changePassword: z.object({ password: z.string().max(200), newPassword }),
  deleteAccount: z.object({ password: z.string().max(200) }),
};

export const parse = (schema, body) =>
  validate(schema, body, message => {
    throw new HttpError(400, message);
  });
