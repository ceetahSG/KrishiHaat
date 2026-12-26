import type { Request, RequestHandler } from "express";
import { sendSuccess } from "../../lib/api-response.js";
import { AppError, asyncHandler } from "../../lib/errors.js";
import {
  batchCreateSchema,
  batchStatusSchema,
  batchUpdateSchema,
  managementBatchListSchema,
  publicBatchListSchema,
} from "./batch.schemas.js";
import {
  createBatch,
  deleteBatch,
  getPublicBatch,
  getOperatorBatchOrders,
  listAdminBatches,
  listOperatorBatches,
  listPublicBatches,
  updateBatch,
  updateBatchStatus,
} from "./batch.service.js";

function operatorIdentity(req: Request) {
  if (!req.dbUser) {
    throw new AppError(401, "Unauthorized");
  }
  return req.dbUser;
}

function routeId(req: Request): string {
  const id = req.params.id;
  return typeof id === "string" ? id : "";
}

export const listPublic: RequestHandler = asyncHandler(async (req, res) => {
  const query = publicBatchListSchema.parse(req.query);
  sendSuccess(res, await listPublicBatches(query));
});

export const getPublic: RequestHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, { batch: await getPublicBatch(routeId(req)) });
});

export const listOperator: RequestHandler = asyncHandler(async (req, res) => {
  const query = managementBatchListSchema.parse(req.query);
  const { email } = operatorIdentity(req);
  sendSuccess(res, await listOperatorBatches(email, query));
});

export const listAdmin: RequestHandler = asyncHandler(async (req, res) => {
  const query = managementBatchListSchema.parse(req.query);
  sendSuccess(res, await listAdminBatches(query));
});

export const listBatchOrders: RequestHandler = asyncHandler(async (req, res) => {
  const { email } = operatorIdentity(req);
  sendSuccess(
    res,
    await getOperatorBatchOrders(routeId(req), email),
  );
});

export const create: RequestHandler = asyncHandler(async (req, res) => {
  const input = batchCreateSchema.parse(req.body);
  sendSuccess(res, { batch: await createBatch(input, operatorIdentity(req)) }, 201);
});

export const update: RequestHandler = asyncHandler(async (req, res) => {
  const input = batchUpdateSchema.parse(req.body);
  const { email } = operatorIdentity(req);
  sendSuccess(res, {
    batch: await updateBatch(routeId(req), email, input),
  });
});

export const remove: RequestHandler = asyncHandler(async (req, res) => {
  const { email } = operatorIdentity(req);
  await deleteBatch(routeId(req), email);
  sendSuccess(res, { message: "Batch deleted" });
});

export const updateStatus: RequestHandler = asyncHandler(async (req, res) => {
  const input = batchStatusSchema.parse(req.body);
  const { email } = operatorIdentity(req);
  sendSuccess(res, await updateBatchStatus(routeId(req), email, input));
});
