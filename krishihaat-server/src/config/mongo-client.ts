import { MongoClient, type Db } from "mongodb";
import { logger, serializeError } from "../lib/logger.js";

const CLIENT_OPTIONS = {
  maxIdleTimeMS: 60_000,
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 10_000,
} as const;

let mongoClient: MongoClient | undefined;
let mongoClientPromise: Promise<MongoClient> | undefined;
let authDb: Db | undefined;
let connectionKey: string | undefined;

export async function connectMongoClient(
  uri: string,
  databaseName?: string,
): Promise<void> {
  const key = `${uri}\n${databaseName ?? ""}`;

  if (mongoClient) {
    if (connectionKey !== key) {
      throw new Error("MongoDB auth client is already connected with different settings");
    }
    return;
  }

  if (mongoClientPromise) {
    if (connectionKey !== key) {
      throw new Error("MongoDB auth client is already connecting with different settings");
    }
    await mongoClientPromise;
    return;
  }

  const client = new MongoClient(uri, CLIENT_OPTIONS);
  connectionKey = key;
  const pending = client.connect();
  mongoClientPromise = pending;

  try {
    await pending;
    mongoClient = client;
    authDb = client.db(databaseName);
    logger.info("MongoDB auth client connected", {
      database: authDb.databaseName,
    });
  } catch (error) {
    try {
      await client.close();
    } catch (closeError) {
      logger.error("Failed to close MongoDB auth client after connection error", {
        error: serializeError(closeError),
      });
    }
    if (mongoClientPromise === pending) {
      mongoClientPromise = undefined;
      connectionKey = undefined;
    }
    throw error;
  }
}

export function getMongoClient(): MongoClient {
  if (!mongoClient) {
    throw new Error("MongoDB auth client is not connected");
  }
  return mongoClient;
}

export function getAuthDb(): Db {
  if (!authDb) {
    throw new Error("MongoDB auth database is not available");
  }
  return authDb;
}

export async function disconnectMongoClient(): Promise<void> {
  const client = mongoClient;
  if (!client) {
    return;
  }

  try {
    await client.close();
  } finally {
    mongoClient = undefined;
    mongoClientPromise = undefined;
    authDb = undefined;
    connectionKey = undefined;
  }
}
