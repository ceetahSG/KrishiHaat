import mongoose from "mongoose";
import { logger, serializeError } from "../lib/logger.js";

const CONNECTION_OPTIONS = {
  maxIdleTimeMS: 60_000,
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 10_000,
} as const;

let connectionPromise: Promise<typeof mongoose> | undefined;
let connectionKey: string | undefined;

export interface ConnectDbOptions {
  databaseName?: string;
}

function onConnectionError(error: Error): void {
  logger.error("MongoDB connection error", { error: serializeError(error) });
}

function onConnectionDisconnected(): void {
  logger.warn("MongoDB disconnected", {
    database: mongoose.connection.name,
    host: mongoose.connection.host,
  });
}

function registerConnectionListeners(): void {
  const connection = mongoose.connection;
  if (!connection.listeners("error").includes(onConnectionError)) {
    connection.on("error", onConnectionError);
  }
  if (!connection.listeners("disconnected").includes(onConnectionDisconnected)) {
    connection.on("disconnected", onConnectionDisconnected);
  }
}

export async function connectDb(
  uri: string,
  options: ConnectDbOptions = {},
): Promise<void> {
  registerConnectionListeners();

  const key = `${uri}\n${options.databaseName ?? ""}`;
  if (mongoose.connection.readyState === 1) {
    if (connectionKey && connectionKey !== key) {
      throw new Error("Mongoose is already connected with different settings");
    }
    connectionKey ??= key;
    return;
  }

  if (connectionPromise) {
    if (connectionKey !== key) {
      throw new Error("Mongoose is already connecting with different settings");
    }
    await connectionPromise;
    return;
  }

  connectionKey = key;
  const pending = mongoose.connect(uri, {
    ...CONNECTION_OPTIONS,
    ...(options.databaseName ? { dbName: options.databaseName } : {}),
  });
  connectionPromise = pending;

  try {
    await pending;
    logger.info("MongoDB connected", {
      database: mongoose.connection.name,
      host: mongoose.connection.host,
    });
  } catch (error) {
    if (connectionPromise === pending) {
      connectionPromise = undefined;
      connectionKey = undefined;
    }
    throw error;
  }
}

export async function disconnectDb(): Promise<void> {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  } finally {
    connectionPromise = undefined;
    connectionKey = undefined;
  }
}
