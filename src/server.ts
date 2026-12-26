import type { Server } from "node:http";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { connectDb, disconnectDb } from "./config/db.js";
import { env } from "./config/env.js";
import { logger, serializeError } from "./lib/logger.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

const app = createApp();
let server: Server | undefined;
let shuttingDown = false;

async function closeHttpServer(httpServer: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    httpServer.close((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
    httpServer.closeIdleConnections();
  });
}

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  logger.info("Shutting down server", { signal });

  const forceExit = setTimeout(() => {
    logger.error("Graceful shutdown timed out", { timeoutMs: SHUTDOWN_TIMEOUT_MS });
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  try {
    if (server?.listening) {
      await closeHttpServer(server);
    }
    await disconnectDb();
    clearTimeout(forceExit);
    logger.info("Server stopped");
    process.exit(0);
  } catch (error) {
    clearTimeout(forceExit);
    logger.error("Error during shutdown", { error: serializeError(error) });
    process.exit(1);
  }
}

async function start(): Promise<void> {
  await connectDb();
  logger.info("MongoDB connected", {
    database: mongoose.connection.name,
    host: mongoose.connection.host,
  });

  server = app.listen(env.PORT, "0.0.0.0", () => {
    logger.info("Server listening", {
      port: env.PORT,
      nodeEnv: env.NODE_ENV,
    });
  });

  server.on("error", (error: Error) => {
    logger.error("HTTP server error", { error: serializeError(error) });
    process.exit(1);
  });
}

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

start().catch((error: unknown) => {
  logger.error("Failed to start server", { error: serializeError(error) });
  process.exit(1);
});
