import "dotenv/config";
import { randomUUID } from "node:crypto";
import mysql from "mysql2/promise";
import { SignJWT } from "jose";

const database = process.env.DB_NAME || process.env.MYSQL_DATABASE;
const expectedDatabase = "dn1y2w44_dn1y2w44_radiopacis2k26";
if (database !== expectedDatabase) throw new Error("Refusing podcast verification outside the confirmed database.");
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) throw new Error("SESSION_SECRET is required for the podcast API verification.");
const pool = mysql.createPool({
  host: process.env.DB_HOST || process.env.MYSQL_HOST,
  port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306),
  user: process.env.DB_USER || process.env.MYSQL_USER,
  password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD,
  database,
  connectionLimit: 1,
  connectTimeout: 10000,
  charset: "utf8mb4",
  ...((process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase() === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
});
const baseUrl = (process.env.MYSQL_SMOKE_BASE_URL || "http://localhost:3147").replace(/\/$/, "");
const fixture = randomUUID();
const bytes = Buffer.from(`Radio Pacis MySQL podcast verification ${fixture}`);
const token = await new SignJWT({ id: `podcast-smoke-${fixture}`, name: "Podcast smoke test", email: "podcast-smoke@example.invalid", role: "super_admin" })
  .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("5m").sign(new TextEncoder().encode(sessionSecret));
const headers = { Cookie: `rp_admin_session=${token}` };
let mediaId;
let contentId;
try {
  const identity = await pool.query("SELECT DATABASE() AS db");
  if (identity[0][0]?.db !== expectedDatabase) throw new Error("Connected to an unexpected database.");

  const form = new FormData();
  form.append("file", new Blob([bytes], { type: "audio/webm" }), `podcast-${fixture}.webm`);
  const uploadResponse = await fetch(`${baseUrl}/api/admin/upload`, { method: "POST", headers, body: form });
  const upload = await uploadResponse.json();
  if (uploadResponse.status !== 200 || upload.storage !== "mysql" || !/^\/api\/media\/\d+$/.test(upload.url)) throw new Error(`Podcast audio upload failed (HTTP ${uploadResponse.status}).`);
  mediaId = upload.url.split("/").pop();

  const slug = `mysql-podcast-verification-${fixture}`;
  const createResponse = await fetch(`${baseUrl}/api/admin/content`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ title: `MySQL podcast verification ${fixture}`, type: "podcast", status: "published", audioUrl: upload.url, series: "Verification" }),
  });
  const content = await createResponse.json();
  if (createResponse.status !== 201 || !content._id || content.type !== "podcast") throw new Error(`Podcast content creation failed (HTTP ${createResponse.status}): ${content.error || "unexpected response"}`);
  contentId = String(content._id);

  const [rows] = await pool.execute("SELECT id, slug, status, metadata FROM contents WHERE legacy_id = ? OR CAST(id AS CHAR) = ? LIMIT 1", [contentId, contentId]);
  const row = rows[0];
  const metadata = typeof row?.metadata === "string" ? JSON.parse(row.metadata) : row?.metadata;
  if (content.slug !== slug || !row || row.slug !== slug || row.status !== "published" || metadata?.audioUrl !== upload.url) throw new Error("Podcast metadata was not persisted correctly to MySQL.");

  const publicPage = await fetch(`${baseUrl}/en/programmes/podcasts/${encodeURIComponent(content.slug)}`);
  const pageHtml = await publicPage.text();
  if (!publicPage.ok || !pageHtml.includes(upload.url)) throw new Error(`Saved podcast was not present on its public page (HTTP ${publicPage.status}).`);

  const mediaResponse = await fetch(`${baseUrl}${upload.url}`);
  const downloaded = Buffer.from(await mediaResponse.arrayBuffer());
  if (mediaResponse.status !== 200 || !downloaded.equals(bytes)) throw new Error("Podcast audio could not be played back from MySQL media storage.");

  console.log(JSON.stringify({ database, audioUploadToMysql: true, podcastRecordToMysql: true, publicPodcastPage: true, audioPlayback: true, fixtureRemoved: true }));
} finally {
  if (contentId) await pool.execute("DELETE FROM contents WHERE legacy_id = ? OR CAST(id AS CHAR) = ?", [contentId, contentId]);
  if (mediaId) await pool.execute("DELETE FROM media_assets WHERE id = ? AND storage_backend = 'mysql'", [mediaId]);
  await pool.end();
}
