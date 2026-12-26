type LogLevel = "info" | "warn" | "error";
type LogMeta = Record<string, unknown>;

function write(level: LogLevel, message: string, meta?: LogMeta): void {
  const entry = {
    time: new Date().toISOString(),
    level,
    message,
    ...meta,
  };
  const line = `${JSON.stringify(entry)}\n`;

  if (level === "error") {
    process.stderr.write(line);
  } else {
    process.stdout.write(line);
  }
}

export const logger = {
  info(message: string, meta?: LogMeta): void {
    write("info", message, meta);
  },
  warn(message: string, meta?: LogMeta): void {
    write("warn", message, meta);
  },
  error(message: string, meta?: LogMeta): void {
    write("error", message, meta);
  },
};

export interface SerializedError {
  name: string;
  message: string;
  stack?: string;
}

function redactMongoUris(value: string): string {
  return value.replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[redacted-mongodb-uri]");
}

export function serializeError(error: unknown): SerializedError {
  if (error instanceof Error) {
    const serialized: SerializedError = {
      name: error.name,
      message: redactMongoUris(error.message),
    };
    if (error.stack) {
      serialized.stack = redactMongoUris(error.stack);
    }
    return serialized;
  }

  return { name: "UnknownError", message: redactMongoUris(String(error)) };
}
