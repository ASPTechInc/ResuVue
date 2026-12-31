// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { createApp } from './app.js';
import { readConfig } from './config.js';
import { connect } from './database.js';

const config = readConfig();
const db = connect(config.databaseUrl);
// Before listening, so that no request meets an outdated table
await db.migrate();

const server = createApp(db, config).listen(config.port, config.host, error => {
  if (error) throw error;
  console.log(`ResuVue is listening on http://${config.host}:${config.port}`);
});

// Finish the requests in progress before closing the database, such as when Docker stops the application
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(() => db.sequelize.close());
    server.closeIdleConnections();
  });
}
