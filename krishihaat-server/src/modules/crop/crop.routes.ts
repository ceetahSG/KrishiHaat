import { Router } from "express";
import type { AuthMiddlewares } from "../../middlewares/auth.js";
import * as controller from "./crop.controller.js";

export function createCropRouter(auth: AuthMiddlewares): Router {
  const router = Router();
  router.get("/", controller.listActive);
  router.post("/", auth.verifyToken, auth.verifyAdmin, controller.create);
  router.patch("/:id", auth.verifyToken, auth.verifyAdmin, controller.update);
  router.delete("/:id", auth.verifyToken, auth.verifyAdmin, controller.remove);
  return router;
}

export function createAdminCropRouter(auth: AuthMiddlewares): Router {
  const router = Router();
  router.get("/", auth.verifyToken, auth.verifyAdmin, controller.listAdmin);
  return router;
}
