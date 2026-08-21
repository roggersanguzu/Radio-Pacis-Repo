import { randomUUID } from "node:crypto";
import { Schema, model, models } from "mongoose";

export const reactionKinds = ["agree", "clap", "sad", "fire"] as const;
const ListenerReactionSchema = new Schema({
  station: { type: String, required: true, index: true },
  reaction: { type: String, enum: reactionKinds, required: true, index: true },
  sessionId: { type: String, required: true, maxlength: 80 },
  deviceTokenHash: {
    type: String,
    required: true,
    maxlength: 64,
    default: () => randomUUID().replaceAll("-", ""),
  },
  source: { type: String, enum: ["socket", "http"], default: "http" },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 60 * 60 * 24 * 7,
    index: true,
  },
});
ListenerReactionSchema.index({ station: 1, createdAt: -1 });
ListenerReactionSchema.index({ station: 1, deviceTokenHash: 1, createdAt: -1 });
ListenerReactionSchema.index(
  { station: 1, sessionId: 1, deviceTokenHash: 1 },
  { unique: true },
);
export const ListenerReaction =
  models.ListenerReaction || model("ListenerReaction", ListenerReactionSchema);
