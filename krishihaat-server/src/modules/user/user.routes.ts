import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { sendSuccess } from "../../lib/api-response.js";
import { ROLES } from "../../lib/constants.js";
import { AppError, asyncHandler } from "../../lib/errors.js";
import { objectIdSchema } from "../../lib/validation.js";
import type { AuthMiddlewares } from "../../middlewares/auth.js";
import { User } from "./user.model.js";

function toIsoString(value: Date | string | null | undefined): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  return new Date(0).toISOString();
}

const USER_SAFE_SELECT =
  "_id name email image role phone district address farmName isVerified emailVerified createdAt updatedAt";

function toUserSafe(user: {
  _id: Types.ObjectId;
  name: string;
  email: string;
  image?: string | null;
  role?: string | null;
  phone?: string | null;
  district?: string | null;
  address?: string | null;
  farmName?: string | null;
  isVerified?: boolean | null;
  emailVerified?: boolean | null;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
}) {
  return {
    _id: user._id.toString(),
    name: user.name,
    email: user.email,
    image: user.image ?? null,
    role: user.role ?? "user",
    phone: user.phone ?? null,
    district: user.district ?? null,
    address: user.address ?? null,
    farmName: user.farmName ?? null,
    isVerified: user.isVerified === true,
    emailVerified: user.emailVerified === true,
    createdAt: toIsoString(user.createdAt),
    updatedAt: toIsoString(user.updatedAt),
  };
}

const adminUsersQuerySchema = z.object({
  role: z.enum(ROLES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const verifyOperatorBodySchema = z.object({
  isVerified: z.boolean({ error: "isVerified must be a boolean" }),
});

export function createUserRouter(auth: AuthMiddlewares): Router {
  const router = Router();

  router.get(
    "/me",
    auth.verifyToken,
    asyncHandler(async (req, res) => {
      const email = req.dbUser?.email ?? req.user?.email;
      if (!email) {
        throw new AppError(401, "Unauthorized");
      }

      const user = await User.findOne({ email: email.trim().toLowerCase() })
        .select(USER_SAFE_SELECT)
        .lean()
        .exec();

      if (!user) {
        throw new AppError(401, "Unauthorized");
      }

      sendSuccess(res, { user: toUserSafe(user) });
    }),
  );

  return router;
}

export function createAdminUserRouter(auth: AuthMiddlewares): Router {
  const router = Router();

  router.get(
    "/",
    auth.verifyToken,
    auth.verifyAdmin,
    asyncHandler(async (req, res) => {
      const parsed = adminUsersQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throw new AppError(400, "Invalid query parameters");
      }
      const { role, page, limit } = parsed.data;
      const filter = role ? { role } : {};
      const skip = (page - 1) * limit;

      const [users, total] = await Promise.all([
        User.find(filter)
          .select(USER_SAFE_SELECT)
          .sort({ createdAt: -1, _id: -1 })
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
        User.countDocuments(filter).exec(),
      ]);

      sendSuccess(res, {
        users: users.map(toUserSafe),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    }),
  );

  router.patch(
    "/:id/verify",
    auth.verifyToken,
    auth.verifyAdmin,
    asyncHandler(async (req, res) => {
      const idParse = objectIdSchema.safeParse(req.params.id);
      if (!idParse.success) {
        throw new AppError(404, "User not found");
      }
      const bodyParse = verifyOperatorBodySchema.safeParse(req.body);
      if (!bodyParse.success) {
        throw new AppError(400, "isVerified must be a boolean");
      }

      const targetId = new Types.ObjectId(idParse.data);
      const existing = await User.findById(targetId)
        .select(USER_SAFE_SELECT)
        .lean()
        .exec();

      if (!existing) {
        throw new AppError(404, "User not found");
      }
      if (existing.role !== "operator") {
        throw new AppError(400, "Only operator accounts can be verified");
      }

      await User.updateOne(
        { _id: targetId, role: "operator" },
        { $set: { isVerified: bodyParse.data.isVerified } },
      ).exec();

      const updated = await User.findById(targetId)
        .select(USER_SAFE_SELECT)
        .lean()
        .exec();

      if (!updated) {
        throw new AppError(404, "User not found");
      }

      sendSuccess(res, { user: toUserSafe(updated) });
    }),
  );

  return router;
}
