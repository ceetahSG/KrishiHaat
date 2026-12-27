"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/shared/ErrorState";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container section">
      <ErrorState
        description="We couldn't load this page right now. Check your connection and try again, or head back to the harvest."
        onRetry={reset}
      />
    </div>
  );
}
