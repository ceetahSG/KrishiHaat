import type { RequestHandler } from "express";
import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import type { JWTVerifyGetKey } from "jose";
import { User } from "../modules/user/user.model.js";
import { ROLES, type Role } from "../lib/constants.js";
import { sendError } from "../lib/api-response.js";
import { AppError, asyncHandler } from "../lib/errors.js";
import type { Env } from "../config/env.js";

interface TokenUser {
  id: string;
  email: string;
  role: unknown;
  isVerified: unknown;
  name?: string;
  emailVerified?: boolean;
  image?: string | null;
  phone?: string | null;
  district?: string | null;
  address?: string | null;
  farmName?: string | null;
}

export interface AuthMiddlewareDependencies {
  jwks?: JWTVerifyGetKey;
  findUserByEmail?: (email: string) => Promise<TokenUser | null>;
}

export type AuthMiddlewareConfig = Pick<Env, "BETTER_AUTH_URL">;

function isRole(value: unknown): value is Role {
  return typeof value === "string" && ROLES.some((role) => role === value);
}

function findBearerToken(authorization: string | undefined): string | null {
  if (!authorization) {
    return null;
  }

  const match = /^Bearer\s+(\S+)$/i.exec(authorization.trim());
  return match?.[1] ?? null;
}

async function findUserByEmail(email: string): Promise<TokenUser | null> {
  const user = await User.findOne({ email })
    .select(
      "_id email role isVerified name emailVerified image phone district address farmName",
    )
    .lean()
    .exec();

  if (!user) {
    return null;
  }

  return {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    name: user.name,
    emailVerified: user.emailVerified,
    image: user.image,
    phone: user.phone,
    district: user.district,
    address: user.address,
    farmName: user.farmName,
  };
}

export function createVerifyToken(
  config: AuthMiddlewareConfig,
  dependencies: AuthMiddlewareDependencies = {},
): RequestHandler {
  const jwks =
    dependencies.jwks ??
    createRemoteJWKSet(
      new URL(`${config.BETTER_AUTH_URL}/api/auth/jwks`),
    );
  const lookupUser = dependencies.findUserByEmail ?? findUserByEmail;

  return asyncHandler(async (req, res, next) => {
    const token = findBearerToken(req.get("authorization"));
    if (!token) {
      sendError(res, 401, "Unauthorized");
      return;
    }

    let payload;
    try {
      ({ payload } = await jwtVerify(token, jwks, {
        issuer: config.BETTER_AUTH_URL,
        audience: config.BETTER_AUTH_URL,
        algorithms: ["EdDSA"],
      }));
    } catch (error) {
      if (error instanceof errors.JWKSTimeout) {
        next(new AppError(503, "Authentication service unavailable"));
        return;
      }
      if (error instanceof errors.JOSEError) {
        sendError(res, 401, "Unauthorized");
        return;
      }
      next(error);
      return;
    }

    const subject = payload.sub;
    const email =
      typeof payload.email === "string"
        ? payload.email.trim().toLowerCase()
        : "";
    if (typeof subject !== "string" || subject.length === 0 || email.length === 0) {
      sendError(res, 401, "Unauthorized");
      return;
    }

    const user = await lookupUser(email);
    if (
      !user ||
      user.id !== subject ||
      user.email.trim().toLowerCase() !== email
    ) {
      sendError(res, 401, "Unauthorized");
      return;
    }
    if (!isRole(user.role)) {
      sendError(res, 403, "Forbidden");
      return;
    }

    req.user = { id: subject, email };
    req.dbUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified === true,
      name: user.name,
      emailVerified: user.emailVerified,
      image: user.image,
      phone: user.phone,
      district: user.district,
      address: user.address,
      farmName: user.farmName,
    };
    next();
  });
}
