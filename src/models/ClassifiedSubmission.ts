import { Schema, model, models } from "mongoose";

export const classifiedStations = [
  "Arua 90.9 FM",
  "Nebbi 94.5 FM",
  "Gulu 101.4 FM",
  "Moyo 104.8 FM",
] as const;
export const classifiedCategories = [
  "land_sale",
  "job_opening",
  "event_announcement",
  "wedding_greeting",
] as const;

const ClassifiedSubmissionSchema = new Schema(
  {
    trackingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      uppercase: true,
    },
    advertiserName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    stations: { type: [String], enum: classifiedStations, required: true },
    category: {
      type: String,
      enum: classifiedCategories,
      required: true,
      index: true,
    },
    scriptText: { type: String, default: "", maxlength: 4000 },
    audioUrl: { type: String, default: "" },
    requestedDates: { type: [Date], required: true },
    status: {
      type: String,
      enum: [
        "pending_approval",
        "edits_requested",
        "approved_queued",
        "scheduled",
        "aired",
        "rejected",
      ],
      default: "pending_approval",
      index: true,
    },
    editorialNotes: { type: String, default: "", maxlength: 2000 },
    scheduledAt: Date,
    airedAt: Date,
    reviewedBy: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);

ClassifiedSubmissionSchema.index({ status: 1, createdAt: -1 });
export const ClassifiedSubmission =
  models.ClassifiedSubmission ||
  model("ClassifiedSubmission", ClassifiedSubmissionSchema);
