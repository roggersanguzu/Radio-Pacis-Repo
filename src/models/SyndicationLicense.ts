import { Schema, model, models } from "mongoose";
export const syndicationRights = [
  "full_broadcast",
  "educational",
  "rebroadcast_package",
] as const;
export const syndicationStatuses = [
  "pending_review",
  "quote_sent",
  "contract_pending",
  "contract_signed",
  "master_preparing",
  "delivered",
  "rejected",
  "closed",
] as const;
const schema = new Schema(
  {
    referenceCode: { type: String, required: true, unique: true, index: true },
    organizationName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    organizationType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    contactName: { type: String, required: true, trim: true, maxlength: 140 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    assetIds: {
      type: [Schema.Types.ObjectId],
      ref: "ArchiveAsset",
      required: true,
    },
    rightsType: { type: String, enum: syndicationRights, required: true },
    territory: { type: String, required: true, trim: true, maxlength: 180 },
    licenseTerm: { type: String, required: true, trim: true, maxlength: 100 },
    intendedUse: { type: String, required: true, maxlength: 2500 },
    status: {
      type: String,
      enum: syndicationStatuses,
      default: "pending_review",
      index: true,
    },
    quoteAmount: { type: Number, min: 0 },
    quoteCurrency: { type: String, default: "USD" },
    contractUrl: { type: String, default: "" },
    masterDeliveryUrl: { type: String, default: "" },
    adminNotes: { type: String, default: "", maxlength: 2500 },
    reviewedBy: Schema.Types.Mixed,
  },
  { timestamps: true, collection: "syndication_licenses" },
);
schema.index({ status: 1, createdAt: -1 });
export const SyndicationLicense =
  models.SyndicationLicense || model("SyndicationLicense", schema);
