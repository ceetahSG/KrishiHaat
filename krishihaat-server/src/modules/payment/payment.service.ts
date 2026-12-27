import mongoose, { Types } from "mongoose";
import { CURRENCY, type PaymentResult } from "../../lib/constants.js";
import { logger } from "../../lib/logger.js";
import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "./payment.model.js";
import type { PaymentListQuery } from "./payment.schemas.js";
import {
  SslCommerzUnavailableError,
  type PaymentGateway,
} from "./sslcommerz.client.js";

interface ValidationResult {
  status: string;
  tran_id: string;
  val_id: string;
  amount: number;
  cardType: string;
}

const REFUND_PENDING_MESSAGE =
  "This batch sold out before your order could be confirmed. Your payment was validated, and your refund is pending.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function validationResult(
  value: unknown,
  tranId: string,
  valId: string,
  expectedAmount: number,
): ValidationResult | null {
  if (!isRecord(value)) {
    return null;
  }

  const status = nonEmptyString(value.status);
  const validatedTranId = nonEmptyString(value.tran_id);
  const validatedValId = nonEmptyString(value.val_id);
  const currency = nonEmptyString(value.currency);
  const amount =
    typeof value.amount === "number"
      ? value.amount
      : typeof value.amount === "string" && value.amount.trim().length > 0
        ? Number(value.amount)
        : Number.NaN;

  if (
    (status !== "VALID" && status !== "VALIDATED") ||
    validatedTranId !== tranId ||
    validatedValId !== valId ||
    currency !== CURRENCY ||
    !Number.isFinite(amount) ||
    Math.abs(amount - expectedAmount) >= 0.01
  ) {
    return null;
  }

  const cardType =
    nonEmptyString(value.card_type)?.trim() ||
    nonEmptyString(value.card_brand)?.trim() ||
    "N/A";
  return {
    status,
    tran_id: validatedTranId,
    val_id: validatedValId,
    amount,
    cardType: cardType.slice(0, 100),
  };
}

function clientUrl(
  origin: string,
  page: "success" | "fail" | "cancel",
  parameters: Record<string, string>,
): string {
  const url = new URL(`/payment/${page}`, origin);
  for (const [key, value] of Object.entries(parameters)) {
    url.searchParams.set(key, value);
  }
  return url.toString();
}

type OrderState = {
  _id: Types.ObjectId;
  status: string;
  paymentStatus: string;
  isTestFixture?: boolean;
};

function orderSuccessUrl(origin: string, order: OrderState): string {
  const result =
    order.paymentStatus === "paid"
      ? "confirmed"
      : order.paymentStatus === "refund_pending" && order.status === "cancelled"
        ? "refund_pending"
        : "processing";
  return clientUrl(origin, "success", {
    orderId: order._id.toString(),
    result,
    ...(result === "refund_pending"
      ? { message: REFUND_PENDING_MESSAGE }
      : {}),
  });
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export async function processSuccessfulCallback(
  tranId: string,
  valId: string | null,
  gateway: PaymentGateway,
  clientOrigin: string,
): Promise<string> {
  const order = await Order.findOne({ tranId }).lean().exec();
  if (!order) {
    return clientUrl(clientOrigin, "fail", { reason: "unknown_order" });
  }
  if (order.isTestFixture === true) {
    return clientUrl(clientOrigin, "success", {
      orderId: order._id.toString(),
      result: "unknown",
    });
  }
  if (order.paymentStatus === "paid") {
    return clientUrl(clientOrigin, "success", {
      orderId: order._id.toString(),
      result: "confirmed",
    });
  }
  if (!valId) {
    logger.warn("SSLCommerz success callback omitted validation ID", {
      orderId: order._id.toString(),
    });
    return clientUrl(clientOrigin, "success", {
      orderId: order._id.toString(),
      result: "unknown",
    });
  }

  let rawValidation: unknown;
  try {
    rawValidation = await gateway.validatePayment(valId);
  } catch (error) {
    if (!(error instanceof SslCommerzUnavailableError)) {
      throw error;
    }
    logger.warn("SSLCommerz transaction validation is unavailable", {
      orderId: order._id.toString(),
    });
    return clientUrl(clientOrigin, "success", {
      orderId: order._id.toString(),
      result: "processing",
    });
  }

  const validated = validationResult(rawValidation, tranId, valId, order.totalAmount);
  if (!validated) {
    logger.warn("SSLCommerz transaction validation did not match order", {
      orderId: order._id.toString(),
    });
    return clientUrl(clientOrigin, "success", {
      orderId: order._id.toString(),
      result: "unknown",
    });
  }

  const session = await mongoose.startSession();
  let finalOrder: OrderState | null = null;
  try {
    await session.withTransaction(async () => {
      const currentOrder = await Order.findOne({ tranId })
        .select("_id status paymentStatus isTestFixture")
        .session(session)
        .lean()
        .exec();
      if (!currentOrder) {
        finalOrder = null;
        return;
      }
      if (
        currentOrder.isTestFixture === true ||
        currentOrder.paymentStatus === "paid" ||
        currentOrder.paymentStatus === "refund_pending"
      ) {
        finalOrder = currentOrder;
        return;
      }

      await Payment.create(
        [
          {
            orderId: order._id,
            batchId: order.batchId,
            tranId: order.tranId,
            valId: validated.val_id,
            amount: order.totalAmount,
            currency: CURRENCY,
            status: "VALID",
            isTestFixture: false,
            cardType: validated.cardType,
            buyerEmail: order.buyerEmail,
            operatorEmail: order.operatorEmail,
            cropName: order.cropName,
          },
        ],
        { session },
      );

      const updatedBatch = await Batch.findOneAndUpdate(
        {
          _id: order.batchId,
          status: "open",
          availableKg: { $gte: order.quantityKg },
        },
        { $inc: { availableKg: -order.quantityKg } },
        { returnDocument: "after", session },
      )
        .select("_id")
        .lean()
        .exec();

      const finalized = await Order.findOneAndUpdate(
        {
          _id: order._id,
          paymentStatus: { $nin: ["paid", "refund_pending"] },
          isTestFixture: { $ne: true },
        },
        {
          $set: updatedBatch
            ? { status: "confirmed", paymentStatus: "paid" }
            : { status: "cancelled", paymentStatus: "refund_pending" },
        },
        { returnDocument: "after", session },
      )
        .select("_id status paymentStatus")
        .lean()
        .exec();

      if (!finalized) {
        throw new Error("Order changed during payment finalization");
      }
      finalOrder = finalized;
    });
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error;
    }
    finalOrder = await Order.findById(order._id)
      .select("_id status paymentStatus isTestFixture")
      .lean()
      .exec();
  } finally {
    await session.endSession();
  }

  return finalOrder
    ? orderSuccessUrl(clientOrigin, finalOrder)
    : clientUrl(clientOrigin, "fail", { reason: "unknown_order" });
}

