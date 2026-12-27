import mongoose, { Types, type UpdateQuery } from "mongoose";
import type { Filter } from "mongodb";
import { AppError } from "../../lib/errors.js";
import type { CropCategory } from "../../lib/constants.js";
import { Batch, type Batch as BatchData } from "./batch.model.js";
import { Crop } from "../crop/crop.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import type {
  BatchCreateInput,
  BatchStatusInput,
  BatchUpdateInput,
  ManagementBatchListInput,
  PublicBatchListInput,
} from "./batch.schemas.js";

const ACTIVE_ORDER_STATUSES = ["pending", "confirmed", "dispatched", "delivered"] as const;
type BatchFilter = Filter<BatchData>;

export interface BatchView {
  _id: string;
  cropId: string;
  cropName: string;
  category: CropCategory;
  title: string;
  description: string;
  image: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  status: BatchData["status"];
  operatorName: string;
  farmName: string;
  operatorEmail?: string;
  createdAt: string;
  updatedAt: string;
  soldKg: number;
  soldOut: boolean;
  orderable: boolean;
  orderClosedReason: "not_open" | "harvest_passed" | "sold_out" | null;
}

interface OperatorIdentity {
  email: string;
  name?: string;
  farmName?: string | null;
}

function toBatchView(
  batch: BatchData & { _id: Types.ObjectId },
  includeOperatorEmail = false,
): BatchView {
  const now = Date.now();
  let orderClosedReason: BatchView["orderClosedReason"] = null;
  if (batch.status !== "open") {
    orderClosedReason = "not_open";
  } else if (batch.harvestDate.getTime() <= now) {
    orderClosedReason = "harvest_passed";
  } else if (batch.availableKg === 0) {
    orderClosedReason = "sold_out";
  }

  return {
    _id: batch._id.toString(),
    cropId: batch.cropId.toString(),
    cropName: batch.cropName,
    category: batch.category,
    title: batch.title,
    description: batch.description,
    image: batch.image,
    district: batch.district,
    harvestDate: batch.harvestDate.toISOString(),
    totalKg: batch.totalKg,
    availableKg: batch.availableKg,
    pricePerKg: batch.pricePerKg,
    minOrderKg: batch.minOrderKg,
    deliveryCharge: batch.deliveryCharge,
    status: batch.status,
    operatorName: batch.operatorName,
    farmName: batch.farmName,
    ...(includeOperatorEmail ? { operatorEmail: batch.operatorEmail } : {}),
    createdAt: batch.createdAt.toISOString(),
    updatedAt: batch.updatedAt.toISOString(),
    soldKg: batch.totalKg - batch.availableKg,
    soldOut: batch.availableKg === 0,
    orderable: orderClosedReason === null,
    orderClosedReason,
  };
}

function escapedRegex(value: string): RegExp {
  return new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
}

function totalPages(total: number, limit: number): number {
  return Math.ceil(total / limit);
}

async function listBatches(
  filter: BatchFilter,
  page: number,
  limit: number,
  sort: Record<string, 1 | -1>,
  includeOperatorEmail: boolean,
) {
  const [batches, total] = await Promise.all([
    Batch.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
      .exec(),
    Batch.countDocuments(filter).exec(),
  ]);

  return {
    batches: batches.map((batch) => toBatchView(batch, includeOperatorEmail)),
    total,
    page,
    limit,
    totalPages: totalPages(total, limit),
  };
}

const PUBLIC_BATCH_SORT: Record<
  PublicBatchListInput["sort"],
  Record<string, 1 | -1>
> = {
  "harvestDate-asc": { harvestDate: 1, _id: 1 },
  "price-asc": { pricePerKg: 1, _id: 1 },
  "price-desc": { pricePerKg: -1, _id: -1 },
  newest: { createdAt: -1, _id: -1 },
};

export async function listPublicBatches(query: PublicBatchListInput) {
  const filter: BatchFilter = { status: "open" };
  if (query.search) {
    const pattern = escapedRegex(query.search);
    filter.$or = [{ title: pattern }, { cropName: pattern }];
  }
  if (query.category) {
    filter.category = query.category;
  }
  if (query.district) {
    filter.district = query.district;
  }
  if (query.inStock) {
    filter.availableKg = { $gt: 0 };
  }

  return listBatches(
    filter,
    query.page,
    query.limit,
    PUBLIC_BATCH_SORT[query.sort],
    false,
  );
}

