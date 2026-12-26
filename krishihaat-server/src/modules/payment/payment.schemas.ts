import { z } from "zod";
import { PAYMENT_RESULT } from "../../lib/constants.js";

const page = z.coerce.number().int().min(1).safe().default(1);
const limit = z.coerce.number().int().min(1).max(100).default(20);

export const paymentListQuerySchema = z.object({
  status: z.enum(PAYMENT_RESULT).optional(),
  page,
  limit,
});

export type PaymentListQuery = z.infer<typeof paymentListQuerySchema>;
