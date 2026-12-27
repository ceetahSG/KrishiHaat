"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useLoginRedirect } from "@/components/auth/use-login-redirect";
import { Button } from "@/components/ui/button";
import { apiFetch, clearAccessToken, isApiError } from "@/lib/api-client";
import type { UserMeResponse, UserSafe } from "@/types";

type GateState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; user: UserSafe };

export interface FreshUserGateProps {
  children: (user: UserSafe, refreshUser: () => Promise<void>) => React.ReactNode;
  skeleton?: React.ReactNode;
}

/**
 * Loads the authoritative account record from `GET /api/users/me` after the
 * Better Auth session is known. Never trusts a role cached in client storage;
 * a 401 redirects to login, other errors offer a retry without logging out.
 */
export function FreshUserGate({
  children,
  skeleton = null,
}: FreshUserGateProps) {
  const redirectToLogin = useLoginRedirect();
  const [state, setState] = React.useState<GateState>({ status: "loading" });
  const [attempt, setAttempt] = React.useState(0);

  const refreshUser = React.useCallback(async () => {
    try {
      const response = await apiFetch<UserMeResponse>("/api/users/me");
      setState({ status: "ready", user: response.user });
    } catch (error) {
      if (isApiError(error) && error.status === 401) {
        clearAccessToken();
        redirectToLogin({ force: true });
        return;
      }
      const message = isApiError(error)
        ? error.message
        : "We couldn't refresh your account.";
      toast.error(message);
      throw error;
    }
  }, [redirectToLogin]);

  React.useEffect(() => {
    let cancelled = false;

    apiFetch<UserMeResponse>("/api/users/me")
      .then((response) => {
        if (!cancelled) {
          setState({ status: "ready", user: response.user });
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (isApiError(error) && error.status === 401) {
          clearAccessToken();
          redirectToLogin({ force: true });
          return;
        }
        const message = isApiError(error)
          ? error.message
          : "We couldn't load your account.";
        setState({ status: "error", message });
        toast.error(message);
      });

    return () => {
      cancelled = true;
    };
  }, [attempt, redirectToLogin]);

  if (state.status === "loading") {
    return <>{skeleton}</>;
  }

  if (state.status === "error") {
    return (
      <div className="container section" role="alert">
        <div className="mx-auto flex max-w-lg flex-col items-start gap-3 rounded-[20px] border border-harvest-chaff bg-harvest-cotton p-6 shadow-[var(--shadow-xs)]">
          <p className="eyebrow mb-0">Account unavailable</p>
          <h1 className="t-display-sm !text-[clamp(1.6rem,1.25rem+1.2vw,2.1rem)]">
            We couldn&apos;t load your account.
          </h1>
          <p className="text-sm leading-relaxed text-harvest-ink-soft">
            {state.message}
          </p>
          <Button
            variant="primary"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            <RotateCcw className="icon" aria-hidden="true" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return <>{children(state.user, refreshUser)}</>;
}