export async function getPublicBatch(id: string): Promise<BatchView> {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "Batch not found");
  }
  const batch = await Batch.findById(new Types.ObjectId(id)).lean().exec();
  if (!batch) {
    throw new AppError(404, "Batch not found");
  }
  return toBatchView(batch);
}

export async function listOperatorBatches(
  operatorEmail: string,
  query: ManagementBatchListInput,
) {
  const filter: BatchFilter = { operatorEmail };
  if (query.status) {
    filter.status = query.status;
  }
  return listBatches(
    filter,
    query.page,
    query.limit,
    { createdAt: -1, _id: -1 },
    true,
  );
}

export async function listAdminBatches(query: ManagementBatchListInput) {
  const filter: BatchFilter = {};
  if (query.status) {
    filter.status = query.status;
  }
  return listBatches(
    filter,
    query.page,
    query.limit,
    { createdAt: -1, _id: -1 },
    true,
  );
}

export async function getOperatorBatchOrders(
  id: string,
  operatorEmail: string,
) {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "Batch not found");
  }
  const objectId = new Types.ObjectId(id);
  const batch = await Batch.findOne(ownedBatchFilter(objectId, operatorEmail))
    .select("_id title cropName image harvestDate totalKg availableKg pricePerKg status")
    .lean()
    .exec();
  if (!batch) {
    throw new AppError(404, "Batch not found");
  }

  const orderFilter = { batchId: objectId, operatorEmail };
  const [orders, totalOrders, paidQuantity, validRevenue] = await Promise.all([
    Order.find(orderFilter)
      .select(
        "_id batchId buyerName buyerPhone deliveryDistrict deliveryAddress quantityKg pricePerKg deliveryCharge totalAmount status paymentStatus isTestFixture tranId createdAt",
      )
      .sort({ createdAt: -1, _id: -1 })
      .lean()
      .exec(),
    Order.countDocuments(orderFilter).exec(),
    Order.aggregate<{ _id: null; totalKgSold: number }>([
      {
        $match: {
          ...orderFilter,
          paymentStatus: "paid",
          isTestFixture: { $ne: true },
        },
      },
      { $group: { _id: null, totalKgSold: { $sum: "$quantityKg" } } },
    ]).exec(),
    Payment.aggregate<{ _id: null; revenue: number }>([
      {
        $match: {
          batchId: objectId,
          operatorEmail,
          status: "VALID",
          isTestFixture: { $ne: true },
        },
      },
      { $group: { _id: null, revenue: { $sum: "$amount" } } },
    ]).exec(),
  ]);

  return {
    batch: {
      _id: batch._id.toString(),
      title: batch.title,
      cropName: batch.cropName,
      image: batch.image,
      harvestDate: batch.harvestDate.toISOString(),
      totalKg: batch.totalKg,
      availableKg: batch.availableKg,
      pricePerKg: batch.pricePerKg,
      status: batch.status,
    },
    summary: {
      totalOrders,
      totalKgSold: paidQuantity[0]?.totalKgSold ?? 0,
      kgLeft: batch.availableKg,
      revenue: Number((validRevenue[0]?.revenue ?? 0).toFixed(2)),
    },
    orders: orders.map((order) => ({
      _id: order._id.toString(),
      batchId: order.batchId.toString(),
      buyerName: order.buyerName,
      buyerPhone: order.buyerPhone,
      deliveryDistrict: order.deliveryDistrict,
      deliveryAddress: order.deliveryAddress,
      quantityKg: order.quantityKg,
      pricePerKg: order.pricePerKg,
      deliveryCharge: order.deliveryCharge,
      totalAmount: order.totalAmount,
      status: order.status,
      paymentStatus: order.paymentStatus,
      isTestFixture: order.isTestFixture === true,
      tranId: order.tranId,
      createdAt: order.createdAt.toISOString(),
    })),
  };
}

