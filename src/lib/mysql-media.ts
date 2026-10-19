import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { getMysqlPool, mysqlQuery } from "@/lib/mysql";

const maxBytes = () => {
  const configured = Number(process.env.MYSQL_MEDIA_MAX_BYTES || 16 * 1024 * 1024);
  return Number.isSafeInteger(configured) && configured >= 1024 && configured <= 64 * 1024 * 1024 ? configured : 16 * 1024 * 1024;
};

export function mysqlMediaMaxBytes() { return maxBytes(); }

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
