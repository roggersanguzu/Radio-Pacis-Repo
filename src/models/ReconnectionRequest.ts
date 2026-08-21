import { Schema, model, models } from "mongoose";

export const reconnectionStations = [
  "90.9 FM Arua",
  "94.5 FM Nebbi",
  "101.4 FM Gulu",
  "104.8 FM Moyo",
] as const;
export const reconnectionStatuses = [
  "pending_producer_review",
  "scheduled",
  "call_attempted",
  "aired",
  "rejected",
] as const;

const ReconnectionRequestSchema = new Schema(
  {
    trackingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      uppercase: true,
    },
    requesterName: { type: String, required: true, trim: true, maxlength: 120 },
    requesterPhone: { type: String, required: true, trim: true, maxlength: 30 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    station: { type: String, enum: reconnectionStations, required: true },
    recipientName: { type: String, required: true, trim: true, maxlength: 120 },
    recipientPhone: { type: String, required: true, trim: true, maxlength: 30 },
    relationshipType: {
      type: String,
      enum: [
        "ex_partner",
        "estranged_friend",
        "family_member",
        "apology_request",
      ],
      required: true,
    },
    storySummary: { type: String, required: true, maxlength: 5000 },
    hostMessage: { type: String, required: true, maxlength: 2000 },
    consentMode: {
      type: String,
      enum: ["full_live", "anonymous_private"],
      required: true,
    },
    paymentProvider: {
      type: String,
      enum: ["mtn_momo", "airtel_money"],
      required: true,
    },
    paymentPhone: { type: String, required: true, maxlength: 30 },
    paymentReference: { type: String, default: "", maxlength: 100 },
    paymentStatus: {
      type: String,
      enum: ["pending_verification", "verified", "failed", "refunded"],
      default: "pending_verification",
      index: true,
    },
    status: {
      type: String,
      enum: reconnectionStatuses,
      default: "pending_producer_review",
      index: true,
    },
    scheduledAt: Date,
    airedAt: Date,
    producerNotes: { type: String, default: "", maxlength: 2500 },
    reviewedBy: Schema.Types.Mixed,
  },
  { timestamps: true, collection: "reconnection_requests" },
);

ReconnectionRequestSchema.index({ status: 1, createdAt: -1 });
export const ReconnectionRequest =
  models.ReconnectionRequest ||
  model("ReconnectionRequest", ReconnectionRequestSchema);
