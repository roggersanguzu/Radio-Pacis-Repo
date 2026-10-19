import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { getMysqlPool, mysqlQuery } from "@/lib/mysql";

const maxBytes = () => {
  const configured = Number(process.env.MYSQL_MEDIA_MAX_BYTES || 40 * 1024 * 1024);
  return Number.isSafeInteger(configured) && configured >= 1024 && configured <= 64 * 1024 * 1024 ? configured : 16 * 1024 * 1024;
};

export function mysqlMediaMaxBytes() { return maxBytes(); }

export const MYSQL_MEDIA_CHUNK_BYTES = 3 * 1024 * 1024;

export async function mysqlStartChunkedMediaUpload(input: { ownerId: string; filename: string; mimeType: string; expectedBytes: number }) {
  if (process.env.CONTENT_STORAGE !== "mysql") throw new Error("Large MySQL media uploads are not enabled on this deployment.");
  if (!Number.isSafeInteger(input.expectedBytes) || input.expectedBytes < 1 || input.expectedBytes > maxBytes()) throw new Error(`Podcast files must be no larger than ${Math.floor(maxBytes() / 1024 / 1024)} MB.`);
  const suppliedMime = input.mimeType.split(";", 1)[0].trim().toLowerCase();
  if (!suppliedMime.startsWith("audio/") || !/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/.test(suppliedMime)) throw new Error("Choose a supported audio file.");
  const [packetRows] = await mysqlQuery<(RowDataPacket & { max_allowed_packet: number })[]>("SELECT @@max_allowed_packet AS max_allowed_packet");
  const packetLimit = Number(packetRows?.max_allowed_packet || 0);
  if (packetLimit && MYSQL_MEDIA_CHUNK_BYTES > packetLimit - 65536) throw new Error("The MySQL server packet limit is too small for 3 MiB podcast upload chunks.");
  const filename = input.filename.replace(/[\r\n\0]/g, "").slice(0, 255) || "podcast-audio";
  const uploadId = randomUUID();
  const totalChunks = Math.ceil(input.expectedBytes / MYSQL_MEDIA_CHUNK_BYTES);
  await getMysqlPool().execute("DELETE FROM media_upload_sessions WHERE expires_at < UTC_TIMESTAMP(3) AND completed_media_id IS NULL");
  await getMysqlPool().execute("INSERT INTO media_upload_sessions (upload_id, owner_legacy_id, original_filename, mime_type, resource_type, expected_bytes, chunk_size, total_chunks, expires_at) VALUES (?, ?, ?, ?, 'audio', ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 2 HOUR))", [uploadId, input.ownerId.slice(0, 64), filename, suppliedMime, input.expectedBytes, MYSQL_MEDIA_CHUNK_BYTES, totalChunks]);
  return { uploadId, totalChunks, chunkSize: MYSQL_MEDIA_CHUNK_BYTES };
}

export async function mysqlWriteMediaUploadChunk(input: { uploadId: string; ownerId: string; index: number; buffer: Buffer }) {
  if (!/^[-a-f0-9]{36}$/i.test(input.uploadId)) throw new Error("Invalid upload session.");
  const sessions = await mysqlQuery<(RowDataPacket & { expected_bytes: number; chunk_size: number; total_chunks: number })[]>("SELECT expected_bytes, chunk_size, total_chunks FROM media_upload_sessions WHERE upload_id = ? AND owner_legacy_id = ? AND completed_media_id IS NULL AND expires_at > UTC_TIMESTAMP(3) LIMIT 1", [input.uploadId, input.ownerId]);
  const session = sessions[0];
  if (!session) throw new Error("Upload session expired or not found.");
  if (!Number.isSafeInteger(input.index) || input.index < 0 || input.index >= session.total_chunks) throw new Error("Invalid upload chunk number.");
  const expectedLength = Math.min(session.chunk_size, session.expected_bytes - input.index * session.chunk_size);
  if (input.buffer.length !== expectedLength) throw new Error("Upload chunk size does not match the expected length.");
  await getMysqlPool().execute("INSERT INTO media_upload_chunks (upload_id, chunk_index, byte_length, chunk_data) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE byte_length = VALUES(byte_length), chunk_data = VALUES(chunk_data)", [input.uploadId, input.index, input.buffer.length, input.buffer]);
}

