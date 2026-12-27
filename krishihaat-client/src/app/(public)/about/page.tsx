import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <section className="section">
      <div className="container">
        <PageHeader
          title="How KrishiHaat works"
          subtitle="A harvest pre-order marketplace connecting Bangladeshi growers with buyers before crops leave the field."
        />
        <div className="form-card mx-auto mt-6 max-w-2xl">
          <p className="eyebrow">From field to home</p>
          <p className="text-sm leading-relaxed text-harvest-ink-soft">
            Growers list each harvest batch with its harvest date, available
            kilograms and price per kilogram. Buyers reserve a share in advance
            and pay securely through SSLCommerz, so produce is planned,
            reserved and sold before picking day.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-harvest-ink-soft">
            Our full grower verification story, frequently asked questions and
            season notes are being prepared for this page.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link className="btn btn--primary" href="/batches">
              Browse Harvests
            </Link>
            <Link className="btn btn--outline" href="/">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
