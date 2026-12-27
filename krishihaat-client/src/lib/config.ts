/**
 * Runtime configuration derived from build-time public environment variables.
 *
 * Only `NEXT_PUBLIC_API_URL` belongs in the browser bundle. Never read server
 * secrets here — anything referenced in client code is inlined by Next.js.
 */

const FALLBACK_API_URL = "http://localhost:5000";

let cachedApiBaseUrl: string | null = null;

/**
 * Returns the validated API origin (scheme + host + optional port, no trailing
 * slash). Throws early with a useful message if the env var is malformed.
 */
export function getApiBaseUrl(): string {
  if (cachedApiBaseUrl) {
    return cachedApiBaseUrl;
  }

  const raw = (process.env.NEXT_PUBLIC_API_URL ?? "").trim() || FALLBACK_API_URL;

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(
      "NEXT_PUBLIC_API_URL must be an absolute http(s) URL, for example http://localhost:5000",
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_API_URL must use http or https");
  }

  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error(
      "NEXT_PUBLIC_API_URL must be an origin without credentials, query or hash",
    );
  }

  if (parsed.pathname !== "/" && parsed.pathname !== "") {
    throw new Error(
      "NEXT_PUBLIC_API_URL must be an origin without a path or trailing slash",
    );
  }

  cachedApiBaseUrl = parsed.origin;
  return cachedApiBaseUrl;
}

/** Builds an absolute API URL from a relative `/api/...` path. */
export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  return `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}
