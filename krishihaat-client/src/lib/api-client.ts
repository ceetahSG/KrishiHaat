import { apiUrl } from "@/lib/config";
import type { ApiErrorPayload, FieldError } from "@/types";

const TOKEN_REFRESH_SKEW_MS = 60_000;
const TOKEN_FALLBACK_TTL_MS = 5 * 60_000;

interface TokenCacheEntry {
  token: string;
  expiresAt: number;
}

/** Memory-only JWT cache. Never written to localStorage or sessionStorage. */
let tokenCache: TokenCacheEntry | null = null;

export class ApiError extends Error {
  readonly status: number;
  readonly errors: FieldError[];
  readonly payload?: unknown;

  constructor(
    status: number,
    message: string,
    errors: FieldError[] = [],
    payload?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.payload = payload;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** Clears the in-memory access token (call on logout or 401). */
export function clearAccessToken(): void {
  tokenCache = null;
}

function decodeJwtExpiryMs(token: string): number | null {
  try {
    const segment = token.split(".")[1];
    if (!segment) {
      return null;
    }
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json =
      typeof atob === "function"
        ? atob(padded)
        : Buffer.from(padded, "base64").toString("utf8");
    const payload = JSON.parse(json) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

interface TokenEndpointResult {
  data?: { token?: string | null } | null;
  token?: string | null;
  error?: unknown;
}

/**
 * Returns a valid Bearer JWT from `GET /api/auth/token`, cached in memory until
 * 60 seconds before its `exp`. Pass `forceRefresh` after a 401 to mint one fresh
 * token before retrying.
 */
export async function getAccessToken(options?: {
  forceRefresh?: boolean;
}): Promise<string | null> {
  const now = Date.now();

  if (
    !options?.forceRefresh &&
    tokenCache &&
    tokenCache.expiresAt - TOKEN_REFRESH_SKEW_MS > now
  ) {
    return tokenCache.token;
  }

  try {
    const { authClient } = await import("@/lib/auth-client");
    const result = (await authClient.token()) as unknown as TokenEndpointResult;
    const token = result?.data?.token ?? result?.token ?? null;

    if (result?.error || !token) {
      tokenCache = null;
      return null;
    }

    const expMs = decodeJwtExpiryMs(token);
    tokenCache = {
      token,
      expiresAt: expMs ?? now + TOKEN_FALLBACK_TTL_MS,
    };
    return token;
  } catch {
    tokenCache = null;
    return null;
  }
}

function isRawBody(body: unknown): body is BodyInit {
  if (typeof body === "string") {
    return true;
  }
  if (typeof FormData !== "undefined" && body instanceof FormData) {
    return true;
  }
  if (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) {
    return true;
  }
  if (typeof Blob !== "undefined" && body instanceof Blob) {
    return true;
  }
  if (typeof ArrayBuffer !== "undefined" && body instanceof ArrayBuffer) {
    return true;
  }
  return typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView(body);
}

function prepareBody(body: unknown): { body: BodyInit | undefined; isJson: boolean } {
  if (body === undefined || body === null) {
    return { body: undefined, isJson: false };
  }
  if (isRawBody(body)) {
    return { body, isJson: false };
  }
  return { body: JSON.stringify(body), isJson: true };
}

async function readResponsePayload(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) {
    return undefined;
  }
  const text = await response.text();
  if (!text) {
    return undefined;
  }
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }
  return text;
}

function fallbackMessageFor(status: number): string {
  switch (status) {
    case 400:
      return "Please check the highlighted fields and try again.";
    case 401:
      return "Your session has expired. Please log in again.";
    case 403:
      return "You don't have permission to do that.";
    case 404:
      return "We couldn't find what you were looking for.";
    case 409:
      return "That action conflicts with the current state. Please refresh and try again.";
    case 429:
      return "Too many requests. Please wait a moment and try again.";
    case 502:
      return "The payment gateway is unavailable. Please try again.";
    case 503:
      return "The service is busy right now. Please try again in a minute.";
    default:
      return status >= 500
        ? "Something went wrong on our side. Please try again."
        : "The request could not be completed.";
  }
}

function parseFieldErrors(value: unknown): FieldError[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as { field?: unknown }).field === "string" &&
      typeof (item as { message?: unknown }).message === "string"
    ) {
      return [
        {
          field: (item as { field: string }).field,
          message: (item as { message: string }).message,
        },
      ];
    }
    return [];
  });
}

function toApiError(status: number, payload: unknown): ApiError {
  if (payload && typeof payload === "object") {
    const record = payload as Partial<ApiErrorPayload> & Record<string, unknown>;
    const message =
      typeof record.message === "string" && record.message.trim()
        ? record.message
        : fallbackMessageFor(status);
    return new ApiError(status, message, parseFieldErrors(record.errors), payload);
  }

  if (
    typeof payload === "string" &&
    payload.trim() &&
    !payload.trimStart().startsWith("<")
  ) {
    const trimmed = payload.trim();
    return new ApiError(
      status,
      trimmed.length <= 300 ? trimmed : fallbackMessageFor(status),
    );
  }

  return new ApiError(status, fallbackMessageFor(status));
}

async function request<T>(
  path: string,
  options: ApiFetchOptions,
  bearerToken: string | null,
): Promise<T> {
  const { body, headers: rawHeaders, ...init } = options;
  const { body: preparedBody, isJson } = prepareBody(body);
  const headers = new Headers(rawHeaders);
  headers.set("Accept", "application/json");

  if (isJson) {
    headers.set("Content-Type", "application/json");
  }
  if (bearerToken) {
    headers.set("Authorization", `Bearer ${bearerToken}`);
  }

  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      ...init,
      headers,
      body: preparedBody,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(
      0,
      "We couldn't reach the server. Check your connection and try again.",
    );
  }

  const payload = await readResponsePayload(response);

  if (!response.ok) {
    throw toApiError(response.status, payload);
  }

  if (
    payload &&
    typeof payload === "object" &&
    (payload as { success?: unknown }).success === false
  ) {
    throw toApiError(response.status, payload);
  }

  return payload as T;
}

export type ApiFetchOptions = Omit<RequestInit, "body" | "headers"> & {
  body?: unknown;
  headers?: HeadersInit;
};

/**
 * Authenticated fetch for protected `/api/*` endpoints.
 *
 * Attaches `Authorization: Bearer <jwt>` and JSON headers, and on the first 401
 * clears the cached JWT, requests one fresh token, and retries once. A second
 * 401 (or a failed refresh) propagates as `ApiError` with status 401 so route
 * guards can redirect to login.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const token = await getAccessToken();
  try {
    return await request<T>(path, options, token);
  } catch (error) {
    if (!isApiError(error) || error.status !== 401) {
      throw error;
    }

    clearAccessToken();
    const refreshed = await getAccessToken({ forceRefresh: true });
    if (!refreshed) {
      throw error;
    }

    try {
      return await request<T>(path, options, refreshed);
    } catch (retryError) {
      if (isApiError(retryError) && retryError.status === 401) {
        clearAccessToken();
      }
      throw retryError;
    }
  }
}

/**
 * Public fetch for unauthenticated endpoints. Never attaches a Bearer token or
 * credentials, and is safe to call from Server Components (supports Next's
 * `next` and `cache` fetch options).
 */
export async function publicFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  return request<T>(path, { ...options, credentials: "omit" }, null);
}
