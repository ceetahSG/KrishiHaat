"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Moves focus to `<main id="main">` after client-side pathname changes, without
 * stealing focus on query-string updates (filters, pagination).
 */
export function RouteChangeFocus() {
  const pathname = usePathname();
  const previousPath = useRef<string | null>(null);

  useEffect(() => {
    if (previousPath.current === null) {
      previousPath.current = pathname;
      return;
    }
    if (previousPath.current === pathname) {
      return;
    }
    previousPath.current = pathname;
    const main = document.getElementById("main");
    main?.focus({ preventScroll: true });
  }, [pathname]);

  return null;
}
