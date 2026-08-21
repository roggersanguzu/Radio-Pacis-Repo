import { Schema, model, models } from "mongoose";
export const campaignChannels = [
  "on_air_spots",
  "studio_interview",
  "outside_broadcast",
  "banner_audio_preroll",
] as const;
export const coverageDistricts = ["Arua", "Nebbi", "Gulu", "Moyo"] as const;
export const campaignStatuses = [
  "pending_review",
  "proposal_sent",
  "contract_pending",
  "approved",
  "scheduled",
  "completed",
  "rejected",
] as const;
const schema = new Schema(
  {
    referenceCode: { type: String, required: true, unique: true, index: true },
    companyName: { type: String, required: true, trim: true, maxlength: 180 },
    contactName: { type: String, required: true, trim: true, maxlength: 140 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    industry: { type: String, required: true, trim: true, maxlength: 120 },
    channels: { type: [String], enum: campaignChannels, required: true },
    districts: { type: [String], enum: coverageDistricts, required: true },
    estimatedReach: { type: Number, required: true },
    budgetRange: { type: String, required: true, maxlength: 100 },
    startDate: { type: Date, required: true },
    campaignBrief: { type: String, required: true, maxlength: 3000 },
    status: {
      type: String,
      enum: campaignStatuses,
      default: "pending_review",
      index: true,
    },
    proposalAmount: { type: Number, min: 0 },
    proposalCurrency: { type: String, default: "UGX" },
    proposalUrl: { type: String, default: "" },
    adminNotes: { type: String, default: "", maxlength: 2500 },
    reviewedBy: Schema.Types.Mixed,
  },
  { timestamps: true, collection: "corporate_campaign_requests" },
);
schema.index({ status: 1, createdAt: -1 });
export const CorporateCampaign =
  models.CorporateCampaign || model("CorporateCampaign", schema);
