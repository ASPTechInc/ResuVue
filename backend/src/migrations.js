// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { DataTypes, QueryTypes } from 'sequelize';

// Run in order when the server starts; each one runs once. Never edit a migration that has been
// released: add a new one and keep existing users' data readable.

const id = { type: DataTypes.UUID, primaryKey: true };
const required = type => ({ type, allowNull: false });
const belongsTo = table => ({
  type: DataTypes.UUID,
  allowNull: false,
  references: { model: table, key: 'id' },
  onDelete: 'CASCADE',
});

const migrations = [
  {
    name: '001-initial',
    up: async (db, transaction) => {
      await db.createTable(
        'users',
        {
          id,
          email: { ...required(DataTypes.TEXT), unique: true },
          password_hash: required(DataTypes.TEXT),
          created_at: required(DataTypes.DATE),
          updated_at: required(DataTypes.DATE),
        },
        { transaction },
      );
      await db.createTable(
        'sessions',
        {
          token_hash: { type: DataTypes.TEXT, primaryKey: true },
          user_id: belongsTo('users'),
          expires_at: required(DataTypes.DATE),
          created_at: required(DataTypes.DATE),
        },
        { transaction },
      );
      await db.createTable(
        'resumes',
        {
          id,
          user_id: belongsTo('users'),
          title: required(DataTypes.TEXT),
          document: required(DataTypes.JSONB),
          revision: required(DataTypes.INTEGER),
          created_at: required(DataTypes.DATE),
          updated_at: required(DataTypes.DATE),
        },
        { transaction },
      );
      await db.createTable(
        'versions',
        {
          id,
          resume_id: belongsTo('resumes'),
          label: required(DataTypes.TEXT),
          document: required(DataTypes.JSONB),
          created_at: required(DataTypes.DATE),
        },
        { transaction },
      );
      await db.addIndex('sessions', ['user_id'], { transaction });
      await db.addIndex('resumes', ['user_id'], { transaction });
      await db.addIndex('versions', ['resume_id'], { transaction });
    },
  },
];

/** Brings the database up to date. Either every new migration is applied or none of them. */
export function migrate(sequelize) {
  return sequelize.transaction(async transaction => {
    // One server at a time, when several start together
    await sequelize.query("SELECT pg_advisory_xact_lock(hashtext('resuvue-migrations'))", { transaction });
    await sequelize.query('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)', { transaction });
    const done = await sequelize.query('SELECT name FROM migrations', { type: QueryTypes.SELECT, transaction });
    const names = new Set(done.map(({ name }) => name));
    for (const { name, up } of migrations) {
      if (names.has(name)) continue;
      await up(sequelize.getQueryInterface(), transaction);
      await sequelize.query('INSERT INTO migrations (name) VALUES (:name)', { replacements: { name }, transaction });
    }
  });
}
