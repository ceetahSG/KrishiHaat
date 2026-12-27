"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Users } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableScroll } from "@/components/shared/TableScroll";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { apiFetch, isApiError } from "@/lib/api-client";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminUsersResponse, UserMeResponse, UserSafe } from "@/types";

const PAGE_LIMIT = 10;

export function AdminUsersClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const roleParam = searchParams.get("role") ?? "";
  const activeRole = ROLES.includes(roleParam as Role)
    ? (roleParam as Role)
    : "";
  const pageParam = Number(searchParams.get("page") ?? "1");
  const currentPage =
    Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  const [attempt, setAttempt] = React.useState(0);
  const requestKey = `${activeRole}:${currentPage}:${attempt}`;
  const [state, setState] = React.useState<{
    key: string;
    users: UserSafe[];
    total: number;
    totalPages: number;
    error: string | null;
  }>({ key: "", users: [], total: 0, totalPages: 1, error: null });

  const [verifyTarget, setVerifyTarget] = React.useState<UserSafe | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(currentPage),
      limit: String(PAGE_LIMIT),
    });
    if (activeRole) params.set("role", activeRole);

    apiFetch<AdminUsersResponse>(`/api/admin/users?${params.toString()}`)
      .then((res) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            users: res.users,
            total: res.total,
            totalPages: Math.max(1, res.totalPages),
            error: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            users: [],
            total: 0,
            totalPages: 1,
            error: isApiError(err) ? err.message : "Could not load users.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeRole, currentPage, requestKey]);

  const loading = state.key !== requestKey;
  const { users, total, totalPages, error } = state;

  function buildHref(nextRole: string, nextPage: number): string {
    const params = new URLSearchParams();
    if (nextRole) params.set("role", nextRole);
    if (nextPage > 1) params.set("page", String(nextPage));
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  async function handleConfirmVerify() {
    if (!verifyTarget) return;
    const nextVerified = !verifyTarget.isVerified;
    try {
      await apiFetch<UserMeResponse>(
        `/api/admin/users/${verifyTarget._id}/verify`,
        {
          method: "PATCH",
          body: { isVerified: nextVerified },
        },
      );
      toast.success(
        nextVerified ? "Operator verified" : "Operator verification removed",
      );
      setVerifyTarget(null);
      setAttempt((n) => n + 1);
    } catch (err: unknown) {
      toast.error(
        isApiError(err) ? err.message : "Could not update verification.",
      );
      throw err;
    }
  }

  return (
    <>
      <PageHeader
        title="Users & operators"
        subtitle="Inspect registered accounts and verify farm operators."
      />

      <section className="dash-card" aria-label="Users list">
        <div className="dash-card__head">
          <div className="toolbar" role="group" aria-label="Filter users by role">
            <button
              type="button"
              className={cn("chip", activeRole === "" && "is-active")}
              aria-pressed={activeRole === ""}
              onClick={() => router.push(buildHref("", 1))}
            >
              All
            </button>
            {ROLES.map((role) => (
              <button
                key={role}
                type="button"
                className={cn("chip", activeRole === role && "is-active")}
                aria-pressed={activeRole === role}
                onClick={() => router.push(buildHref(role, 1))}
              >
                {ROLE_LABELS[role]}
              </button>
            ))}
          </div>
        </div>

        <div className="dash-card__body">
          {loading ? (
            <div className="space-y-3 py-4" aria-busy="true" aria-label="Loading users">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton-line skeleton-line--wide" />
              ))}
            </div>
          ) : error ? (
            <ErrorState
              description={error}
              onRetry={() => setAttempt((n) => n + 1)}
              homeHref="/dashboard/admin"
              homeLabel="Back to overview"
            />
          ) : users.length === 0 ? (
            <EmptyState
              icon={<Users className="icon" aria-hidden="true" />}
              title="No users found."
              description="Try clearing the role filter to view all registered accounts."
              action={
                activeRole ? (
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => router.push(buildHref("", 1))}
                  >
                    Show all users
                  </button>
                ) : undefined
              }
            />
          ) : (
            <>
              <TableScroll label="Users and operators">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Role</th>
                      <th>Contact &amp; location</th>
                      <th>Verification</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <UserAvatar name={u.name} image={u.image} />
                            <div className="min-w-0">
                              <div className="font-semibold text-harvest-ink">
                                {u.name}
                              </div>
                              <div className="text-xs text-harvest-ink-faint">
                                {u.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="dash-role-tag">{ROLE_LABELS[u.role]}</span>
                        </td>
                        <td>
                          <div className="text-sm text-harvest-ink">
                            {u.farmName ? `${u.farmName} · ` : ""}
                            {u.district ?? "—"}
                          </div>
                          <div className="text-xs text-harvest-ink-faint">
                            {u.phone ?? "No phone"}
                          </div>
                        </td>
                        <td>
                          {u.role === "operator" ? (
                            <StatusBadge
                              tone={u.isVerified ? "success" : "warn"}
                              label={u.isVerified ? "Verified" : "Pending"}
                            />
                          ) : (
                            <span className="text-xs text-harvest-ink-faint">—</span>
                          )}
                        </td>
                        <td>{formatDate(u.createdAt)}</td>
                        <td>
                          {u.role === "operator" ? (
                            <button
                              type="button"
                              className={cn(
                                "btn btn--sm",
                                u.isVerified ? "btn--outline" : "btn--primary",
                              )}
                              onClick={() => setVerifyTarget(u)}
                            >
                              {u.isVerified ? "Unverify" : "Verify operator"}
                            </button>
                          ) : (
                            <span className="text-xs text-harvest-ink-faint">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>

              {totalPages > 1 ? (
                <div className="pt-4">
                  <Pagination
                    page={currentPage}
                    totalPages={totalPages}
                    getPageHref={(page) => buildHref(activeRole, page)}
                    summary={`Showing ${users.length} of ${total} users`}
                  />
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(verifyTarget)}
        onOpenChange={(open) => {
          if (!open) setVerifyTarget(null);
        }}
        title={
          verifyTarget?.isVerified
            ? "Remove operator verification?"
            : "Verify operator account?"
        }
        description={
          verifyTarget
            ? verifyTarget.isVerified
              ? `Unverifying ${verifyTarget.name} immediately blocks them from creating or modifying harvest batches.`
              : `Verifying ${verifyTarget.name} (${verifyTarget.farmName ?? "Operator"}) allows them to publish and manage harvest batches.`
            : ""
        }
        confirmLabel={
          verifyTarget?.isVerified ? "Unverify" : "Verify operator"
        }
        destructive={verifyTarget?.isVerified === true}
        onConfirm={handleConfirmVerify}
      />
    </>
  );
}
