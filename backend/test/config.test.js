// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readConfig } from '../src/config.js';

const DATABASE_URL = 'postgres://example';

test('config: needs a database and is private to this computer by default', () => {
  assert.throws(() => readConfig({}), /DATABASE_URL is not set/);
  assert.deepEqual(readConfig({ DATABASE_URL }), {
    databaseUrl: DATABASE_URL,
    host: '127.0.0.1',
    port: 3000,
    secureCookies: false,
    trustProxy: 0,
    allowRegistration: true,
  });
});

test('config: reads every setting', () => {
  const env = {
    DATABASE_URL,
    HOST: '0.0.0.0',
    PORT: '8080',
    TRUST_PROXY: '1',
    ALLOW_REGISTRATION: 'false',
    NODE_ENV: 'production',
  };
  assert.deepEqual(readConfig(env), {
    databaseUrl: DATABASE_URL,
    host: '0.0.0.0',
    port: 8080,
    secureCookies: true,
    trustProxy: 1,
    allowRegistration: false,
  });
});

test('config: sign-up is open unless the setting says otherwise', () => {
  const allowed = value => readConfig({ DATABASE_URL, ALLOW_REGISTRATION: value }).allowRegistration;
  assert.deepEqual([undefined, '', 'true', 'TRUE'].map(allowed), [true, true, true, true]);
  assert.deepEqual(['false', '0', 'no', 'flase'].map(allowed), [false, false, false, false]);
});
