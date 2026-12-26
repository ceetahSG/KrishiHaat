import { ApiError } from "@google/genai";
import { AppError } from "../../lib/errors.js";
import { Batch } from "../batch/batch.model.js";
import type { GeminiGenerator } from "./gemini.client.js";
import type { AiChatInput } from "./ai.schemas.js";

const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60_000;
const MAX_CATALOG_BATCHES = 20;
const MAX_REPLY_LENGTH = 4_000;

const EMPTY_CATALOG_REPLY =
  "There are no open harvest batches with stock and future harvest dates right now. Please check back soon.";
const RATE_LIMIT_MESSAGE =
  "Too many requests. Please wait a moment and try again.";
const BUSY_MESSAGE =
  "The AI assistant is busy right now. Please try again in a minute.";
const UNAVAILABLE_MESSAGE =
  "The AI assistant is unavailable right now. Please try again later.";

interface BatchContext {
  id: string;
  title: string;
  crop: string;
  category: string;
  district: string;
  farm: string;
  harvestDate: string;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  availableKg: number;
  description: string;
}

interface RateLimitEntry {
  timestamps: number[];
}

function getApiStatus(error: unknown): number | undefined {
  if (error instanceof ApiError) {
    return error.status;
  }
  if (typeof error !== "object" || error === null) {
    return undefined;
  }
  if ("status" in error && typeof error.status === "number") {
    return error.status;
  }
  if ("statusCode" in error && typeof error.statusCode === "number") {
    return error.statusCode;
  }
  return undefined;
}

function isTimeout(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

function isQuotaExhausted(error: unknown): boolean {
  return (
    error instanceof Error &&
    /RESOURCE_EXHAUSTED|QUOTA_EXCEEDED/i.test(error.message)
  );
}

function toBatchContext(batch: {
  _id: { toString(): string };
  title: string;
  cropName: string;
  category: string;
  district: string;
  farmName: string;
  harvestDate: Date;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  availableKg: number;
  description: string;
}): BatchContext {
  return {
    id: batch._id.toString(),
    title: batch.title,
    crop: batch.cropName,
    category: batch.category,
    district: batch.district,
    farm: batch.farmName,
    harvestDate: batch.harvestDate.toISOString(),
    pricePerKg: batch.pricePerKg,
    minOrderKg: batch.minOrderKg,
    deliveryCharge: batch.deliveryCharge,
    availableKg: batch.availableKg,
    description: batch.description.slice(0, 160),
  };
}

export function createAiChatService(
  generator: GeminiGenerator,
  now: () => number = Date.now,
) {
  const rateLimits = new Map<string, RateLimitEntry>();

  function enforceRateLimit(buyerEmail: string, timestamp: number): void {
    const cutoff = timestamp - RATE_WINDOW_MS;
    const active = (rateLimits.get(buyerEmail)?.timestamps ?? []).filter(
      (requestTime) => requestTime > cutoff,
    );
    if (active.length >= RATE_LIMIT) {
      rateLimits.set(buyerEmail, { timestamps: active });
      throw new AppError(429, RATE_LIMIT_MESSAGE);
    }

    active.push(timestamp);
    rateLimits.delete(buyerEmail);
    rateLimits.set(buyerEmail, { timestamps: active });

    if (rateLimits.size > 5_000) {
      for (const [email, entry] of rateLimits) {
        if (entry.timestamps.every((requestTime) => requestTime <= cutoff)) {
          rateLimits.delete(email);
        }
      }
    }
  }

  return async function chat(input: AiChatInput, buyerEmail: string) {
    enforceRateLimit(buyerEmail, now());

    const batches = await Batch.find({
      status: "open",
      availableKg: { $gt: 0 },
      harvestDate: { $gt: new Date(now()) },
    })
      .select(
        "_id title cropName category district farmName harvestDate pricePerKg minOrderKg deliveryCharge availableKg description",
      )
      .sort({ harvestDate: 1, _id: 1 })
      .limit(MAX_CATALOG_BATCHES)
      .lean()
      .exec();

    if (batches.length === 0) {
      return { reply: EMPTY_CATALOG_REPLY };
    }

    const modelInput = JSON.stringify({
      question: input.message,
      liveBatchCatalog: batches.map(toBatchContext),
    });

    let generated: unknown;
    try {
      generated = await generator.generate(modelInput);
    } catch (error) {
      const status = getApiStatus(error);
      if (
        status === 429 ||
        status === 503 ||
        status === 504 ||
        isQuotaExhausted(error) ||
        isTimeout(error)
      ) {
        throw new AppError(503, BUSY_MESSAGE);
      }
      throw new AppError(502, UNAVAILABLE_MESSAGE);
    }

    if (
      typeof generated !== "string" ||
      generated.trim().length === 0 ||
      generated.trim().length > MAX_REPLY_LENGTH
    ) {
      throw new AppError(502, UNAVAILABLE_MESSAGE);
    }

    return { reply: generated.trim() };
  };
}
