"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useDashboardUser } from "@/components/dashboard/DashboardUserContext";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { FormField, getFieldAria } from "@/components/shared/FormField";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { apiFetch, isApiError, publicFetch } from "@/lib/api-client";
import { DISTRICTS_ALPHABETICAL } from "@/lib/districts";
import { getMinHarvestDateString } from "@/lib/format";
import { batchCreateSchema } from "@/lib/validators";
import type { BatchResponse, CropsResponse, CropView } from "@/types";

export function OperatorAddBatchClient() {
  const router = useRouter();
  const { user } = useDashboardUser();

  const [attempt, setAttempt] = React.useState(0);
  const [cropsState, setCropsState] = React.useState<{
    status: "loading" | "error" | "ready";
    crops: CropView[];
    error: string | null;
  }>({ status: "loading", crops: [], error: null });

  const [cropId, setCropId] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [image, setImage] = React.useState("");
  const [district, setDistrict] = React.useState<string>(user.district ?? "Rajshahi");
  const [harvestDate, setHarvestDate] = React.useState("");
  const [totalKg, setTotalKg] = React.useState("100");
  const [minOrderKg, setMinOrderKg] = React.useState("5");
  const [pricePerKg, setPricePerKg] = React.useState("");
  const [deliveryCharge, setDeliveryCharge] = React.useState("60");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pending, setPending] = React.useState(false);

  const minDate = React.useMemo(() => getMinHarvestDateString(), []);

  React.useEffect(() => {
    if (!user.isVerified) {
      return;
    }

    let cancelled = false;

    publicFetch<CropsResponse>("/api/crops")
      .then((res) => {
        if (cancelled) return;
        const activeCrops = res.crops.filter((c) => c.isActive);
        setCropsState({ status: "ready", crops: activeCrops, error: null });
        if (activeCrops.length > 0) {
          setCropId((current) => current || activeCrops[0]._id);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setCropsState({
          status: "error",
          crops: [],
          error: isApiError(err) ? err.message : "Could not load active crops.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [attempt, user.isVerified]);

  const cropsLoading = user.isVerified && cropsState.status === "loading";
  const { crops, error: cropsError } = cropsState;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user.isVerified || pending) return;

    const parsed = batchCreateSchema.safeParse({
      cropId,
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
      await apiFetch<BatchResponse>("/api/batches", {
        method: "POST",
        body: parsed.data,
      });
      toast.success("Harvest batch created");
      router.push("/dashboard/operator/my-batches");
    } catch (err: unknown) {
      if (isApiError(err)) {
        if (err.errors.length > 0) {
          const fieldErrors = Object.fromEntries(
            err.errors.map(({ field, message }) => [field, message]),
          );
          setErrors(fieldErrors);
        }
        toast.error(err.message);
      } else {
        toast.error("Could not create harvest batch.");
      }
    } finally {
      setPending(false);
    }
  }

  if (!user.isVerified) {
    return (
      <>
        <PageHeader
          title="Add batch"
          subtitle="List a new harvest for buyers to reserve before picking day."
          actions={
            <Link className="btn btn--outline" href="/dashboard/operator/my-batches">
              My batches
            </Link>
          }
        />
        <section className="dash-card" aria-label="Verification required">
          <div className="dash-card__body pt-4">
            <EmptyState
              icon={<ShieldAlert className="icon" aria-hidden="true" />}
              title="Account verification required"
              description="Only admin-verified operators can publish new harvest batches. Once your account is verified, this form will unlock automatically."
              action={
                <Link className="btn btn--outline" href="/dashboard/operator">
                  Back to overview
                </Link>
              }
            />
          </div>
        </section>
      </>
    );
  }

  if (cropsLoading) {
    return (
      <>
        <PageHeader
          title="Add batch"
          subtitle="List a new harvest for buyers to reserve before picking day."
        />
        <section className="dash-card" aria-busy="true" aria-label="Loading crops">
          <div className="dash-card__body space-y-3 pt-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="skeleton-line skeleton-line--wide" />
            ))}
          </div>
        </section>
      </>
    );
  }

  if (cropsError) {
    return (
      <>
        <PageHeader
          title="Add batch"
          subtitle="List a new harvest for buyers to reserve before picking day."
        />
        <ErrorState
          description={cropsError}
          onRetry={() => {
            setCropsState({ status: "loading", crops: [], error: null });
            setAttempt((n) => n + 1);
          }}
          homeHref="/dashboard/operator"
          homeLabel="Back to overview"
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Add batch"
        subtitle="List a new harvest for buyers to reserve before picking day."
        actions={
          <Link className="btn btn--outline" href="/dashboard/operator/my-batches">
            My batches
          </Link>
        }
      />

      <section className="dash-card" aria-label="Create harvest batch">
        <div className="dash-card__body pt-4">
          <form className="form-grid max-w-3xl" onSubmit={(e) => void handleSubmit(e)} noValidate>
            <FormField id="batch-operator-name" label="Operator">
              <input
                id="batch-operator-name"
                className="input"
                value={user.name}
                readOnly
                aria-readonly="true"
              />
            </FormField>

            <FormField id="batch-operator-farm" label="Farm / orchard">
              <input
                id="batch-operator-farm"
                className="input"
                value={user.farmName ?? "—"}
                readOnly
                aria-readonly="true"
              />
            </FormField>

            <FormField
              id="batch-operator-email"
              label="Operator email"
              className="field--full"
            >
              <input
                id="batch-operator-email"
                className="input"
                value={user.email}
                readOnly
                aria-readonly="true"
              />
            </FormField>

            <FormField id="batch-crop" label="Crop" error={errors.cropId}>
              <select
                id="batch-crop"
                className="select"
                value={cropId}
                onChange={(e) => setCropId(e.currentTarget.value)}
                {...getFieldAria("batch-crop", { error: errors.cropId })}
              >
                <option value="">Select an active crop</option>
                {crops.map((crop) => (
                  <option key={crop._id} value={crop._id}>
                    {crop.name} ({crop.category})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="batch-district" label="Origin district" error={errors.district}>
              <select
                id="batch-district"
                className="select"
                value={district}
                onChange={(e) => setDistrict(e.currentTarget.value)}
                {...getFieldAria("batch-district", { error: errors.district })}
              >
                <option value="">Choose a district</option>
                {DISTRICTS_ALPHABETICAL.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="batch-title"
              label="Batch title"
              error={errors.title}
              className="field--full"
              hint="4 to 120 characters, e.g. Rajshahi Himsagar Mango, early harvest."
            >
              <input
                id="batch-title"
                className="input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.currentTarget.value)}
                {...getFieldAria("batch-title", { hint: true, error: errors.title })}
              />
            </FormField>

            <FormField
              id="batch-image"
              label="Image URL"
              error={errors.image}
              className="field--full"
              hint="Direct http(s) link to a photo of this harvest."
            >
              <input
                id="batch-image"
                className="input"
                type="url"
                placeholder="https://..."
                value={image}
                onChange={(e) => setImage(e.currentTarget.value)}
                {...getFieldAria("batch-image", { hint: true, error: errors.image })}
              />
            </FormField>

            <FormField
              id="batch-harvest-date"
              label="Harvest date"
              error={errors.harvestDate}
              hint="Must be a future date (Asia/Dhaka)."
            >
              <input
                id="batch-harvest-date"
                className="input"
                type="date"
                min={minDate}
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.currentTarget.value)}
                {...getFieldAria("batch-harvest-date", {
                  hint: true,
                  error: errors.harvestDate,
                })}
              />
            </FormField>

            <FormField id="batch-total-kg" label="Total harvest (kg)" error={errors.totalKg}>
              <input
                id="batch-total-kg"
                className="input"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={totalKg}
                onChange={(e) => setTotalKg(e.currentTarget.value)}
                {...getFieldAria("batch-total-kg", { error: errors.totalKg })}
              />
            </FormField>

            <FormField id="batch-price" label="Price per kg (৳)" error={errors.pricePerKg}>
              <input
                id="batch-price"
                className="input"
                type="number"
                inputMode="decimal"
                min={0.01}
                step="0.01"
                value={pricePerKg}
                onChange={(e) => setPricePerKg(e.currentTarget.value)}
                {...getFieldAria("batch-price", { error: errors.pricePerKg })}
              />
            </FormField>

            <FormField id="batch-min-order" label="Minimum order (kg)" error={errors.minOrderKg}>
              <input
                id="batch-min-order"
                className="input"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={minOrderKg}
                onChange={(e) => setMinOrderKg(e.currentTarget.value)}
                {...getFieldAria("batch-min-order", { error: errors.minOrderKg })}
              />
            </FormField>

            <FormField
              id="batch-delivery"
              label="Flat delivery charge (৳)"
              error={errors.deliveryCharge}
            >
              <input
                id="batch-delivery"
                className="input"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={deliveryCharge}
                onChange={(e) => setDeliveryCharge(e.currentTarget.value)}
                {...getFieldAria("batch-delivery", { error: errors.deliveryCharge })}
              />
            </FormField>

            <FormField
              id="batch-description"
              label="Description"
              error={errors.description}
              className="field--full"
              hint="Describe ripeness, variety, packing and dispatch expectations (10–2000 characters)."
            >
              <textarea
                id="batch-description"
                className="textarea"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.currentTarget.value)}
                {...getFieldAria("batch-description", {
                  hint: true,
                  error: errors.description,
                })}
              />
            </FormField>

            <div className="field--full flex justify-end gap-2 pt-2">
              <Link className="btn btn--outline" href="/dashboard/operator/my-batches">
                Cancel
              </Link>
              <Button
                type="submit"
                variant="primary"
                loading={pending}
                loadingText="Publishing batch…"
              >
                Publish batch
              </Button>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
