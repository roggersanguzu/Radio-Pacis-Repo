import { Schema, model, models } from "mongoose";

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["super_admin", "admin", "editor"],
      default: "editor",
    },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
    avatar: String,
    lastLogin: Date,
  },
  { timestamps: true },
);

export const User = models.User || model("User", UserSchema);
