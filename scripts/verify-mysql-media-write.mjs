import "dotenv/config";
import { randomUUID, createHash } from "node:crypto";
import mysql from "mysql2/promise";

const database = process.env.DB_NAME || process.env.MYSQL_DATABASE;
const expected = "dn1y2w44_dn1y2w44_radiopacis2k26";
if (database !== expected) throw new Error("Refusing media verification outside the confirmed database.");
const ssl = (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase();
const pool = mysql.createPool({ host: process.env.DB_HOST || process.env.MYSQL_HOST, port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306), user: process.env.DB_USER || process.env.MYSQL_USER, password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD, database, connectionLimit: 1, connectTimeout: 10000, charset: "utf8mb4", ...(ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}) });
const connection = await pool.getConnection();
const uuid = randomUUID();
const bytes = Buffer.from("mysql-media-blob-rollback-check");
const digest = createHash("sha256").update(bytes).digest("hex");
const source = `mysql-media:verify-${uuid}`;
try {
  const [columns] = await connection.execute("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='media_assets' AND COLUMN_NAME IN ('storage_backend','original_filename','mime_type','content_sha256','file_data')");
  if (columns.length !== 5) throw new Error("MySQL media BLOB migration has not been applied. Run npm run db:migrate-mysql-media-blobs.");
  await connection.beginTransaction();
  await connection.execute("INSERT INTO media_assets (legacy_id,source_url,source_url_hash,media_url,public_id,resource_type,format,bytes,contexts,migrated_at,storage_backend,original_filename,mime_type,content_sha256,file_data) VALUES (?, ?, UNHEX(SHA2(?,256)), ?, ?, 'audio','webm',?,JSON_ARRAY('verification'),UTC_TIMESTAMP(3),'mysql',?,'audio/webm',?,?)", [`mysql-test-${uuid}`,source,source,source,`verify-${uuid}`,bytes.length,"verification.webm",digest,bytes]);
  const [rows] = await connection.execute("SELECT file_data,bytes,mime_type,storage_backend,content_sha256 FROM media_assets WHERE legacy_id=?", [`mysql-test-${uuid}`]);
  const row = rows[0];
  if (!row || !Buffer.from(row.file_data).equals(bytes) || Number(row.bytes) !== bytes.length || row.mime_type !== "audio/webm" || row.storage_backend !== "mysql" || row.content_sha256 !== digest) throw new Error("MySQL media BLOB readback or metadata verification failed.");
  await connection.execute("UPDATE media_assets SET original_filename='updated-verification.webm' WHERE legacy_id=?", [`mysql-test-${uuid}`]);
  const [updated] = await connection.execute("SELECT original_filename FROM media_assets WHERE legacy_id=?", [`mysql-test-${uuid}`]);
  if (updated[0]?.original_filename !== "updated-verification.webm") throw new Error("MySQL media metadata update failed.");
  await connection.rollback();
  console.log(JSON.stringify({ database: expected, blobInsertReadback: true, metadataUpdate: true, transactionRolledBack: true }));
} catch (error) { try { await connection.rollback(); } catch {} throw error; }
finally { connection.release(); await pool.end(); }
