import type { Request, RequestHandler } from "express";
import { sendSuccess } from "../../lib/api-response.js";
import { AppError, asyncHandler } from "../../lib/errors.js";
import { createOrderSchema, orderListQuerySchema } from "./order.schemas.js";
import {
  createPreOrder,
  getBuyerOrder,
  getBuyerOrderStats,
  listBuyerOrders,
} from "./order.service.js";
import type { PaymentGateway } from "../payment/sslcommerz.client.js";

function buyerIdentity(req: Request) {
  if (!req.dbUser) {
    throw new AppError(401, "Unauthorized");
  }
  return req.dbUser;
}

function orderId(req: Request): string {
  return typeof req.params.id === "string" ? req.params.id : "";
}

export function createOrderController(gateway: PaymentGateway) {
  const create: RequestHandler = asyncHandler(async (req, res) => {
    const input = createOrderSchema.parse(req.body);
    sendSuccess(
      res,
      await createPreOrder(input, buyerIdentity(req), gateway),
      201,
    );
  });

  const listMine: RequestHandler = asyncHandler(async (req, res) => {
    const query = orderListQuerySchema.parse(req.query);
    sendSuccess(res, await listBuyerOrders(buyerIdentity(req).email, query));
  });

  const stats: RequestHandler = asyncHandler(async (req, res) => {
    sendSuccess(res, { ...await getBuyerOrderStats(buyerIdentity(req).email) });
  });

  const getMine: RequestHandler = asyncHandler(async (req, res) => {
    sendSuccess(res, {
      order: await getBuyerOrder(orderId(req), buyerIdentity(req).email),
    });
  });

  return { create, listMine, stats, getMine };
}
