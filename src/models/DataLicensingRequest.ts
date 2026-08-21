import { Schema, model, models } from "mongoose";

export const organizationTypes = [
  "ngo",
  "ai_research_lab",
  "university",
  "enterprise",
] as const;
export const datasetLanguages = [
  "Lugbara",
  "Alur",
  "Acholi",
  "Kakwa",
  "Madi",
  "English",
] as const;
export const datasetFormats = [
  "clean_audio",
  "timestamped_audio_transcripts",
  "text_newsroom_corpus",
  "parallel_translated_corpora",
] as const;
export const datasetDomains = [
  "agriculture",
  "community_health",
  "conversational",
  "legal_news",
] as const;
export const modelPurposes = ["asr", "tts", "llm_fine_tuning"] as const;
export const dataRequestStatuses = [
  "pending_review",
  "quote_sent",
  "contract_pending",
  "approved",
  "preparing_dataset",
  "dataset_delivered",
  "rejected",
  "closed",
] as const;

const DataLicensingRequestSchema = new Schema(
  {
    trackingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      uppercase: true,
    },
    organizationName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
      alias: "org_name",
    },
    organizationType: { type: String, enum: organizationTypes, required: true },
    contactPerson: { type: String, required: true, trim: true, maxlength: 140 },
    professionalEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      index: true,
      alias: "email",
    },
    languages: { type: [String], enum: datasetLanguages, required: true },
    formats: { type: [String], enum: datasetFormats, required: true },
    domain: { type: String, enum: datasetDomains, required: true },
    volume: { type: String, required: true, trim: true, maxlength: 100 },
    intendedPurposes: { type: [String], enum: modelPurposes, required: true },
    useCase: { type: String, default: "", trim: true, maxlength: 3000 },
    ethicsAgreed: {
      type: Boolean,
      required: true,
      validate: {
        validator: (value: boolean) => value,
        message: "The community data rights agreement is required.",
      },
    },
    ethicsVersion: { type: String, default: "2026-01" },
    status: {
      type: String,
      enum: dataRequestStatuses,
      default: "pending_review",
      index: true,
    },
    quoteAmount: { type: Number, min: 0 },
    quoteCurrency: {
      type: String,
      default: "USD",
      uppercase: true,
      maxlength: 3,
    },
    quoteNotes: { type: String, default: "", maxlength: 3000 },
    contractUrl: { type: String, default: "", maxlength: 1000 },
    datasetPackageUrl: { type: String, default: "", maxlength: 1000 },
    deliveryNotes: { type: String, default: "", maxlength: 3000 },
    receiptEmailStatus: {
      type: String,
      enum: ["pending", "sent", "failed", "not_configured"],
      default: "pending",
    },
    receiptEmailId: { type: String, default: "" },
    receiptEmailError: { type: String, default: "", maxlength: 500 },
    reviewedBy: { type: Schema.Types.Mixed },
  },
  { timestamps: true, collection: "data_licensing_requests" },
);

DataLicensingRequestSchema.index({ status: 1, createdAt: -1 });
DataLicensingRequestSchema.index({
  organizationName: "text",
  contactPerson: "text",
  trackingCode: "text",
});

export const DataLicensingRequest =
  models.DataLicensingRequest ||
  model("DataLicensingRequest", DataLicensingRequestSchema);
