import { z } from "zod";
import {
  MAX_DELIVERY_CHARGE,
  MAX_KG,
  MAX_PRICE_PER_KG,
} from "@/lib/constants";
import { DISTRICTS } from "@/lib/districts";

/* --------------------------- Shared primitives -------------------------- */

export const PASSWORD_POLICY_PATTERN = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;
export const PASSWORD_POLICY_MESSAGE =
  "Password must be at least 6 characters and include at least one uppercase and one lowercase letter";

/** Accepts +8801XXXXXXXXX, 8801XXXXXXXXX or 01XXXXXXXXX before storage. */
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
  return (
    Number.isFinite(value) &&
    Math.abs(value * 100 - Math.round(value * 100)) < 1e-8
  );
}

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .max(254, "Email is too long")
  .email("Enter a valid email address")
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(1, "Password is required")
  .max(128, "Password must be at most 128 characters")
  .regex(PASSWORD_POLICY_PATTERN, PASSWORD_POLICY_MESSAGE);

const nameField = z
  .string()
  .trim()
  .min(2, "Name must be between 2 and 80 characters")
  .max(80, "Name must be between 2 and 80 characters");

const bdPhoneField = z
  .string()
  .trim()
  .max(14, "Enter a valid Bangladesh mobile number")
  .regex(BD_PHONE_INPUT_PATTERN, "Enter a valid Bangladesh mobile number")
  .transform((value) => normalizeBdPhone(value) ?? value);

const imageUrlField = z
  .string()
  .trim()
  .max(500, "Image must be a valid http(s) URL of at most 500 characters")
  .refine(
    isValidHttpUrl,
    "Image must be a valid http(s) URL of at most 500 characters",
  );

const optionalPhoneField = z
  .string()
  .trim()
  .max(14, "Enter a valid Bangladesh mobile number")
  .refine(
    (value) => value === "" || BD_PHONE_INPUT_PATTERN.test(value),
    "Enter a valid Bangladesh mobile number",
  )
  .transform((value) => (value === "" ? "" : normalizeBdPhone(value) ?? value));

const optionalDistrictField = z
  .string()
  .refine(
    (value) => value === "" || (DISTRICTS as readonly string[]).includes(value),
    "Select a district from the list",
  );

/* ------------------------------ Date helpers ---------------------------- */

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

export function isValidDateOnly(value: string): boolean {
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

/** Today's calendar date in Asia/Dhaka as `YYYY-MM-DD`. */
export function dhakaToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

/** Converts a `YYYY-MM-DD` date to end-of-day Asia/Dhaka (23:59:59.999). */
export function toDhakaEndOfDay(value: string): Date {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) {
    return new Date(Number.NaN);
  }
  return new Date(
    Date.UTC(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      23,
      59,
      59,
      999,
    ) - DHAKA_OFFSET_MS,
  );
}

