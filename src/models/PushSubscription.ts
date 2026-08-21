import { Schema, model, models } from "mongoose";

const PushSubscriptionSchema = new Schema(
  {
    endpoint: { type: String, required: true, unique: true, index: true },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
    locale: { type: String, enum: ["en", "sw", "ar", "fr"], default: "en" },
    userAgent: { type: String, default: "", maxlength: 500 },
    active: { type: Boolean, default: true, index: true },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const PushSubscriptionModel =
  models.PushSubscription || model("PushSubscription", PushSubscriptionSchema);
