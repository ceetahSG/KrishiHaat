import type { Express } from "express";
import { connectDb } from "./config/db.js";
import { connectMongoClient, getAuthDb, getMongoClient } from "./config/mongo-client.js";
import { loadEnv, type Env } from "./config/env.js";
import { createApp } from "./express-app.js";
import { createAuth } from "./modules/auth/auth.js";
import { Batch } from "./modules/batch/batch.model.js";
import { Crop } from "./modules/crop/crop.model.js";
import { Order } from "./modules/order/order.model.js";
import { Payment } from "./modules/payment/payment.model.js";
import { User } from "./modules/user/user.model.js";

export interface ServerRuntime {
  app: Express;
  config: Readonly<Env>;
}

let runtimePromise: Promise<ServerRuntime> | undefined;

async function initializeRuntime(): Promise<ServerRuntime> {
  const config = loadEnv();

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

  return {
    app: createApp(config, auth),
    config,
  };
}

export function getServerRuntime(): Promise<ServerRuntime> {
  if (!runtimePromise) {
    const pending = initializeRuntime();
    runtimePromise = pending;
    void pending.catch(() => {
      if (runtimePromise === pending) {
        runtimePromise = undefined;
      }
    });
  }

  return runtimePromise;
}