export async function mysqlCompleteChunkedMediaUpload(input: { uploadId: string; ownerId: string; contexts?: string[] }) {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    const [sessions] = await connection.execute<(RowDataPacket & { original_filename: string; mime_type: string; resource_type: string; expected_bytes: number; chunk_size: number; total_chunks: number; completed_media_id: number | null })[]>("SELECT * FROM media_upload_sessions WHERE upload_id = ? AND owner_legacy_id = ? AND expires_at > UTC_TIMESTAMP(3) FOR UPDATE", [input.uploadId, input.ownerId]);
    const session = sessions[0];
    if (!session) throw new Error("Upload session expired or not found.");
    if (session.completed_media_id) {
      const [existing] = await connection.execute<(RowDataPacket & { media_url: string; bytes: number; id: number })[]>("SELECT id, media_url, bytes FROM media_assets WHERE id = ? LIMIT 1", [session.completed_media_id]);
      if (!existing[0]) throw new Error("Completed media record was not found.");
      await connection.commit();
      return { id: String(existing[0].id), url: String(existing[0].media_url), bytes: Number(existing[0].bytes) };
    }
    const [stats] = await connection.execute<(RowDataPacket & { count: number; bytes: number; min_index: number; max_index: number })[]>("SELECT COUNT(*) AS count, COALESCE(SUM(byte_length),0) AS bytes, MIN(chunk_index) AS min_index, MAX(chunk_index) AS max_index FROM media_upload_chunks WHERE upload_id = ?", [input.uploadId]);
    const aggregate = stats[0];
    if (Number(aggregate?.count) !== session.total_chunks || Number(aggregate?.bytes) !== Number(session.expected_bytes) || Number(aggregate?.min_index) !== 0 || Number(aggregate?.max_index) !== session.total_chunks - 1) throw new Error("Some podcast audio chunks are missing. Retry the upload before finalizing.");
    const [parts] = await connection.execute<(RowDataPacket & { chunk_index: number; chunk_data: Buffer })[]>("SELECT chunk_index, chunk_data FROM media_upload_chunks WHERE upload_id = ? ORDER BY chunk_index", [input.uploadId]);
    if (parts.length !== session.total_chunks || parts.some((part, index) => Number(part.chunk_index) !== index)) throw new Error("Audio chunks could not be read in order.");
    const digest = createHash("sha256");
    for (const part of parts) digest.update(part.chunk_data);
    const sha256 = digest.digest("hex");
    const legacyId = `mysql-${randomUUID()}`;
    const internalUrl = `mysql-chunks:${legacyId}`;
    const [insertResult] = await connection.execute("INSERT INTO media_assets (legacy_id, source_url, source_url_hash, media_url, public_id, resource_type, format, bytes, contexts, migrated_at, storage_backend, original_filename, mime_type, content_sha256, file_data) VALUES (?, ?, UNHEX(SHA2(?,256)), ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3), 'mysql_chunks', ?, ?, ?, NULL)", [legacyId, internalUrl, internalUrl, internalUrl, legacyId, session.resource_type, session.original_filename.split(".").pop()?.toLowerCase() || "bin", session.expected_bytes, JSON.stringify(input.contexts || ["admin-upload", "podcast"]), session.original_filename, session.mime_type, sha256]);
    const mediaId = String((insertResult as { insertId: number }).insertId);
    const url = `/api/media/${mediaId}`;
    await connection.execute("UPDATE media_assets SET media_url = ?, source_url = ? WHERE id = ?", [url, url, mediaId]);
    await connection.execute("UPDATE media_upload_chunks SET media_id = ? WHERE upload_id = ?", [mediaId, input.uploadId]);
    await connection.execute("UPDATE media_upload_sessions SET completed_media_id = ?, expires_at = DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 30 DAY) WHERE upload_id = ?", [mediaId, input.uploadId]);
    await connection.commit();
    return { id: mediaId, url, bytes: Number(session.expected_bytes), sha256 };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}

export async function mysqlAbortChunkedMediaUpload(uploadId: string, ownerId: string) {
  await getMysqlPool().execute("DELETE FROM media_upload_sessions WHERE upload_id = ? AND owner_legacy_id = ? AND completed_media_id IS NULL", [uploadId, ownerId]);
}

