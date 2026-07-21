import { Schema, model, models } from "mongoose";

const ScheduleEntrySchema = new Schema({
  day: { type: String, enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], required: true, index: true },
  frequency: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true },
  category: { type: String, default: "Programme" },
  start: { type: String, required: true },
  end: { type: String, required: true },
  startMinutes: { type: Number, required: true },
  endMinutes: { type: Number, required: true },
  active: { type: Boolean, default: true, index: true },
  source: { type: String, default: "Radio Pacis official schedule" },
}, { timestamps: true });

ScheduleEntrySchema.index({ day: 1, frequency: 1, startMinutes: 1 });
ScheduleEntrySchema.index({ day: 1, frequency: 1, start: 1, title: 1 }, { unique: true });

export const ScheduleEntry = models.ScheduleEntry || model("ScheduleEntry", ScheduleEntrySchema);
