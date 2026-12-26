import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer, type Server } from "node:http";
import { test } from "node:test";
import express from "express";
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
} from "jose";
import type { Role } from "../src/lib/constants.js";
import { createErrorHandler } from "../src/middlewares/error-handler.js";
import { createAuthMiddlewares } from "../src/middlewares/auth.js";

const BASE_URL = "https://auth.example.test";
const KEY_ID = "auth-middleware-test-key";

interface TestUser {
  id: string;
  email: string;
  role: Role | string;
  isVerified: boolean;
}

async function listen(app: express.Express): Promise<Server> {
  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server;
}

async function close(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

test("JWT and role middleware enforce identity and current database permissions", async (t) => {
  const { privateKey, publicKey } = await generateKeyPair("EdDSA");
  const publicJwk = await exportJWK(publicKey);
  const jwks = createLocalJWKSet({
    keys: [{ ...publicJwk, kid: KEY_ID, alg: "EdDSA", use: "sig" }],
  });
  const users = new Map<string, TestUser>();
  const buyer: TestUser = {
    id: "675d9f2c1a2b3c4d5e6f7a8b",
    email: "buyer@example.test",
    role: "user",
    isVerified: false,
  };
  const operator: TestUser = {
    id: "675d9f2c1a2b3c4d5e6f7a8c",
    email: "operator@example.test",
    role: "operator",
    isVerified: false,
  };
  const admin: TestUser = {
    id: "675d9f2c1a2b3c4d5e6f7a8d",
    email: "admin@example.test",
    role: "admin",
    isVerified: false,
  };
  users.set(buyer.email, buyer);
  users.set(operator.email, operator);
  users.set(admin.email, admin);

  const middleware = createAuthMiddlewares(
    { BETTER_AUTH_URL: BASE_URL },
    {
      jwks,
      findUserByEmail: async (email) => users.get(email) ?? null,
    },
  );

  const app = express();
  app.use(express.json());
  app.get("/identity", middleware.verifyToken, (req, res) => {
    res.json({
      id: req.user?.id,
      email: req.user?.email,
      dbRole: req.dbUser?.role,
      dbEmail: req.dbUser?.email,
    });
  });
  app.post("/identity", middleware.verifyToken, (req, res) => {
    res.json({
      body: req.body,
      email: req.user?.email,
      role: req.dbUser?.role,
    });
  });
  app.get("/buyer", middleware.verifyToken, middleware.verifyUser, (_req, res) => {
    res.sendStatus(204);
  });
  app.get(
    "/operator",
    middleware.verifyToken,
    middleware.verifyOperator,
    (_req, res) => res.sendStatus(204),
  );
  app.get(
    "/verified-operator",
    middleware.verifyToken,
    middleware.verifyVerifiedOperator,
    (_req, res) => res.sendStatus(204),
  );
  app.get("/admin", middleware.verifyToken, middleware.verifyAdmin, (_req, res) => {
    res.sendStatus(204);
  });
  app.use(createErrorHandler());

  const server = await listen(app);
  t.after(() => close(server));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const baseUrl = `http://127.0.0.1:${address.port}`;

  async function makeToken(
    user: TestUser,
    options: {
      email?: string;
      roleClaim?: string;
      subject?: string;
      issuer?: string;
      audience?: string;
      expiration?: number;
    } = {},
  ): Promise<string> {
    const claims: Record<string, unknown> = {};
    if (options.email !== undefined) {
      claims.email = options.email;
    } else {
      claims.email = user.email;
    }
    if (options.roleClaim !== undefined) {
      claims.role = options.roleClaim;
    }

    let jwt = new SignJWT(claims).setProtectedHeader({ alg: "EdDSA", kid: KEY_ID });
    jwt = jwt
      .setIssuer(options.issuer ?? BASE_URL)
      .setAudience(options.audience ?? BASE_URL);
    if (options.subject !== undefined) {
      jwt = jwt.setSubject(options.subject);
    } else {
      jwt = jwt.setSubject(user.id);
    }
    if (options.expiration !== undefined) {
      jwt = jwt.setExpirationTime(options.expiration);
    } else {
      jwt = jwt.setExpirationTime("5m");
    }
    return jwt.sign(privateKey);
  }

  async function get(path: string, token?: string): Promise<Response> {
    return fetch(`${baseUrl}${path}`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    });
  }

  await t.test("missing, malformed, invalid, expired, or wrong-claim tokens return 401", async () => {
    const valid = await makeToken(buyer);
    const expired = await makeToken(buyer, {
      expiration: Math.floor(Date.now() / 1000) - 1,
    });
    const wrongIssuer = await makeToken(buyer, { issuer: "https://wrong.example.test" });
    const wrongAudience = await makeToken(buyer, { audience: "wrong-audience" });
    const missingSubject = await makeToken(buyer, { subject: "" });
    const missingEmail = await makeToken(buyer, { email: "" });
    const missingUser = await makeToken(buyer, {
      email: "missing@example.test",
      subject: "675d9f2c1a2b3c4d5e6f7a8e",
    });
    const mismatchedSubject = await makeToken(buyer, {
      subject: "675d9f2c1a2b3c4d5e6f7a8e",
    });

    assert.equal((await get("/identity")).status, 401);
    assert.equal(
      (
        await fetch(`${baseUrl}/identity`, {
          headers: { authorization: "Basic invalid" },
        })
      ).status,
      401,
    );
    for (const token of [
      "not-a-jwt",
      expired,
      wrongIssuer,
      wrongAudience,
      missingSubject,
      missingEmail,
      missingUser,
      mismatchedSubject,
    ]) {
      assert.equal((await get("/identity", token)).status, 401);
    }
    assert.equal((await get("/identity", valid)).status, 200);
  });

  await t.test("identity and role come from the verified token and database, not the body or token role", async () => {
    const token = await makeToken(buyer, { roleClaim: "admin" });
    const response = await fetch(`${baseUrl}/identity`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        email: admin.email,
        role: "admin",
      }),
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      body: { email: admin.email, role: "admin" },
      email: buyer.email,
      role: "user",
    });
  });

  await t.test("role changes are read fresh from the database on every request", async () => {
    const token = await makeToken(buyer);
    assert.equal((await get("/buyer", token)).status, 204);
    buyer.role = "admin";
    assert.equal((await get("/buyer", token)).status, 403);
    assert.equal((await get("/admin", token)).status, 204);
    buyer.role = "user";
  });

  await t.test("operator reads allow unverified accounts, batch writes require verification", async () => {
    const token = await makeToken(operator);
    assert.equal((await get("/operator", token)).status, 204);
    assert.equal((await get("/verified-operator", token)).status, 403);
    operator.isVerified = true;
    assert.equal((await get("/verified-operator", token)).status, 204);
    operator.isVerified = false;
    assert.equal((await get("/verified-operator", token)).status, 403);
  });

  await t.test("role guards distinguish forbidden roles and missing authentication", async () => {
    const buyerToken = await makeToken(buyer);
    const operatorToken = await makeToken(operator);
    const adminToken = await makeToken(admin);

    assert.equal((await get("/buyer", operatorToken)).status, 403);
    assert.equal((await get("/operator", buyerToken)).status, 403);
    assert.equal((await get("/admin", buyerToken)).status, 403);
    assert.equal((await get("/admin", adminToken)).status, 204);
    assert.equal((await get("/buyer")).status, 401);
  });

  await t.test("unknown database roles fail closed", async () => {
    const invalidRoleUser: TestUser = {
      id: "675d9f2c1a2b3c4d5e6f7a8f",
      email: "invalid-role@example.test",
      role: "superuser",
      isVerified: true,
    };
    users.set(invalidRoleUser.email, invalidRoleUser);
    assert.equal(
      (
        await get(
          "/identity",
          await makeToken(invalidRoleUser),
        )
      ).status,
      403,
    );
  });
});
