import { Router } from "express";
import type { AuthMiddlewares } from "../../middlewares/auth.js";
import type { Env } from "../../config/env.js";
import type { PaymentGateway } from "./sslcommerz.client.js";
import { createPaymentController } from "./payment.controller.js";

type PaymentRouteConfig = Pick<Env, "CLIENT_URL">;

export function createPaymentRouter(
  auth: AuthMiddlewares,
  config: PaymentRouteConfig,
  gateway: PaymentGateway,
): Router {
  const router = Router();
  const controller = createPaymentController(config, gateway);

  router.get("/my", auth.verifyToken, auth.verifyUser, controller.listMine);
  router.post("/success", controller.success);
  router.post("/fail", controller.fail);
  router.post("/cancel", controller.cancel);
  return router;
}
