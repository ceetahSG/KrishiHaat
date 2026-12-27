import assert from "node:assert/strict";
import { test } from "node:test";
import { loadEnv } from "../src/config/env.js";

const validEnvironment: NodeJS.ProcessEnv = {
  NODE_ENV: "development",
  MONGODB_URI: "mongodb://127.0.0.1:27017/krishihaat",
  CLIENT_URL: "http://localhost:3000",
  SERVER_URL: "http://localhost:5000",
  BETTER_AUTH_URL: "http://localhost:5000",
  BETTER_AUTH_SECRET: "a".repeat(32),
  GOOGLE_CLIENT_ID: "test-google-client-id",
  GOOGLE_CLIENT_SECRET: "test-google-client-secret",
  SSLCOMMERZ_STORE_ID: "test-store-id",
  SSLCOMMERZ_STORE_PASSWD: "test-store-password",
  SSLCOMMERZ_IS_SANDBOX: "true",
  GEMINI_API_KEY: "test-gemini-key",
};

test("PORT defaults to the local listener port when omitted", () => {
  const config = loadEnv(validEnvironment, { loadDotEnv: false });
  assert.equal(config.PORT, 5000);
});

test("an explicit local PORT remains supported", () => {
  const config = loadEnv(
    { ...validEnvironment, PORT: "5300" },
    { loadDotEnv: false },
  );
  assert.equal(config.PORT, 5300);
});
