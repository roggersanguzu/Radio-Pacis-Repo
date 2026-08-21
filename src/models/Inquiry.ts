import { Schema, model, models } from "mongoose";

const InquirySchema = new Schema(
  {
    reference: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: String,
    topic: { type: String, default: "general", index: true },
    message: { type: String, required: true },
    details: { type: Map, of: String, default: {} },
    status: {
      type: String,
      enum: ["new", "in_progress", "resolved", "spam"],
      default: "new",
      index: true,
    },
    notes: String,
    assignedTo: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export const Inquiry = models.Inquiry || model("Inquiry", InquirySchema);
