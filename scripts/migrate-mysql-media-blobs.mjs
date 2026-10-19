import "dotenv/config";
import mysql from "mysql2/promise";

const database = process.env.DB_NAME || process.env.MYSQL_DATABASE;
const expected = "dn1y2w44_dn1y2w44_radiopacis2k26";
if (database !== expected) throw new Error("Refusing media migration outside the confirmed database.");
const ssl = (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase();
if (!["true", "false"].includes(ssl)) throw new Error("DB_SSL must be true or false.");
const pool = mysql.createPool({ host: process.env.DB_HOST || process.env.MYSQL_HOST, port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306), user: process.env.DB_USER || process.env.MYSQL_USER, password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD, database, connectionLimit: 1, connectTimeout: 10000, charset: "utf8mb4", ...(ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}) });
const definitions = {
  storage_backend: "VARCHAR(16) NOT NULL DEFAULT 'external'",
  original_filename: "VARCHAR(255) NOT NULL DEFAULT ''",
  mime_type: "VARCHAR(127) NOT NULL DEFAULT 'application/octet-stream'",
  content_sha256: "CHAR(64) NULL",
  file_data: "LONGBLOB NULL",
};
try {
  const [identity] = await pool.execute("SELECT DATABASE() AS name, VERSION() AS version");
  if (identity[0]?.name !== expected || !/^5\.7\./.test(String(identity[0]?.version))) throw new Error("Connected to an unexpected database or unsupported server version.");
  for (const [column, definition] of Object.entries(definitions)) {
    const [found] = await pool.execute("SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='media_assets' AND COLUMN_NAME=? LIMIT 1", [column]);
    if (!found.length) await pool.execute(`ALTER TABLE media_assets ADD COLUMN \`${column}\` ${definition}`);
  }
  console.log(JSON.stringify({ database: expected, migration: "media BLOB columns ready", columns: Object.keys(definitions) }));
} finally { await pool.end(); }
