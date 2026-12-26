import { z } from "zod";
import { BATCH_STATUS, CROP_CATEGORIES, MAX_DELIVERY_CHARGE, MAX_KG, MAX_PRICE_PER_KG } from "../../lib/constants.js";
import { DISTRICTS } from "../../lib/districts.js";
import { objectIdSchema, hasAtMostTwoDecimals, isValidHttpUrl } from "../../lib/validation.js";

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

function isValidDateOnly(value: string): boolean {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function dhakaToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function toDhakaEndOfDay(value: string): Date {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) {
    return new Date(Number.NaN);
  }
  return new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 23, 59, 59, 999) -
      DHAKA_OFFSET_MS,
  );
}

const harvestDateSchema = z
  .string()
  .refine(isValidDateOnly, "Harvest date must be a valid YYYY-MM-DD date")
  .refine((value) => value > dhakaToday(), "Harvest date must be a future date")
  .transform(toDhakaEndOfDay);

const cropId = objectIdSchema;
const title = z.string().trim().min(4).max(120);
const description = z.string().trim().min(10).max(2000);
const image = z
  .string()
  .trim()
  .max(500)
  .refine(isValidHttpUrl, "Image must be a valid http(s) URL of at most 500 characters");
const district = z.enum(DISTRICTS);
const totalKg = z.number().int().min(1).max(MAX_KG);
const pricePerKg = z
  .number()
  .gt(0)
  .max(MAX_PRICE_PER_KG)
  .refine(hasAtMostTwoDecimals, "Price must have at most two decimal places");
const minOrderKg = z.number().int().min(1).max(MAX_KG);
const deliveryCharge = z
  .number()
  .min(0)
  .max(MAX_DELIVERY_CHARGE)
  .refine(hasAtMostTwoDecimals, "Delivery charge must have at most two decimal places");

const editableBatchFields = {
  cropId,
  title,
  description,
  image,
  district,
  harvestDate: harvestDateSchema,
  totalKg,
  pricePerKg,
  minOrderKg,
  deliveryCharge,
};

export const batchCreateSchema = z
  .object(editableBatchFields)
  .refine((value) => value.minOrderKg <= value.totalKg, {
    path: ["minOrderKg"],
    message: "Minimum order kg cannot exceed total kg",
  });

export const batchUpdateSchema = z
  .object({
    cropId: editableBatchFields.cropId.optional(),
    title: editableBatchFields.title.optional(),
    description: editableBatchFields.description.optional(),
    image: editableBatchFields.image.optional(),
    district: editableBatchFields.district.optional(),
    harvestDate: editableBatchFields.harvestDate.optional(),
    totalKg: editableBatchFields.totalKg.optional(),
    pricePerKg: editableBatchFields.pricePerKg.optional(),
    minOrderKg: editableBatchFields.minOrderKg.optional(),
    deliveryCharge: editableBatchFields.deliveryCharge.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one batch field must be provided",
  });

export const batchStatusSchema = z.object({
  status: z.enum(["dispatched", "delivered", "cancelled"]),
});

const page = z.coerce.number().int().min(1).safe().default(1);
const publicLimit = z.coerce.number().int().min(1).max(50).default(9);
const managementLimit = z.coerce.number().int().min(1).max(100).default(20);

export const publicBatchListSchema = z.object({
  search: z.string().trim().min(1).max(80).optional(),
  category: z.enum(CROP_CATEGORIES).optional(),
  district: z.enum(DISTRICTS).optional(),
  sort: z
    .enum(["harvestDate-asc", "price-asc", "price-desc", "newest"])
    .default("harvestDate-asc"),
  inStock: z.enum(["true", "false"]).transform((value) => value === "true").default(false),
  page,
  limit: publicLimit,
});

export const managementBatchListSchema = z.object({
  status: z.enum(BATCH_STATUS).optional(),
  page,
  limit: managementLimit,
});

export type BatchCreateInput = z.infer<typeof batchCreateSchema>;
export type BatchUpdateInput = z.infer<typeof batchUpdateSchema>;
export type BatchStatusInput = z.infer<typeof batchStatusSchema>;
export type PublicBatchListInput = z.infer<typeof publicBatchListSchema>;
export type ManagementBatchListInput = z.infer<typeof managementBatchListSchema>;
