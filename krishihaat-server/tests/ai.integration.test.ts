import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import { test } from "node:test";
import express from "express";
import mongoose from "mongoose";
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
} from "jose";
import type { Role } from "../src/lib/constants.js";
import { createErrorHandler, notFoundHandler } from "../src/middlewares/error-handler.js";
import { Batch } from "../src/modules/batch/batch.model.js";
import type { GeminiGenerator } from "../src/modules/ai/gemini.client.js";
import { User } from "../src/modules/user/user.model.js";
import { createApiRouter } from "../src/routes/index.js";

const mongoUri = process.env.AUTH_TEST_MONGODB_URI;
const KEY_ID = "ai-chat-api-test-key";
const ISSUER = "https://ai-chat-auth.example.test";

interface TestIdentity {
  id: string;
  email: string;
  role: Role;
}

class FakeGeminiGenerator implements GeminiGenerator {
  readonly inputs: string[] = [];
  response: unknown = "I found a matching batch.";
  error: unknown;

  async generate(input: string): Promise<unknown> {
    this.inputs.push(input);
    if (this.error !== undefined) {
      const error = this.error;
      this.error = undefined;
      throw error;
    }
    return this.response;
  }
}

async function listen(app: express.Express): Promise<Server> {
  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server;
}

async function close(server: Server): Promise<void> {
  server.closeAllConnections();
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

test(
  "buyer chat uses live batch context, rejects unauthorized/invalid requests, and handles Gemini limits",
  { skip: !mongoUri ? "Set AUTH_TEST_MONGODB_URI to run AI chat API tests" : false },
  async () => {
    assert.ok(mongoUri);
    const databaseName = `krishihaat_ai_chat_test_${randomUUID().replaceAll("-", "")}`;
    let connected = false;
    let server: Server | undefined;

    try {
      await mongoose.connect(mongoUri, { dbName: databaseName });
      connected = true;
      await Promise.all([User.init(), Batch.init()]);

      const [buyerRecord, anotherBuyerRecord, operatorRecord, adminRecord] =
        await Promise.all([
          User.create({
            name: "Test Buyer",
            email: "buyer-ai-chat@example.test",
            role: "user",
          }),
          User.create({
            name: "Another Buyer",
            email: "another-buyer-ai-chat@example.test",
            role: "user",
          }),
          User.create({
            name: "Test Operator",
            email: "operator-ai-chat@example.test",
            role: "operator",
            isVerified: true,
          }),
          User.create({
            name: "Test Admin",
            email: "admin-ai-chat@example.test",
            role: "admin",
          }),
        ]);

      const buyer: TestIdentity = {
        id: buyerRecord._id.toString(),
        email: buyerRecord.email,
        role: "user",
      };
      const anotherBuyer: TestIdentity = {
        id: anotherBuyerRecord._id.toString(),
        email: anotherBuyerRecord.email,
        role: "user",
      };
      const operator: TestIdentity = {
        id: operatorRecord._id.toString(),
        email: operatorRecord.email,
        role: "operator",
      };
      const admin: TestIdentity = {
        id: adminRecord._id.toString(),
        email: adminRecord.email,
        role: "admin",
      };

      const liveBatch = await Batch.create({
        cropId: new mongoose.Types.ObjectId(),
        cropName: "Himsagar Mango",
        category: "Fruit",
        title: "Rajshahi Himsagar Mango",
        description: "Fresh mangoes picked from a family orchard.",
        image: "https://images.example.test/mango.png",
        district: "Rajshahi",
        harvestDate: new Date(Date.now() + 20 * 86_400_000),
        totalKg: 50,
        availableKg: 12,
        pricePerKg: 125,
        minOrderKg: 3,
        deliveryCharge: 45,
        status: "open",
        operatorEmail: operator.email,
        operatorName: "Test Operator",
        farmName: "Barind Mango Farm",
      });
      await Batch.create({
        cropId: new mongoose.Types.ObjectId(),
        cropName: "Old Mango",
        category: "Fruit",
        title: "Sold Out Mango",
        description: "No mango stock remains for this batch.",
        image: "https://images.example.test/sold-out.png",
        district: "Dhaka",
        harvestDate: new Date(Date.now() + 20 * 86_400_000),
        totalKg: 5,
        availableKg: 0,
        pricePerKg: 100,
        minOrderKg: 1,
        deliveryCharge: 0,
        status: "open",
        operatorEmail: operator.email,
        operatorName: "Test Operator",
        farmName: "Sold Out Farm",
      });
      await Batch.create({
        cropId: new mongoose.Types.ObjectId(),
        cropName: "Past Harvest",
        category: "Fruit",
        title: "Expired Mango Batch",
        description: "This harvest date has passed.",
        image: "https://images.example.test/expired.png",
        district: "Dhaka",
        harvestDate: new Date(Date.now() + 86_400_000),
        totalKg: 5,
        availableKg: 4,
        pricePerKg: 100,
        minOrderKg: 1,
        deliveryCharge: 0,
        status: "open",
        operatorEmail: operator.email,
        operatorName: "Test Operator",
        farmName: "Expired Farm",
      });
      await Batch.updateOne(
        { title: "Expired Mango Batch" },
        { $set: { harvestDate: new Date(Date.now() - 86_400_000) } },
      ).exec();

      const { privateKey, publicKey } = await generateKeyPair("EdDSA");
      const jwk = await exportJWK(publicKey);
      const geminiGenerator = new FakeGeminiGenerator();
      const app = express();
      app.use(express.json());
      app.use(
        "/api",
        createApiRouter(
          {
            BETTER_AUTH_URL: ISSUER,
            CLIENT_URL: "https://client.example.test",
            SERVER_URL: ISSUER,
            SSLCOMMERZ_STORE_ID: "test-store-id",
            SSLCOMMERZ_STORE_PASSWD: "test-store-password",
            SSLCOMMERZ_IS_SANDBOX: true,
            GEMINI_API_KEY: "test-gemini-key-never-return-to-client",
            GEMINI_MODEL: "gemini-4-neon",
          },
          {
            auth: {
              jwks: createLocalJWKSet({
                keys: [{ ...jwk, kid: KEY_ID, alg: "EdDSA", use: "sig" }],
              }),
            },
            geminiGenerator,
          },
        ),
      );
      app.use(notFoundHandler);
      app.use(createErrorHandler());
      server = await listen(app);
      const address = server.address();
      assert.ok(address && typeof address !== "string");
      const baseUrl = `http://127.0.0.1:${address.port}/api`;

      async function tokenFor(identity: TestIdentity): Promise<string> {
        return new SignJWT({ email: identity.email, role: identity.role })
          .setProtectedHeader({ alg: "EdDSA", kid: KEY_ID })
          .setIssuer(ISSUER)
          .setAudience(ISSUER)
          .setSubject(identity.id)
          .setExpirationTime("5m")
          .sign(privateKey);
      }

      async function request(
        message: string,
        identity?: TestIdentity,
      ): Promise<Response> {
        const headers: Record<string, string> = {
          "content-type": "application/json",
        };
        if (identity) {
          headers.authorization = `Bearer ${await tokenFor(identity)}`;
        }
        return fetch(`${baseUrl}/ai/chat`, {
          method: "POST",
          headers,
          body: JSON.stringify({ message }),
        });
      }

      const unauthenticated = await request("Find mangoes");
      assert.equal(unauthenticated.status, 401);
      const operatorForbidden = await request("Find mangoes", operator);
      assert.equal(operatorForbidden.status, 403);
      const adminForbidden = await request("Find mangoes", admin);
      assert.equal(adminForbidden.status, 403);
      const blankMessage = await request("  ", buyer);
      assert.equal(blankMessage.status, 400);
      const oversizedMessage = await request("m".repeat(501), buyer);
      assert.equal(oversizedMessage.status, 400);
      assert.equal(geminiGenerator.inputs.length, 0);

      const chatResponse = await request(
        "I need 8 kg of mangoes near Rajshahi under 1100 BDT.",
        buyer,
      );
      assert.equal(chatResponse.status, 200);
      assert.deepEqual(await chatResponse.json(), {
        success: true,
        reply: "I found a matching batch.",
      });
      const modelInput = JSON.parse(geminiGenerator.inputs[0] ?? "null") as {
        question: string;
        liveBatchCatalog: Array<Record<string, unknown>>;
      };
      assert.equal(
        modelInput.question,
        "I need 8 kg of mangoes near Rajshahi under 1100 BDT.",
      );
      assert.equal(modelInput.liveBatchCatalog.length, 1);
      assert.deepEqual(modelInput.liveBatchCatalog[0], {
        id: liveBatch._id.toString(),
        title: "Rajshahi Himsagar Mango",
        crop: "Himsagar Mango",
        category: "Fruit",
        district: "Rajshahi",
        farm: "Barind Mango Farm",
        harvestDate: liveBatch.harvestDate.toISOString(),
        pricePerKg: 125,
        minOrderKg: 3,
        deliveryCharge: 45,
        availableKg: 12,
        description: "Fresh mangoes picked from a family orchard.",
      });
      assert.equal(
        JSON.stringify(modelInput).includes("operator-ai-chat@example.test"),
        false,
      );
      assert.equal(
        JSON.stringify(modelInput).includes("test-gemini-key"),
        false,
      );

      geminiGenerator.response = { output_text: "not a text response" };
      const invalidModelResponse = await request("Recommend mangoes", buyer);
      assert.equal(invalidModelResponse.status, 502);
      const invalidResponsePayload = await invalidModelResponse.json();
      assert.equal(
        JSON.stringify(invalidResponsePayload).includes("test-gemini-key"),
        false,
      );
      geminiGenerator.response = "A mango batch is available.";

      for (let requestNumber = 0; requestNumber < 8; requestNumber += 1) {
        const allowed = await request("Recommend mangoes", buyer);
        assert.equal(allowed.status, 200);
      }
      const throttledBuyer = await request("Recommend mangoes", buyer);
      assert.equal(throttledBuyer.status, 429);
      assert.match(
        ((await throttledBuyer.json()) as { message: string }).message,
        /too many requests/i,
      );

      geminiGenerator.error = { status: 429, message: "sensitive upstream response" };
      const rateLimitedGeminiResponse = await request("Recommend mangoes", anotherBuyer);
      assert.equal(rateLimitedGeminiResponse.status, 503);
      const rateLimitPayload = (await rateLimitedGeminiResponse.json()) as {
        message: string;
      };
      assert.match(rateLimitPayload.message, /busy/i);
      assert.equal(
        JSON.stringify(rateLimitPayload).includes("sensitive upstream response"),
        false,
      );
      assert.equal(JSON.stringify(rateLimitPayload).includes("test-gemini-key"), false);

      const timeoutError = new Error("upstream timed out");
      timeoutError.name = "TimeoutError";
      geminiGenerator.error = timeoutError;
      const timeoutResponse = await request("Recommend mangoes", anotherBuyer);
      assert.equal(timeoutResponse.status, 503);
      assert.match(
        ((await timeoutResponse.json()) as { message: string }).message,
        /busy/i,
      );

      geminiGenerator.error = new Error("RESOURCE_EXHAUSTED: quota exceeded");
      const quotaResponse = await request("Recommend mangoes", anotherBuyer);
      assert.equal(quotaResponse.status, 503);
      assert.match(
        ((await quotaResponse.json()) as { message: string }).message,
        /busy/i,
      );

      await Batch.updateOne(
        { _id: liveBatch._id },
        { $set: { status: "cancelled" } },
      ).exec();
      const previousModelCalls = geminiGenerator.inputs.length;
      const emptyCatalogResponse = await request(
        "Find a harvest batch",
        anotherBuyer,
      );
      assert.equal(emptyCatalogResponse.status, 200);
      assert.match(
        ((await emptyCatalogResponse.json()) as { reply: string }).reply,
        /no open harvest batches/i,
      );
      assert.equal(geminiGenerator.inputs.length, previousModelCalls);
    } finally {
      if (server) {
        await close(server);
      }
      if (connected) {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
      }
    }
  },
);
