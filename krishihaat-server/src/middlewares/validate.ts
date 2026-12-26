import type { Request, RequestHandler } from "express";
import { ZodError, type ZodType } from "zod";
import type { FieldError } from "../lib/api-response.js";
import { AppError } from "../lib/errors.js";

export interface RequestValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

function parsePart(schema: ZodType, value: unknown, location: string): unknown {
  try {
    return schema.parse(value);
  } catch (error) {
    if (error instanceof ZodError) {
      const errors: FieldError[] = error.issues.map((issue) => ({
        field: issue.path.map(String).join(".") || location,
        message: issue.message,
      }));
      throw new AppError(400, "Validation failed", errors);
    }
    throw error;
  }
}

function replaceQuery(req: Request, value: unknown): void {
  // Express 5 exposes req.query as a getter-only property on the request prototype.
  // Define an own writable property so controllers read the parsed data.
  Object.defineProperty(req, "query", {
    value,
    enumerable: true,
    configurable: true,
    writable: true,
  });
}

export function validate(schemas: RequestValidationSchemas): RequestHandler {
  return (req, _res, next) => {
    try {
      if (schemas.body) {
        req.body = parsePart(schemas.body, req.body, "body");
      }
      if (schemas.query) {
        replaceQuery(req, parsePart(schemas.query, req.query, "query"));
      }
      if (schemas.params) {
        req.params = parsePart(schemas.params, req.params, "params") as Request["params"];
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
