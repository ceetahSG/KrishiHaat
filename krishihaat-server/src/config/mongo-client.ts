import { MongoClient, type Db } from "mongodb";
import { logger } from "../lib/logger.js";

const CLIENT_OPTIONS = {
  serverSelectionTimeoutMS: 10_000,
} as const;

let mongoClient: MongoClient | undefined;
let authDb: Db | undefined;

export async function connectMongoClient(
  uri: string,
  databaseName?: string,
): Promise<void> {
  if (mongoClient) {
    return;
  }

  const client = new MongoClient(uri, CLIENT_OPTIONS);
  try {
    await client.connect();
  } catch (error) {
    await client.close().catch(() => undefined);
    throw error;
  }

  mongoClient = client;
  authDb = client.db(databaseName);
  logger.info("MongoDB auth client connected", {
    database: authDb.databaseName,
  });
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
    authDb = undefined;
  }
}
