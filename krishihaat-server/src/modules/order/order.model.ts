import { Schema, model, type InferSchemaType } from "mongoose";
import {
  MAX_DELIVERY_CHARGE,
  MAX_KG,
  MAX_PRICE_PER_KG,
  ORDER_STATUS,
  PAYMENT_STATUS,
} from "../../lib/constants.js";
import { DISTRICTS } from "../../lib/districts.js";
import { hasAtMostTwoDecimals } from "../../lib/validation.js";

const orderSchema = new Schema(
  {
    batchId: {
      type: Schema.Types.ObjectId,
      ref: "Batch",
      required: true,
    },
    batchTitle: { type: String, required: true },
    cropName: { type: String, required: true },
    image: { type: String, required: true },
    harvestDate: { type: Date, required: true },
    operatorEmail: { type: String, required: true, lowercase: true, trim: true },
    farmName: { type: String, required: true },
    buyerName: { type: String, required: true },
    buyerEmail: { type: String, required: true, lowercase: true, trim: true },
    buyerPhone: {
      type: String,
      required: true,
      match: /^01[3-9]\d{8}$/,
    },
    deliveryAddress: {
      type: String,
      required: true,
      trim: true,
      minLength: 5,
      maxLength: 300,
    },
    deliveryDistrict: { type: String, required: true, enum: DISTRICTS },
    quantityKg: {
      type: Number,
      required: true,
      min: 1,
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
    deliveryCharge: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_DELIVERY_CHARGE,
      validate: hasAtMostTwoDecimals,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
      validate: hasAtMostTwoDecimals,
    },
    status: { type: String, enum: ORDER_STATUS, default: "pending" },
    paymentStatus: { type: String, enum: PAYMENT_STATUS, default: "unpaid" },
    isTestFixture: { type: Boolean, default: false },
    tranId: {
      type: String,
      required: true,
      trim: true,
      maxLength: 30,
    },
  },
  { collection: "orders", timestamps: true },
);

orderSchema.index({ tranId: 1 }, { unique: true });
orderSchema.index({ buyerEmail: 1, createdAt: -1 });
orderSchema.index({ batchId: 1, status: 1 });
orderSchema.index({ operatorEmail: 1, paymentStatus: 1 });
orderSchema.index({ status: 1, createdAt: -1 });

export type Order = InferSchemaType<typeof orderSchema>;
export const Order = model("Order", orderSchema, "orders");
