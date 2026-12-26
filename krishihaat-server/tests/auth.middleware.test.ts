import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer, type Server } from "node:http";
import { test } from "node:test";
import express from "express";
import {
  createLocalJWKSet,
  createRemoteJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
} from "jose";
import type { JWTVerifyGetKey } from "jose";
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
  server.closeAllConnections();
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

async function listenServer(server: Server): Promise<Server> {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server;
}

async function getClosedPort(): Promise<number> {
  const probe = await listenServer(createServer());
  const address = probe.address();
  assert.ok(address && typeof address !== "string");
  const port = address.port;
  await close(probe);
  return port;
}

async function listenProtectedApp(
  issuer: string,
  jwks?: JWTVerifyGetKey,
): Promise<{ server: Server; url: string }> {
  const middleware = createAuthMiddlewares(
    { BETTER_AUTH_URL: issuer },
    {
      ...(jwks ? { jwks } : {}),
      findUserByEmail: async (email) =>
        email === "buyer@example.test"
          ? {
              id: "675d9f2c1a2b3c4d5e6f7a8b",
              email,
              role: "user",
              isVerified: false,
            }
          : null,
    },
  );
  const app = express();
  app.get("/protected", middleware.verifyToken, (_req, res) => {
    res.sendStatus(204);
  });
  app.use(createErrorHandler());
  const server = await listen(app);
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return { server, url: `http://127.0.0.1:${address.port}` };
}

async function makeRemoteToken(
  issuer: string,
  signingKey: Awaited<ReturnType<typeof generateKeyPair>>["privateKey"],
  expiration: number | string = "5m",
): Promise<string> {
  return new SignJWT({ email: "buyer@example.test" })
    .setProtectedHeader({ alg: "EdDSA", kid: KEY_ID })
    .setIssuer(issuer)
    .setAudience(issuer)
    .setSubject("675d9f2c1a2b3c4d5e6f7a8b")
    .setExpirationTime(expiration)
    .sign(signingKey);
}

async function assertSafeUnavailable(response: Response, endpoint: string): Promise<void> {
  assert.equal(response.status, 503);
  const body = await response.text();
  assert.doesNotMatch(body, /fetch failed|ECONNREFUSED|stack/i);
  assert.equal(body.includes(endpoint), false);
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

  test("JWKS network failures return 503 while JWT validation behavior remains unchanged", async (t) => {
    const { privateKey, publicKey } = await generateKeyPair("EdDSA");
    const publicJwk = await exportJWK(publicKey);
    const jwksBody = JSON.stringify({
      keys: [{ ...publicJwk, kid: KEY_ID, alg: "EdDSA", use: "sig" }],
    });

    const jwksApp = express();
    jwksApp.get("/api/auth/jwks", (_req, res) => {
      res.type("application/json").send(jwksBody);
    });
    const jwksServer = await listen(jwksApp);
    t.after(() => close(jwksServer));
    const jwksAddress = jwksServer.address();
    assert.ok(jwksAddress && typeof jwksAddress !== "string");
    const issuer = `http://127.0.0.1:${jwksAddress.port}`;
    const protectedApp = await listenProtectedApp(issuer);
    t.after(() => close(protectedApp.server));

    const validToken = await makeRemoteToken(issuer, privateKey);
    const expiredToken = await makeRemoteToken(
      issuer,
      privateKey,
      Math.floor(Date.now() / 1000) - 1,
    );
    const otherKey = await generateKeyPair("EdDSA");
    const invalidSignatureToken = await makeRemoteToken(issuer, otherKey.privateKey);

    await t.test("valid JWT verifies against the remote JWKS", async () => {
      const response = await fetch(`${protectedApp.url}/protected`, {
        headers: { authorization: `Bearer ${validToken}` },
      });
      assert.equal(response.status, 204);
    });

    await t.test("invalid, expired, and incorrectly signed JWTs remain 401", async () => {
      const invalidJwtResponse = await fetch(`${protectedApp.url}/protected`, {
        headers: { authorization: "Bearer not-a-jwt" },
      });
      const expiredResponse = await fetch(`${protectedApp.url}/protected`, {
        headers: { authorization: `Bearer ${expiredToken}` },
      });
      const invalidSignatureResponse = await fetch(`${protectedApp.url}/protected`, {
        headers: { authorization: `Bearer ${invalidSignatureToken}` },
      });

      assert.equal(invalidJwtResponse.status, 401);
      assert.equal(expiredResponse.status, 401);
      assert.equal(invalidSignatureResponse.status, 401);
    });

    await t.test("an unreachable JWKS endpoint returns a safe 503", async () => {
      const resetServer = createServer((_req, socket) => socket.destroy());
      await listenServer(resetServer);
      t.after(() => close(resetServer));
      const address = resetServer.address();
      assert.ok(address && typeof address !== "string");
      const unreachableIssuer = `http://127.0.0.1:${address.port}`;
      const unreachableApp = await listenProtectedApp(unreachableIssuer);
      t.after(() => close(unreachableApp.server));
      const token = await makeRemoteToken(unreachableIssuer, privateKey);
      const response = await fetch(`${unreachableApp.url}/protected`, {
        headers: { authorization: `Bearer ${token}` },
      });

      await assertSafeUnavailable(response, unreachableIssuer);
    });

    await t.test("connection refused by the JWKS endpoint returns a safe 503", async () => {
      const closedPort = await getClosedPort();
      const refusedIssuer = `http://127.0.0.1:${closedPort}`;
      const refusedApp = await listenProtectedApp(refusedIssuer);
      t.after(() => close(refusedApp.server));
      const token = await makeRemoteToken(refusedIssuer, privateKey);
      const response = await fetch(`${refusedApp.url}/protected`, {
        headers: { authorization: `Bearer ${token}` },
      });

      await assertSafeUnavailable(response, refusedIssuer);
    });

    await t.test("JWKS timeout continues to return a safe 503", async () => {
      const delayedApp = express();
      delayedApp.get("/api/auth/jwks", (_req, _res) => {});
      const delayedServer = await listen(delayedApp);
      t.after(() => close(delayedServer));
      const address = delayedServer.address();
      assert.ok(address && typeof address !== "string");
      const delayedIssuer = `http://127.0.0.1:${address.port}`;
      const timeoutJwks = createRemoteJWKSet(
        new URL(`${delayedIssuer}/api/auth/jwks`),
        { timeoutDuration: 50 },
      );
      const delayedProtectedApp = await listenProtectedApp(delayedIssuer, timeoutJwks);
      t.after(() => close(delayedProtectedApp.server));
      const token = await makeRemoteToken(delayedIssuer, privateKey);
      const response = await fetch(`${delayedProtectedApp.url}/protected`, {
        headers: { authorization: `Bearer ${token}` },
      });

      await assertSafeUnavailable(response, delayedIssuer);
    });

    await t.test("unrelated TypeErrors are not classified as JWKS network failures", async () => {
      const unrelatedApp = await listenProtectedApp(
        issuer,
        async () => {
          throw new TypeError("unexpected local programming error");
        },
      );
      t.after(() => close(unrelatedApp.server));
      const response = await fetch(`${unrelatedApp.url}/protected`, {
        headers: { authorization: `Bearer ${validToken}` },
      });

      assert.equal(response.status, 500);
      assert.doesNotMatch(await response.text(), /programming error|stack/i);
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
