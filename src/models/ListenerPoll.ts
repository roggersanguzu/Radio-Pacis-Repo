import { Schema, model, models } from "mongoose";
const PollOptionSchema = new Schema(
  {
    label: { type: String, required: true },
    votes: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);
const ListenerPollSchema = new Schema(
  {
    question: { type: String, required: true },
    options: {
      type: [PollOptionSchema],
      validate: [
        (value: unknown[]) => value.length >= 2,
        "At least two options are required",
      ],
    },
    activeDate: { type: String, required: true, unique: true, index: true },
    voterHashes: { type: [String], default: [], select: false },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);
export const ListenerPoll =
  models.ListenerPoll || model("ListenerPoll", ListenerPollSchema);
