import { z } from "zod";
import { CROP_CATEGORIES } from "../../lib/constants.js";
import { isValidHttpUrl } from "../../lib/validation.js";

const cropFields = {
  name: z.string().trim().min(2).max(80),
  category: z.enum(CROP_CATEGORIES),
  image: z
    .string()
    .trim()
    .max(500)
    .refine(isValidHttpUrl, "Image must be a valid http(s) URL of at most 500 characters"),
  season: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(500),
  isActive: z.boolean(),
};

export const cropCreateSchema = z
  .object(cropFields)
  .extend({ isActive: cropFields.isActive.optional().default(true) });

export const cropUpdateSchema = z
  .object({
    name: cropFields.name.optional(),
    category: cropFields.category.optional(),
    image: cropFields.image.optional(),
    season: cropFields.season.optional(),
    description: cropFields.description.optional(),
    isActive: cropFields.isActive.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one crop field must be provided",
  });

export type CropCreateInput = z.infer<typeof cropCreateSchema>;
export type CropUpdateInput = z.infer<typeof cropUpdateSchema>;
