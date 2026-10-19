import "dotenv/config";
import mysql from "mysql2/promise";

const database = process.env.DB_NAME || process.env.MYSQL_DATABASE;
const expected = "dn1y2w44_dn1y2w44_radiopacis2k26";
const ssl = (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase();
if (database !== expected) throw new Error("Refusing content verification outside the confirmed MySQL database.");
const pool = mysql.createPool({ host: process.env.DB_HOST || process.env.MYSQL_HOST, port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306), user: process.env.DB_USER || process.env.MYSQL_USER, password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD, database, waitForConnections: true, connectionLimit: 1, connectTimeout: 10000, charset: "utf8mb4", ...(ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}) });
try {
  const [identity] = await pool.execute("SELECT DATABASE() AS db, VERSION() AS version");
  if (identity[0]?.db !== expected || !/^5\.7\./.test(String(identity[0]?.version))) throw new Error("Connected to an unexpected MySQL target.");
  const required = ["contents", "news_articles", "media_assets", "content_comments"];
  const [tables] = await pool.execute("SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (?, ?, ?, ?)", required);
  const present = new Set(tables.map((item) => item.name));
  const missing = required.filter((name) => !present.has(name));
  if (missing.length) throw new Error(`Missing publishing tables: ${missing.join(", ")}`);
  const [data] = await pool.execute("SELECT type, COUNT(*) AS total, SUM(status = 'published') AS published FROM contents GROUP BY type ORDER BY type");
  const [examples] = await pool.execute("SELECT legacy_id, slug, type, status, JSON_VALID(metadata) AS metadata_valid, JSON_VALID(localizations) AS localizations_valid FROM contents WHERE status = 'published' ORDER BY updated_at DESC LIMIT 10");
  if (!examples.length) throw new Error("No existing published content was found in MySQL.");
  const invalid = examples.filter((item) => Number(item.metadata_valid) !== 1 || Number(item.localizations_valid) !== 1);
  if (invalid.length) throw new Error("Representative MySQL content contains invalid JSON.");
  const [comments] = await pool.execute("SELECT COUNT(*) AS total FROM content_comments");
  console.log(JSON.stringify({ connected: true, database: identity[0].db, serverVersion: identity[0].version, requiredTables: required, contentByType: data, representativePublishedRows: examples.length, validMetadataAndLocalizations: true, existingComments: Number(comments[0].total) }));
} finally {
  await pool.end();
}
