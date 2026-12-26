import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import type { Db, MongoClient } from "mongodb";
import { z } from "zod";
import type { Env } from "../../config/env.js";
import { DISTRICTS } from "../../lib/districts.js";
import {
  BD_PHONE_INPUT_PATTERN,
  normalizeBdPhone,
} from "../../lib/validation.js";

const PASSWORD_POLICY_PATTERN = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;
const PASSWORD_POLICY_MESSAGE =
  "Password must be at least 6 characters and include at least one uppercase and one lowercase letter";
const PROTECTED_USER_FIELDS_MESSAGE =
  "email, role and isVerified cannot be updated";

export type AuthConfig = Pick<
  Env,
  | "NODE_ENV"
  | "BETTER_AUTH_URL"
  | "BETTER_AUTH_SECRET"
  | "CLIENT_URL"
  | "GOOGLE_CLIENT_ID"
  | "GOOGLE_CLIENT_SECRET"
>;

const optionalPhoneSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || BD_PHONE_INPUT_PATTERN.test(value),
    "Invalid phone number",
  )
  .transform((value) => {
    if (value === "") {
      return null;
    }
    return normalizeBdPhone(value);
  })
  .nullable();

const optionalDistrictSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" || (DISTRICTS as readonly string[]).includes(value),
    "Invalid district",
  )
  .transform((value) => (value === "" ? null : value))
  .nullable();

const optionalAddressSchema = z
  .string()
  .trim()
  .max(300, "Address must be at most 300 characters")
  .transform((value) => (value === "" ? null : value))
  .nullable();

const optionalFarmNameSchema = z
  .string()
  .trim()
  .max(80, "Farm name must be at most 80 characters")
  .transform((value) => (value === "" ? null : value))
  .nullable();

const additionalUserFields = {
  role: {
    type: "string",
    required: false,
    defaultValue: "user",
    input: true,
  },
  phone: {
    type: "string",
    required: false,
    defaultValue: null,
    input: true,
    validator: { input: optionalPhoneSchema },
  },
  district: {
    type: "string",
    required: false,
    defaultValue: null,
    input: true,
    validator: { input: optionalDistrictSchema },
  },
  address: {
    type: "string",
    required: false,
    defaultValue: null,
    input: true,
    validator: { input: optionalAddressSchema },
  },
  farmName: {
    type: "string",
    required: false,
    defaultValue: null,
    input: true,
    validator: { input: optionalFarmNameSchema },
  },
  isVerified: {
    type: "boolean",
    required: false,
    defaultValue: false,
    input: false,
  },
} as const;

function normalizeContactFields(body: Record<string, unknown>): void {
  if (typeof body.phone === "string") {
    const normalized = normalizeBdPhone(body.phone);
    body.phone = normalized ?? body.phone.trim();
  }
}

function hasProtectedUpdateField(body: unknown): boolean {
  return (
    typeof body === "object" &&
    body !== null &&
    (Object.hasOwn(body, "email") ||
      Object.hasOwn(body, "role") ||
      Object.hasOwn(body, "isVerified"))
  );
}

export function createAuth(
  config: Readonly<AuthConfig>,
  authDb: Db,
  mongoClient: MongoClient,
) {
  const isProduction = config.NODE_ENV === "production";

  return betterAuth({
    baseURL: config.BETTER_AUTH_URL,
    secret: config.BETTER_AUTH_SECRET,
    database: mongodbAdapter(authDb, { client: mongoClient }),
    trustedOrigins: [config.CLIENT_URL],
    user: {
      modelName: "users",
      additionalFields: additionalUserFields,
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
      maxPasswordLength: 128,
      requireEmailVerification: false,
    },
    socialProviders: {
      google: {
        clientId: config.GOOGLE_CLIENT_ID,
        clientSecret: config.GOOGLE_CLIENT_SECRET,
      },
    },
    account: {
      accountLinking: {
        enabled: true,
        disableImplicitLinking: true,
      },
    },
    advanced: {
      defaultCookieAttributes: {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/",
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const body = ctx.body;

        if (ctx.path === "/sign-up/email") {
          if (
            typeof body !== "object" ||
            body === null ||
            Array.isArray(body)
          ) {
            return;
          }

          const mutableBody = body as Record<string, unknown>;
          if (typeof mutableBody.email === "string") {
            mutableBody.email = mutableBody.email.trim().toLowerCase();
          }
          if (
            Object.hasOwn(mutableBody, "role") &&
            mutableBody.role !== "user" &&
            mutableBody.role !== "operator"
          ) {
            mutableBody.role = "user";
          }
          normalizeContactFields(mutableBody);

          if (
            typeof mutableBody.password === "string" &&
            !PASSWORD_POLICY_PATTERN.test(mutableBody.password)
          ) {
            throw new APIError("BAD_REQUEST", {
              message: PASSWORD_POLICY_MESSAGE,
            });
          }
          return;
        }

        if (ctx.path === "/update-user") {
          if (hasProtectedUpdateField(body)) {
            throw new APIError("FORBIDDEN", {
              message: PROTECTED_USER_FIELDS_MESSAGE,
            });
          }
          if (
            typeof body === "object" &&
            body !== null &&
            !Array.isArray(body)
          ) {
            normalizeContactFields(body as Record<string, unknown>);
          }
        }
      }),
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const role = user.role === "operator" ? "operator" : "user";
            const trimmedFarmName =
              typeof user.farmName === "string" ? user.farmName.trim() : "";

            if (role === "operator" && trimmedFarmName.length === 0) {
              throw new APIError("BAD_REQUEST", {
                message: "Farm name is required for operator accounts",
              });
            }

            return {
              data: {
                ...user,
                email: user.email.trim().toLowerCase(),
                role,
                farmName: role === "operator" ? trimmedFarmName : null,
                isVerified: false,
              },
            };
          },
        },
        update: {
          before: async (user) => {
            if (
              Object.hasOwn(user, "email") ||
              Object.hasOwn(user, "role") ||
              Object.hasOwn(user, "isVerified")
            ) {
              throw new APIError("FORBIDDEN", {
                message: PROTECTED_USER_FIELDS_MESSAGE,
              });
            }
          },
        },
      },
    },
    plugins: [
      jwt({
        jwt: {
          definePayload: ({ user }) => ({
            id: user.id,
            email: user.email,
            name: user.name,
          }),
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
