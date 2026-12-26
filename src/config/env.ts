import dotenv from "dotenv";
import { z } from "zod";

const nodeEnvSchema = z.enum(["development", "production", "test"], {
  error: "NODE_ENV must be one of: development, production, test",
});

const portSchema = z.coerce
  .number({ error: "PORT must be a valid port number" })
  .int("PORT must be an integer")
  .min(1, "PORT must be between 1 and 65535")
  .max(65535, "PORT must be between 1 and 65535");

const requiredString = (name: string) =>
  z.string({ error: `${name} is required` }).trim().min(1, `${name} is required`);

const originUrlSchema = (name: string) =>
  z
    .string({ error: `${name} is required` })
    .trim()
    .superRefine((value, ctx) => {
      let url: URL;
      try {
        url = new URL(value);
      } catch {
        ctx.addIssue({
          code: "custom",
          message: `${name} must be an absolute http(s) URL`,
        });
        return;
      }

      if (url.protocol !== "http:" && url.protocol !== "https:") {
        ctx.addIssue({
          code: "custom",
          message: `${name} must use http:// or https://`,
        });
      }

      if (value.endsWith("/")) {
        ctx.addIssue({
          code: "custom",
          message: `${name} must not have a trailing slash`,
        });
        return;
      }

      if (url.origin !== value) {
        ctx.addIssue({
          code: "custom",
          message: `${name} must be an origin only (no path, query, or hash)`,
        });
      }
    });

const mongoUriSchema = z
  .string({ error: "MONGODB_URI is required" })
  .trim()
  .superRefine((value, ctx) => {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "MONGODB_URI must be a valid MongoDB connection string",
      });
      return;
    }

    if (url.protocol !== "mongodb:" && url.protocol !== "mongodb+srv:") {
      ctx.addIssue({
        code: "custom",
        message: "MONGODB_URI must start with mongodb:// or mongodb+srv://",
      });
      return;
    }

    const databaseName = url.pathname.replace(/^\//, "");
    if (databaseName !== "krishihaat") {
      ctx.addIssue({
        code: "custom",
        message: "MONGODB_URI must include the database name krishihaat",
      });
    }
  });

const sandboxFlagSchema = z
  .enum(["true", "false"], {
    error: "SSLCOMMERZ_IS_SANDBOX must be true or false",
  })
  .transform((value) => value === "true")
  .refine((value) => value, {
    message: "SSLCOMMERZ_IS_SANDBOX must remain true (sandbox only)",
  });

export const envSchema = z
  .object({
    NODE_ENV: nodeEnvSchema,
    PORT: portSchema,
    MONGODB_URI: mongoUriSchema,
    CLIENT_URL: originUrlSchema("CLIENT_URL"),
    SERVER_URL: originUrlSchema("SERVER_URL"),
    BETTER_AUTH_URL: originUrlSchema("BETTER_AUTH_URL"),
    BETTER_AUTH_SECRET: requiredString("BETTER_AUTH_SECRET").min(
      32,
      "BETTER_AUTH_SECRET must be at least 32 characters",
    ),
    GOOGLE_CLIENT_ID: requiredString("GOOGLE_CLIENT_ID"),
    GOOGLE_CLIENT_SECRET: requiredString("GOOGLE_CLIENT_SECRET"),
    SSLCOMMERZ_STORE_ID: requiredString("SSLCOMMERZ_STORE_ID"),
    SSLCOMMERZ_STORE_PASSWD: requiredString("SSLCOMMERZ_STORE_PASSWD"),
    SSLCOMMERZ_IS_SANDBOX: sandboxFlagSchema,
    GEMINI_API_KEY: requiredString("GEMINI_API_KEY"),
    GEMINI_MODEL: requiredString("GEMINI_MODEL").default("gemini-3.5-flash-lite"),
  })
  .superRefine((data, ctx) => {
    if (data.BETTER_AUTH_URL !== data.SERVER_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["BETTER_AUTH_URL"],
        message: "BETTER_AUTH_URL must equal SERVER_URL",
      });
    }

    if (data.NODE_ENV === "production") {
      for (const key of ["CLIENT_URL", "SERVER_URL", "BETTER_AUTH_URL"] as const) {
        if (!data[key].startsWith("https://")) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `${key} must use https:// in production`,
          });
        }
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

const knownEnvKeys = new Set(Object.keys(envSchema.shape));

/**
 * Load `.env` (if present) into a private object so `process.env` is never
 * mutated and unknown keys in the file are rejected.
 */
function loadDotEnvFile(): Record<string, string> {
  const fileEnv: Record<string, string> = {};
  dotenv.config({ processEnv: fileEnv, quiet: true });

  const unknownKeys = Object.keys(fileEnv).filter((key) => !knownEnvKeys.has(key));
  if (unknownKeys.length > 0) {
    const lines = unknownKeys.map((key) => `  - ${key}: unknown environment variable`);
    process.stderr.write(`Invalid environment configuration:\n${lines.join("\n")}\n`);
    process.exit(1);
  }

  return fileEnv;
}

/**
 * Validate environment variables (real process env overrides `.env`). On
 * failure, print only the names of missing/invalid variables — never their
 * values — and exit.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse({ ...loadDotEnvFile(), ...source });

  if (!parsed.success) {
    const lines = parsed.error.issues.map((issue) => {
      const variable = issue.path.map(String).join(".") || "env";
      return `  - ${variable}: ${issue.message}`;
    });

    process.stderr.write(`Invalid environment configuration:\n${lines.join("\n")}\n`);
    process.exit(1);
  }

  return parsed.data;
}

export const env: Readonly<Env> = Object.freeze(loadEnv());