/* -------------------------------- Auth ---------------------------------- */

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: nameField,
    email: emailSchema,
    password: passwordSchema,
    phone: bdPhoneField,
    district: z.enum(DISTRICTS, { error: "Select your district" }),
    role: z.enum(["user", "operator"]),
    farmName: z
      .string()
      .trim()
      .max(80, "Farm name must be at most 80 characters")
      .optional()
      .default(""),
  })
  .superRefine((value, ctx) => {
    if (value.role === "operator" && !value.farmName) {
      ctx.addIssue({
        code: "custom",
        path: ["farmName"],
        message: "Farm name is required for operator accounts",
      });
    }
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const updateProfileSchema = z.object({
  name: nameField,
  image: z
    .string()
    .trim()
    .max(500, "Image must be a valid http(s) URL of at most 500 characters")
    .refine(
      (value) => value === "" || isValidHttpUrl(value),
      "Image must be a valid http(s) URL of at most 500 characters",
    ),
  phone: optionalPhoneField,
  district: optionalDistrictField,
  address: z
    .string()
    .trim()
    .max(300, "Address must be at most 300 characters"),
  farmName: z
    .string()
    .trim()
    .max(80, "Farm name must be at most 80 characters"),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/* ------------------------------- Batches -------------------------------- */

const harvestDateField = z
  .string()
  .min(1, "Harvest date is required")
  .refine(isValidDateOnly, "Harvest date must be a valid YYYY-MM-DD date")
  .refine(
    (value) => isValidDateOnly(value) && value > dhakaToday(),
    "Harvest date must be a future date",
  );

const titleField = z
  .string()
  .trim()
  .min(4, "Title must be between 4 and 120 characters")
  .max(120, "Title must be between 4 and 120 characters");

const batchDescriptionField = z
  .string()
  .trim()
  .min(10, "Description must be between 10 and 2000 characters")
  .max(2000, "Description must be between 10 and 2000 characters");

const totalKgField = z
  .number({ error: "Enter total kg as a number" })
  .int("Total kg must be a whole number")
  .min(1, "Total kg must be at least 1")
  .max(MAX_KG, "Total kg cannot exceed 1,000,000");

const pricePerKgField = z
  .number({ error: "Enter price per kg as a number" })
  .gt(0, "Price per kg must be greater than 0")
  .max(MAX_PRICE_PER_KG, "Price per kg cannot exceed 1,000,000")
  .refine(hasAtMostTwoDecimals, "Price must have at most two decimal places");

const minOrderKgField = z
  .number({ error: "Enter minimum order kg as a number" })
  .int("Minimum order must be a whole number")
  .min(1, "Minimum order must be at least 1 kg")
  .max(MAX_KG, "Minimum order cannot exceed 1,000,000 kg");

const deliveryChargeField = z
  .number({ error: "Enter delivery charge as a number" })
  .min(0, "Delivery charge cannot be negative")
  .max(MAX_DELIVERY_CHARGE, "Delivery charge cannot exceed 100,000")
  .refine(
    hasAtMostTwoDecimals,
    "Delivery charge must have at most two decimal places",
  );

const batchFields = {
  cropId: objectIdSchema,
  title: titleField,
  description: batchDescriptionField,
  image: imageUrlField,
  district: z.enum(DISTRICTS, { error: "Select a district" }),
  harvestDate: harvestDateField,
  totalKg: totalKgField,
  pricePerKg: pricePerKgField,
  minOrderKg: minOrderKgField,
  deliveryCharge: deliveryChargeField,
};

export const batchCreateSchema = z
  .object(batchFields)
  .superRefine((value, ctx) => {
    if (value.minOrderKg > value.totalKg) {
      ctx.addIssue({
        code: "custom",
        path: ["minOrderKg"],
        message: "Minimum order kg cannot exceed total kg",
      });
    }
  });
export type BatchCreateInput = z.infer<typeof batchCreateSchema>;

export const batchUpdateSchema = z
  .object({
    cropId: batchFields.cropId.optional(),
    title: batchFields.title.optional(),
    description: batchFields.description.optional(),
    image: batchFields.image.optional(),
    district: batchFields.district.optional(),
    harvestDate: batchFields.harvestDate.optional(),
    totalKg: batchFields.totalKg.optional(),
    pricePerKg: batchFields.pricePerKg.optional(),
    minOrderKg: batchFields.minOrderKg.optional(),
    deliveryCharge: batchFields.deliveryCharge.optional(),
  })
  .superRefine((value, ctx) => {
    if (Object.keys(value).length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "At least one batch field must be provided",
      });
    }
    if (
      value.minOrderKg !== undefined &&
      value.totalKg !== undefined &&
      value.minOrderKg > value.totalKg
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["minOrderKg"],
        message: "Minimum order kg cannot exceed total kg",
      });
    }
  });
export type BatchUpdateInput = z.infer<typeof batchUpdateSchema>;

export const batchStatusSchema = z.object({
  status: z.enum(["dispatched", "delivered", "cancelled"]),
});
export type BatchStatusInput = z.infer<typeof batchStatusSchema>;

/* -------------------------------- Orders -------------------------------- */

export const createOrderSchema = z.object({
  batchId: objectIdSchema,
  quantityKg: z
    .number({ error: "Enter a quantity in whole kilograms" })
    .int("Whole kilograms only — no fractions")
    .min(1, "Enter a quantity in whole kilograms")
    .max(MAX_KG, "Quantity cannot exceed 1,000,000 kg"),
  buyerPhone: bdPhoneField,
  deliveryDistrict: z.enum(DISTRICTS, { error: "Select a district" }),
  deliveryAddress: z
    .string()
    .trim()
    .min(5, "Delivery address must be between 5 and 300 characters")
    .max(300, "Delivery address must be between 5 and 300 characters"),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

/* -------------------------------- Crops --------------------------------- */

const cropFields = {
  name: z
    .string()
    .trim()
    .min(2, "Crop name must be between 2 and 80 characters")
    .max(80, "Crop name must be between 2 and 80 characters"),
  category: z.enum(
    [
      "Fruit",
      "Vegetable",
      "Rice & Grain",
      "Fish",
      "Honey & Dairy",
      "Spice",
    ],
    { error: "Select a category" },
  ),
  image: imageUrlField,
  season: z
    .string()
    .trim()
    .min(1, "Season is required")
    .max(80, "Season must be at most 80 characters"),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(500, "Description must be at most 500 characters"),
  isActive: z.boolean(),
};

export const cropCreateSchema = z.object({
  ...cropFields,
  isActive: cropFields.isActive.optional().default(true),
});
export type CropCreateInput = z.infer<typeof cropCreateSchema>;

export const cropUpdateSchema = z
  .object({
    name: cropFields.name.optional(),
    category: cropFields.category.optional(),
    image: cropFields.image.optional(),
    season: cropFields.season.optional(),
    description: cropFields.description.optional(),
    isActive: cropFields.isActive.optional(),
  })
  .superRefine((value, ctx) => {
    if (Object.keys(value).length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "At least one crop field must be provided",
      });
    }
  });
export type CropUpdateInput = z.infer<typeof cropUpdateSchema>;

/* --------------------------- Admin & AI forms --------------------------- */

export const verifyOperatorSchema = z.object({
  isVerified: z.boolean(),
});

export const aiChatSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Write a message first")
    .max(500, "Message must be at most 500 characters"),
});
export type AiChatInput = z.infer<typeof aiChatSchema>;
