import { z } from "zod";
import { MAX_KG, ORDER_STATUS } from "../../lib/constants.js";
import { DISTRICTS } from "../../lib/districts.js";
import { normalizeBdPhone, BD_PHONE_INPUT_PATTERN, objectIdSchema } from "../../lib/validation.js";

export const createOrderSchema = z.object({
  batchId: objectIdSchema,
  quantityKg: z.number().int().min(1).max(MAX_KG),
  buyerPhone: z
    .string()
    .trim()
    .max(14)
    .regex(BD_PHONE_INPUT_PATTERN, "Enter a valid Bangladesh mobile number")
    .transform((value) => normalizeBdPhone(value) ?? value),
  deliveryDistrict: z.enum(DISTRICTS),
  deliveryAddress: z.string().trim().min(5).max(300),
});

const page = z.coerce.number().int().min(1).safe().default(1);
const limit = z.coerce.number().int().min(1).max(100).default(20);

export const orderListQuerySchema = z.object({
  status: z.enum(ORDER_STATUS).optional(),
  page,
  limit,
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
