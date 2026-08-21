import { Schema, model, models } from "mongoose";
import { adminRoles } from "@/lib/rbac";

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
      enum: [
        ...adminRoles,
        "admin",
        "editor",
        "SUPER_ADMIN",
        "ADMIN",
        "EDITOR",
      ],
      default: "content_editor_lead",
    },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
    avatar: String,
    protectedAccount: { type: Boolean, default: false, select: false },
    lastLogin: Date,
  },
  { timestamps: true },
);

export const User = models.User || model("User", UserSchema);
