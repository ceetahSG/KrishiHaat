"use client";

import * as React from "react";
import { Pencil, Plus, Sprout, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { FormField, getFieldAria } from "@/components/shared/FormField";
import { PageHeader } from "@/components/shared/PageHeader";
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
import { CROP_CATEGORIES, type CropCategory } from "@/lib/constants";
import { cropCreateSchema, cropUpdateSchema } from "@/lib/validators";
import type {
  AdminCropsResponse,
  AdminCropView,
  ApiMessageResponse,
  CropResponse,
} from "@/types";

export function AdminCropsClient() {
  const [attempt, setAttempt] = React.useState(0);
  const [state, setState] = React.useState<{
    status: "loading" | "error" | "ready";
    crops: AdminCropView[];
    error: string | null;
  }>({ status: "loading", crops: [], error: null });

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<AdminCropView | null>(null);
  const [toggleTarget, setToggleTarget] = React.useState<AdminCropView | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<AdminCropView | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    apiFetch<AdminCropsResponse>("/api/admin/crops")
      .then((res) => {
        if (!cancelled) {
          setState({ status: "ready", crops: res.crops, error: null });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({
            status: "error",
            crops: [],
            error: isApiError(err) ? err.message : "Could not load crops.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const loading = state.status === "loading";
  const { crops, error } = state;

  async function handleConfirmToggle() {
    if (!toggleTarget) return;
    const nextActive = !toggleTarget.isActive;
    try {
      await apiFetch<CropResponse>(`/api/crops/${toggleTarget._id}`, {
        method: "PATCH",
        body: { isActive: nextActive },
      });
      toast.success(nextActive ? "Crop activated" : "Crop deactivated");
      setToggleTarget(null);
      setAttempt((n) => n + 1);
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : "Could not update crop.");
      throw err;
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await apiFetch<ApiMessageResponse>(`/api/crops/${deleteTarget._id}`, {
        method: "DELETE",
      });
      toast.success("Crop deleted");
      setDeleteTarget(null);
      setAttempt((n) => n + 1);
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : "Could not delete crop.");
      throw err;
    }
  }

  return (
    <>
      <PageHeader
        title="Crop catalog"
        subtitle="Manage supported crops, seasons and availability for new batches."
        actions={
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="icon" aria-hidden="true" />
            Add crop
          </Button>
        }
      />

      <section className="dash-card" aria-label="Crop catalog">
        <div className="dash-card__body pt-4">
          {loading ? (
            <div className="space-y-3 py-4" aria-busy="true" aria-label="Loading crops">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton-line skeleton-line--wide" />
              ))}
            </div>
          ) : error ? (
            <ErrorState
              description={error}
              onRetry={() => {
                setState({ status: "loading", crops: [], error: null });
                setAttempt((n) => n + 1);
              }}
              homeHref="/dashboard/admin"
              homeLabel="Back to overview"
            />
          ) : crops.length === 0 ? (
            <EmptyState
              icon={<Sprout className="icon" aria-hidden="true" />}
              title="No crops in the catalog yet."
              description="Add a crop so verified operators can select it when creating harvest batches."
              action={
                <Button variant="primary" onClick={() => setCreateOpen(true)}>
                  Add crop
                </Button>
              }
            />
          ) : (
            <TableScroll label="Crop catalog">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Crop</th>
                    <th>Category</th>
                    <th>Season</th>
                    <th>Batches</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {crops.map((crop) => {
                    const canDelete = crop.batchCount === 0;
                    return (
                      <tr key={crop._id}>
                        <td>
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={crop.image}
                              alt=""
                              className="size-11 shrink-0 rounded-[10px] border border-harvest-chaff-soft object-cover"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-harvest-ink">
                                {crop.name}
                              </div>
                              <div className="max-w-xs truncate text-xs text-harvest-ink-faint">
                                {crop.description}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{crop.category}</td>
                        <td>{crop.season}</td>
                        <td className="tabular-nums">{crop.batchCount}</td>
                        <td>
                          <StatusBadge
                            tone={crop.isActive ? "open" : "neutral"}
                            label={crop.isActive ? "Active" : "Inactive"}
                          />
                        </td>
                        <td>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              className="btn btn--outline btn--sm"
                              onClick={() => setEditTarget(crop)}
                            >
                              <Pencil className="icon icon--sm" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn--outline btn--sm"
                              onClick={() => setToggleTarget(crop)}
                            >
                              {crop.isActive ? "Deactivate" : "Activate"}
                            </button>
                            <button
                              type="button"
                              className="btn btn--outline btn--sm text-harvest-danger"
                              disabled={!canDelete}
                              title={
                                canDelete
                                  ? "Delete crop"
                                  : `Used by ${crop.batchCount} batch(es); deactivate instead`
                              }
                              onClick={() => setDeleteTarget(crop)}
                            >
                              <Trash2 className="icon icon--sm" aria-hidden="true" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableScroll>
          )}
        </div>
      </section>

      {createOpen ? (
        <CropFormDialog
          mode="create"
          onClose={() => setCreateOpen(false)}
          onSaved={() => {
            setCreateOpen(false);
            setAttempt((n) => n + 1);
          }}
        />
      ) : null}

      {editTarget ? (
        <CropFormDialog
          key={editTarget._id}
          mode="edit"
          crop={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => {
            setEditTarget(null);
            setAttempt((n) => n + 1);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onOpenChange={(open) => {
          if (!open) setToggleTarget(null);
        }}
        title={
          toggleTarget?.isActive ? "Deactivate crop?" : "Activate crop?"
        }
        description={
          toggleTarget
            ? toggleTarget.isActive
              ? `Deactivating "${toggleTarget.name}" hides it from new batch creation while keeping existing batches intact.`
              : `Activating "${toggleTarget.name}" makes it available for operators creating new batches.`
            : ""
        }
        confirmLabel={toggleTarget?.isActive ? "Deactivate" : "Activate"}
        onConfirm={handleConfirmToggle}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete crop?"
        description={
          deleteTarget
            ? `This permanently deletes "${deleteTarget.name}" from the catalog.`
            : ""
        }
        confirmLabel="Delete crop"
        destructive
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}

function CropFormDialog({
  mode,
  crop,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  crop?: AdminCropView;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = React.useState(crop?.name ?? "");
  const [category, setCategory] = React.useState<CropCategory>(
    crop?.category ?? "Fruit",
  );
  const [season, setSeason] = React.useState(crop?.season ?? "");
  const [image, setImage] = React.useState(crop?.image ?? "");
  const [description, setDescription] = React.useState(crop?.description ?? "");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const schema = mode === "create" ? cropCreateSchema : cropUpdateSchema;
    const parsed = schema.safeParse({
      name,
      category,
      season,
      image,
      description,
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
      if (mode === "create") {
        await apiFetch<CropResponse>("/api/crops", {
          method: "POST",
          body: parsed.data,
        });
        toast.success("Crop added");
      } else if (crop) {
        await apiFetch<CropResponse>(`/api/crops/${crop._id}`, {
          method: "PATCH",
          body: parsed.data,
        });
        toast.success("Crop updated");
      }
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
        toast.error("Could not save crop.");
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add crop" : "Edit crop"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Add a new crop to the KrishiHaat catalog."
              : `Update catalog details for ${crop?.name ?? "this crop"}.`}
          </DialogDescription>
        </DialogHeader>

        <form className="form-grid" onSubmit={(e) => void handleSubmit(e)} noValidate>
          <FormField id="crop-name" label="Crop name" error={errors.name}>
            <input
              id="crop-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
              {...getFieldAria("crop-name", { error: errors.name })}
            />
          </FormField>

          <FormField id="crop-category" label="Category" error={errors.category}>
            <select
              id="crop-category"
              className="select"
              value={category}
              onChange={(e) => setCategory(e.currentTarget.value as CropCategory)}
              {...getFieldAria("crop-category", { error: errors.category })}
            >
              {CROP_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="crop-season" label="Season" error={errors.season}>
            <input
              id="crop-season"
              className="input"
              placeholder="e.g. May to July"
              value={season}
              onChange={(e) => setSeason(e.currentTarget.value)}
              {...getFieldAria("crop-season", { error: errors.season })}
            />
          </FormField>

          <FormField id="crop-image" label="Image URL" error={errors.image}>
            <input
              id="crop-image"
              className="input"
              type="url"
              placeholder="https://..."
              value={image}
              onChange={(e) => setImage(e.currentTarget.value)}
              {...getFieldAria("crop-image", { error: errors.image })}
            />
          </FormField>

          <FormField
            id="crop-description"
            label="Description"
            error={errors.description}
            className="field--full"
          >
            <textarea
              id="crop-description"
              className="textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.currentTarget.value)}
              {...getFieldAria("crop-description", { error: errors.description })}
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
              {mode === "create" ? "Add crop" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
