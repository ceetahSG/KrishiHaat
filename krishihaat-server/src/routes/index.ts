import { Router } from "express";
import mongoose from "mongoose";
import type { Env } from "../config/env.js";
import { sendError, sendSuccess } from "../lib/api-response.js";
import { createAuthMiddlewares } from "../middlewares/auth.js";
import type { AuthMiddlewareDependencies } from "../middlewares/verify-token.js";
import {
  createAdminBatchRouter,
  createBatchRouter,
  createOperatorBatchRouter,
} from "../modules/batch/batch.routes.js";
import { createAdminCropRouter, createCropRouter } from "../modules/crop/crop.routes.js";
import {
  createAdminDashboardRouter,
  createOperatorDashboardRouter,
} from "../modules/dashboard/dashboard.routes.js";
import { createOrderRouter } from "../modules/order/order.routes.js";
import { createPaymentRouter } from "../modules/payment/payment.routes.js";
import { createAdminUserRouter, createUserRouter } from "../modules/user/user.routes.js";
import { createAiRouter } from "../modules/ai/ai.routes.js";
import {
  createSslCommerzClient,
  type PaymentGateway,
} from "../modules/payment/sslcommerz.client.js";
import type { GeminiGenerator } from "../modules/ai/gemini.client.js";

type ApiConfig = Readonly<
  Pick<
    Env,
    | "BETTER_AUTH_URL"
    | "CLIENT_URL"
    | "SERVER_URL"
    | "SSLCOMMERZ_STORE_ID"
    | "SSLCOMMERZ_STORE_PASSWD"
    | "SSLCOMMERZ_IS_SANDBOX"
    | "GEMINI_API_KEY"
    | "GEMINI_MODEL"
  >
>;

export interface ApiRouterDependencies {
  auth?: AuthMiddlewareDependencies;
  paymentGateway?: PaymentGateway;
  geminiGenerator?: GeminiGenerator;
}

export function createApiRouter(
  config: ApiConfig,
  dependencies: ApiRouterDependencies = {},
) {
  const router = Router();
  const auth = createAuthMiddlewares(config, dependencies.auth);
  const paymentGateway =
    dependencies.paymentGateway ?? createSslCommerzClient(config);

  router.get("/health", (_req, res) => {
    if (mongoose.connection.readyState !== 1) {
      sendError(res, 503, "Service unavailable");
      return;
    }

    sendSuccess(res, { status: "ok" });
  });

  router.use("/users", createUserRouter(auth));
  router.use("/crops", createCropRouter(auth));
  router.use("/admin/crops", createAdminCropRouter(auth));
  router.use("/batches", createBatchRouter(auth));
  router.use("/operator/batches", createOperatorBatchRouter(auth));
  router.use("/operator", createOperatorDashboardRouter(auth));
  router.use("/admin/batches", createAdminBatchRouter(auth));
  router.use("/admin/users", createAdminUserRouter(auth));
  router.use("/admin", createAdminDashboardRouter(auth));
  router.use("/orders", createOrderRouter(auth, paymentGateway));
  router.use(
    "/payments",
    createPaymentRouter(auth, config, paymentGateway),
  );
  router.use(
    "/ai",
    createAiRouter(
      auth,
      { apiKey: config.GEMINI_API_KEY, model: config.GEMINI_MODEL },
      dependencies.geminiGenerator,
    ),
  );
  return router;
}
