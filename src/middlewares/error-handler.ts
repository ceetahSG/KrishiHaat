import type { ErrorRequestHandler, Request, RequestHandler } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { sendError, type FieldError } from "../lib/api-response.js";
import { AppError } from "../lib/errors.js";
import { logger, serializeError } from "../lib/logger.js";

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, "Route not found"));
};

function zodFieldErrors(error: ZodError, fallbackField: string): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.map(String).join(".") || fallbackField,
    message: issue.message,
  }));
}

function isDuplicateKeyError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  return (error as { code?: unknown }).code === 11000;
}

function requestPath(req: Request): string {
  return req.originalUrl.split("?")[0] ?? req.path;
}

type BodyParserErrorKind =
  | "parse-failed"
  | "too-large"
  | "unsupported-encoding"
  | "unsupported-charset"
  | "request-aborted";

function bodyParserErrorKind(error: unknown): BodyParserErrorKind | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  const { status, type } = error as { status?: unknown; type?: unknown };

  switch (type) {
    case "entity.parse.failed":
      return "parse-failed";
    case "entity.too.large":
      return "too-large";
    case "encoding.unsupported":
      return "unsupported-encoding";
    case "charset.unsupported":
      return "unsupported-charset";
    case "request.aborted":
      return "request-aborted";
    default:
      return status === 413 ? "too-large" : undefined;
  }
}

export interface ErrorHandlerOptions {
  isProduction?: boolean;
}

export function createErrorHandler(options: ErrorHandlerOptions = {}): ErrorRequestHandler {
  const isProduction = options.isProduction === true;

  return (error, req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }

    const requestId: string | undefined =
      typeof res.locals.requestId === "string" ? res.locals.requestId : undefined;

    if (error instanceof AppError) {
      if (error.statusCode >= 500) {
        logger.error("Request failed", {
          requestId,
          method: req.method,
          path: requestPath(req),
          statusCode: error.statusCode,
          error: serializeError(error),
        });
        sendError(
          res,
          error.statusCode,
          isProduction ? "Something went wrong" : error.message,
        );
        return;
      }

      sendError(res, error.statusCode, error.message, error.errors);
      return;
    }

    if (error instanceof ZodError) {
      sendError(res, 400, "Validation failed", zodFieldErrors(error, "request"));
      return;
    }

    if (error instanceof mongoose.Error.ValidationError) {
      const errors: FieldError[] = Object.values(error.errors).map((issue) => ({
        field: issue.path,
        message: issue.message,
      }));
      sendError(res, 400, "Validation failed", errors);
      return;
    }

    if (error instanceof mongoose.Error.CastError) {
      sendError(res, 400, "Invalid request data", [
        { field: error.path, message: `Invalid ${error.path}` },
      ]);
      return;
    }

    if (isDuplicateKeyError(error)) {
      sendError(res, 409, "A record with this value already exists");
      return;
    }

    switch (bodyParserErrorKind(error)) {
      case "parse-failed":
        sendError(res, 400, "Invalid JSON payload");
        return;
      case "too-large":
        sendError(res, 413, "Request payload is too large");
        return;
      case "unsupported-encoding":
        sendError(res, 415, "Unsupported content encoding");
        return;
      case "unsupported-charset":
        sendError(res, 415, "Unsupported content charset");
        return;
      case "request-aborted":
        sendError(res, 400, "Request aborted");
        return;
      case undefined:
        break;
    }

    logger.error("Unhandled request error", {
      requestId,
      method: req.method,
      path: requestPath(req),
      error: serializeError(error),
    });
    sendError(res, 500, "Something went wrong");
  };
}
