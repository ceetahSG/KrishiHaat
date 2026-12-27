import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { BatchDisplayBadge } from "@/components/shared/StatusBadge";
import { formatDate, formatKg, formatNumber, formatTaka } from "@/lib/format";
import type { BatchView } from "@/types";

export function BatchCard({
  batch,
  headingLevel = "h2",
}: {
  batch: BatchView;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  const soldOut = batch.availableKg <= 0;
  const closed = !batch.orderable && !soldOut;
  const remainingPercent =
    batch.totalKg > 0
      ? Math.max(0, Math.min(100, (batch.availableKg / batch.totalKg) * 100))
      : 0;

  return (
    <article
      className={`batch-card${soldOut ? " batch-card--soldout" : ""}${closed ? " batch-card--passed" : ""}`}
    >
      <Link
        className="batch-card__media"
        href={`/batches/${batch._id}`}
        aria-label={`View ${batch.title} from ${batch.farmName}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={batch.image}
          alt={`${batch.cropName} harvest in ${batch.district}`}
          loading="lazy"
          decoding="async"
        />
        <BatchDisplayBadge batch={batch} className="batch-card__status" />
        <span className="batch-card__cat">{batch.category}</span>
      </Link>
      <div className="batch-card__body">
        <p className="batch-card__origin">
          <MapPin className="icon" aria-hidden="true" />
          <span>
            {batch.district} · {batch.farmName}
          </span>
        </p>
        <Heading className="batch-card__title">
          <Link href={`/batches/${batch._id}`}>{batch.title}</Link>
        </Heading>
        <p className="batch-card__desc">{batch.description}</p>
        <div className="batch-card__meta">
          <div className="leader-row">
            <span className="leader-row__label">Harvest</span>
            <span className="leader-row__rule" aria-hidden="true" />
            <span className="leader-row__value">{formatDate(batch.harvestDate)}</span>
          </div>
          <div className="leader-row">
            <span className="leader-row__label">Minimum order</span>
            <span className="leader-row__rule" aria-hidden="true" />
            <span className="leader-row__value">{formatKg(batch.minOrderKg)}</span>
          </div>
        </div>
        <div className="batch-card__stock">
          <div className="stock-line">
            <span>{formatKg(batch.availableKg)} of {formatNumber(batch.totalKg)} kg left</span>
            <strong>{Math.round(remainingPercent)}%</strong>
          </div>
          <div
            className="progress"
            role="img"
            aria-label={`${Math.round(remainingPercent)} percent of the harvest remains`}
          >
            <span
              className="progress__bar"
              style={{ width: `${remainingPercent}%` }}
            />
          </div>
        </div>
        <div className="batch-card__foot">
          <p className="price" aria-label={`${formatTaka(batch.pricePerKg)} per kilogram`}>
            <span className="price__amount">
              <span className="currency">৳</span>{formatNumber(batch.pricePerKg)}
            </span>
            <span className="price__unit">/ kg</span>
          </p>
          <Link className="btn btn--sm btn--outline" href={`/batches/${batch._id}`}>
            View details
            <ArrowUpRight className="icon" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function BatchCardSkeleton() {
  return (
    <div className="batch-card batch-card--skeleton" aria-hidden="true">
      <div className="batch-card__media skeleton-block" />
      <div className="batch-card__body">
        <div className="skeleton-line skeleton-line--short" />
        <div className="skeleton-line skeleton-line--title" />
        <div className="skeleton-line" />
        <div className="skeleton-line skeleton-line--wide" />
        <div className="skeleton-line skeleton-line--short" />
        <div className="batch-card__foot">
          <div className="skeleton-line skeleton-line--price" />
          <div className="skeleton-line skeleton-line--button" />
        </div>
      </div>
    </div>
  );
}

export function BatchGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="batch-grid" aria-label="Loading harvests">
      {Array.from({ length: count }, (_, index) => (
        <BatchCardSkeleton key={index} />
      ))}
    </div>
  );
}
