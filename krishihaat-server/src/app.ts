import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import type { Env } from "./config/env.js";
import { createErrorHandler, notFoundHandler } from "./middlewares/error-handler.js";
import { requestLogger } from "./middlewares/request-logger.js";
import type { Auth } from "./modules/auth/auth.js";
import { createApiRouter } from "./routes/index.js";

export function createApp(
  config: Readonly<
    Pick<
      Env,
      | "CLIENT_URL"
      | "NODE_ENV"
      | "BETTER_AUTH_URL"
      | "SERVER_URL"
      | "SSLCOMMERZ_STORE_ID"
      | "SSLCOMMERZ_STORE_PASSWD"
      | "SSLCOMMERZ_IS_SANDBOX"
      | "GEMINI_API_KEY"
      | "GEMINI_MODEL"
    >
  >,
  auth: Auth,
): Express {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(requestLogger);
  app.use(helmet());
  app.use(
    cors({
      origin: [config.CLIENT_URL],
      credentials: true,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      maxAge: 600,
    }),
  );

  app.all("/api/auth/*splat", toNodeHandler(auth));

  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: false, limit: "100kb" }));

  app.use("/api", createApiRouter(config));

  app.use(notFoundHandler);
  app.use(createErrorHandler({ isProduction: config.NODE_ENV === "production" }));

  return app;
}
