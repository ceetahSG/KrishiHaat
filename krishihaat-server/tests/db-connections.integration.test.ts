import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import mongoose from "mongoose";
import {
  connectDb,
  disconnectDb,
} from "../src/config/db.js";
import {
  connectMongoClient,
  disconnectMongoClient,
  getAuthDb,
  getMongoClient,
} from "../src/config/mongo-client.js";

const mongoUri = process.env.AUTH_TEST_MONGODB_URI;

test(
  "concurrent database initialization shares and reuses both clients",
  { skip: !mongoUri ? "Set AUTH_TEST_MONGODB_URI to run MongoDB connection tests" : false },
  async (t) => {
    const databaseName = `krishihaat_connection_test_${randomUUID().replaceAll("-", "")}`;

    await Promise.all(
      Array.from({ length: 8 }, () =>
        connectMongoClient(mongoUri!, databaseName),
      ),
    );

    const client = getMongoClient();
    t.after(async () => {
      try {
        await client.db(databaseName).dropDatabase();
      } finally {
        try {
          await disconnectDb();
        } finally {
          await disconnectMongoClient();
        }
      }
    });

    await Promise.all(
      Array.from({ length: 8 }, () => connectDb(mongoUri!, { databaseName })),
    );

    const authDb = getAuthDb();
    assert.equal(mongoose.connection.readyState, 1);
    assert.equal(mongoose.connection.name, databaseName);
    assert.equal(authDb.databaseName, databaseName);

    await Promise.all([
      connectDb(mongoUri!, { databaseName }),
      connectMongoClient(mongoUri!, databaseName),
    ]);

    assert.strictEqual(getMongoClient(), client);
    assert.strictEqual(getAuthDb(), authDb);
  },
);
