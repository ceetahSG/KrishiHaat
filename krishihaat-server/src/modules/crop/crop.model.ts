import { Schema, model, type InferSchemaType } from "mongoose";
import { CROP_CATEGORIES } from "../../lib/constants.js";
import { isValidHttpUrl } from "../../lib/validation.js";

const cropSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minLength: 2,
      maxLength: 80,
    },
    category: { type: String, required: true, enum: CROP_CATEGORIES },
    image: {
      type: String,
      required: true,
      validate: {
        validator: isValidHttpUrl,
        message: "Image must be a valid http(s) URL of at most 500 characters",
      },
    },
    season: { type: String, required: true, trim: true, maxLength: 80 },
    description: { type: String, required: true, trim: true, maxLength: 500 },
    isActive: { type: Boolean, default: true },
  },
  { collection: "crops", timestamps: true },
);

cropSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);
cropSchema.index({ category: 1, isActive: 1 });

export type Crop = InferSchemaType<typeof cropSchema>;
export const Crop = model("Crop", cropSchema, "crops");
