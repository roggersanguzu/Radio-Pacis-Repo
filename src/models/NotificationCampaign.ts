import { Schema, model, models } from "mongoose";

const NotificationCampaignSchema = new Schema(
  {
    title: { type: String, required: true },
    body: { type: String, required: true },
    url: { type: String, required: true },
    icon: String,
    sponsored: { type: Boolean, default: false },
    sentBy: { type: Schema.Types.Mixed, required: true },
    sent: Number,
    failed: Number,
  },
  { timestamps: true },
);

export const NotificationCampaign =
  models.NotificationCampaign ||
  model("NotificationCampaign", NotificationCampaignSchema);
