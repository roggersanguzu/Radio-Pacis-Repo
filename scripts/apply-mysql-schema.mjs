import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

const TARGET_DATABASE = "dn1y2w44_dn1y2w44_radiopacis2k26";
const env = {
  host: process.env.DB_HOST || process.env.MYSQL_HOST,
  port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306),
  user: process.env.DB_USER || process.env.MYSQL_USER,
  password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD,
  database: process.env.DB_NAME || process.env.MYSQL_DATABASE,
  ssl: (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase(),
};

if (env.database !== TARGET_DATABASE) {
  throw new Error(`Refusing schema application: DB_NAME must equal the confirmed target ${TARGET_DATABASE}.`);
}
if (!env.host || !env.user || !env.password) {
  throw new Error("MySQL host, user, and password must be configured in .env.");
}
if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) {
  throw new Error("MySQL port is invalid.");
}
if (!["true", "false"].includes(env.ssl)) {
  throw new Error("DB_SSL/MYSQL_SSL must be either true or false.");
}

const pool = mysql.createPool({
  host: env.host,
  port: env.port,
  user: env.user,
  password: env.password,
  database: env.database,
  waitForConnections: true,
  connectionLimit: 1,
  connectTimeout: 10_000,
  charset: "utf8mb4",
  ...(env.ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
});

try {
  const [serverRows] = await pool.execute("SELECT DATABASE() AS db, VERSION() AS version");
  const server = serverRows[0];
  if (server?.db !== TARGET_DATABASE) throw new Error("Connected database does not match the confirmed target.");
  if (!/^5\.7\./.test(String(server.version))) {
    throw new Error(`Schema was reviewed for MySQL 5.7; connected version is ${server.version}.`);
  }

  const [existingTables] = await pool.execute(
    "SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'",
  );
  const sql = await readFile(new URL("../mysql/schema.sql", import.meta.url), "utf8");
  const statements = sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((statement) => statement.split(/\r?\n/).filter((line) => !line.trimStart().startsWith("--")).join("\n").trim())
    .filter(Boolean);
  const createStatements = statements.filter((statement) => /^CREATE TABLE IF NOT EXISTS\s+/i.test(statement));
  if (createStatements.length !== 23) {
    throw new Error(`Expected 23 CREATE TABLE statements, found ${createStatements.length}.`);
  }
  if (existingTables.length) {
    throw new Error(`Target database already contains ${existingTables.length} tables; refusing to apply without a schema review.`);
  }
  for (const statement of statements) {
    if (!/^SET\s+(?:NAMES|time_zone)\b/i.test(statement) && !/^CREATE TABLE IF NOT EXISTS\s+/i.test(statement)) {
      throw new Error("Schema contains a statement outside the allowed SET/CREATE TABLE scope.");
    }
  }

  for (const statement of statements) await pool.query(statement);
  const [createdTables] = await pool.execute(
    "SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME",
  );
  if (createdTables.length !== 23) {
    throw new Error(`Schema application ended with ${createdTables.length} tables; expected 23. Review the target database before retrying.`);
  }
  console.log(JSON.stringify({ applied: true, database: TARGET_DATABASE, serverVersion: server.version, tableCount: createdTables.length, tables: createdTables.map((table) => table.name) }));
} finally {
  await pool.end();
}
