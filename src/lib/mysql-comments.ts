import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { getMysqlPool, mysqlQuery } from "@/lib/mysql";

type CommentRow = RowDataPacket & { id: number; content_legacy_id: string; author_name: string; comment_text: string; status: string; created_at: Date | string };

export async function listApprovedComments(contentId: string) {
  const rows = await mysqlQuery<CommentRow[]>("SELECT id, content_legacy_id, author_name, comment_text, status, created_at FROM content_comments WHERE content_legacy_id = ? AND status = 'approved' ORDER BY created_at ASC LIMIT 200", [contentId]);
  return rows.map((row) => ({ id: String(row.id), contentId: row.content_legacy_id, authorName: row.author_name, comment: row.comment_text, createdAt: new Date(row.created_at).toISOString() }));
}

export async function createPendingComment(input: { contentId: string; name: string; email: string; comment: string; ipHash: string }) {
  const [content] = await mysqlQuery<RowDataPacket[]>("SELECT id FROM contents WHERE (legacy_id = ? OR CAST(id AS CHAR) = ?) AND status = 'published' LIMIT 1", [input.contentId, input.contentId]);
  if (!content) return { kind: "not_found" as const };
  const [recent] = await mysqlQuery<(RowDataPacket & { total: number })[]>("SELECT COUNT(*) AS total FROM content_comments WHERE author_email = ? AND created_at > DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 10 MINUTE)", [input.email]);
  if (Number(recent?.total || 0) >= 3) return { kind: "rate_limited" as const };
  await getMysqlPool().execute("INSERT INTO content_comments (content_legacy_id, author_name, author_email, comment_text, status, moderation_note) VALUES (?, ?, ?, ?, 'pending', ?)", [input.contentId, input.name, input.email, input.comment, `ip:${input.ipHash}`]);
  return { kind: "created" as const };
}
