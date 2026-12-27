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

const MONGO_DATABASE_NAME = "krishihaat";
const MONGO_SCHEME_PATTERN = /^(mongodb(?:\+srv)?):\/\/(.*)$/;
const HOSTNAME_PATTERN =
  /^(?=.{1,253}$)[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*$/;
const IPV6_HOST_PATTERN = /^\[([0-9A-Fa-f]*:[0-9A-Fa-f:.]+)\](?::(\d{1,5}))?$/;
const HOST_WITH_PORT_PATTERN = /^([^:]+)(?::(\d{1,5}))?$/;

function isValidPort(port: string): boolean {
  if (!/^\d{1,5}$/.test(port)) {
    return false;
  }
  const value = Number(port);
  return value >= 1 && value <= 65535;
}

function isValidHost(host: string, allowPort: boolean): boolean {
  if (host.length === 0) {
    return false;
  }

  if (host.startsWith("[")) {
    const match = IPV6_HOST_PATTERN.exec(host);
    if (!match) {
      return false;
    }
    const port = match[2];
    return port === undefined || (allowPort && isValidPort(port));
  }

  const match = HOST_WITH_PORT_PATTERN.exec(host);
  if (!match) {
    return false;
  }
  const hostname = match[1] ?? "";
  const port = match[2];
  if (!HOSTNAME_PATTERN.test(hostname)) {
    return false;
  }
  return port === undefined || (allowPort && isValidPort(port));
}

function containsControlCharacters(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

/**
 * Validate a MongoDB connection string without relying on WHATWG URL parsing,
 * which rejects valid multi-host replica-set URIs.
 */
function validateMongoUri(value: string): string | undefined {
  if (/\s/.test(value) || containsControlCharacters(value)) {
    return "MONGODB_URI must not contain whitespace or control characters";
  }

  const schemeMatch = MONGO_SCHEME_PATTERN.exec(value);
  if (!schemeMatch) {
    return "MONGODB_URI must start with mongodb:// or mongodb+srv://";
  }

  const scheme = schemeMatch[1];
  const remainder = schemeMatch[2] ?? "";

  if (remainder.includes("#")) {
    return "MONGODB_URI must not include a fragment";
  }

  const slashIndex = remainder.indexOf("/");
  if (slashIndex === -1) {
    return "MONGODB_URI must include the database name krishihaat";
  }

  const authority = remainder.slice(0, slashIndex);
  const pathAndQuery = remainder.slice(slashIndex + 1);
  const queryIndex = pathAndQuery.indexOf("?");
  const databaseName = queryIndex === -1 ? pathAndQuery : pathAndQuery.slice(0, queryIndex);

  if (databaseName !== MONGO_DATABASE_NAME) {
    return "MONGODB_URI must include the database name krishihaat";
  }

  let hostSection = authority;
  const atIndex = authority.lastIndexOf("@");
  if (atIndex !== -1) {
    const credentials = authority.slice(0, atIndex);
    hostSection = authority.slice(atIndex + 1);
    const usernameSeparator = credentials.indexOf(":");
    const username =
      usernameSeparator === -1 ? credentials : credentials.slice(0, usernameSeparator);
    if (username.length === 0) {
      return "MONGODB_URI must include a valid username";
    }
  }

  if (hostSection.length === 0) {
    return "MONGODB_URI must include at least one host";
  }

  const hosts = hostSection.split(",");
  if (scheme === "mongodb+srv") {
    if (hosts.length !== 1) {
      return "MONGODB_URI with mongodb+srv:// must specify exactly one host";
    }
    if (!isValidHost(hosts[0] ?? "", false)) {
      return "MONGODB_URI must include a valid host";
    }
  } else if (hosts.some((host) => !isValidHost(host, true))) {
    return "MONGODB_URI must include valid host(s)";
  }

  return undefined;
}

const mongoUriSchema = z
  .string({ error: "MONGODB_URI is required" })
  .trim()
  .superRefine((value, ctx) => {
    const message = validateMongoUri(value);
    if (message) {
      ctx.addIssue({ code: "custom", message });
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
    PORT: portSchema.default(5000),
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
    GEMINI_MODEL: requiredString("GEMINI_MODEL").default("gemini-4-neon"),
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

export interface EnvValidationIssue {
  variable: string;
  message: string;
}

export class EnvValidationError extends Error {
  readonly issues: readonly EnvValidationIssue[];

  constructor(issues: readonly EnvValidationIssue[]) {
    const details = issues
      .map((issue) => `  - ${issue.variable}: ${issue.message}`)
      .join("\n");
    super(`Invalid environment configuration:\n${details}`);
    this.name = "EnvValidationError";
    this.issues = issues;
  }
}

const knownEnvKeys = new Set(Object.keys(envSchema.shape));

export interface LoadEnvOptions {
  /** Read variables from `.env` in the current working directory (default true). */
  loadDotEnv?: boolean;
}

/**
 * Load `.env` (if present) into a private object so `process.env` is never
 * mutated, then validate the combined configuration (real process env wins).
 * Throws `EnvValidationError` with variable names and reasons only — never
 * variable values.
 */
export function loadEnv(
  source: NodeJS.ProcessEnv = process.env,
  options: LoadEnvOptions = {},
): Readonly<Env> {
  const issues: EnvValidationIssue[] = [];
  const fileEnv: Record<string, string> = {};

  if (options.loadDotEnv !== false) {
    dotenv.config({ processEnv: fileEnv, quiet: true });
    for (const key of Object.keys(fileEnv)) {
      if (!knownEnvKeys.has(key)) {
        issues.push({ variable: key, message: "unknown environment variable" });
      }
    }
  }

  const parsed = envSchema.safeParse({ ...fileEnv, ...source });

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      issues.push({
        variable: issue.path.map(String).join(".") || "env",
        message: issue.message,
      });
    }
  }

  if (issues.length > 0 || !parsed.success) {
    throw new EnvValidationError(issues);
  }

  return Object.freeze(parsed.data);
}
