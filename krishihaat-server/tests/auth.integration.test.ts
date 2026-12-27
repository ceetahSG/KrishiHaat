import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import { test } from "node:test";
import { MongoClient } from "mongodb";
import mongoose from "mongoose";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { createApp } from "../src/express-app.js";
import { createAuth, type AuthConfig } from "../src/modules/auth/auth.js";

const mongoUri = process.env.AUTH_TEST_MONGODB_URI;

class CookieJar {
  private readonly cookies = new Map<string, string>();

  update(response: Response): void {
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(";", 1)[0] ?? "";
      const separator = pair.indexOf("=");
      if (separator > 0) {
        const name = pair.slice(0, separator);
        const value = pair.slice(separator + 1);
        if (value.length === 0) {
          this.cookies.delete(name);
        } else {
          this.cookies.set(name, value);
        }
      }
    }
  }

  toHeader(): string {
    return [...this.cookies]
      .map(([name, value]) => `${name}=${value}`)
      .join("; ");
  }
}

async function getAvailablePort(): Promise<number> {
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const address = probe.address();
  assert.ok(address && typeof address !== "string");
  const port = address.port;
  await new Promise<void>((resolve, reject) => {
    probe.close((error) => (error ? reject(error) : resolve()));
  });
  return port;
}

test(
  "Better Auth registration, login, Google, profile, session, logout, and JWT flows",
  { skip: !mongoUri ? "Set AUTH_TEST_MONGODB_URI to run MongoDB-backed auth tests" : false },
  async (t) => {
    assert.ok(mongoUri);
    const client = new MongoClient(mongoUri);
    const databaseName = `krishihaat_auth_test_${randomUUID().replaceAll("-", "")}`;
    let server: ReturnType<ReturnType<typeof createApp>["listen"]> | undefined;
    let connected = false;
    let mongooseConnected = false;

    try {
      await client.connect();
      connected = true;
      await mongoose.connect(mongoUri, { dbName: databaseName });
      mongooseConnected = true;
      const port = await getAvailablePort();
      const baseUrl = `http://127.0.0.1:${port}`;
      const authConfig: AuthConfig = {
        NODE_ENV: "test",
        BETTER_AUTH_URL: baseUrl,
        BETTER_AUTH_SECRET: randomBytes(32).toString("base64"),
        CLIENT_URL: "http://localhost:3000",
        GOOGLE_CLIENT_ID: "test-google-client-id",
        GOOGLE_CLIENT_SECRET: "test-google-client-secret",
      };
      const db = client.db(databaseName);
      const auth = createAuth(authConfig, db, client);
      const app = createApp(
        {
          CLIENT_URL: authConfig.CLIENT_URL,
          NODE_ENV: authConfig.NODE_ENV,
          BETTER_AUTH_URL: authConfig.BETTER_AUTH_URL,
          SERVER_URL: authConfig.BETTER_AUTH_URL,
          SSLCOMMERZ_STORE_ID: "test-store-id",
          SSLCOMMERZ_STORE_PASSWD: "test-store-password",
          SSLCOMMERZ_IS_SANDBOX: true,
          GEMINI_API_KEY: "test-gemini-key",
          GEMINI_MODEL: "gemini-4-neon",
        },
        auth,
      );

      server = app.listen(port, "127.0.0.1");
      await once(server, "listening");

      const origin = authConfig.CLIENT_URL;
      const preflight = await fetch(`${baseUrl}/api/users/me`, {
        method: "OPTIONS",
        headers: {
          origin,
          "access-control-request-method": "GET",
          "access-control-request-headers": "authorization",
        },
      });
      assert.equal(preflight.status, 204);
      assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
      assert.equal(preflight.headers.get("access-control-allow-credentials"), "true");
      assert.match(
        preflight.headers.get("access-control-allow-headers") ?? "",
        /authorization/i,
      );

      const untrustedPreflight = await fetch(`${baseUrl}/api/users/me`, {
        method: "OPTIONS",
        headers: {
          origin: "https://untrusted.example.test",
          "access-control-request-method": "GET",
          "access-control-request-headers": "authorization",
        },
      });
      assert.equal(
        untrustedPreflight.headers.get("access-control-allow-origin"),
        null,
      );

      const request = async (
        path: string,
        options: {
          body?: Record<string, unknown>;
          cookies?: CookieJar;
          method?: string;
        } = {},
      ): Promise<Response> => {
        const headers: Record<string, string> = { origin };
        if (options.body) {
          headers["content-type"] = "application/json";
        }
        const cookieHeader = options.cookies?.toHeader();
        if (cookieHeader) {
          headers.cookie = cookieHeader;
        }
        return fetch(`${baseUrl}/api/auth${path}`, {
          method: options.method ?? (options.body ? "POST" : "GET"),
          headers,
          ...(options.body ? { body: JSON.stringify(options.body) } : {}),
        });
      };

      await t.test("Google login starts an OAuth redirect", async () => {
        const response = await request("/sign-in/social", {
          body: {
            provider: "google",
            callbackURL: `${origin}/dashboard`,
          },
        });
        assert.equal(response.status, 200);
        const result = (await response.json()) as { url: string; redirect: boolean };
        assert.equal(result.redirect, true);
        assert.equal(new URL(result.url).hostname, "accounts.google.com");
        assert.match(
          new URL(result.url).searchParams.get("redirect_uri") ?? "",
          new RegExp(`${baseUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/api/auth/callback/google`),
        );
      });

      const buyerEmail = `buyer-${randomUUID()}@example.test`;
      const password = "AuthFlowTest123";
      const buyerCookies = new CookieJar();
      const registration = await request("/sign-up/email", {
        body: { name: "Test Buyer", email: buyerEmail, password },
        cookies: buyerCookies,
      });
      assert.equal(registration.status, 200);
      buyerCookies.update(registration);
      assert.equal(
        ((await registration.json()) as { user: { email: string } }).user.email,
        buyerEmail,
      );

      await t.test("registration defaults to user and blocks admin registration", async () => {
        const registeredUser = await db.collection("users").findOne({ email: buyerEmail });
        assert.ok(registeredUser);
        assert.equal(registeredUser.role, "user");
        assert.equal(registeredUser.isVerified, false);

        const adminEmail = `admin-attempt-${randomUUID()}@example.test`;
        const adminAttempt = await request("/sign-up/email", {
          body: {
            name: "Admin Attempt",
            email: adminEmail,
            password,
            role: "admin",
          },
        });
        assert.equal(adminAttempt.status, 200);
        const adminAttemptUser = await db
          .collection("users")
          .findOne({ email: adminEmail });
        assert.ok(adminAttemptUser);
        assert.equal(adminAttemptUser.role, "user");

        const malformedRoleEmail = `bad-role-${randomUUID()}@example.test`;
        const malformedRole = await request("/sign-up/email", {
          body: {
            name: "Malformed Role",
            email: malformedRoleEmail,
            password,
            role: { role: "admin" },
          },
        });
        assert.equal(malformedRole.status, 200);
        const malformedRoleUser = await db
          .collection("users")
          .findOne({ email: malformedRoleEmail });
        assert.ok(malformedRoleUser);
        assert.equal(malformedRoleUser.role, "user");
      });

      await t.test("operator registration cannot self-verify", async () => {
        const operatorEmail = `operator-${randomUUID()}@example.test`;
        const response = await request("/sign-up/email", {
          body: {
            name: "Test Operator",
            email: operatorEmail,
            password,
            role: "operator",
            farmName: "Test Farm",
          },
        });
        assert.equal(response.status, 200);
        const operatorUser = await db
          .collection("users")
          .findOne({ email: operatorEmail });
        assert.ok(operatorUser);
        assert.equal(operatorUser.role, "operator");
        assert.equal(operatorUser.isVerified, false);
        assert.equal(operatorUser.farmName, "Test Farm");
      });

      await t.test("profile updates work, while email and role escalation are rejected", async () => {
        const update = await request("/update-user", {
          cookies: buyerCookies,
          body: {
            name: "Updated Buyer",
            phone: "01712345678",
            district: "Rajshahi",
            address: "Bagha, Rajshahi",
          },
        });
        assert.equal(update.status, 200);
        const updatedUser = await db
          .collection("users")
          .findOne({ email: buyerEmail });
        assert.ok(updatedUser);
        assert.equal(updatedUser.name, "Updated Buyer");
        assert.equal(updatedUser.phone, "01712345678");

        for (const protectedFields of [
          { role: "admin" },
          { email: `changed-${randomUUID()}@example.test` },
          { isVerified: true },
        ]) {
          const forbidden = await request("/update-user", {
            cookies: buyerCookies,
            body: protectedFields,
          });
          assert.equal(forbidden.status, 403);
        }

        const stillProtected = await db
          .collection("users")
          .findOne({ email: buyerEmail });
        assert.ok(stillProtected);
        assert.equal(stillProtected.role, "user");
        assert.equal(stillProtected.isVerified, false);
      });

      await t.test("session retrieval, logout, and email/password login work", async () => {
        const session = await request("/get-session", { cookies: buyerCookies });
        assert.equal(session.status, 200);
        assert.equal(
          ((await session.json()) as { user: { email: string } }).user.email,
          buyerEmail,
        );

        const logout = await request("/sign-out", {
          method: "POST",
          cookies: buyerCookies,
          body: {},
        });
        assert.equal(logout.status, 200);
        buyerCookies.update(logout);
        const endedSession = await request("/get-session", { cookies: buyerCookies });
        assert.equal(await endedSession.json(), null);

        const login = await request("/sign-in/email", {
          body: { email: buyerEmail, password },
          cookies: buyerCookies,
        });
        assert.equal(login.status, 200);
        buyerCookies.update(login);
        const loggedInSession = await request("/get-session", {
          cookies: buyerCookies,
        });
        assert.equal(
          ((await loggedInSession.json()) as { user: { email: string } }).user.email,
          buyerEmail,
        );
      });

      await t.test("Better Auth issues a JWKS-verifiable JWT", async () => {
        const tokenResponse = await request("/token", { cookies: buyerCookies });
        assert.equal(tokenResponse.status, 200);
        const { token } = (await tokenResponse.json()) as { token: string };
        const { payload } = await jwtVerify(
          token,
          createRemoteJWKSet(new URL(`${baseUrl}/api/auth/jwks`)),
          { issuer: baseUrl, audience: baseUrl, algorithms: ["EdDSA"] },
        );
        assert.equal(payload.email, buyerEmail);
        const user = await db.collection("users").findOne({ email: buyerEmail });
        assert.ok(user);
        assert.equal(payload.sub, user._id.toString());

        const protectedProfile = await fetch(`${baseUrl}/api/users/me`, {
          headers: { authorization: `Bearer ${token}` },
        });
        assert.equal(protectedProfile.status, 200);
        const profile = (await protectedProfile.json()) as {
          user: { _id: string; email: string; role: string };
        };
        assert.deepEqual(
          {
            id: profile.user._id,
            email: profile.user.email,
            role: profile.user.role,
          },
          { id: payload.sub, email: buyerEmail, role: "user" },
        );

        const forbiddenAdminRequest = await fetch(
          `${baseUrl}/api/admin/batches`,
          { headers: { authorization: `Bearer ${token}` } },
        );
        assert.equal(forbiddenAdminRequest.status, 403);
      });
    } finally {
      if (server?.listening) {
        server.closeAllConnections();
        await new Promise<void>((resolve, reject) => {
          server?.close((error) => (error ? reject(error) : resolve()));
        });
      }
      if (mongooseConnected) {
        await mongoose.disconnect();
      }
      if (connected) {
        await client.db(databaseName).dropDatabase();
      }
      await client.close();
    }
  },
);
