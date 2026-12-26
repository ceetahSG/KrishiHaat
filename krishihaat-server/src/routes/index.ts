import { Router } from "express";
import mongoose from "mongoose";
import { sendError, sendSuccess } from "../lib/api-response.js";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  if (mongoose.connection.readyState !== 1) {
    sendError(res, 503, "Service unavailable");
    return;
  }

  sendSuccess(res, { status: "ok" });
});

// Feature module routers (auth, user, crop, batch, order, payment, ai, dashboard)
// are mounted here as they are implemented.
