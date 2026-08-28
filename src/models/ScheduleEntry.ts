import { Schema, model, models } from "mongoose";
import { buildLocalizations } from "@/lib/translation";

const ScheduleEntrySchema = new Schema(
  {
    day: {
      type: String,
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      required: true,
      index: true,
    },
    frequency: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, default: "Programme" },
    presenter: { type: String, default: "" },
    presenterImage: { type: String, default: "", maxlength: 1000 },
    streamUrl: { type: String, default: "" },
    start: { type: String, required: true },
    end: { type: String, required: true },
    startMinutes: { type: Number, required: true },
    endMinutes: { type: Number, required: true },
    active: { type: Boolean, default: true, index: true },
    source: { type: String, default: "Radio Pacis official schedule" },
    localizations: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

ScheduleEntrySchema.index({ day: 1, frequency: 1, startMinutes: 1 });
ScheduleEntrySchema.index(
  { day: 1, frequency: 1, start: 1, title: 1 },
  { unique: true },
);
ScheduleEntrySchema.pre("insertMany", async function (documents) {
  await Promise.all(
    documents.map(async (document: Record<string, unknown>) => {
      document.localizations = await buildLocalizations(
        document as Record<string, unknown>,
      );
    }),
  );
});

export const ScheduleEntry =
  models.ScheduleEntry || model("ScheduleEntry", ScheduleEntrySchema);