export async function mysqlStoreMedia(input: { buffer: Buffer; filename: string; mimeType: string; resourceType: "image" | "audio"; contexts: string[] }) {
  if (!input.buffer.length || input.buffer.length > maxBytes()) throw new Error(`File exceeds the MySQL media limit of ${Math.floor(maxBytes() / 1024 / 1024)} MB.`);
  const [packetRows] = await mysqlQuery<(RowDataPacket & { max_allowed_packet: number })[]>("SELECT @@max_allowed_packet AS max_allowed_packet");
  const packetLimit = Number(packetRows?.max_allowed_packet || 0);
  if (packetLimit && input.buffer.length > packetLimit - 65536) throw new Error(`This MySQL server's packet limit is too small for this file. Maximum upload is about ${Math.max(1, Math.floor((packetLimit - 65536) / 1024 / 1024))} MB.`);
  const uuid = randomUUID();
  const internalUrl = `mysql-media:${uuid}`;
  const filename = input.filename.replace(/[\r\n\0]/g, "").slice(0, 255);
  const suppliedMime = input.mimeType.split(";", 1)[0].trim().toLowerCase();
  const mimeType = /^[a-z0-9.+-]+\/[a-z0-9.+-]+$/.test(suppliedMime) && suppliedMime.startsWith(`${input.resourceType}/`) ? suppliedMime : input.resourceType === "audio" ? "audio/octet-stream" : "application/octet-stream";
  const sha256 = createHash("sha256").update(input.buffer).digest("hex");
  const [result] = await getMysqlPool().execute(
    "INSERT INTO media_assets (legacy_id,source_url,source_url_hash,media_url,public_id,resource_type,format,bytes,contexts,migrated_at,storage_backend,original_filename,mime_type,content_sha256,file_data) VALUES (?, ?, UNHEX(SHA2(?,256)), ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3), 'mysql', ?, ?, ?, ?)",
    [`mysql-${uuid}`, internalUrl, internalUrl, internalUrl, `mysql-${uuid}`, input.resourceType, filename.split(".").pop()?.toLowerCase() || "bin", input.buffer.length, JSON.stringify(input.contexts), filename, mimeType, sha256, input.buffer],
  );
  const id = String((result as { insertId: number }).insertId);
  const url = `/api/media/${id}`;
  await getMysqlPool().execute("UPDATE media_assets SET media_url=?,source_url=? WHERE id=?", [url, url, id]);
  return { id, url, bytes: input.buffer.length, mimeType, sha256 };
}

export async function mysqlReadMedia(id: string) {
  if (!/^\d{1,20}$/.test(id)) return null;
  const rows = await mysqlQuery<(RowDataPacket & { file_data: Buffer | null; mime_type: string; original_filename: string; content_sha256: string | null; bytes: number; storage_backend: string })[]>("SELECT file_data,mime_type,original_filename,content_sha256,bytes,storage_backend FROM media_assets WHERE id=? LIMIT 1", [id]);
  const row = rows[0];
  if (!row || row.storage_backend !== "mysql" || !row.file_data) return null;
  return { buffer: row.file_data, mimeType: row.mime_type, filename: row.original_filename, etag: row.content_sha256 || "", bytes: Number(row.bytes) };
}

export async function mysqlReadChunkedMediaInfo(id: string) {
  if (!/^\d{1,20}$/.test(id)) return null;
  const rows = await mysqlQuery<(RowDataPacket & { id: number; bytes: number; mime_type: string; original_filename: string; content_sha256: string | null; storage_backend: string })[]>("SELECT id, bytes, mime_type, original_filename, content_sha256, storage_backend FROM media_assets WHERE id = ? LIMIT 1", [id]);
  const row = rows[0];
  if (!row || row.storage_backend !== "mysql_chunks") return null;
  return { id: String(row.id), bytes: Number(row.bytes), mimeType: row.mime_type, filename: row.original_filename, etag: row.content_sha256 || "" };
}

export async function mysqlReadMediaChunks(mediaId: string, startIndex: number, endIndex: number) {
  return mysqlQuery<(RowDataPacket & { chunk_index: number; chunk_data: Buffer })[]>("SELECT chunk_index, chunk_data FROM media_upload_chunks WHERE media_id = ? AND chunk_index BETWEEN ? AND ? ORDER BY chunk_index", [mediaId, startIndex, endIndex]);
}
