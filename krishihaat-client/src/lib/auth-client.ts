"use client";

import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { getApiBaseUrl } from "@/lib/config";

/**
 * Single Better Auth client instance for the app.
 *
 * - `credentials: "include"` sends the Better Auth session cookie so
 *   `authClient.token()` can mint a short-lived Bearer JWT.
 * - Additional user fields mirror the server's `additionalFields` so session
 *   reads and sign-up payloads are typed without duplicating literals.
 * - No session token is ever persisted in localStorage or sessionStorage.
 */
export const authClient = createAuthClient({
  baseURL: getApiBaseUrl(),
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    jwtClient(),
    inferAdditionalFields({
      user: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: true,
        },
        phone: {
          type: "string",
          required: false,
          input: true,
        },
        district: {
          type: "string",
          required: false,
          input: true,
        },
        address: {
          type: "string",
          required: false,
          input: true,
        },
        farmName: {
          type: "string",
          required: false,
          input: true,
        },
        isVerified: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
      },
    }),
  ],
});

export type AuthSession = typeof authClient.$Infer.Session;
export type AuthSessionUser = AuthSession["user"];

export const {
  signIn,
  signUp,
  signOut,
  useSession,
  updateUser,
  getSession,
} = authClient;
