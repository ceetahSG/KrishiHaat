import { Router } from "express";
import type { AuthMiddlewares } from "../../middlewares/auth.js";
import type { PaymentGateway } from "../payment/sslcommerz.client.js";
import { createOrderController } from "./order.controller.js";

export function createOrderRouter(
  auth: AuthMiddlewares,
  gateway: PaymentGateway,
): Router {
  const router = Router();
  const controller = createOrderController(gateway);

  router.post("/", auth.verifyToken, auth.verifyUser, controller.create);
  router.get("/my/stats", auth.verifyToken, auth.verifyUser, controller.stats);
  router.get("/my", auth.verifyToken, auth.verifyUser, controller.listMine);
  router.get("/:id", auth.verifyToken, auth.verifyUser, controller.getMine);
  return router;
}