export async function processUnsuccessfulCallback(
  tranId: string,
  status: Extract<PaymentResult, "FAILED" | "CANCELLED">,
  cardType: string,
  clientOrigin: string,
): Promise<string> {
  const order = await Order.findOne({ tranId }).lean().exec();
  if (!order) {
    return clientUrl(clientOrigin, "fail", { reason: "unknown_order" });
  }
  if (order.isTestFixture === true) {
    return clientUrl(clientOrigin, "success", {
      orderId: order._id.toString(),
      result: "unknown",
    });
  }

  if (
    order.paymentStatus === "paid" ||
    order.status === "dispatched" ||
    order.status === "delivered"
  ) {
    return clientUrl(clientOrigin, "success", {
      orderId: order._id.toString(),
      result: "confirmed",
    });
  }

  const existingValidPayment = await Payment.exists({
    tranId,
    status: "VALID",
  }).exec();
  if (existingValidPayment) {
    const currentOrder = await Order.findById(order._id)
      .select("_id status paymentStatus")
      .lean()
      .exec();
    return currentOrder
      ? orderSuccessUrl(clientOrigin, currentOrder)
      : clientUrl(clientOrigin, "fail", { reason: "unknown_order" });
  }

  const existingPayment = await Payment.exists({ tranId }).exec();
  if (!existingPayment) {
    try {
      await Payment.create({
        orderId: order._id,
        batchId: order.batchId,
        tranId: order.tranId,
        valId: "",
        amount: order.totalAmount,
        currency: CURRENCY,
        status,
        cardType: cardType.slice(0, 100) || "N/A",
        buyerEmail: order.buyerEmail,
        operatorEmail: order.operatorEmail,
        cropName: order.cropName,
      });
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }
    }
  }

  await Order.updateOne(
    { _id: order._id, status: "pending", paymentStatus: "unpaid" },
    { $set: { status: "failed" } },
  ).exec();

  const page = status === "CANCELLED" ? "cancel" : "fail";
  return clientUrl(clientOrigin, page, { orderId: order._id.toString() });
}

export async function listBuyerPayments(
  buyerEmail: string,
  query: PaymentListQuery,
) {
  const filter = {
    buyerEmail: buyerEmail.trim().toLowerCase(),
    ...(query.status ? { status: query.status } : {}),
  };
  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .select(
      "_id orderId batchId tranId amount currency status isTestFixture cardType cropName createdAt",
      )
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean()
      .exec(),
    Payment.countDocuments(filter).exec(),
  ]);

  return {
    payments: payments.map((payment) => ({
      _id: payment._id.toString(),
      orderId: payment.orderId.toString(),
      batchId: payment.batchId.toString(),
      tranId: payment.tranId,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      isTestFixture: payment.isTestFixture === true,
      cardType: payment.cardType,
      cropName: payment.cropName,
      createdAt: payment.createdAt.toISOString(),
    })),
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.ceil(total / query.limit),
  };
}
