"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { clearAccessToken } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";

/**
 * Shared logout action: clears the memory-only JWT cache, ends the Better Auth
 * session cookie, shows the standard toast and returns the visitor home.
 */
export function useLogout() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const logout = useCallback(async () => {
    if (pending) {
      return;
    }
    setPending(true);
    try {
      clearAccessToken();
      const result = await authClient.signOut();
      if (result?.error) {
        toast.error("Couldn't sign out", {
          description: result.error.message ?? "Please try again.",
        });
        return;
      }
      toast.success("Signed out", {
        description: "You've been logged out safely.",
      });
      router.replace("/");
      router.refresh();
    } catch {
      toast.error("Couldn't sign out", {
        description: "Check your connection and try again.",
      });
    } finally {
      setPending(false);
    }
  }, [pending, router]);

  return { logout, pending };
}
