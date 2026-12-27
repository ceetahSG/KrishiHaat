import { Schema, model, type InferSchemaType } from "mongoose";
import { PAYMENT_RESULT } from "../../lib/constants.js";
import { hasAtMostTwoDecimals } from "../../lib/validation.js";

const paymentSchema = new Schema(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    batchId: {
      type: Schema.Types.ObjectId,
      ref: "Batch",
      required: true,
    },
    tranId: { type: String, required: true, trim: true, maxLength: 30 },
    valId: {
      type: String,
      required: function () {
        return this.status === "VALID";
      },
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
      validate: hasAtMostTwoDecimals,
    },
    currency: { type: String, default: "BDT" },
    status: { type: String, required: true, enum: PAYMENT_RESULT },
    isTestFixture: { type: Boolean, default: false },
    cardType: { type: String, required: true },
    buyerEmail: { type: String, required: true, lowercase: true, trim: true },
    operatorEmail: { type: String, required: true, lowercase: true, trim: true },
    cropName: { type: String, required: true },
  },
  { collection: "payments", timestamps: true },
);

paymentSchema.index(
  { tranId: 1 },
  { unique: true, partialFilterExpression: { status: "VALID" } },
);
paymentSchema.index({ tranId: 1, status: 1 }, { unique: true });
paymentSchema.index({ buyerEmail: 1, createdAt: -1 });
paymentSchema.index({ operatorEmail: 1, status: 1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ orderId: 1 });
paymentSchema.index({ batchId: 1 });
paymentSchema.index({ valId: 1 });

export type Payment = InferSchemaType<typeof paymentSchema>;
export const Payment = model("Payment", paymentSchema, "payments");
