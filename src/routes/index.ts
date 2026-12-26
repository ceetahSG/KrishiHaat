import { Router } from "express";
import { sendSuccess } from "../lib/api-response.js";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  sendSuccess(res, { status: "ok" });
});

// Feature module routers (auth, user, crop, batch, order, payment, ai, dashboard)
// are mounted here as they are implemented.
