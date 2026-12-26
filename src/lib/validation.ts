import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

/** Accepts +8801XXXXXXXXX, 8801XXXXXXXXX or 01XXXXXXXXX before DB storage. */
export const BD_PHONE_INPUT_PATTERN = /^(?:\+880|880|0)(1[3-9]\d{8})$/;

/** Normalized form stored in MongoDB. */
export const BD_PHONE_PATTERN = /^01[3-9]\d{9}$/;

export function normalizeBdPhone(value: string): string | null {
  const match = BD_PHONE_INPUT_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }
  return `0${match[1]}`;
}

export function isValidHttpUrl(value: string): boolean {
  if (value.length > 500) {
    return false;
  }
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function hasAtMostTwoDecimals(value: number): boolean {
  return Number.isFinite(value) && Math.abs(value * 100 - Math.round(value * 100)) < 1e-8;
}
