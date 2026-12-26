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

export function createApiRouter(
  config: Readonly<Pick<Env, "BETTER_AUTH_URL">>,
  dependencies: AuthMiddlewareDependencies = {},
) {
  const router = Router();
  const auth = createAuthMiddlewares(config, dependencies);

  router.get("/health", (_req, res) => {
    if (mongoose.connection.readyState !== 1) {
      sendError(res, 503, "Service unavailable");
      return;
    }

    sendSuccess(res, { status: "ok" });
  });

  router.use("/crops", createCropRouter(auth));
  router.use("/admin/crops", createAdminCropRouter(auth));
  router.use("/batches", createBatchRouter(auth));
  router.use("/operator/batches", createOperatorBatchRouter(auth));
  router.use("/admin/batches", createAdminBatchRouter(auth));
  return router;
}
