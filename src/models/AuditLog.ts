import { Schema, model, models } from "mongoose";
const AuditLogSchema = new Schema({ actorId: { type: String, required: true, index: true }, actorName: { type: String, required: true }, actorEmail: { type: String, required: true, index: true }, actorRole: { type: String, required: true }, action: { type: String, required: true, index: true }, targetType: { type: String, required: true, index: true }, targetId: { type: String, default: "" }, summary: { type: String, required: true, maxlength: 500 }, metadata: { type: Schema.Types.Mixed, default: {} } }, { timestamps: true });
AuditLogSchema.index({ createdAt: -1 });
export const AuditLog = models.AuditLog || model("AuditLog", AuditLogSchema);
