import mongoose from "mongoose";
import { logger, serializeError } from "../lib/logger.js";

const CONNECTION_OPTIONS = {
  serverSelectionTimeoutMS: 10_000,
} as const;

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
  await mongoose.connect(uri, {
    ...CONNECTION_OPTIONS,
    ...(options.databaseName ? { dbName: options.databaseName } : {}),
  });
  logger.info("MongoDB connected", {
    database: mongoose.connection.name,
    host: mongoose.connection.host,
  });
}

export async function disconnectDb(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
