import { Router } from "express";
import type { AuthMiddlewares } from "../../middlewares/auth.js";
import * as controller from "./batch.controller.js";

export function createBatchRouter(auth: AuthMiddlewares): Router {
  const router = Router();
  router.get("/", controller.listPublic);
  router.get(
    "/:id/orders",
    auth.verifyToken,
    auth.verifyOperator,
    controller.listBatchOrders,
  );
  router.get("/:id", controller.getPublic);
  router.post("/", auth.verifyToken, auth.verifyVerifiedOperator, controller.create);
  router.patch(
    "/:id/status",
    auth.verifyToken,
    auth.verifyVerifiedOperator,
    controller.updateStatus,
  );
  router.patch("/:id", auth.verifyToken, auth.verifyVerifiedOperator, controller.update);
  router.delete("/:id", auth.verifyToken, auth.verifyVerifiedOperator, controller.remove);
  return router;
}

export function createOperatorBatchRouter(auth: AuthMiddlewares): Router {
  const router = Router();
  router.get("/", auth.verifyToken, auth.verifyOperator, controller.listOperator);
  return router;
}

export function createAdminBatchRouter(auth: AuthMiddlewares): Router {
  const router = Router();
  router.get("/", auth.verifyToken, auth.verifyAdmin, controller.listAdmin);
  return router;
}
