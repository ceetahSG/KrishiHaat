import type { Request, RequestHandler } from "express";
import { sendError, sendSuccess } from "../../lib/api-response.js";
import { AppError, asyncHandler } from "../../lib/errors.js";
import type { Env } from "../../config/env.js";
import { paymentListQuerySchema } from "./payment.schemas.js";
import type { PaymentGateway } from "./sslcommerz.client.js";
import {
  listBuyerPayments,
  processSuccessfulCallback,
  processUnsuccessfulCallback,
} from "./payment.service.js";

type PaymentControllerConfig = Pick<Env, "CLIENT_URL">;

function buyerEmail(req: Request): string {
  if (!req.dbUser) {
    throw new AppError(401, "Unauthorized");
  }
  return req.dbUser.email;
}

function formValue(req: Request, key: string, maxLength: number): string | null {
  const body: unknown = req.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return null;
  }
  const value = (body as Record<string, unknown>)[key];
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.trim();
  return normalized.length > 0 && normalized.length <= maxLength
    ? normalized
    : null;
}

export function createPaymentController(
  config: PaymentControllerConfig,
  gateway: PaymentGateway,
) {
  const listMine: RequestHandler = asyncHandler(async (req, res) => {
    const query = paymentListQuerySchema.parse(req.query);
    sendSuccess(res, await listBuyerPayments(buyerEmail(req), query));
  });

  const success: RequestHandler = asyncHandler(async (req, res) => {
    const tranId = formValue(req, "tran_id", 30);
    if (!tranId) {
      sendError(res, 400, "Missing transaction ID");
      return;
    }
    const target = await processSuccessfulCallback(
      tranId,
      formValue(req, "val_id", 255),
      gateway,
      config.CLIENT_URL,
    );
    res.redirect(303, target);
  });

  const unsuccessful =
    (status: "FAILED" | "CANCELLED"): RequestHandler =>
    asyncHandler(async (req, res) => {
      const tranId = formValue(req, "tran_id", 30);
      if (!tranId) {
        sendError(res, 400, "Missing transaction ID");
        return;
      }
      const target = await processUnsuccessfulCallback(
        tranId,
        status,
        formValue(req, "card_type", 100) ??
          formValue(req, "card_brand", 100) ??
          "N/A",
        config.CLIENT_URL,
      );
      res.redirect(303, target);
    });

  return {
    listMine,
    success,
    fail: unsuccessful("FAILED"),
    cancel: unsuccessful("CANCELLED"),
  };
}
