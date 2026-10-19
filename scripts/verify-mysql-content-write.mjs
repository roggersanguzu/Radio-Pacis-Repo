import "dotenv/config";
import { randomUUID } from "node:crypto";
import mysql from "mysql2/promise";

const database = process.env.DB_NAME || process.env.MYSQL_DATABASE;
const expected = "dn1y2w44_dn1y2w44_radiopacis2k26";
const ssl = (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase();
if (database !== expected) throw new Error("Refusing write verification outside the confirmed database.");
const pool = mysql.createPool({ host: process.env.DB_HOST || process.env.MYSQL_HOST, port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306), user: process.env.DB_USER || process.env.MYSQL_USER, password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD, database, waitForConnections: true, connectionLimit: 1, connectTimeout: 10000, charset: "utf8mb4", ...(ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}) });
const connection = await pool.getConnection();
const slug = `mysql-write-check-${randomUUID()}`;
const legacyId = `mysql-test-${randomUUID()}`;
try {
  const [identity] = await connection.execute("SELECT DATABASE() AS db, VERSION() AS version");
  if (identity[0]?.db !== expected || !/^5\.7\./.test(String(identity[0]?.version))) throw new Error("Connected to an unexpected MySQL target.");
  await connection.beginTransaction();
  await connection.execute("INSERT INTO contents (legacy_id, type, title, slug, excerpt, body, image, category, status, featured, display_placement, presenter, stream_url, metadata, localizations, author_legacy_id) VALUES (?, 'news', 'Write check', ?, '', 'transaction rollback check', '', 'News', 'draft', 0, 'none', '', '', JSON_OBJECT(), JSON_OBJECT(), 'mysql-verification')", [legacyId, slug]);
  const [created] = await connection.execute("SELECT id, slug, status FROM contents WHERE legacy_id = ?", [legacyId]);
  if (created.length !== 1 || created[0].slug !== slug) throw new Error("Inserted content could not be read back.");
  await connection.execute("UPDATE contents SET status = 'published', published_at = UTC_TIMESTAMP(3) WHERE legacy_id = ?", [legacyId]);
  const [updated] = await connection.execute("SELECT status FROM contents WHERE legacy_id = ?", [legacyId]);
  if (updated[0]?.status !== "published") throw new Error("Content update could not be read back.");
  await connection.execute("DELETE FROM contents WHERE legacy_id = ?", [legacyId]);
  const [deleted] = await connection.execute("SELECT id FROM contents WHERE legacy_id = ?", [legacyId]);
  if (deleted.length) throw new Error("Content delete did not remove the verification row.");
  await connection.rollback();
  console.log(JSON.stringify({ connected: true, database: expected, insertReadback: true, updateReadback: true, deleteReadback: true, transactionRolledBack: true }));
} catch (error) {
  try { await connection.rollback(); } catch {}
  throw error;
} finally {
  connection.release();
  await pool.end();
}
