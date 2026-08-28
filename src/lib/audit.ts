import type { SessionUser } from "@/lib/auth";
import { AuditLog } from "@/models/AuditLog";
export async function recordAudit(session: SessionUser, action: string, targetType: string, summary: string, targetId = "", metadata: Record<string, unknown> = {}) { await AuditLog.create({ actorId: session.id, actorName: session.name, actorEmail: session.email, actorRole: session.role, action, targetType, targetId, summary, metadata }); }
