"use client";

import { useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { buildLoginHref } from "@/lib/format";

/**
 * Sends an unauthenticated visitor to `/login?redirect=<current path>` once,
 * preserving the current internal pathname and query string.
 */
export function useLoginRedirect() {
  const router = useRouter();
  const lastTargetRef = useRef<string | null>(null);

  return useCallback(
    (options?: { force?: boolean }) => {
      const target = `${window.location.pathname}${window.location.search}`;
      if (!options?.force && lastTargetRef.current === target) {
        return;
      }
      lastTargetRef.current = target;
      router.replace(buildLoginHref(target));
    },
    [router],
  );
}
