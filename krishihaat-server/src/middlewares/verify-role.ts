import type { RequestHandler } from "express";
import type { Role } from "../lib/constants.js";
import { sendError } from "../lib/api-response.js";

function requireRole(
  expectedRole: Role,
  requireVerifiedOperator = false,
): RequestHandler {
  return (req, res, next) => {
    const user = req.dbUser;
    if (!user) {
      sendError(res, 401, "Unauthorized");
      return;
    }
    if (user.role !== expectedRole) {
      sendError(res, 403, "Forbidden");
      return;
    }
    if (requireVerifiedOperator && user.isVerified !== true) {
      sendError(res, 403, "Operator account is awaiting admin verification");
      return;
    }
    next();
  };
}

export const verifyUser = requireRole("user");
export const verifyOperator = requireRole("operator");
export const verifyVerifiedOperator = requireRole("operator", true);
export const verifyAdmin = requireRole("admin");
