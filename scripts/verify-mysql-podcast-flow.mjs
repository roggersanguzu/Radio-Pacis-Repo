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
const bytes = Buffer.alloc(4 * 1024 * 1024 + 4096, 0x61);
const token = await new SignJWT({ id: `podcast-smoke-${fixture}`, name: "Podcast smoke test", email: "podcast-smoke@example.invalid", role: "super_admin" })
  .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("5m").sign(new TextEncoder().encode(sessionSecret));
const headers = { Cookie: `rp_admin_session=${token}` };
let mediaId;
let contentId;
let uploadId;
let boundaryUploadId;
try {
  const identity = await pool.query("SELECT DATABASE() AS db");
  if (identity[0][0]?.db !== expectedDatabase) throw new Error("Connected to an unexpected database.");
  await pool.execute("DELETE FROM media_upload_sessions WHERE owner_legacy_id LIKE 'podcast-smoke-%' AND completed_media_id IS NULL");

  const maxBytes = Number(process.env.MYSQL_MEDIA_MAX_BYTES || 40 * 1024 * 1024);
  const boundaryResponse = await fetch(`${baseUrl}/api/admin/upload/chunks`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ action: "start", filename: `podcast-limit-${fixture}.webm`, mimeType: "audio/webm", size: maxBytes }) });
  const boundary = await boundaryResponse.json();
  if (boundaryResponse.status !== 201) throw new Error("The configured maximum podcast size could not start an upload.");
  boundaryUploadId = boundary.uploadId;
  const tooLargeResponse = await fetch(`${baseUrl}/api/admin/upload/chunks`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ action: "start", filename: `podcast-too-large-${fixture}.webm`, mimeType: "audio/webm", size: maxBytes + 1 }) });
  if (tooLargeResponse.status !== 400) throw new Error("The podcast upload limit did not reject a file larger than configured maximum.");
  await fetch(`${baseUrl}/api/admin/upload/chunks`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ action: "abort", uploadId: boundaryUploadId }) });
  boundaryUploadId = undefined;

  const startResponse = await fetch(`${baseUrl}/api/admin/upload/chunks`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ action: "start", filename: `podcast-${fixture}.webm`, mimeType: "audio/webm", size: bytes.length }) });
  const session = await startResponse.json();
  if (startResponse.status !== 201 || session.totalChunks !== 2) throw new Error(`Podcast chunk upload could not start (HTTP ${startResponse.status}).`);
  uploadId = session.uploadId;
  console.log(JSON.stringify({ step: "upload_started", totalChunks: session.totalChunks, bytes: bytes.length }));
  for (let index = 0; index < session.totalChunks; index++) {
    const part = bytes.subarray(index * session.chunkSize, Math.min(bytes.length, (index + 1) * session.chunkSize));
    const form = new FormData();
    form.set("action", "chunk");
    form.set("uploadId", uploadId);
    form.set("index", String(index));
    form.set("chunk", new Blob([part], { type: "audio/webm" }), `part-${index}.webm`);
    const chunkResponse = await fetch(`${baseUrl}/api/admin/upload/chunks`, { method: "POST", headers, body: form });
    if (!chunkResponse.ok) throw new Error(`Podcast chunk ${index + 1} failed (HTTP ${chunkResponse.status}).`);
    console.log(JSON.stringify({ step: "chunk_saved", index }));
  }
  const finishResponse = await fetch(`${baseUrl}/api/admin/upload/chunks`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ action: "complete", uploadId }) });
  const upload = await finishResponse.json();
  if (finishResponse.status !== 200 || upload.storage !== "mysql" || !/^\/api\/media\/\d+$/.test(upload.url)) throw new Error(`Podcast upload could not finish (HTTP ${finishResponse.status}).`);
  mediaId = upload.url.split("/").pop();
  console.log(JSON.stringify({ step: "upload_completed", mediaId }));

  const slug = `mysql-podcast-verification-${fixture}`;
  const createResponse = await fetch(`${baseUrl}/api/admin/content`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ title: `MySQL podcast verification ${fixture}`, type: "podcast", status: "published", audioUrl: upload.url, series: "Verification" }),
  });
  const content = await createResponse.json();
  if (createResponse.status !== 201 || !content._id || content.type !== "podcast") throw new Error(`Podcast content creation failed (HTTP ${createResponse.status}): ${content.error || "unexpected response"}`);
  contentId = String(content._id);
  console.log(JSON.stringify({ step: "podcast_created", contentId }));

  const [rows] = await pool.execute("SELECT id, slug, status, metadata FROM contents WHERE legacy_id = ? OR CAST(id AS CHAR) = ? LIMIT 1", [contentId, contentId]);
  const row = rows[0];
  const metadata = typeof row?.metadata === "string" ? JSON.parse(row.metadata) : row?.metadata;
  if (content.slug !== slug || !row || row.slug !== slug || row.status !== "published" || metadata?.audioUrl !== upload.url) throw new Error("Podcast metadata was not persisted correctly to MySQL.");

  const publicPage = await fetch(`${baseUrl}/en/programmes/podcasts/${encodeURIComponent(content.slug)}`);
  const pageHtml = await publicPage.text();
  if (!publicPage.ok || !pageHtml.includes(upload.url)) throw new Error(`Saved podcast was not present on its public page (HTTP ${publicPage.status}).`);
  console.log(JSON.stringify({ step: "public_page_verified" }));

  const [mediaRows] = await pool.execute("SELECT storage_backend, bytes FROM media_assets WHERE id = ?", [mediaId]);
  if (mediaRows[0]?.storage_backend !== "mysql_chunks" || Number(mediaRows[0]?.bytes) !== bytes.length) throw new Error("The large podcast audio was not persisted as MySQL chunks.");
  const mediaResponse = await fetch(`${baseUrl}${upload.url}`, { headers: { Range: `bytes=${session.chunkSize - 9}-${session.chunkSize + 14}` } });
  const downloaded = Buffer.from(await mediaResponse.arrayBuffer());
  if (mediaResponse.status !== 206 || !downloaded.equals(bytes.subarray(session.chunkSize - 9, session.chunkSize + 15))) throw new Error("Podcast range playback across MySQL chunks failed.");
  console.log(JSON.stringify({ step: "range_playback_verified" }));

  const playback = await fetch(`${baseUrl}${upload.url}`);
  const fullAudio = Buffer.from(await playback.arrayBuffer());
  if (playback.status !== 200 || !fullAudio.equals(bytes)) throw new Error("Podcast audio could not be streamed in full from MySQL storage.");
  console.log(JSON.stringify({ step: "full_playback_verified" }));

  console.log(JSON.stringify({ database, acceptedConfigured40MiBLimit: true, rejectedOverLimit: true, uploadMiB: Number((bytes.length / 1024 / 1024).toFixed(2)), audioUploadedInTwoChunks: true, podcastRecordToMysql: true, publicPodcastPage: true, rangedPlaybackAcrossChunks: true, fullAudioPlayback: true, fixtureRemoved: true }));
} finally {
  if (contentId) await pool.execute("DELETE FROM contents WHERE legacy_id = ? OR CAST(id AS CHAR) = ?", [contentId, contentId]);
  if (mediaId) await pool.execute("DELETE FROM media_assets WHERE id = ? AND storage_backend = 'mysql'", [mediaId]);
  if (uploadId) await pool.execute("DELETE FROM media_upload_sessions WHERE upload_id = ?", [uploadId]);
  if (boundaryUploadId) await pool.execute("DELETE FROM media_upload_sessions WHERE upload_id = ?", [boundaryUploadId]);
  await pool.end();
}
