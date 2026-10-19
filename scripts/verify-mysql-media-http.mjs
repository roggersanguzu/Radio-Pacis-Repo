import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import mysql from "mysql2/promise";
import { SignJWT } from "jose";

const database = process.env.DB_NAME || process.env.MYSQL_DATABASE;
const expected = "dn1y2w44_dn1y2w44_radiopacis2k26";
if (database !== expected) throw new Error("Refusing media HTTP verification outside the confirmed database.");
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) throw new Error("Set SESSION_SECRET before the authenticated media HTTP check.");
const ssl = (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase();
const pool = mysql.createPool({ host: process.env.DB_HOST || process.env.MYSQL_HOST, port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306), user: process.env.DB_USER || process.env.MYSQL_USER, password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD, database, connectionLimit: 1, connectTimeout: 10000, charset: "utf8mb4", ...(ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}) });
const fixture = randomUUID();
const bytes = Buffer.from("Radio Pacis MySQL media HTTP verification payload.");
const digest = createHash("sha256").update(bytes).digest("hex");
let mediaId;
try {
  const [identity] = await pool.execute("SELECT DATABASE() AS db");
  if (identity[0]?.db !== expected) throw new Error("Connected to unexpected MySQL database.");
  const baseUrl = (process.env.MYSQL_MEDIA_TEST_BASE_URL || "http://localhost:3147").replace(/\/$/, "");
  const token = await new SignJWT({ id: `media-smoke-${fixture}`, name: "Media API smoke test", email: "media-smoke@example.invalid", role: "super_admin" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("5m").sign(new TextEncoder().encode(sessionSecret));
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: "audio/webm" }), `mysql-verification-${fixture}.webm`);
  const upload = await fetch(`${baseUrl}/api/admin/upload`, { method: "POST", headers: { Cookie: `rp_admin_session=${token}` }, body: form });
  const uploaded = await upload.json();
  if (upload.status !== 200 || uploaded.storage !== "mysql" || !/^\/api\/media\/\d+$/.test(uploaded.url)) throw new Error(`Authenticated MySQL media upload failed (HTTP ${upload.status}).`);
  mediaId = uploaded.url.split("/").pop();
  const [storedRows] = await pool.execute("SELECT file_data,content_sha256,storage_backend FROM media_assets WHERE id=?", [mediaId]);
  if (!storedRows[0] || storedRows[0].storage_backend !== "mysql" || storedRows[0].content_sha256 !== digest || !Buffer.from(storedRows[0].file_data).equals(bytes)) throw new Error("Upload API did not persist the expected BLOB in MySQL.");
  const full = await fetch(`${baseUrl}${uploaded.url}`);
  const fullBytes = Buffer.from(await full.arrayBuffer());
  if (full.status !== 200 || full.headers.get("content-type") !== "audio/webm" || full.headers.get("etag") !== `"${digest}"` || !fullBytes.equals(bytes)) throw new Error(`Full media response failed (HTTP ${full.status}).`);
  const range = await fetch(`${baseUrl}${uploaded.url}`, { headers: { Range: "bytes=7-18" } });
  const rangeBytes = Buffer.from(await range.arrayBuffer());
  if (range.status !== 206 || range.headers.get("content-range") !== `bytes 7-18/${bytes.length}` || !rangeBytes.equals(bytes.subarray(7, 19))) throw new Error(`Ranged media response failed (HTTP ${range.status}).`);
} finally {
  if (mediaId) await pool.execute("DELETE FROM media_assets WHERE id = ? AND storage_backend = 'mysql'", [mediaId]);
  await pool.end();
}
console.log(JSON.stringify({ database: expected, authenticatedUploadApi: true, uploadBlobReadback: true, httpFullRead: true, httpRangeRead: true, fixtureBytes: bytes.length, fixtureRemoved: true }));
