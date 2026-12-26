import type { Request, RequestHandler } from "express";
import { sendSuccess } from "../../lib/api-response.js";
import { asyncHandler } from "../../lib/errors.js";
import { cropCreateSchema, cropUpdateSchema } from "./crop.schemas.js";
import {
  createCrop,
  deleteCrop,
  listActiveCrops,
  listAdminCrops,
  updateCrop,
} from "./crop.service.js";

function routeId(req: Request): string {
  const id = req.params.id;
  return typeof id === "string" ? id : "";
}

export const listActive: RequestHandler = asyncHandler(async (_req, res) => {
  sendSuccess(res, { crops: await listActiveCrops() });
});

export const listAdmin: RequestHandler = asyncHandler(async (_req, res) => {
  sendSuccess(res, { crops: await listAdminCrops() });
});

export const create: RequestHandler = asyncHandler(async (req, res) => {
  const input = cropCreateSchema.parse(req.body);
  sendSuccess(res, { crop: await createCrop(input) }, 201);
});

export const update: RequestHandler = asyncHandler(async (req, res) => {
  const input = cropUpdateSchema.parse(req.body);
  sendSuccess(res, { crop: await updateCrop(routeId(req), input) });
});

export const remove: RequestHandler = asyncHandler(async (req, res) => {
  await deleteCrop(routeId(req));
  sendSuccess(res, { message: "Crop deleted" });
});
