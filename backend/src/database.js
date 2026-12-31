// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { DataTypes, Sequelize } from "sequelize";
import { migrate } from "./migrations.js";

const id = { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 };

/** Connects and defines the models. The tables are created in migrations.js. */
export function connect(databaseUrl) {
  const sequelize = new Sequelize(databaseUrl, { dialect: "postgres", logging: false, define: { underscored: true } });

  const User = sequelize.define("user", {
    id,
    email: { type: DataTypes.TEXT, allowNull: false },
    passwordHash: { type: DataTypes.TEXT, allowNull: false },
  });
  const Session = sequelize.define(
    "session",
    {
      tokenHash: { type: DataTypes.TEXT, primaryKey: true },
      userId: { type: DataTypes.UUID, allowNull: false },
      expiresAt: { type: DataTypes.DATE, allowNull: false },
    },
    { updatedAt: false },
  );
  const Resume = sequelize.define("resume", {
    id,
    userId: { type: DataTypes.UUID, allowNull: false },
    title: { type: DataTypes.TEXT, allowNull: false },
    document: { type: DataTypes.JSONB, allowNull: false },
    // Goes up with every save, to notice when two tabs edit the same résumé
    revision: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
  });
  const Version = sequelize.define(
    "version",
    {
      id,
      resumeId: { type: DataTypes.UUID, allowNull: false },
      label: { type: DataTypes.TEXT, allowNull: false },
      document: { type: DataTypes.JSONB, allowNull: false },
    },
    { updatedAt: false },
  );
  Session.belongsTo(User);

  return { sequelize, User, Session, Resume, Version, migrate: () => migrate(sequelize) };
}
