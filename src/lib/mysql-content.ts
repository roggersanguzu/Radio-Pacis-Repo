import "server-only";

import { randomUUID } from "node:crypto";
import type { ExecuteValues, RowDataPacket } from "mysql2/promise";
import { mysqlQuery, getMysqlPool } from "@/lib/mysql";
import type { PublishedContent } from "@/lib/content";

type ContentRow = RowDataPacket & Record<string, unknown>;
type ContentInput = Record<string, unknown>;

const columnByField: Record<string, string> = {
  type: "type", title: "title", slug: "slug", excerpt: "excerpt", body: "body",
  image: "image", category: "category", location: "location", closingDate: "closing_date",
  status: "status", featured: "featured", displayPlacement: "display_placement",
  startsAt: "starts_at", endsAt: "ends_at", presenter: "presenter", streamUrl: "stream_url",
  publishedAt: "published_at", metadata: "metadata", localizations: "localizations",
};
const allowedTypes = new Set(["news", "career", "programme", "podcast", "page", "announcement", "staff", "schedule", "station"]);
const allowedStatuses = new Set(["draft", "published", "archived"]);
const allowedPlacements = new Set(["none", "breaking_banner", "homepage_popup", "daily_greeting"]);

function jsonValue(value: unknown) {
  if (typeof value === "string") {
    try { return JSON.parse(value); } catch { return {}; }
  }
  return value ?? {};
}

function mapContent(row: ContentRow): PublishedContent {
  return {
    _id: String(row.legacy_id || row.id),
    type: String(row.type || ""), title: String(row.title || ""), slug: String(row.slug || ""),
    excerpt: String(row.excerpt || ""), body: String(row.body || ""), image: String(row.image || ""),
    category: String(row.category || "General"), status: String(row.status || "draft"),
    publishedAt: row.published_at ? new Date(String(row.published_at)).toISOString() : undefined,
    createdAt: new Date(String(row.created_at)).toISOString(), updatedAt: new Date(String(row.updated_at)).toISOString(),
    location: row.location == null ? undefined : String(row.location),
    closingDate: row.closing_date ? new Date(String(row.closing_date)).toISOString() : undefined,
    featured: Boolean(row.featured), displayPlacement: String(row.display_placement || "none"),
    startsAt: row.starts_at ? new Date(String(row.starts_at)).toISOString() : undefined,
    endsAt: row.ends_at ? new Date(String(row.ends_at)).toISOString() : undefined,
    presenter: String(row.presenter || ""), streamUrl: String(row.stream_url || ""),
    metadata: jsonValue(row.metadata) as PublishedContent["metadata"],
    localizations: jsonValue(row.localizations) as Record<string, unknown>,
  };
}

function dateValue(value: unknown) {
  if (value == null || value === "") return null;
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error("Invalid content date.");
  return date;
}

function validateInput(input: ContentInput) {
  if (!allowedTypes.has(String(input.type))) throw new Error("Invalid content type.");
  if (!String(input.title || "").trim()) throw new Error("Title is required.");
  if (!String(input.slug || "").trim()) throw new Error("Slug is required.");
  if (input.status !== undefined && !allowedStatuses.has(String(input.status))) throw new Error("Invalid content status.");
  if (input.displayPlacement !== undefined && !allowedPlacements.has(String(input.displayPlacement))) throw new Error("Invalid display placement.");
}

export async function mysqlContentById(id: string) {
  const rows = await mysqlQuery<ContentRow[]>("SELECT * FROM contents WHERE legacy_id = ? OR CAST(id AS CHAR) = ? LIMIT 1", [id, id]);
  return rows[0] ? mapContent(rows[0]) : null;
}

export async function mysqlContentBySlug(slug: string, publishedOnly = true) {
  const rows = await mysqlQuery<ContentRow[]>(`SELECT * FROM contents WHERE slug = ? ${publishedOnly ? "AND status = 'published'" : ""} LIMIT 1`, [slug]);
  return rows[0] ? mapContent(rows[0]) : null;
}

