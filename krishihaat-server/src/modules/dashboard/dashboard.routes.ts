import { Router } from "express";
import { sendSuccess } from "../../lib/api-response.js";
import { AppError, asyncHandler } from "../../lib/errors.js";
import type { AuthMiddlewares } from "../../middlewares/auth.js";
import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";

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
          { $match: { operatorEmail, paymentStatus: "paid" } },
          {
            $group: {
              _id: null,
              totalKgSold: { $sum: "$quantityKg" },
            },
          },
        ]).exec(),
        Payment.aggregate<{ totalRevenue: number }>([
          { $match: { operatorEmail, status: "VALID" } },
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
