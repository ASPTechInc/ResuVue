// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { authRouter, requireUser } from './auth.js';
import { HttpError } from './errors.js';
import { resumesRouter } from './resumes.js';

const FRONTEND = path.resolve(import.meta.dirname, '../../frontend/dist');

/** Blocks requests that change data when they were sent by a page on another site (CSRF). */
function sameOrigin(req, res, next) {
  const { origin } = req.headers;
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin) {
    if (!URL.canParse(origin) || new URL(origin).host !== req.host) {
      throw new HttpError(403, 'Requests from other sites are not allowed');
    }
  }
  next();
}

/** The whole application without a port, so that tests can start it themselves. */
export function createApp(db, config) {
  const app = express();
  const frontendLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // max 200 requests per IP per window for frontend pages/assets
  });
  const healthLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 30, // max 30 health checks per IP per minute
  });
  // How many proxies' X-Forwarded-* headers to believe. None by default, because anyone can send them.
  app.set('trust proxy', config.trustProxy ?? 0);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"], // colours and chart positions are inline styles
          upgradeInsecureRequests: null, // would break self-hosting over http on a home network
        },
      },
    }),
  );

  const api = express.Router();
  // Answers can hold private data, so nothing may keep a copy
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  // Docker calls this to see whether the application and its database are up
  api.get('/health', healthLimiter, async (req, res) => {
    await db.sequelize.authenticate();
    res.json({ status: 'ok' });
  });
  api.use(sameOrigin, express.json({ limit: '1mb' }));
  api.use('/auth', authRouter(db, config));
  api.use('/resumes', requireUser(db), resumesRouter(db, config));
  api.use(() => {
    throw new HttpError(404, 'Not found');
  });
  app.use('/api', api);

  // In production this server also serves the built frontend
  if (fs.existsSync(FRONTEND)) {
    app.use(compression()); // after the API, whose answers can hold private data
    // Built assets have a hash of their content in their name, so browsers never need to ask again
    app.use(
      '/assets',
      frontendLimiter,
      express.static(path.join(FRONTEND, 'assets'), { immutable: true, maxAge: '1y' }),
    );
    app.use(frontendLimiter, express.static(FRONTEND));
    // Any other address is a page of the frontend, whose router takes over
    app.get('/{*path}', frontendLimiter, (req, res) => res.sendFile('index.html', { root: FRONTEND }));
  }

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    // Errors from express.json, such as invalid JSON, carry a 4xx status
    const status = error.status >= 400 && error.status < 500 ? error.status : 500;
    // The details go to the log and the user gets a general message
    if (status === 500) console.error(error.stack);
    const message =
      error instanceof HttpError
        ? error.message
        : ({ 400: 'Invalid request', 413: 'The résumé is too large' }[status] ?? 'Something went wrong');
    res.status(status).json({ error: message });
  });

  return app;
}
