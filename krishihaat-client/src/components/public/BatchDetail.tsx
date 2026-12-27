"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  CreditCard,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { BatchDisplayBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { apiFetch, isApiError } from "@/lib/api-client";
import { isRole } from "@/lib/constants";
import { DISTRICTS_ALPHABETICAL } from "@/lib/districts";
import { formatDate, formatKg, formatNumber, formatTaka } from "@/lib/format";
import { createOrderSchema } from "@/lib/validators";
import type { BatchView, CreateOrderResponse } from "@/types";

interface BatchDetailProps {
  batch: BatchView;
}

const FIELD_LABELS: Record<string, string> = {
  quantityKg: "quantity",
  buyerPhone: "phone",
  deliveryDistrict: "district",
  deliveryAddress: "address",
};

function getFieldErrors(error: unknown) {
  if (!isApiError(error)) return {};
  return Object.fromEntries(
    error.errors.map(({ field, message }) => [
      FIELD_LABELS[field] ?? field,
      message,
    ]),
  );
}

export function BatchDetail({ batch }: BatchDetailProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session, isPending: sessionPending } = useSession();
  const viewer = session?.user ?? null;
  const viewerRole = isRole(viewer?.role) ? viewer.role : null;
  const isBuyer = viewerRole === "user";
  const isBlockedRole = viewerRole === "operator" || viewerRole === "admin";
  const canOrder =
    batch.orderable &&
    batch.availableKg >= batch.minOrderKg &&
    batch.status === "open";
  const [formRequested, setFormRequested] = React.useState(false);
  const [quantity, setQuantity] = React.useState(() =>
    String(Math.max(batch.minOrderKg, Math.min(10, batch.availableKg))),
  );
  const [lastValidQuantity, setLastValidQuantity] = React.useState(() =>
    Math.max(batch.minOrderKg, Math.min(10, batch.availableKg)),
  );
  const [phoneDraft, setPhoneDraft] = React.useState<string | null>(null);
  const [districtDraft, setDistrictDraft] = React.useState<string | null>(null);
  const [addressDraft, setAddressDraft] = React.useState<string | null>(null);
  const [acknowledged, setAcknowledged] = React.useState(false);
  const [termsAccepted, setTermsAccepted] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitError, setSubmitError] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const formRef = React.useRef<HTMLElement>(null);
  const submitErrorRef = React.useRef<HTMLDivElement>(null);
  const phone = phoneDraft ?? viewer?.phone ?? "";
  const profileDistrict =
    viewer?.district && DISTRICTS_ALPHABETICAL.some((item) => item === viewer.district)
      ? viewer.district
      : "Dhaka";
  const district = districtDraft ?? profileDistrict;
  const address = addressDraft ?? viewer?.address ?? "";
  const formOpen =
    (formRequested || searchParams.get("preorder") === "1") &&
    isBuyer &&
    canOrder;

  React.useEffect(() => {
    if (formOpen) {
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth";
      window.requestAnimationFrame(() =>
        formRef.current?.scrollIntoView({ behavior, block: "start" }),
      );
    }
  }, [formOpen]);

  React.useEffect(() => {
    if (submitError) submitErrorRef.current?.focus();
  }, [submitError]);

  const parsedQuantity = Number(quantity);
  const quantityError =
    quantity.trim() === "" || !Number.isFinite(parsedQuantity)
      ? "Enter a quantity in whole kilograms."
      : !Number.isInteger(parsedQuantity)
        ? "Whole kilograms only — no fractions."
        : parsedQuantity < batch.minOrderKg
          ? `Minimum order is ${formatKg(batch.minOrderKg)} for this harvest.`
          : parsedQuantity > batch.availableKg
            ? `Only ${formatKg(batch.availableKg)} are still available in this batch.`
            : "";
  const quantityIsValid = !quantityError;

  function setOrderQuery(open: boolean) {
    const params = new URLSearchParams(searchParams.toString());
    if (open) params.set("preorder", "1");
    else params.delete("preorder");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function startPreOrder() {
    if (!canOrder) return;
    if (viewerRole === null && !sessionPending) {
      const returnPath = `${pathname}?preorder=1`;
      router.push(`/login?redirect=${encodeURIComponent(returnPath)}`);
      return;
    }
    if (isBlockedRole) return;
    if (isBuyer) {
      setFormRequested(true);
      setOrderQuery(true);
    }
  }

  function closePreOrder() {
    setFormRequested(false);
    setOrderQuery(false);
  }

  function updateQuantity(value: string) {
    setQuantity(value);
    const next = Number(value);
    if (
      Number.isInteger(next) &&
      next >= batch.minOrderKg &&
      next <= batch.availableKg
    ) {
      setLastValidQuantity(next);
    }
  }

  function setQuantityClamped(next: number) {
    const max = batch.availableKg;
    updateQuantity(String(Math.max(batch.minOrderKg, Math.min(max, next))));
  }

  async function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!viewer || !isBuyer || pending) return;

    const parsed = createOrderSchema.safeParse({
      batchId: batch._id,
      quantityKg: Number(quantity),
      buyerPhone: phone,
      deliveryDistrict: district,
      deliveryAddress: address,
    });
    const nextErrors: Record<string, string> = {};
    if (!quantityIsValid) nextErrors.quantity = quantityError;
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = FIELD_LABELS[issue.path[0]?.toString() ?? ""] ?? issue.path[0]?.toString();
        if (key && key !== "quantity") nextErrors[key] = issue.message;
      }
    }
    if (!acknowledged) nextErrors.acknowledgement = "Confirm that this is a pre-order for a future harvest.";
    if (!termsAccepted) nextErrors.terms = "Accept the pre-order terms to continue.";
    setErrors(nextErrors);
    setSubmitError("");
    if (!parsed.success || Object.keys(nextErrors).length) return;

    setPending(true);
    try {
      const response = await apiFetch<CreateOrderResponse>("/api/orders", {
        method: "POST",
        body: parsed.data,
      });
      window.location.assign(response.gatewayUrl);
    } catch (error) {
      const message = isApiError(error)
        ? error.message
        : "We couldn't start secure payment. Please try again.";
      setErrors(getFieldErrors(error));
      setSubmitError(message);
      toast.error("Payment could not be started", { description: message });
    } finally {
      setPending(false);
    }
  }

  const total = lastValidQuantity * batch.pricePerKg + batch.deliveryCharge;
  const remainingPercent = batch.totalKg
    ? Math.max(0, Math.min(100, (batch.availableKg / batch.totalKg) * 100))
    : 0;
  const dispatchDate = new Date(batch.harvestDate);
  dispatchDate.setDate(dispatchDate.getDate() + 3);

  return (
    <>
      <section className="detail-page">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/batches">Harvests</Link>
            <span className="breadcrumb__sep" aria-hidden="true">/</span>
            <span>{batch.category}</span>
            <span className="breadcrumb__sep" aria-hidden="true">/</span>
            <span aria-current="page">{batch.title}</span>
          </nav>
          <div className="detail-grid">
            <div className="detail-main">
              <figure className="detail-hero">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={batch.image} alt={`${batch.cropName} growing in ${batch.district}`} />
                <figcaption className="detail-hero__stamp">
                  <CalendarDays className="icon" aria-hidden="true" />
                  Harvest {formatDate(batch.harvestDate)}
                </figcaption>
                {!canOrder ? <BatchDisplayBadge batch={batch} className="detail-hero__status" /> : null}
              </figure>

              <header className="detail-head">
                <div className="detail-head__meta">
                  <BatchDisplayBadge batch={batch} size="lg" />
                  <span className="meta-text">{batch.category}</span>
                  <span className="dot" aria-hidden="true" />
                  <span className="meta-text">Batch № {batch._id.slice(-3).padStart(3, "0")}</span>
                </div>
                <h1>{batch.title}</h1>
                <div className="detail-head__origin">
                  <span><MapPin className="icon" aria-hidden="true" />{batch.district} · {batch.farmName}</span>
                  <span><CalendarDays className="icon" aria-hidden="true" />Harvest {formatDate(batch.harvestDate)}</span>
                  <span><Truck className="icon" aria-hidden="true" />Dispatch within 3 days after harvest</span>
                </div>
              </header>

              <dl className="detail-facts">
                <div className="fact">
                  <dt className="fact__label"><CalendarDays className="icon" aria-hidden="true" />Harvest day</dt>
                  <dd className="fact__value">{formatDate(batch.harvestDate)}</dd>
                </div>
                <div className="fact">
                  <dt className="fact__label"><PackageCheck className="icon" aria-hidden="true" />Minimum order</dt>
                  <dd className="fact__value">{formatKg(batch.minOrderKg)}</dd>
                </div>
                <div className="fact">
                  <dt className="fact__label"><Truck className="icon" aria-hidden="true" />Delivery</dt>
                  <dd className="fact__value">{formatTaka(batch.deliveryCharge)}</dd>
                  <dd className="fact__sub">Flat charge</dd>
                </div>
                <div className="fact">
                  <dt className="fact__label"><SproutIcon />Available</dt>
                  <dd className="fact__value">{formatKg(batch.availableKg)}</dd>
                  <dd className="fact__sub">of {formatKg(batch.totalKg)} total</dd>
                </div>
              </dl>

              <div className="detail-body">
                <section className="detail-story" aria-labelledby="about-harvest">
                  <h2 id="about-harvest">About this harvest</h2>
                  <p>{batch.description}</p>
                  <p>
                    This listing is for a pre-order. The grower prepares the
                    quantity reserved for the harvest date shown above.
                  </p>
                </section>
                <blockquote className="field-note">
                  “A harvest date you can plan around, with the grower and
                  kilograms written down before picking day.”
                  <footer>KrishiHaat harvest promise</footer>
                </blockquote>
                <section className="detail-grower" aria-label="Grower information">
                  <UserAvatar name={batch.farmName} size="lg" tone="mango" />
                  <div className="detail-grower__body">
                    <h2 className="detail-grower__name">{batch.farmName}</h2>
                    <p className="detail-grower__meta">
                      {batch.operatorName} · {batch.district}
                    </p>
                    <p className="detail-grower__meta">Listed by a KrishiHaat grower</p>
                  </div>
                  <span className="status status--info">Grower</span>
                </section>
              </div>
            </div>

            <aside className="order-panel" aria-label="Reserve this harvest">
              <div className="order-panel__top">
                <div>
                  <p className="order-panel__label">Reserve from this harvest</p>
                  <p className="order-panel__price">
                    <span className="price__amount"><span className="currency">৳</span>{formatNumber(batch.pricePerKg)}</span>
                    <span className="price__unit">/ kg</span>
                  </p>
                  <p className="order-panel__min">Minimum order · {formatKg(batch.minOrderKg)}</p>
                </div>
              </div>
              <div className="order-panel__stock">
                <div className="stock-line">
                  <span>{formatKg(batch.availableKg)} left of {formatKg(batch.totalKg)}</span>
                  <strong>{Math.round(remainingPercent)}%</strong>
                </div>
                <div
                  className="progress"
                  role="img"
                  aria-label={`${Math.round(remainingPercent)} percent of this harvest remains`}
                >
                  <span className="progress__bar" style={{ width: `${remainingPercent}%` }} />
                </div>
              </div>
              <div className="order-panel__rows">
                <Leader label="Harvest day" value={formatDate(batch.harvestDate)} />
                <Leader label="Dispatch window" value={`${formatDate(batch.harvestDate)} – ${formatDate(dispatchDate)}`} />
                <Leader label="Delivery charge" value={formatTaka(batch.deliveryCharge)} />
                <Leader label="Payment" value="SSLCommerz" />
              </div>
              <div className="order-panel__cta">
                {isBlockedRole ? (
                  <Button variant="primary" size="lg" className="btn--block" disabled>
                    Pre-order Now
                  </Button>
                ) : isBuyer ? (
                  <Button
                    variant="primary"
                    size="lg"
                    className="btn--block"
                    disabled={!canOrder || sessionPending}
                    onClick={startPreOrder}
                  >
                    {canOrder ? "Pre-order Now" : batch.availableKg < batch.minOrderKg && batch.availableKg > 0 ? "Below minimum order" : batch.soldOut ? "Sold out" : "Booking closed"}
                    {canOrder ? <ArrowRight className="icon" aria-hidden="true" /> : null}
                  </Button>
                ) : sessionPending ? (
                  <Button variant="primary" size="lg" className="btn--block" disabled>
                    Checking account…
                  </Button>
                ) : !canOrder ? (
                  <Button variant="primary" size="lg" className="btn--block" disabled>
                    {batch.soldOut
                      ? "Sold out"
                      : batch.availableKg < batch.minOrderKg && batch.availableKg > 0
                        ? "Below minimum order"
                        : "Booking closed"}
                  </Button>
                ) : (
                  <Button asChild variant="primary" size="lg" className="btn--block">
                    <Link href={`/login?redirect=${encodeURIComponent(`${pathname}?preorder=1`)}`}>
                      Pre-order Now
                    </Link>
                  </Button>
                )}
                {isBlockedRole ? (
                  <p className="order-panel__fine">Only buyer accounts can place orders.</p>
                ) : canOrder && !viewer ? (
                  <p className="order-panel__fine">You&apos;ll sign in first and come straight back here.</p>
                ) : !canOrder ? (
                  <p className="order-panel__fine">
                    {batch.availableKg < batch.minOrderKg && batch.availableKg > 0
                      ? `Only ${formatKg(batch.availableKg)} remain; this harvest requires at least ${formatKg(batch.minOrderKg)}.`
                      : batch.orderClosedReason === "harvest_passed"
                        ? `The harvest window closed on ${formatDate(batch.harvestDate)}.`
                        : batch.soldOut
                          ? "This harvest sold out. Browse other open harvests."
                          : "This batch is no longer accepting orders."}
                  </p>
                ) : null}
                {isBuyer ? (
                  <p className="order-panel__buyer">
                    <UserAvatar name={viewer?.name} image={viewer?.image} />
                    Buying as {viewer?.name ?? "you"} · phone and address are editable at checkout.
                  </p>
                ) : null}
              </div>
              <ul className="order-panel__trust">
                <li><ShieldCheck className="icon" aria-hidden="true" />Stock is reserved only after payment is validated.</li>
                <li><CreditCard className="icon" aria-hidden="true" />No card details are stored by KrishiHaat.</li>
                <li><Check className="icon" aria-hidden="true" />Flat delivery is shown before payment.</li>
              </ul>
            </aside>
          </div>
        </div>
      </section>

      {formOpen && isBuyer && canOrder ? (
        <section className="preorder" id="preorder-form" ref={formRef} aria-labelledby="preorder-heading">
          <div className="container">
            <div className="preorder__grid">
              <form className="form-card" onSubmit={(event) => void submitOrder(event)} noValidate>
                <div className="form-product">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={batch.image} alt="" />
                  <div className="form-product__body">
                    <h2 className="form-product__name" id="preorder-heading">{batch.title}</h2>
                    <p className="form-product__meta">
                      {batch.farmName} · {batch.district} · Harvest {formatDate(batch.harvestDate)}
                    </p>
                  </div>
                  <button className="text-link form-product__back" type="button" onClick={closePreOrder}>
                    Close
                  </button>
                </div>

                <fieldset className="form-step">
                  <legend className="sr-only">Choose quantity</legend>
                  <div className="form-step__head">
                    <span className="form-step__no" aria-hidden="true">1</span>
                    <h3 className="form-step__title">Build your basket</h3>
                    <span className="form-step__hint">{formatTaka(batch.pricePerKg)} / kg · min. {formatKg(batch.minOrderKg)}</span>
                  </div>
                  <div className="qty-row">
                    <div className={`field${errors.quantity || quantityError ? " field--error" : ""}`}>
                      <label className="field__label" htmlFor="order-quantity">Quantity</label>
                      <div className={`qty${errors.quantity || quantityError ? " is-invalid" : ""}`}>
                        <button className="qty__btn" type="button" aria-label="Decrease quantity" disabled={parsedQuantity <= batch.minOrderKg} onClick={() => setQuantityClamped(parsedQuantity - 1)}>−</button>
                        <input
                          className="qty__input"
                          id="order-quantity"
                          type="number"
                          inputMode="numeric"
                          min={batch.minOrderKg}
                          max={batch.availableKg}
                          step={1}
                          value={quantity}
                          aria-invalid={Boolean(errors.quantity || quantityError)}
                          aria-describedby="quantity-message"
                          onChange={(event) => updateQuantity(event.currentTarget.value)}
                        />
                        <span className="qty__unit">kg</span>
                        <button className="qty__btn" type="button" aria-label="Increase quantity" disabled={parsedQuantity >= batch.availableKg} onClick={() => setQuantityClamped(parsedQuantity + 1)}>+</button>
                      </div>
                      <p id="quantity-message" className={`qty-meta${errors.quantity || quantityError ? " is-error" : " is-ok"}`} aria-live="polite">
                        {errors.quantity || quantityError || `Whole kilograms, ${formatNumber(batch.minOrderKg)} to ${formatNumber(batch.availableKg)} kg.`}
                      </p>
                      <div className="qty-presets" aria-label="Quantity shortcuts">
                        {[batch.minOrderKg, 10, 20, 50]
                          .filter((value, index, values) => value <= batch.availableKg && values.indexOf(value) === index)
                          .map((value) => (
                            <button
                              className={`qty-preset${Number(quantity) === value ? " is-active" : ""}`}
                              type="button"
                              key={value}
                              aria-pressed={Number(quantity) === value}
                              onClick={() => updateQuantity(String(value))}
                            >
                              {formatKg(value)}
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                </fieldset>

                <fieldset className="form-step">
                  <legend className="sr-only">Delivery details</legend>
                  <div className="form-step__head">
                    <span className="form-step__no" aria-hidden="true">2</span>
                    <h3 className="form-step__title">Delivery details</h3>
                  </div>
                  <div className="form-grid">
                    <Field label="Buyer name" id="buyer-name">
                      <input className="input" id="buyer-name" value={viewer?.name ?? ""} readOnly />
                    </Field>
                    <Field label="Email" id="buyer-email">
                      <input className="input" id="buyer-email" type="email" value={viewer?.email ?? ""} readOnly />
                    </Field>
                    <Field label="Phone" id="buyer-phone" error={errors.phone}>
                      <input className="input" id="buyer-phone" type="tel" autoComplete="tel" value={phone} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "buyer-phone-error" : undefined} onChange={(event) => setPhoneDraft(event.currentTarget.value)} />
                    </Field>
                    <Field label="Delivery district" id="delivery-district" error={errors.district}>
                      <select className="select" id="delivery-district" value={district} aria-invalid={Boolean(errors.district)} aria-describedby={errors.district ? "delivery-district-error" : undefined} onChange={(event) => setDistrictDraft(event.currentTarget.value)}>
                        <option value="">Choose a district</option>
                        {DISTRICTS_ALPHABETICAL.map((name) => <option key={name}>{name}</option>)}
                      </select>
                    </Field>
                    <Field label="Delivery address" id="delivery-address" error={errors.address} className="field--full">
                      <textarea className="textarea" id="delivery-address" autoComplete="street-address" value={address} aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? "delivery-address-error" : undefined} onChange={(event) => setAddressDraft(event.currentTarget.value)} />
                    </Field>
                  </div>
                </fieldset>

                <fieldset className="form-step">
                  <legend className="sr-only">Payment and confirmation</legend>
                  <div className="form-step__head">
                    <span className="form-step__no" aria-hidden="true">3</span>
                    <h3 className="form-step__title">Payment</h3>
                  </div>
                  <div className="choice form-choice">
                    <input type="radio" name="payment" checked readOnly aria-label="Pay securely with SSLCommerz" />
                    <span className="choice__body">
                      <span className="choice__title">Pay securely with SSLCommerz <span className="tag">Recommended</span></span>
                      <span className="choice__desc">Payment is validated before this batch&apos;s stock is reserved.</span>
                    </span>
                  </div>
                  <div className="paymarks" role="group" aria-label="Payment methods supported by SSLCommerz">
                    {["bKash", "Nagad", "Rocket", "VISA", "Mastercard", "Internet banking"].map((method) => <span className="paymark" key={method}>{method}</span>)}
                  </div>
                  <div className="form-terms">
                    <label className="check">
                      <input type="checkbox" checked={acknowledged} aria-invalid={Boolean(errors.acknowledgement)} aria-describedby={errors.acknowledgement ? "acknowledgement-error" : undefined} onChange={(event) => setAcknowledged(event.currentTarget.checked)} />
                      <span>I understand this is a pre-order for a harvest on {formatDate(batch.harvestDate)}.</span>
                    </label>
                    {errors.acknowledgement ? <p className="field__error" id="acknowledgement-error">{errors.acknowledgement}</p> : null}
                    <label className="check">
                      <input type="checkbox" checked={termsAccepted} aria-invalid={Boolean(errors.terms)} aria-describedby={errors.terms ? "terms-error" : undefined} onChange={(event) => setTermsAccepted(event.currentTarget.checked)} />
                      <span>I agree to the <Link href="/about#pre-order-terms">pre-order terms</Link>.</span>
                    </label>
                    {errors.terms ? <p className="field__error" id="terms-error">{errors.terms}</p> : null}
                  </div>
                </fieldset>

                {submitError ? <div className="alert alert--danger" role="alert" aria-live="assertive" tabIndex={-1} ref={submitErrorRef}><div className="alert__body"><strong className="alert__title">Order could not be started.</strong><p>{submitError}</p></div></div> : null}
                <div className="form-submit">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={pending}
                    disabled={!quantityIsValid || !acknowledged || !termsAccepted}
                    loadingText="Opening secure checkout…"
                  >
                    Continue to secure payment <ArrowRight className="icon" aria-hidden="true" />
                  </Button>
                  <p className="form-submit__note">
                    No card details touch KrishiHaat. The server recalculates
                    kilograms, price and delivery before opening checkout.
                  </p>
                </div>
              </form>

              <aside className="summary-card" aria-label="Order summary">
                <div className="summary-card__head">
                  <h2 className="summary-card__title">Order summary</h2>
                  <span className="summary-card__no">Draft</span>
                </div>
                <div className="summary-card__product">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={batch.image} alt="" />
                  <div><strong>{batch.title}</strong><span>{formatKg(lastValidQuantity)} · {batch.farmName}</span></div>
                </div>
                <div className="summary-card__rows">
                  <Leader label={`Harvest subtotal · ${formatKg(lastValidQuantity)}`} value={formatTaka(lastValidQuantity * batch.pricePerKg)} dark />
                  <Leader label="Delivery (flat)" value={formatTaka(batch.deliveryCharge)} dark />
                </div>
                <div className="summary-card__total">
                  <span>Total payable</span>
                  <span className="price__amount" aria-live="polite" aria-atomic="true">{formatTaka(total)}</span>
                </div>
                <p className="summary-card__note">
                  <Clock3 className="icon" aria-hidden="true" />
                  Harvest {formatDate(batch.harvestDate)}. Stock is reserved
                  only after SSLCommerz validates payment.
                </p>
                <div className="summary-card__steps" aria-label="Order process">
                  <span>Harvest</span><span className="sep" aria-hidden="true" /><span>Pay</span><span className="sep" aria-hidden="true" /><span>Delivered</span>
                </div>
              </aside>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

function Leader({
  label,
  value,
  dark = false,
}: {
  label: string;
  value: string;
  dark?: boolean;
}) {
  return (
    <div className={`leader-row${dark ? " leader-row--dark" : ""}`}>
      <span className="leader-row__label">{label}</span>
      <span className="leader-row__rule" aria-hidden="true" />
      <span className="leader-row__value">{value}</span>
    </div>
  );
}

function Field({
  id,
  label,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`field${className ? ` ${className}` : ""}${error ? " field--error" : ""}`}>
      <label className="field__label" htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="field__error" id={`${id}-error`}>{error}</p> : null}
    </div>
  );
}

function SproutIcon() {
  return <PackageCheck className="icon" aria-hidden="true" />;
}
