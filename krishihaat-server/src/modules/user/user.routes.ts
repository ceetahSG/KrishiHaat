import { Router } from "express";
import { sendSuccess } from "../../lib/api-response.js";
import { AppError, asyncHandler } from "../../lib/errors.js";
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
        .select(
          "_id name email image role phone district address farmName isVerified emailVerified createdAt updatedAt",
        )
        .lean()
        .exec();

      if (!user) {
        throw new AppError(401, "Unauthorized");
      }

      sendSuccess(res, {
        user: {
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
        },
      });
    }),
  );

  return router;
}
