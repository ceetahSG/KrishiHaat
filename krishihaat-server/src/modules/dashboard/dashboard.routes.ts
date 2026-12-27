import { Router } from "express";
import { z } from "zod";
import { sendSuccess } from "../../lib/api-response.js";
import { CROP_CATEGORIES, PAYMENT_RESULT } from "../../lib/constants.js";
import { AppError, asyncHandler } from "../../lib/errors.js";
import type { AuthMiddlewares } from "../../middlewares/auth.js";
import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { User } from "../user/user.model.js";

const adminPaymentsQuerySchema = z.object({
  status: z.enum(PAYMENT_RESULT).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export function createOperatorDashboardRouter(auth: AuthMiddlewares): Router {
  const router = Router();

  router.get(
    "/stats",
    auth.verifyToken,
    auth.verifyOperator,
    asyncHandler(async (req, res) => {
      const operatorEmail = req.dbUser?.email;
      if (!operatorEmail) {
        throw new AppError(401, "Unauthorized");
      }

      const [batchAgg, orderAgg, paymentAgg] = await Promise.all([
        Batch.aggregate<{ totalBatches: number; openBatches: number }>([
          { $match: { operatorEmail } },
          {
            $group: {
              _id: null,
              totalBatches: { $sum: 1 },
              openBatches: {
                $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] },
              },
            },
          },
        ]).exec(),
        Order.aggregate<{ totalKgSold: number }>([
          {
            $match: {
              operatorEmail,
              paymentStatus: "paid",
              isTestFixture: { $ne: true },
            },
          },
          {
            $group: {
              _id: null,
              totalKgSold: { $sum: "$quantityKg" },
            },
          },
        ]).exec(),
        Payment.aggregate<{ totalRevenue: number }>([
          {
            $match: {
              operatorEmail,
              status: "VALID",
              isTestFixture: { $ne: true },
            },
          },
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: "$amount" },
            },
          },
        ]).exec(),
      ]);

      sendSuccess(res, {
        totalBatches: batchAgg[0]?.totalBatches ?? 0,
        openBatches: batchAgg[0]?.openBatches ?? 0,
        totalKgSold: orderAgg[0]?.totalKgSold ?? 0,
        totalRevenue: paymentAgg[0]?.totalRevenue ?? 0,
      });
    }),
  );

  return router;
}

export function createAdminDashboardRouter(auth: AuthMiddlewares): Router {
  const router = Router();

  router.get(
    "/stats",
    auth.verifyToken,
    auth.verifyAdmin,
    asyncHandler(async (_req, res) => {
      const [userAgg, totalBatches, revenueAgg, categoryAgg] = await Promise.all([
        User.aggregate<{
          totalUsers: number;
          totalOperators: number;
          pendingOperators: number;
        }>([
          {
            $group: {
              _id: null,
              totalUsers: { $sum: 1 },
              totalOperators: {
                $sum: { $cond: [{ $eq: ["$role", "operator"] }, 1, 0] },
              },
              pendingOperators: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ["$role", "operator"] },
                        { $ne: ["$isVerified", true] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ]).exec(),
        Batch.countDocuments().exec(),
        Payment.aggregate<{ totalRevenue: number }>([
          { $match: { status: "VALID", isTestFixture: { $ne: true } } },
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: "$amount" },
            },
          },
        ]).exec(),
        Payment.aggregate<{ _id: string; revenue: number }>([
          { $match: { status: "VALID", isTestFixture: { $ne: true } } },
          {
            $lookup: {
              from: "batches",
              localField: "batchId",
              foreignField: "_id",
              as: "batch",
            },
          },
          { $unwind: "$batch" },
          {
            $group: {
              _id: "$batch.category",
              revenue: { $sum: "$amount" },
            },
          },
        ]).exec(),
      ]);

      const categoryMap = new Map(
        categoryAgg.map((entry) => [entry._id, entry.revenue]),
      );
      const revenueByCategory = CROP_CATEGORIES.map((category) => ({
        category,
        revenue: categoryMap.get(category) ?? 0,
      }));

      sendSuccess(res, {
        totalUsers: userAgg[0]?.totalUsers ?? 0,
        totalOperators: userAgg[0]?.totalOperators ?? 0,
        pendingOperators: userAgg[0]?.pendingOperators ?? 0,
        totalBatches,
        totalRevenue: revenueAgg[0]?.totalRevenue ?? 0,
        revenueByCategory,
      });
    }),
  );

  router.get(
    "/payments",
    auth.verifyToken,
    auth.verifyAdmin,
    asyncHandler(async (req, res) => {
      const parsed = adminPaymentsQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throw new AppError(400, "Invalid query parameters");
      }

      const { status, page, limit } = parsed.data;
      const filter = status ? { status } : {};
      const skip = (page - 1) * limit;

      const [payments, total, revenueAgg] = await Promise.all([
        Payment.find(filter)
          .sort({ createdAt: -1, _id: -1 })
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
        Payment.countDocuments(filter).exec(),
        Payment.aggregate<{ totalValidRevenue: number }>([
          { $match: { status: "VALID", isTestFixture: { $ne: true } } },
          {
            $group: {
              _id: null,
              totalValidRevenue: { $sum: "$amount" },
            },
          },
        ]).exec(),
      ]);

      sendSuccess(res, {
        payments: payments.map((payment) => ({
          _id: payment._id.toString(),
          orderId: payment.orderId.toString(),
          batchId: payment.batchId.toString(),
          tranId: payment.tranId,
          valId: payment.valId ?? "",
          amount: payment.amount,
          currency: payment.currency ?? "BDT",
          status: payment.status,
          isTestFixture: payment.isTestFixture === true,
          cardType: payment.cardType,
          cropName: payment.cropName,
          buyerEmail: payment.buyerEmail,
          operatorEmail: payment.operatorEmail,
          createdAt: payment.createdAt.toISOString(),
          updatedAt: payment.updatedAt.toISOString(),
        })),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        totalValidRevenue: revenueAgg[0]?.totalValidRevenue ?? 0,
      });
    }),
  );

  return router;
}
