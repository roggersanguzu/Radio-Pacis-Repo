import "dotenv/config";
import mysql from "mysql2/promise";

const database = process.env.DB_NAME || process.env.MYSQL_DATABASE;
const expected = "dn1y2w44_dn1y2w44_radiopacis2k26";
if (database !== expected) throw new Error("Refusing media schema migration outside the confirmed database.");
const ssl = (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase();
if (!["true", "false"].includes(ssl)) throw new Error("DB_SSL must be true or false.");
const pool = mysql.createPool({ host: process.env.DB_HOST || process.env.MYSQL_HOST, port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306), user: process.env.DB_USER || process.env.MYSQL_USER, password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD, database, connectionLimit: 1, connectTimeout: 10000, charset: "utf8mb4", ...(ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}) });
try {
  const [identity] = await pool.execute("SELECT DATABASE() AS name, VERSION() AS version");
  if (identity[0]?.name !== expected || !/^5\.7\./.test(String(identity[0]?.version))) throw new Error("Connected to an unexpected database or unsupported server version.");
  await pool.execute(`CREATE TABLE IF NOT EXISTS media_upload_sessions (
    upload_id CHAR(36) NOT NULL PRIMARY KEY, owner_legacy_id VARCHAR(64) NOT NULL,
    original_filename VARCHAR(255) NOT NULL, mime_type VARCHAR(127) NOT NULL,
    resource_type VARCHAR(24) NOT NULL, expected_bytes BIGINT UNSIGNED NOT NULL,
    chunk_size INT UNSIGNED NOT NULL, total_chunks INT UNSIGNED NOT NULL,
    completed_media_id BIGINT UNSIGNED NULL, expires_at DATETIME(3) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_media_upload_expiry (expires_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  await pool.execute(`CREATE TABLE IF NOT EXISTS media_upload_chunks (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, upload_id CHAR(36) NOT NULL,
    media_id BIGINT UNSIGNED NULL, chunk_index INT UNSIGNED NOT NULL,
    byte_length INT UNSIGNED NOT NULL, chunk_data MEDIUMBLOB NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_media_upload_chunk (upload_id, chunk_index), INDEX idx_media_chunk_read (media_id, chunk_index),
    CONSTRAINT fk_media_upload_chunks_session FOREIGN KEY (upload_id) REFERENCES media_upload_sessions(upload_id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  console.log(JSON.stringify({ database: expected, migration: "chunked media tables ready", tables: ["media_upload_sessions", "media_upload_chunks"] }));
} finally { await pool.end(); }