async function activeCrop(cropId: string) {
  const crop = await Crop.findById(new Types.ObjectId(cropId))
    .select("name category isActive")
    .lean()
    .exec();
  if (!crop) {
    throw new AppError(404, "Crop not found");
  }
  if (!crop.isActive) {
    throw new AppError(409, "Crop is inactive and cannot be used for a batch");
  }
  return crop;
}

function operatorFields(operator: OperatorIdentity): {
  operatorEmail: string;
  operatorName: string;
  farmName: string;
} {
  const email = operator.email.trim().toLowerCase();
  const operatorName = operator.name?.trim();
  const farmName = operator.farmName?.trim();
  if (!operatorName || !farmName) {
    throw new AppError(409, "Operator profile must include a name and farm name");
  }
  return { operatorEmail: email, operatorName, farmName };
}

export async function createBatch(
  input: BatchCreateInput,
  operator: OperatorIdentity,
): Promise<BatchView> {
  const crop = await activeCrop(input.cropId);
  const batch = await Batch.create({
    ...input,
    cropId: new Types.ObjectId(input.cropId),
    cropName: crop.name,
    category: crop.category,
    availableKg: input.totalKg,
    status: "open",
    ...operatorFields(operator),
  });
  return toBatchView(batch, true);
}

function ownedBatchFilter(id: Types.ObjectId, operatorEmail: string) {
  return { _id: id, operatorEmail };
}

async function requireOwnedBatch(
  id: Types.ObjectId,
  operatorEmail: string,
): Promise<BatchData & { _id: Types.ObjectId }> {
  const batch = await Batch.findOne(ownedBatchFilter(id, operatorEmail)).lean().exec();
  if (!batch) {
    throw new AppError(404, "Batch not found");
  }
  return batch;
}

export async function updateBatch(
  id: string,
  operatorEmail: string,
  input: BatchUpdateInput,
): Promise<BatchView> {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "Batch not found");
  }
  const objectId = new Types.ObjectId(id);
  const current = await requireOwnedBatch(objectId, operatorEmail);
  if (current.status !== "open") {
    throw new AppError(409, "Only open batches can be edited");
  }

  const nextTotalKg = input.totalKg ?? current.totalKg;
  const nextMinOrderKg = input.minOrderKg ?? current.minOrderKg;
  if (nextMinOrderKg > nextTotalKg) {
    throw new AppError(409, "Minimum order kg cannot exceed total kg");
  }

  const delta = nextTotalKg - current.totalKg;
  if (delta < -current.availableKg) {
    throw new AppError(409, "Total kg cannot be less than the quantity already sold");
  }

  const changedFields: Partial<BatchData> = {};
  if (input.title !== undefined) changedFields.title = input.title;
  if (input.description !== undefined) changedFields.description = input.description;
  if (input.image !== undefined) changedFields.image = input.image;
  if (input.district !== undefined) changedFields.district = input.district;
  if (input.harvestDate !== undefined) changedFields.harvestDate = input.harvestDate;
  if (input.pricePerKg !== undefined) changedFields.pricePerKg = input.pricePerKg;
  if (input.minOrderKg !== undefined) changedFields.minOrderKg = input.minOrderKg;

  if (input.cropId !== undefined) {
    const crop = await activeCrop(input.cropId);
    changedFields.cropId = new Types.ObjectId(input.cropId);
    changedFields.cropName = crop.name;
    changedFields.category = crop.category;
  }

  const filter: BatchFilter = {
    ...ownedBatchFilter(objectId, operatorEmail),
    status: "open",
  };
  if (input.totalKg !== undefined) {
    filter.totalKg = current.totalKg;
    if (input.minOrderKg === undefined) {
      filter.minOrderKg = { $lte: nextTotalKg };
    }
    if (delta < 0) {
      filter.availableKg = { $gte: -delta };
    }
  }
  if (input.minOrderKg !== undefined && input.totalKg === undefined) {
    filter.totalKg = { $gte: input.minOrderKg };
  }

  const update: UpdateQuery<BatchData> = { $set: changedFields };
  if (delta !== 0) {
    update.$inc = { totalKg: delta, availableKg: delta };
  }

  const updated = await Batch.findOneAndUpdate(filter, update, {
    returnDocument: "after",
    runValidators: true,
  })
    .lean()
    .exec();
  if (!updated) {
    const stillOwned = await Batch.exists(ownedBatchFilter(objectId, operatorEmail)).exec();
    if (!stillOwned) {
      throw new AppError(404, "Batch not found");
    }
    throw new AppError(409, "Batch changed while editing; refresh and try again");
  }
  return toBatchView(updated, true);
}

