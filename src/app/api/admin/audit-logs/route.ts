import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { AuditLog } from "@/models/AuditLog";
import { mysqlQuery } from "@/lib/mysql";
import type { RowDataPacket } from "mysql2/promise";
export async function GET() { const auth = await requireApiSession(true); if (auth.response) return auth.response; try { if (process.env.CONTENT_STORAGE === "mysql") { const rows = await mysqlQuery<RowDataPacket[]>("SELECT legacy_id, actor_id, actor_name, actor_email, actor_role, action, target_type, target_id, summary, metadata, created_at, updated_at FROM audit_logs ORDER BY created_at DESC LIMIT 250"); return NextResponse.json(rows.map(row => ({ _id: String(row.legacy_id || ""), actorId: row.actor_id, actorName: row.actor_name, actorEmail: row.actor_email, actorRole: row.actor_role, action: row.action, targetType: row.target_type, targetId: row.target_id, summary: row.summary, metadata: typeof row.metadata === "string" ? JSON.parse(row.metadata) : row.metadata, createdAt: row.created_at, updatedAt: row.updated_at }))); } await connectDatabase(); return NextResponse.json(await AuditLog.find().sort({ createdAt: -1 }).limit(250).lean()); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load audit trail." }, { status: 503 }); } }
