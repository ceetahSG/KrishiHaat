import type { Response } from "express";

export interface FieldError {
  field: string;
  message: string;
}

export interface ErrorEnvelope {
  success: false;
  message: string;
  errors?: FieldError[];
}

export function sendSuccess<T extends Record<string, unknown>>(
  res: Response,
  payload: T,
  statusCode = 200,
): void {
  res.status(statusCode).json({ success: true, ...payload });
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  errors?: FieldError[],
): void {
  const body: ErrorEnvelope =
    errors && errors.length > 0
      ? { success: false, message, errors }
      : { success: false, message };

  res.status(statusCode).json(body);
}
