// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

export function readConfig(env = process.env) {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env or set it in the environment.');
  }
  return {
    databaseUrl: env.DATABASE_URL,
    port: Number(env.PORT ?? 3000),
    host: env.HOST ?? '127.0.0.1',
    // Send the session cookie over HTTPS only. Browsers treat http://localhost as secure too.
    secureCookies: env.NODE_ENV === 'production',
    // Number of reverse proxies in front of the application, so that client addresses are read correctly
    trustProxy: Number(env.TRUST_PROXY ?? 0),
    // Anything but "true" closes sign-up, so that a typing mistake does not leave it open
    allowRegistration: (env.ALLOW_REGISTRATION || 'true').trim().toLowerCase() === 'true',
  };
}
