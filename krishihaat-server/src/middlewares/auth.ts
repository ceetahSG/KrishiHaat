import type { Env } from "../config/env.js";
import {
  createVerifyToken,
  type AuthMiddlewareDependencies,
} from "./verify-token.js";
import {
  verifyAdmin,
  verifyOperator,
  verifyUser,
  verifyVerifiedOperator,
} from "./verify-role.js";

export function createAuthMiddlewares(
  config: Readonly<Pick<Env, "BETTER_AUTH_URL">>,
  dependencies: AuthMiddlewareDependencies = {},
) {
  return {
    verifyToken: createVerifyToken(config, dependencies),
    verifyUser,
    verifyOperator,
    verifyVerifiedOperator,
    verifyAdmin,
  };
}

export type AuthMiddlewares = ReturnType<typeof createAuthMiddlewares>;
