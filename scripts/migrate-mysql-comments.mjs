import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

const targetDatabase = "dn1y2w44_dn1y2w44_radiopacis2k26";
const config = {
  host: process.env.DB_HOST || process.env.MYSQL_HOST,
  port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306),
  user: process.env.DB_USER || process.env.MYSQL_USER,
  password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD,
  database: process.env.DB_NAME || process.env.MYSQL_DATABASE,
};
const ssl = (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase();
if (config.database !== targetDatabase) throw new Error("Refusing to migrate comments outside the confirmed database.");
if (!config.host || !config.user || !config.password) throw new Error("MySQL connection settings are incomplete.");
if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) throw new Error("Invalid MySQL port.");
if (!["true", "false"].includes(ssl)) throw new Error("DB_SSL must be true or false.");

const pool = mysql.createPool({ ...config, waitForConnections: true, connectionLimit: 1, connectTimeout: 10000, charset: "utf8mb4", ...(ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}) });
try {
  const [identity] = await pool.execute("SELECT DATABASE() AS db, VERSION() AS version");
  if (identity[0]?.db !== targetDatabase || !/^5\.7\./.test(String(identity[0]?.version))) throw new Error("Connected server/database is not the reviewed migration target.");
  const [content] = await pool.execute("SELECT COUNT(*) AS n FROM contents");
  const sql = await readFile(new URL("../mysql/migrations/002-content-comments.sql", import.meta.url), "utf8");
  if (!/^\s*CREATE TABLE IF NOT EXISTS content_comments\s*\(/i.test(sql.trim())) throw new Error("Migration contains an unexpected statement.");
  await pool.query(sql);
  const [tables] = await pool.execute("SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'content_comments'");
  const [comments] = await pool.execute("SELECT COUNT(*) AS n FROM content_comments");
  console.log(JSON.stringify({ applied: true, database: identity[0].db, serverVersion: identity[0].version, contentRowsPreserved: Number(content[0].n), commentsTableExists: tables.length === 1, existingCommentRows: Number(comments[0].n) }));
} finally {
  await pool.end();
}
