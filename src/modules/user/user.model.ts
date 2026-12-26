import { Schema, model, type InferSchemaType } from "mongoose";
import { ROLES } from "../../lib/constants.js";

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    emailVerified: { type: Boolean, required: true, default: false },
    image: { type: String, default: null },
    role: { type: String, enum: ROLES, default: "user" },
    phone: { type: String, default: null },
    district: { type: String, default: null },
    address: { type: String, default: null },
    farmName: { type: String, default: null },
    isVerified: { type: Boolean, default: false },
    createdAt: { type: Date },
    updatedAt: { type: Date },
  },
  {
    collection: "users",
    strict: false,
    timestamps: false,
  },
);

userSchema.index({ role: 1 });
userSchema.index({ role: 1, isVerified: 1 });

export type User = InferSchemaType<typeof userSchema>;
export const User = model("User", userSchema, "users");
