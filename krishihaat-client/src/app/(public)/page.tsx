import Link from "next/link";

export default function HomePage() {
  return (
    <div className="container section">
      <p className="eyebrow">Harvest Ledger</p>
      <h1 className="t-display-sm max-w-3xl">
        Pre-order this season&apos;s harvest, straight from the farmer.
      </h1>
      <p className="t-lead t-muted mt-4 max-w-xl">
        Reserve your share of a grower&apos;s crop in kilograms before harvest
        day, then pay securely through SSLCommerz when your pre-order is
        confirmed.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link className="btn btn--primary" href="/batches">
          Browse Harvests
        </Link>
        <Link className="btn btn--outline" href="/register">
          Sell Your Harvest
        </Link>
      </div>
    </div>
  );
}
