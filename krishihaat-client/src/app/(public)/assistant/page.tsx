import type { Metadata } from "next";
import Link from "next/link";
import { Sprout } from "lucide-react";

export const metadata: Metadata = { title: "AI Harvest Assistant" };

export default function AssistantPage() {
  return (
    <section className="section">
      <div className="container">
        <div className="mx-auto max-w-2xl">
          <p className="eyebrow">Harvest Assistant</p>
          <h1 className="t-display-sm mt-3">
            Ask what&apos;s growing and what&apos;s open.
          </h1>
          <p className="t-lead t-muted mt-4">
            The Harvest Assistant is available for buyer accounts. Sign in as a
            buyer to ask about open harvests.
          </p>
        </div>
        <div className="form-card mx-auto mt-6 max-w-2xl">
          <span
            className="inline-grid size-12 place-items-center rounded-full bg-harvest-forest-wash text-harvest-forest"
            aria-hidden="true"
          >
            <Sprout className="size-5" />
          </span>
          <h2 className="mt-4 font-display text-2xl font-[560] tracking-[-0.015em] text-harvest-forest-deep">
            Your harvest guide is being wired up.
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-harvest-ink-soft">
            Buyers will be able to chat with the assistant about open batches,
            harvest dates and seasonal crops, with recommended harvest cards
            drawn only from live listings.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link className="btn btn--primary" href="/login?redirect=%2Fassistant">
              Login
            </Link>
            <Link className="btn btn--outline" href="/batches">
              Browse Harvests
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
