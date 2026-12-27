import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { AppError } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { Batch } from "../batch/batch.model.js";
import { Order, type Order as OrderData } from "./order.model.js";
import type { CreateOrderInput, OrderListQuery } from "./order.schemas.js";
import {
  SslCommerzUnavailableError,
  type PaymentGateway,
} from "../payment/sslcommerz.client.js";

interface BuyerIdentity {
  email: string;
  name?: string;
}

type OrderRecord = OrderData & {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export interface OrderBuyerView {
  _id: string;
  batchId: string;
  batchTitle: string;
  cropName: string;
  image: string;
  harvestDate: string;
  farmName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryDistrict: string;
  quantityKg: number;
  pricePerKg: number;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderData["status"];
  paymentStatus: OrderData["paymentStatus"];
  isTestFixture: boolean;
  tranId: string;
  createdAt: string;
  updatedAt: string;
}

function toOrderBuyerView(order: OrderRecord): OrderBuyerView {
  return {
    _id: order._id.toString(),
    batchId: order.batchId.toString(),
    batchTitle: order.batchTitle,
    cropName: order.cropName,
    image: order.image,
    harvestDate: order.harvestDate.toISOString(),
    farmName: order.farmName,
    buyerName: order.buyerName,
    buyerEmail: order.buyerEmail,
    buyerPhone: order.buyerPhone,
    deliveryAddress: order.deliveryAddress,
    deliveryDistrict: order.deliveryDistrict,
    quantityKg: order.quantityKg,
    pricePerKg: order.pricePerKg,
    deliveryCharge: order.deliveryCharge,
    totalAmount: order.totalAmount,
    status: order.status,
    paymentStatus: order.paymentStatus,
    isTestFixture: order.isTestFixture === true,
    tranId: order.tranId,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

function createTranId(): string {
  return `KH-${Date.now().toString(36).toUpperCase()}-${randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

async function createOrderRecord(
  fields: Omit<OrderData, "tranId" | "createdAt" | "updatedAt">,
): Promise<OrderRecord> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return (await Order.create({ ...fields, tranId: createTranId() })) as OrderRecord;
    } catch (error) {
      if (!isDuplicateKeyError(error) || attempt === 2) {
        throw error;
      }
    }
  }

  throw new AppError(500, "Unable to create order");
}

function roundedMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function createPreOrder(
  input: CreateOrderInput,
  buyer: BuyerIdentity,
  gateway: PaymentGateway,
) {
  const batch = await Batch.findById(input.batchId).lean().exec();
  if (!batch) {
    throw new AppError(404, "Batch not found");
  }
  if (batch.status !== "open") {
    throw new AppError(409, "Batch is not open for orders");
  }
  if (batch.harvestDate.getTime() <= Date.now()) {
    throw new AppError(409, "Ordering has closed for this harvest");
  }
  if (input.quantityKg < batch.minOrderKg) {
    throw new AppError(400, "Validation failed", [
      {
        field: "quantityKg",
        message: `Minimum order quantity is ${batch.minOrderKg} kg`,
      },
    ]);
  }
  if (batch.availableKg === 0) {
    throw new AppError(409, "This batch is sold out");
  }
  if (input.quantityKg > batch.availableKg) {
    throw new AppError(409, `Only ${batch.availableKg} kg left`);
  }

  const buyerName = buyer.name?.trim();
  if (!buyerName) {
    throw new AppError(409, "Complete your profile before placing an order");
  }
  const buyerEmail = buyer.email.trim().toLowerCase();
  const totalAmount = roundedMoney(
    input.quantityKg * batch.pricePerKg + batch.deliveryCharge,
  );

  const order = await createOrderRecord({
    batchId: batch._id,
    batchTitle: batch.title,
    cropName: batch.cropName,
    image: batch.image,
    harvestDate: batch.harvestDate,
    operatorEmail: batch.operatorEmail.toLowerCase(),
    farmName: batch.farmName,
    buyerName,
    buyerEmail,
    buyerPhone: input.buyerPhone,
    deliveryAddress: input.deliveryAddress,
    deliveryDistrict: input.deliveryDistrict,
    quantityKg: input.quantityKg,
    pricePerKg: batch.pricePerKg,
    deliveryCharge: batch.deliveryCharge,
    totalAmount,
    status: "pending",
    paymentStatus: "unpaid",
    isTestFixture: false,
  });

  let gatewayUrl: string;
  try {
    gatewayUrl = await gateway.initiatePayment({
      id: order._id.toString(),
      tranId: order.tranId,
      totalAmount: order.totalAmount,
      buyerName: order.buyerName,
      buyerEmail: order.buyerEmail,
      buyerPhone: order.buyerPhone,
      deliveryAddress: order.deliveryAddress,
      deliveryDistrict: order.deliveryDistrict,
      batchTitle: order.batchTitle,
      category: batch.category,
    });
  } catch (error) {
    if (!(error instanceof SslCommerzUnavailableError)) {
      throw error;
    }
    logger.warn("SSLCommerz payment initialization failed", {
      orderId: order._id.toString(),
    });
    await Order.updateOne(
      { _id: order._id, status: "pending", paymentStatus: "unpaid" },
      { $set: { status: "failed" } },
    ).exec();
    throw new AppError(
      502,
      "Payment gateway is unavailable. Please try again.",
    );
  }

  return {
    orderId: order._id.toString(),
    tranId: order.tranId,
    totalAmount: order.totalAmount,
    gatewayUrl,
  };
}

export async function listBuyerOrders(
  buyerEmail: string,
  query: OrderListQuery,
) {
  const filter = {
    buyerEmail: buyerEmail.trim().toLowerCase(),
    ...(query.status ? { status: query.status } : {}),
  };
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean<OrderRecord[]>()
      .exec(),
    Order.countDocuments(filter).exec(),
  ]);

  return {
    orders: orders.map(toOrderBuyerView),
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.ceil(total / query.limit),
  };
}

interface BuyerOrderStats {
  totalOrders: number;
  activeOrders: number;
  totalKgPurchased: number;
  totalSpent: number;
}

export async function getBuyerOrderStats(buyerEmail: string) {
  const [stats] = await Order.aggregate<BuyerOrderStats>([
    { $match: { buyerEmail: buyerEmail.trim().toLowerCase() } },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        activeOrders: {
          $sum: {
            $cond: [{ $in: ["$status", ["confirmed", "dispatched"]] }, 1, 0],
          },
        },
        totalKgPurchased: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ["$paymentStatus", "paid"] },
                  { $ne: ["$isTestFixture", true] },
                ],
              },
              "$quantityKg",
              0,
            ],
          },
        },
        totalSpent: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ["$paymentStatus", "paid"] },
                  { $ne: ["$isTestFixture", true] },
                ],
              },
              "$totalAmount",
              0,
            ],
          },
        },
      },
    },
    { $project: { _id: 0 } },
  ]).exec();

  return (
    stats ?? {
      totalOrders: 0,
      activeOrders: 0,
      totalKgPurchased: 0,
      totalSpent: 0,
    }
  );
}

export async function getBuyerOrder(orderId: string, buyerEmail: string) {
  if (!/^[0-9a-fA-F]{24}$/.test(orderId)) {
    throw new AppError(404, "Order not found");
  }
  const order = await Order.findOne({
    _id: orderId,
    buyerEmail: buyerEmail.trim().toLowerCase(),
  })
    .lean<OrderRecord>()
    .exec();
  if (!order) {
    throw new AppError(404, "Order not found");
  }
  return toOrderBuyerView(order);
}
