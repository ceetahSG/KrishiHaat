"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Layers, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDashboardUser } from "@/components/dashboard/DashboardUserContext";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { FormField, getFieldAria } from "@/components/shared/FormField";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableScroll } from "@/components/shared/TableScroll";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiFetch, isApiError } from "@/lib/api-client";
import { BATCH_STATUSES, type BatchStatus } from "@/lib/constants";
import { DISTRICTS_ALPHABETICAL } from "@/lib/districts";
import {
  formatDate,
  formatKg,
  formatTaka,
  getMinHarvestDateString,
} from "@/lib/format";
import { getBatchDisplayBadge } from "@/lib/status";
import { cn } from "@/lib/utils";
import { batchUpdateSchema } from "@/lib/validators";
import type {
  ApiMessageResponse,
  BatchResponse,
  BatchStatusUpdateResponse,
  BatchView,
  OperatorBatchesResponse,
} from "@/types";

const PAGE_LIMIT = 10;

const STATUS_LABELS: Record<BatchStatus, string> = {
  open: "Open",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

type TransitionTarget = "dispatched" | "delivered" | "cancelled";

function getValidTransitions(status: BatchStatus): TransitionTarget[] {
  if (status === "open") return ["dispatched", "cancelled"];
  if (status === "dispatched") return ["delivered"];
  return [];
}

const TRANSITION_LABELS: Record<TransitionTarget, string> = {
  dispatched: "Mark dispatched",
  delivered: "Mark delivered",
  cancelled: "Cancel batch",
};

export function OperatorMyBatchesClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useDashboardUser();

  const statusParam = searchParams.get("status") ?? "";
  const activeStatus = BATCH_STATUSES.includes(statusParam as BatchStatus)
    ? (statusParam as BatchStatus)
    : "";
  const pageParam = Number(searchParams.get("page") ?? "1");
  const currentPage =
    Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  const [attempt, setAttempt] = React.useState(0);
  const requestKey = `${activeStatus}:${currentPage}:${attempt}`;
  const [state, setState] = React.useState<{
    key: string;
    batches: BatchView[];
    total: number;
    totalPages: number;
    error: string | null;
  }>({ key: "", batches: [], total: 0, totalPages: 1, error: null });

  const [deleteTarget, setDeleteTarget] = React.useState<BatchView | null>(null);
  const [statusTarget, setStatusTarget] = React.useState<{
    batch: BatchView;
    nextStatus: TransitionTarget;
  } | null>(null);
  const [editTarget, setEditTarget] = React.useState<BatchView | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(currentPage),
      limit: String(PAGE_LIMIT),
    });
    if (activeStatus) params.set("status", activeStatus);

    apiFetch<OperatorBatchesResponse>(`/api/operator/batches?${params.toString()}`)
      .then((res) => {
        if (cancelled) return;
        setState({
          key: requestKey,
          batches: res.batches,
          total: res.total,
          totalPages: Math.max(1, res.totalPages),
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          key: requestKey,
          batches: [],
          total: 0,
          totalPages: 1,
          error: isApiError(err)
            ? err.message
            : "Could not load your harvest batches.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [activeStatus, currentPage, requestKey]);

  const loading = state.key !== requestKey;
  const { batches, total, totalPages, error } = state;

  function buildHref(nextStatus: string, nextPage: number): string {
    const params = new URLSearchParams();
    if (nextStatus) params.set("status", nextStatus);
    if (nextPage > 1) params.set("page", String(nextPage));
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await apiFetch<ApiMessageResponse>(`/api/batches/${deleteTarget._id}`, {
        method: "DELETE",
      });
      toast.success("Batch deleted");
      setDeleteTarget(null);
      setAttempt((n) => n + 1);
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : "Could not delete batch.");
      throw err;
    }
  }

  async function handleConfirmStatus() {
    if (!statusTarget) return;
    const { batch, nextStatus } = statusTarget;
    try {
      const res = await apiFetch<BatchStatusUpdateResponse>(
        `/api/batches/${batch._id}/status`,
        {
          method: "PATCH",
          body: { status: nextStatus },
        },
      );
      toast.success(
        `Batch marked ${nextStatus}${res.ordersUpdated > 0 ? ` (${res.ordersUpdated} orders updated)` : ""}`,
      );
      setStatusTarget(null);
      setAttempt((n) => n + 1);
    } catch (err: unknown) {
      toast.error(
        isApiError(err) ? err.message : "Could not update batch status.",
      );
      throw err;
    }
  }

  return (
    <>
      <PageHeader
        title="My batches"
        subtitle="Manage stock, status and incoming pre-orders for each harvest."
        actions={
          user.isVerified ? (
            <Link className="btn btn--primary" href="/dashboard/operator/add-batch">
              Add batch
            </Link>
          ) : (
            <button type="button" className="btn btn--primary" disabled>
              Add batch
            </button>
          )
        }
      />

      <section className="dash-card" aria-label="My batches">
        <div className="dash-card__head">
          <div className="toolbar" role="group" aria-label="Filter batches by status">
            <button
              type="button"
              className={cn("chip", activeStatus === "" && "is-active")}
              aria-pressed={activeStatus === ""}
              onClick={() => router.push(buildHref("", 1))}
            >
              All
            </button>
            {BATCH_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                className={cn("chip", activeStatus === status && "is-active")}
                aria-pressed={activeStatus === status}
                onClick={() => router.push(buildHref(status, 1))}
              >
                {STATUS_LABELS[status]}
              </button>
            ))}
          </div>
        </div>

        <div className="dash-card__body">
          {loading ? (
            <div className="space-y-3 py-4" aria-busy="true" aria-label="Loading batches">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton-line skeleton-line--wide" />
              ))}
            </div>
          ) : error ? (
            <ErrorState
              description={error}
              onRetry={() => setAttempt((n) => n + 1)}
              homeHref="/dashboard/operator"
              homeLabel="Back to overview"
            />
          ) : batches.length === 0 ? (
            <EmptyState
              icon={<Layers className="icon" aria-hidden="true" />}
              title={
                activeStatus
                  ? `No ${STATUS_LABELS[activeStatus].toLowerCase()} batches.`
                  : "No batches yet."
              }
              description="Once you list a harvest batch, its sold kilograms, price and status will appear here."
              action={
                activeStatus ? (
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => router.push(buildHref("", 1))}
                  >
                    Show all batches
                  </button>
                ) : user.isVerified ? (
                  <Link
                    className="btn btn--outline"
                    href="/dashboard/operator/add-batch"
                  >
                    Add batch
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <>
              <TableScroll label="My harvest batches">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Batch</th>
                      <th>Harvest date</th>
                      <th>Stock</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batches.map((batch) => {
                      const badge = getBatchDisplayBadge(batch);
                      const transitions = user.isVerified
                        ? getValidTransitions(batch.status)
                        : [];
                      const canEdit = user.isVerified && batch.status === "open";
                      const canDelete = user.isVerified && batch.soldKg === 0;

                      return (
                        <tr key={batch._id}>
                          <td>
                            <div className="flex items-center gap-3">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={batch.image}
                                alt=""
                                className="size-11 shrink-0 rounded-[10px] border border-harvest-chaff-soft object-cover"
                              />
                              <div className="min-w-0">
                                <Link
                                  href={`/dashboard/operator/my-batches/${batch._id}`}
                                  className="block truncate font-semibold text-harvest-forest hover:underline"
                                >
                                  {batch.title}
                                </Link>
                                <span className="text-xs text-harvest-ink-faint">
                                  {batch.cropName} · {batch.district}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td>{formatDate(batch.harvestDate)}</td>
                          <td className="tabular-nums">
                            <div>
                              {formatKg(batch.availableKg)} left of{" "}
                              {formatKg(batch.totalKg)}
                            </div>
                            <div className="text-xs text-harvest-ink-faint">
                              {formatKg(batch.soldKg)} sold
                            </div>
                          </td>
                          <td className="tabular-nums font-semibold">
                            {formatTaka(batch.pricePerKg)} / kg
                          </td>
                          <td>
                            <StatusBadge tone={badge.tone} label={badge.label} />
                          </td>
                          <td>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Link
                                href={`/dashboard/operator/my-batches/${batch._id}`}
                                className="btn btn--outline btn--sm"
                              >
                                View orders
                              </Link>
                              {canEdit ? (
                                <button
                                  type="button"
                                  className="btn btn--outline btn--sm"
                                  aria-label={`Edit ${batch.title}`}
                                  onClick={() => setEditTarget(batch)}
                                >
                                  <Pencil className="icon icon--sm" aria-hidden="true" />
                                  Edit
                                </button>
                              ) : null}
                              {transitions.map((nextStatus) => (
                                <button
                                  key={nextStatus}
                                  type="button"
                                  className={cn(
                                    "btn btn--sm",
                                    nextStatus === "cancelled"
                                      ? "btn--outline text-harvest-danger"
                                      : "btn--primary",
                                  )}
                                  onClick={() =>
                                    setStatusTarget({ batch, nextStatus })
                                  }
                                >
                                  {TRANSITION_LABELS[nextStatus]}
                                </button>
                              ))}
                              {canDelete ? (
                                <button
                                  type="button"
                                  className="btn btn--outline btn--sm text-harvest-danger"
                                  aria-label={`Delete ${batch.title}`}
                                  onClick={() => setDeleteTarget(batch)}
                                >
                                  <Trash2 className="icon icon--sm" aria-hidden="true" />
                                  Delete
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableScroll>

              {totalPages > 1 ? (
                <div className="pt-4">
                  <Pagination
                    page={currentPage}
                    totalPages={totalPages}
                    getPageHref={(page) => buildHref(activeStatus, page)}
                    summary={`Showing ${batches.length} of ${total} batches`}
                  />
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete harvest batch?"
        description={
          deleteTarget
            ? `This permanently removes "${deleteTarget.title}". Only batches with zero sold kilograms can be deleted.`
            : ""
        }
        confirmLabel="Delete batch"
        destructive
        onConfirm={handleConfirmDelete}
      />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null);
        }}
        title={
          statusTarget
            ? `${TRANSITION_LABELS[statusTarget.nextStatus]}?`
            : "Update status"
        }
        description={
          statusTarget
            ? statusTarget.nextStatus === "cancelled"
              ? `Cancelling "${statusTarget.batch.title}" closes it to new orders and marks paid orders as refund pending.`
              : `Updating "${statusTarget.batch.title}" to ${statusTarget.nextStatus} will also update its confirmed orders.`
            : ""
        }
        confirmLabel={
          statusTarget ? TRANSITION_LABELS[statusTarget.nextStatus] : "Confirm"
        }
        destructive={statusTarget?.nextStatus === "cancelled"}
        onConfirm={handleConfirmStatus}
      />

      {editTarget ? (
        <EditBatchDialog
          key={editTarget._id}
          batch={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => {
            setEditTarget(null);
            setAttempt((n) => n + 1);
          }}
        />
      ) : null}
    </>
  );
}

function EditBatchDialog({
  batch,
  onClose,
  onSaved,
}: {
  batch: BatchView;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = React.useState(batch.title);
  const [description, setDescription] = React.useState(batch.description);
  const [image, setImage] = React.useState(batch.image);
  const [district, setDistrict] = React.useState(batch.district);
  const [harvestDate, setHarvestDate] = React.useState(
    batch.harvestDate.slice(0, 10),
  );
  const [totalKg, setTotalKg] = React.useState(String(batch.totalKg));
  const [pricePerKg, setPricePerKg] = React.useState(String(batch.pricePerKg));
  const [minOrderKg, setMinOrderKg] = React.useState(String(batch.minOrderKg));
  const [deliveryCharge, setDeliveryCharge] = React.useState(
    String(batch.deliveryCharge),
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pending, setPending] = React.useState(false);

  const minDate = React.useMemo(() => getMinHarvestDateString(), []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const parsed = batchUpdateSchema.safeParse({
      title,
      description,
      image,
      district,
      harvestDate,
      totalKg: Number(totalKg),
      pricePerKg: Number(pricePerKg),
      minOrderKg: Number(minOrderKg),
      deliveryCharge: Number(deliveryCharge),
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setPending(true);

    try {
      await apiFetch<BatchResponse>(`/api/batches/${batch._id}`, {
        method: "PATCH",
        body: parsed.data,
      });
      toast.success("Batch updated");
      onSaved();
    } catch (err: unknown) {
      if (isApiError(err)) {
        if (err.errors.length > 0) {
          setErrors(
            Object.fromEntries(
              err.errors.map(({ field, message }) => [field, message]),
            ),
          );
        }
        toast.error(err.message);
      } else {
        toast.error("Could not update batch.");
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit harvest batch</DialogTitle>
          <DialogDescription>
            Update details for {batch.title}.
          </DialogDescription>
        </DialogHeader>

        <form className="form-grid" onSubmit={(e) => void handleSubmit(e)} noValidate>
          <FormField
            id="edit-title"
            label="Batch title"
            error={errors.title}
            className="field--full"
          >
            <input
              id="edit-title"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.currentTarget.value)}
              {...getFieldAria("edit-title", { error: errors.title })}
            />
          </FormField>

          <FormField id="edit-district" label="District" error={errors.district}>
            <select
              id="edit-district"
              className="select"
              value={district}
              onChange={(e) => setDistrict(e.currentTarget.value as typeof district)}
              {...getFieldAria("edit-district", { error: errors.district })}
            >
              {DISTRICTS_ALPHABETICAL.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="edit-harvest-date" label="Harvest date" error={errors.harvestDate}>
            <input
              id="edit-harvest-date"
              className="input"
              type="date"
              min={minDate}
              value={harvestDate}
              onChange={(e) => setHarvestDate(e.currentTarget.value)}
              {...getFieldAria("edit-harvest-date", { error: errors.harvestDate })}
            />
          </FormField>

          <FormField id="edit-total-kg" label="Total kg" error={errors.totalKg}>
            <input
              id="edit-total-kg"
              className="input"
              type="number"
              min={1}
              step={1}
              value={totalKg}
              onChange={(e) => setTotalKg(e.currentTarget.value)}
              {...getFieldAria("edit-total-kg", { error: errors.totalKg })}
            />
          </FormField>

          <FormField id="edit-price" label="Price per kg (৳)" error={errors.pricePerKg}>
            <input
              id="edit-price"
              className="input"
              type="number"
              min={0.01}
              step="0.01"
              value={pricePerKg}
              onChange={(e) => setPricePerKg(e.currentTarget.value)}
              {...getFieldAria("edit-price", { error: errors.pricePerKg })}
            />
          </FormField>

          <FormField id="edit-min-order" label="Minimum order (kg)" error={errors.minOrderKg}>
            <input
              id="edit-min-order"
              className="input"
              type="number"
              min={1}
              step={1}
              value={minOrderKg}
              onChange={(e) => setMinOrderKg(e.currentTarget.value)}
              {...getFieldAria("edit-min-order", { error: errors.minOrderKg })}
            />
          </FormField>

          <FormField id="edit-delivery" label="Delivery charge (৳)" error={errors.deliveryCharge}>
            <input
              id="edit-delivery"
              className="input"
              type="number"
              min={0}
              step="0.01"
              value={deliveryCharge}
              onChange={(e) => setDeliveryCharge(e.currentTarget.value)}
              {...getFieldAria("edit-delivery", { error: errors.deliveryCharge })}
            />
          </FormField>

          <FormField
            id="edit-image"
            label="Image URL"
            error={errors.image}
            className="field--full"
          >
            <input
              id="edit-image"
              className="input"
              type="url"
              value={image}
              onChange={(e) => setImage(e.currentTarget.value)}
              {...getFieldAria("edit-image", { error: errors.image })}
            />
          </FormField>

          <FormField
            id="edit-description"
            label="Description"
            error={errors.description}
            className="field--full"
          >
            <textarea
              id="edit-description"
              className="textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.currentTarget.value)}
              {...getFieldAria("edit-description", { error: errors.description })}
            />
          </FormField>

          <DialogFooter className="field--full pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={pending}
              loadingText="Saving…"
            >
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
