// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { Op, UniqueConstraintError } from 'sequelize';
import { HttpError } from './errors.js';
import { parse, schemas } from './validation.js';

const COOKIE = 'resuvue_session';
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
// Recommended by OWASP. Each guess at a stolen hash costs about 32 MB of memory.
const SCRYPT = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

const deriveKey = promisify(scrypt);
// Only a hash of the session token is stored, so a leaked database cannot be used to sign in
const hashToken = token => createHash('sha256').update(token).digest('hex');

/** Returns "scrypt:salt:key". The random salt gives equal passwords different hashes. */
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await deriveKey(password.normalize('NFKC'), salt, 32, SCRYPT);
  return `scrypt:${salt.toString('base64')}:${key.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  const [, salt, key] = stored.split(':');
  const actual = await deriveKey(password.normalize('NFKC'), Buffer.from(salt, 'base64'), 32, SCRYPT);
  // An ordinary comparison would take longer the more of the key is right
  return timingSafeEqual(actual, Buffer.from(key, 'base64'));
}

function readToken(req) {
  const cookies = (req.headers.cookie ?? '').split(';').map(cookie => cookie.trim());
  return cookies.find(cookie => cookie.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}

/** Sets req.user and req.session or responds with 401 when nobody is signed in. */
export function requireUser({ Session, User }) {
  return async (req, res, next) => {
    const token = readToken(req);
    const session =
      token &&
      (await Session.findOne({
        where: { tokenHash: hashToken(token), expiresAt: { [Op.gt]: new Date() } },
        include: User,
      }));
    if (!session) throw new HttpError(401, 'Sign in to continue');
    req.user = session.user;
    req.session = session;
    next();
  };
}

export function authRouter(db, { secureCookies, authLimit = 20, allowRegistration = true }) {
  const { Session, User } = db;
  const router = Router();
  const cookie = { httpOnly: true, sameSite: 'lax', secure: secureCookies, path: '/' };
  // Counted per IP address and in memory, so a restart starts again from zero
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: authLimit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many attempts. Try again in 15 minutes.' },
  });
  const signedIn = requireUser(db);
  const publicUser = ({ email }) => ({ email });
  // Checked when an email is unknown, so that the response takes as long as for a wrong password
  const decoyHash = hashPassword(randomBytes(16).toString('hex'));

  async function startSession(res, user) {
    const token = randomBytes(32).toString('base64url');
    // Clearing out old sessions here saves having a scheduled job for it
    await Session.destroy({ where: { expiresAt: { [Op.lt]: new Date() } } });
    await Session.create({
      tokenHash: hashToken(token),
      userId: user.id,
      expiresAt: new Date(Date.now() + SESSION_MS),
    });
    res.cookie(COOKIE, token, { ...cookie, maxAge: SESSION_MS });
  }

  // Lets the sign-in page leave out the link to create an account
  router.get('/options', (req, res) => res.json({ registration: allowRegistration }));

  router.post('/register', limiter, async (req, res) => {
    if (!allowRegistration) throw new HttpError(403, 'This server does not accept new accounts.');
    const { email, password } = parse(schemas.register, req.body);
    let user;
    try {
      // No check beforehand: two sign-ups at the same moment would both pass it
      user = await User.create({ email, passwordHash: await hashPassword(password) });
    } catch (error) {
      if (error instanceof UniqueConstraintError) throw new HttpError(409, 'An account with this email already exists');
      throw error;
    }
    await startSession(res, user);
    res.status(201).json(publicUser(user));
  });

  router.post('/login', limiter, async (req, res) => {
    const { email, password } = parse(schemas.login, req.body);
    const user = await User.findOne({ where: { email } });
    const matches = await verifyPassword(password, user?.passwordHash ?? (await decoyHash));
    if (!user || !matches) throw new HttpError(401, 'Wrong email or password');
    await startSession(res, user);
    res.json(publicUser(user));
  });

  router.post('/logout', async (req, res) => {
    const token = readToken(req);
    if (token) await Session.destroy({ where: { tokenHash: hashToken(token) } });
    res.clearCookie(COOKIE, cookie).status(204).end();
  });

  router.get('/me', signedIn, (req, res) => res.json(publicUser(req.user)));

  // Signs every device out and this one in again. Someone who knew the old password is locked out.
  router.put('/password', limiter, signedIn, async (req, res) => {
    const { password, newPassword } = parse(schemas.changePassword, req.body);
    if (!(await verifyPassword(password, req.user.passwordHash))) throw new HttpError(403, 'Wrong password');
    await req.user.update({ passwordHash: await hashPassword(newPassword) });
    await Session.destroy({ where: { userId: req.user.id } });
    await startSession(res, req.user);
    res.status(204).end();
  });

  router.post('/logout-others', signedIn, async (req, res) => {
    const others = { userId: req.user.id, tokenHash: { [Op.ne]: req.session.tokenHash } };
    res.json({ signedOut: await Session.destroy({ where: others }) });
  });

  // Deletes the account with all of its résumés, versions and sessions (ON DELETE CASCADE)
  router.delete('/me', limiter, signedIn, async (req, res) => {
    const { password } = parse(schemas.deleteAccount, req.body);
    if (!(await verifyPassword(password, req.user.passwordHash))) throw new HttpError(403, 'Wrong password');
    await req.user.destroy();
    res.clearCookie(COOKIE, cookie).status(204).end();
  });

  return router;
}
