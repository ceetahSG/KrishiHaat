import { Schema, model, type InferSchemaType } from "mongoose";
import {
  BATCH_STATUS,
  CROP_CATEGORIES,
  MAX_DELIVERY_CHARGE,
  MAX_KG,
  MAX_PRICE_PER_KG,
} from "../../lib/constants.js";
import { DISTRICTS } from "../../lib/districts.js";
import { hasAtMostTwoDecimals, isValidHttpUrl } from "../../lib/validation.js";

const batchSchema = new Schema(
  {
    cropId: {
      type: Schema.Types.ObjectId,
      ref: "Crop",
      required: true,
    },
    cropName: { type: String, required: true },
    category: { type: String, required: true, enum: CROP_CATEGORIES },
    title: { type: String, required: true, trim: true, minLength: 4, maxLength: 120 },
    description: {
      type: String,
      required: true,
      trim: true,
      minLength: 10,
      maxLength: 2000,
    },
    image: {
      type: String,
      required: true,
      validate: {
        validator: isValidHttpUrl,
        message: "Image must be a valid http(s) URL of at most 500 characters",
      },
    },
    district: { type: String, required: true, enum: DISTRICTS },
    harvestDate: {
      type: Date,
      required: true,
      validate: {
        validator: (value: Date) => value.getTime() > Date.now(),
        message: "Harvest date must be in the future",
      },
    },
    totalKg: {
      type: Number,
      required: true,
      min: 1,
      max: MAX_KG,
      validate: Number.isInteger,
    },
    availableKg: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_KG,
      validate: Number.isInteger,
    },
    pricePerKg: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_PRICE_PER_KG,
      validate: [
        { validator: (value: number) => value > 0, message: "Price must be positive" },
        {
          validator: hasAtMostTwoDecimals,
          message: "Price must have at most two decimal places",
        },
      ],
    },
    minOrderKg: {
      type: Number,
      required: true,
      min: 1,
      max: MAX_KG,
      validate: Number.isInteger,
    },
    deliveryCharge: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_DELIVERY_CHARGE,
      validate: hasAtMostTwoDecimals,
    },
    status: { type: String, enum: BATCH_STATUS, default: "open" },
    operatorEmail: { type: String, required: true, lowercase: true, trim: true },
    operatorName: { type: String, required: true },
    farmName: { type: String, required: true },
  },
  { collection: "batches", timestamps: true },
);

batchSchema.pre("validate", function () {
  if (this.availableKg > this.totalKg) {
    this.invalidate("availableKg", "Available kg cannot exceed total kg");
  }
  if (this.minOrderKg > this.totalKg) {
    this.invalidate("minOrderKg", "Minimum order kg cannot exceed total kg");
  }
});

batchSchema.index({ status: 1, createdAt: -1 });
batchSchema.index({ status: 1, harvestDate: 1 });
batchSchema.index({ status: 1, category: 1, district: 1, pricePerKg: 1 });
batchSchema.index({ operatorEmail: 1, createdAt: -1 });
batchSchema.index({ cropId: 1 });
batchSchema.index({ status: 1, availableKg: -1 });

export type Batch = InferSchemaType<typeof batchSchema>;
export const Batch = model("Batch", batchSchema, "batches");