export async function mysqlFindNewsContent(sourceUrl: string, sourceGuid: string, wordpressId: number, slug: string, title: string) {
  const rows = await mysqlQuery<ContentRow[]>("SELECT * FROM contents WHERE type='news' AND (JSON_UNQUOTE(JSON_EXTRACT(metadata,'$.sourceUrl'))=? OR JSON_UNQUOTE(JSON_EXTRACT(metadata,'$.sourceGuid'))=? OR JSON_UNQUOTE(JSON_EXTRACT(metadata,'$.wordpressId'))=? OR slug=? OR LOWER(title)=LOWER(?)) LIMIT 1", [sourceUrl,sourceGuid,String(wordpressId),slug,title]);
  return rows[0] ? mapContent(rows[0]) : null;
}

export async function mysqlPublishedContent(type: string, limit = 0, skip = 0) {
  const cap = limit > 0 ? Math.min(limit, 500) : 500;
  const offset = Math.max(0, skip);
  const order = type === "news" ? "published_at DESC, created_at DESC" : "featured DESC, published_at DESC, created_at DESC";
  const rows = await mysqlQuery<ContentRow[]>(`SELECT * FROM contents WHERE type = ? AND status = 'published' ORDER BY ${order} LIMIT ? OFFSET ?`, [type, cap, offset]);
  return rows.map(mapContent);
}

export async function mysqlCountPublished(type: string) {
  const rows = await mysqlQuery<(RowDataPacket & { total: number })[]>("SELECT COUNT(*) AS total FROM contents WHERE type = ? AND status = 'published'", [type]);
  return Number(rows[0]?.total || 0);
}

export async function mysqlPublishedSitemap(type: string) {
  const rows = await mysqlQuery<(ContentRow & { slug: string })[]>("SELECT slug, image, featured, published_at, updated_at FROM contents WHERE type = ? AND status = 'published' ORDER BY published_at DESC", [type]);
  return rows.map((row) => ({ slug: row.slug, image: String(row.image || ""), featured: Boolean(row.featured), publishedAt: row.published_at ? new Date(String(row.published_at)).toISOString() : undefined, updatedAt: new Date(String(row.updated_at)).toISOString() }));
}

export async function mysqlSearchPublishedNews(input: { query?: string; category?: string; from?: string; to?: string; sort?: "newest" | "oldest"; page: number; limit: number }) {
  const where = ["type = 'news'", "status = 'published'"];
  const values: (string | number)[] = [];
  if (input.query?.trim()) {
    const like = `%${input.query.trim().replace(/[\\%_]/g, "\\$&")}%`;
    where.push("(title LIKE ? OR excerpt LIKE ? OR body LIKE ? OR category LIKE ? OR COALESCE(location, '') LIKE ?)");
    values.push(like, like, like, like, like);
  }
  if (input.category) { where.push("LOWER(category) = LOWER(?)"); values.push(input.category); }
  if (input.from) { where.push("published_at >= ?"); values.push(`${input.from} 00:00:00`); }
  if (input.to) { where.push("published_at < DATE_ADD(?, INTERVAL 1 DAY)"); values.push(`${input.to} 00:00:00`); }
  const clause = where.join(" AND ");
  const order = input.sort === "oldest" ? "ASC" : "DESC";
  const page = Math.max(1, input.page); const limit = Math.min(50, Math.max(6, input.limit));
  const [rows, totals, categories] = await Promise.all([
    mysqlQuery<ContentRow[]>(`SELECT * FROM contents WHERE ${clause} ORDER BY published_at ${order}, created_at ${order} LIMIT ? OFFSET ?`, [...values, limit, (page - 1) * limit]),
    mysqlQuery<(RowDataPacket & { total: number })[]>(`SELECT COUNT(*) AS total FROM contents WHERE ${clause}`, values),
    mysqlQuery<(RowDataPacket & { category: string })[]>("SELECT DISTINCT category FROM contents WHERE type = 'news' AND status = 'published' AND category <> '' ORDER BY category"),
  ]);
  return { items: rows.map(mapContent), total: Number(totals[0]?.total || 0), categories: categories.map((row) => String(row.category)) };
}

