import express, { type ErrorRequestHandler } from "express";
import { getServerRuntime } from "./bootstrap.js";
import { logger, serializeError } from "./lib/logger.js";

const app = express();
app.disable("x-powered-by");

app.use((req, res, next) => {
  void getServerRuntime()
    .then(({ app: apiApp }) => apiApp(req, res, next))
    .catch((error: unknown) => next(error));
});

const initializationErrorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  next,
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  logger.error("Serverless application initialization failed", {
    error: serializeError(error),
  });
  res.status(503).json({
    success: false,
    message: "Service temporarily unavailable",
  });
};

app.use(initializationErrorHandler);

export default app;
