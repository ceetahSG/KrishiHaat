import type { Server } from "node:http";
import { createApp } from "./app.js";
import { connectDb, disconnectDb } from "./config/db.js";
import { EnvValidationError, loadEnv, type Env } from "./config/env.js";
import {
  connectMongoClient,
  disconnectMongoClient,
  getAuthDb,
  getMongoClient,
} from "./config/mongo-client.js";
import { logger, serializeError } from "./lib/logger.js";
import { createAuth } from "./modules/auth/auth.js";
import { Batch } from "./modules/batch/batch.model.js";
import { Crop } from "./modules/crop/crop.model.js";
import { Order } from "./modules/order/order.model.js";
import { Payment } from "./modules/payment/payment.model.js";
import { User } from "./modules/user/user.model.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

let httpServer: Server | undefined;
let shuttingDown = false;
let exitCode = 0;

async function closeHttpServer(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
    server.closeIdleConnections();
  });
}

async function shutdown(reason: string): Promise<void> {
  logger.info("Shutting down server", { reason, exitCode });

  const forceExit = setTimeout(() => {
    logger.error("Graceful shutdown timed out", { timeoutMs: SHUTDOWN_TIMEOUT_MS });
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  try {
    if (httpServer) {
      if (httpServer.listening) {
        await closeHttpServer(httpServer);
      }
      httpServer = undefined;
    }
    await disconnectDb();
    await disconnectMongoClient();
    clearTimeout(forceExit);
    logger.info("Server stopped", { reason, exitCode });
    process.exit(exitCode);
  } catch (error) {
    clearTimeout(forceExit);
    logger.error("Error during shutdown", { reason, error: serializeError(error) });
    process.exit(1);
  }
}

function initiateShutdown(reason: string, code: number): void {
  if (code !== 0) {
    exitCode = 1;
  }
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  void shutdown(reason);
}

async function start(): Promise<void> {
  let config: Readonly<Env>;

  try {
    config = loadEnv();
  } catch (error) {
    if (error instanceof EnvValidationError) {
      process.stderr.write(`${error.message}\n`);
    } else {
      logger.error("Failed to load environment configuration", {
        error: serializeError(error),
      });
    }
    process.exitCode = 1;
    return;
  }

  try {
    await connectDb(config.MONGODB_URI);
    await connectMongoClient(config.MONGODB_URI);
    const auth = createAuth(config, getAuthDb(), getMongoClient());

    await Promise.all([
      User.init(),
      Crop.init(),
      Batch.init(),
      Order.init(),
      Payment.init(),
    ]);

    const app = createApp(config, auth);

    const server = app.listen(config.PORT, "0.0.0.0", () => {
      logger.info("Server listening", {
        port: config.PORT,
        nodeEnv: config.NODE_ENV,
      });
    });
    httpServer = server;

    server.on("error", (error: Error) => {
      logger.error("HTTP server error", { error: serializeError(error) });
      initiateShutdown("http-server-error", 1);
    });
  } catch (error) {
    logger.error("Failed to start server", { error: serializeError(error) });
    initiateShutdown("startup-failure", 1);
  }
}

process.on("SIGTERM", () => {
  initiateShutdown("SIGTERM", 0);
});

process.on("SIGINT", () => {
  initiateShutdown("SIGINT", 0);
});

process.on("unhandledRejection", (reason: unknown) => {
  logger.error("Unhandled promise rejection", { error: serializeError(reason) });
  initiateShutdown("unhandledRejection", 1);
});

process.on("uncaughtException", (error: Error, origin: NodeJS.UncaughtExceptionOrigin) => {
  logger.error("Uncaught exception", { origin, error: serializeError(error) });
  initiateShutdown("uncaughtException", 1);
});

start().catch((error: unknown) => {
  logger.error("Failed to start server", { error: serializeError(error) });
  initiateShutdown("startup-failure", 1);
});