export async function deleteBatch(id: string, operatorEmail: string): Promise<void> {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "Batch not found");
  }
  const objectId = new Types.ObjectId(id);
  await requireOwnedBatch(objectId, operatorEmail);

  const hasActiveOrders = await Order.exists({
    batchId: objectId,
    status: { $in: ACTIVE_ORDER_STATUSES },
  }).exec();
  if (hasActiveOrders) {
    throw new AppError(409, "Batch has active orders and cannot be deleted");
  }

  const deleted = await Batch.deleteOne(ownedBatchFilter(objectId, operatorEmail)).exec();
  if (deleted.deletedCount === 0) {
    throw new AppError(404, "Batch not found");
  }
}

function allowedNextStatuses(status: BatchData["status"]): string[] {
  switch (status) {
    case "open":
      return ["dispatched", "cancelled"];
    case "dispatched":
      return ["delivered"];
    case "delivered":
    case "cancelled":
      return [];
  }
}

export async function updateBatchStatus(
  id: string,
  operatorEmail: string,
  input: BatchStatusInput,
): Promise<{ batch: BatchView; ordersUpdated: number }> {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "Batch not found");
  }
  const objectId = new Types.ObjectId(id);
  const session = await mongoose.startSession();
  let outcome: { batch: BatchView; ordersUpdated: number } | undefined;
  try {
    await session.withTransaction(async () => {
      const current = await Batch.findOne(
        ownedBatchFilter(objectId, operatorEmail),
      )
        .session(session)
        .lean()
        .exec();
      if (!current) {
        throw new AppError(404, "Batch not found");
      }

      const validTransition =
        (current.status === "open" &&
          (input.status === "dispatched" || input.status === "cancelled")) ||
        (current.status === "dispatched" && input.status === "delivered");
      if (!validTransition) {
        const allowed = allowedNextStatuses(current.status);
        const message = allowed.length
          ? `Invalid batch status transition. Allowed next status: ${allowed.join(", ")}`
          : "Batch status is final and cannot be changed";
        throw new AppError(409, message);
      }

      const batch = await Batch.findOneAndUpdate(
        { ...ownedBatchFilter(objectId, operatorEmail), status: current.status },
        { $set: { status: input.status } },
        { returnDocument: "after", runValidators: true, session },
      )
        .lean()
        .exec();
      if (!batch) {
        throw new AppError(409, "Batch status changed; refresh and try again");
      }

      let ordersUpdated = 0;
      if (input.status === "dispatched") {
        const result = await Order.updateMany(
          { batchId: objectId, operatorEmail, status: "confirmed" },
          { $set: { status: "dispatched" } },
          { session },
        ).exec();
        ordersUpdated += result.modifiedCount;
      } else if (input.status === "delivered") {
        const result = await Order.updateMany(
          { batchId: objectId, operatorEmail, status: "dispatched" },
          { $set: { status: "delivered" } },
          { session },
        ).exec();
        ordersUpdated += result.modifiedCount;
      } else {
        const confirmed = await Order.updateMany(
          { batchId: objectId, operatorEmail, status: "confirmed" },
          { $set: { status: "cancelled", paymentStatus: "refund_pending" } },
          { session },
        ).exec();
        const pending = await Order.updateMany(
          {
            batchId: objectId,
            operatorEmail,
            status: "pending",
            paymentStatus: "unpaid",
          },
          { $set: { status: "cancelled" } },
          { session },
        ).exec();
        ordersUpdated += confirmed.modifiedCount + pending.modifiedCount;
      }

      outcome = { batch: toBatchView(batch, true), ordersUpdated };
    });

    if (!outcome) {
      throw new AppError(500, "Batch status transition did not complete");
    }
    return outcome;
  } finally {
    await session.endSession();
  }
}