export async function mysqlSearchPublishedContent(query: string) {
  const like = `%${query.trim().replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await mysqlQuery<ContentRow[]>("SELECT legacy_id, id, title, slug, type, category, excerpt FROM contents WHERE status = 'published' AND (title LIKE ? OR excerpt LIKE ? OR category LIKE ?) LIMIT 8", [like, like, like]);
  return rows.map((row) => ({ _id: String(row.legacy_id || row.id), title: row.title, slug: row.slug, type: row.type, category: row.category, excerpt: row.excerpt }));
}

export async function mysqlAdminContentPage(input: { type?: string | null; status?: string | null; search?: string | null; page: number; limit: number }) {
  const where: string[] = []; const values: (string | number)[] = [];
  if (input.type) { where.push("type = ?"); values.push(input.type); }
  if (input.status) { where.push("status = ?"); values.push(input.status); }
  if (input.search?.trim()) { const like = `%${input.search.trim().replace(/[\\%_]/g, "\\$&")}%`; where.push("(title LIKE ? OR excerpt LIKE ?)"); values.push(like, like); }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [rows, totals] = await Promise.all([
    mysqlQuery<ContentRow[]>(`SELECT * FROM contents ${clause} ORDER BY updated_at DESC LIMIT ? OFFSET ?`, [...values, input.limit, (input.page - 1) * input.limit]),
    mysqlQuery<(RowDataPacket & { total: number })[]>(`SELECT COUNT(*) AS total FROM contents ${clause}`, values),
  ]);
  return { items: rows.map(mapContent), total: Number(totals[0]?.total || 0) };
}

export async function mysqlCreateContent(input: ContentInput, authorId: string) {
  validateInput(input);
  const fields = Object.keys(columnByField).filter((field) => field in input && !["publishedAt"].includes(field));
  const names = fields.map((field) => columnByField[field]);
  const values: ExecuteValues[] = fields.map((field): ExecuteValues => {
    const value = input[field];
    if (["metadata", "localizations"].includes(field)) return JSON.stringify(value || {});
    if (["closingDate", "startsAt", "endsAt"].includes(field)) return dateValue(value);
    if (field === "featured") return value ? 1 : 0;
    return value as ExecuteValues;
  });
  const legacyId = `mysql-${randomUUID()}`;
  names.push("legacy_id", "author_legacy_id", "published_at");
  values.push(legacyId, authorId, input.status === "published" ? dateValue(input.publishedAt || new Date()) : null);
  const placeholders = names.map(() => "?").join(", ");
  const result = await getMysqlPool().execute(`INSERT INTO contents (${names.map((name) => `\`${name}\``).join(", ")}) VALUES (${placeholders})`, values);
  const id = String((result[0] as { insertId: number }).insertId);
  return mysqlContentById(id);
}

export async function mysqlUpdateContent(id: string, input: ContentInput) {
  const current = await mysqlContentById(id);
  if (!current) return null;
  const merged = { ...current, ...input } as ContentInput;
  validateInput(merged);
  const fields = Object.keys(columnByField).filter((field) => field in input && field !== "publishedAt");
  const sets = fields.map((field) => `\`${columnByField[field]}\` = ?`);
  const values: ExecuteValues[] = fields.map((field): ExecuteValues => {
    const value = input[field];
    if (["metadata", "localizations"].includes(field)) return JSON.stringify(value || {});
    if (["closingDate", "startsAt", "endsAt"].includes(field)) return dateValue(value);
    if (field === "featured") return value ? 1 : 0;
    return value as ExecuteValues;
  });
  if (input.status === "published" && current.status !== "published" && !current.publishedAt) { sets.push("published_at = ?"); values.push(new Date()); }
  if (!sets.length) return current;
  values.push(id, id);
  await getMysqlPool().execute(`UPDATE contents SET ${sets.join(", ")} WHERE legacy_id = ? OR CAST(id AS CHAR) = ?`, values);
  return mysqlContentById(id);
}

export async function mysqlDeleteContent(id: string) {
  const [result] = await getMysqlPool().execute("DELETE FROM contents WHERE legacy_id = ? OR CAST(id AS CHAR) = ?", [id, id]);
  return Number((result as { affectedRows: number }).affectedRows) > 0;
}

export async function mysqlSlugExists(slug: string) {
  const rows = await mysqlQuery<(RowDataPacket & { id: number })[]>("SELECT id FROM contents WHERE slug = ? LIMIT 1", [slug]);
  return rows.length > 0;
}
