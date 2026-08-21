import { Schema, model, models } from "mongoose";

const RadioStationSchema = new Schema(
  {
    frequency: { type: String, required: true, unique: true },
    location: { type: String, required: true },
    show: { type: String, default: "Radio Pacis Live" },
    tagline: String,
    accent: { type: String, default: "#b5182b" },
    stream: { type: String, required: true },
    active: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const RadioStation =
  models.RadioStation || model("RadioStation", RadioStationSchema);
