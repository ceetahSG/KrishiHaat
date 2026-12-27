import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock3,
  CreditCard,
  MapPin,
  PackageCheck,
  Sprout,
} from "lucide-react";
import { BatchCard } from "@/components/public/BatchCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { formatDate, formatKg, formatTaka } from "@/lib/format";
import { isApiError, publicFetch } from "@/lib/api-client";
import type { CropView, CropsResponse, PublicBatchListResponse } from "@/types";

export const metadata = {
  title: "Pre-order the harvest, straight from the farm",
  description:
    "Reserve a share of a grower's crop in kilograms before harvest day. See the grower, district, harvest date and price before you order.",
};

async function loadHomeData() {
  const [batchResult, cropResult] = await Promise.allSettled([
    publicFetch<PublicBatchListResponse>(
      "/api/batches?inStock=true&sort=newest&limit=6",
      { cache: "no-store" },
    ),
    publicFetch<CropsResponse>("/api/crops", { cache: "no-store" }),
  ]);

  return {
    batches:
      batchResult.status === "fulfilled" ? batchResult.value.batches : null,
    crops: cropResult.status === "fulfilled" ? cropResult.value.crops : null,
    batchError:
      batchResult.status === "rejected"
        ? isApiError(batchResult.reason)
          ? batchResult.reason.message
          : "We couldn't load the latest harvests."
        : null,
    cropError:
      cropResult.status === "rejected"
        ? isApiError(cropResult.reason)
          ? cropResult.reason.message
          : "We couldn't load the crop calendar."
        : null,
  };
}

function CropNote({ crop }: { crop: CropView }) {
  return (
    <Link
      className="crop-note"
      href={`/batches?category=${encodeURIComponent(crop.category)}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={crop.image} alt="" loading="lazy" decoding="async" />
      <span className="crop-note__body">
        <span className="crop-note__name">{crop.name}</span>
        <span className="crop-note__meta">
          {crop.category} · {crop.season}
        </span>
      </span>
      <ArrowRight className="icon" aria-hidden="true" />
    </Link>
  );
}

export default async function HomePage() {
  const { batches, crops, batchError, cropError } = await loadHomeData();
  const featuredBatch = batches?.[0];
  const seasonCrops = crops?.slice(0, 3) ?? [];

  return (
    <>
      <section className="kh-hero">
        <div className="container kh-hero__grid">
          <div className="kh-hero__copy">
            <p className="kh-hero__context">
              Harvest-dated batches · Bangladesh
            </p>
            <h1 className="kh-hero__title">
              Reserve your share before the crop is <em>picked.</em>
            </h1>
            <p className="kh-hero__lead">
              Choose a grower&apos;s harvest by district, date and kilogram.
              They pick to demand, pack on harvest day and send it to your door.
            </p>
            <div className="kh-hero__actions">
              <Button asChild size="lg" variant="primary">
                <Link href="/batches">
                  Browse harvests
                  <ArrowRight className="icon" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outlineLight">
                <Link href="/register?role=operator">Sell your harvest</Link>
              </Button>
            </div>
            <ul className="kh-hero__proof" aria-label="Marketplace assurances">
              <li><Check className="icon" aria-hidden="true" /> Harvest-dated batches</li>
              <li><Check className="icon" aria-hidden="true" /> Farm-gate pricing</li>
              <li><CreditCard className="icon" aria-hidden="true" /> Secure checkout</li>
            </ul>
          </div>

          <div className="kh-hero__visual">
            <span className="kh-hero__sun" aria-hidden="true" />
            <div className="kh-hero__photo">
              <Image
                src="/images/harvest-hero.webp"
                alt="Fresh mangoes gathered at harvest"
                fill
                priority
                sizes="(max-width: 1023px) 90vw, 42vw"
              />
            </div>
            <div className="kh-seal" aria-hidden="true">
              <span>From the</span>
              <strong>farm</strong>
              <span>by the kilo</span>
            </div>
            {featuredBatch ? (
              <aside className="kh-hero__docket" aria-label="A live harvest listing">
                <div className="docket__head">
                  <span>Live harvest docket</span>
                  <span>{featuredBatch.district}</span>
                </div>
                <h2>{featuredBatch.title}</h2>
                <p>{featuredBatch.farmName} · {featuredBatch.district}</p>
                <div className="leader-row">
                  <span className="leader-row__label">Harvest</span>
                  <span className="leader-row__rule" aria-hidden="true" />
                  <span className="leader-row__value">{formatDate(featuredBatch.harvestDate)}</span>
                </div>
                <div className="leader-row">
                  <span className="leader-row__label">From</span>
                  <span className="leader-row__rule" aria-hidden="true" />
                  <span className="leader-row__value">{formatTaka(featuredBatch.pricePerKg)} / kg</span>
                </div>
                <div className="leader-row">
                  <span className="leader-row__label">Available</span>
                  <span className="leader-row__rule" aria-hidden="true" />
                  <span className="leader-row__value">{formatKg(featuredBatch.availableKg)}</span>
                </div>
              </aside>
            ) : (
              <aside className="kh-hero__docket" aria-label="Harvest listing details">
                <div className="docket__head"><span>Harvest docket</span></div>
                <h2>Every batch, accounted for.</h2>
                <p>Grower · district · date · kilograms · price</p>
              </aside>
            )}
          </div>
        </div>
      </section>

      <section className="kh-harvests" aria-labelledby="latest-harvests">
        <div className="container">
          <div className="sec-head">
            <div className="sec-head__main">
              <p className="eyebrow">Open harvests</p>
              <h2 className="sec-head__title" id="latest-harvests">
                What&apos;s growing now
              </h2>
            </div>
            <div className="sec-head__note">
              <p>See who is growing it, where it is coming from and when it will be picked.</p>
              <Link className="text-link" href="/batches">
                View all harvests <ArrowRight className="icon" aria-hidden="true" />
              </Link>
            </div>
          </div>
          {batchError ? (
            <div className="alert alert--danger" role="alert">
              <div className="alert__body">
                <strong className="alert__title">Open harvests are unavailable.</strong>
                <p>{batchError}</p>
                <Link className="text-link" href="/batches">Browse all harvests</Link>
              </div>
            </div>
          ) : batches?.length ? (
            <div className="batch-grid">
              {batches.slice(0, 6).map((batch) => (
                <BatchCard key={batch._id} batch={batch} headingLevel="h3" />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Sprout className="icon" />}
              title="No open batches yet."
              description="Growers will list their harvests here when booking opens."
              action={<Link className="btn btn--outline" href="/batches">Check the catalogue</Link>}
            />
          )}
        </div>
      </section>

      <section className="section home-how" aria-labelledby="how-heading">
        <div className="container">
          <div className="sec-head">
            <div className="sec-head__main">
              <p className="eyebrow">From field to home</p>
              <h2 className="sec-head__title" id="how-heading">A clear path from crop to kitchen</h2>
            </div>
            <p className="sec-head__note">
              You know the harvest date before you reserve. The grower knows
              what to pick before harvest day.
            </p>
          </div>
          <ol className="steps">
            <li className="step">
              <div className="step__head"><span className="step__num">1</span><span className="step__line" aria-hidden="true" /></div>
              <h3 className="step__title">Choose a harvest</h3>
              <p className="step__desc">Compare crops, growers, districts, dates and available kilograms.</p>
            </li>
            <li className="step">
              <div className="step__head"><span className="step__num">2</span><span className="step__line" aria-hidden="true" /></div>
              <h3 className="step__title">Pre-order in kg</h3>
              <p className="step__desc">Reserve a whole-kilogram share above the batch minimum.</p>
            </li>
            <li className="step">
              <div className="step__head"><span className="step__num">3</span><span className="step__line" aria-hidden="true" /></div>
              <h3 className="step__title">Pay securely</h3>
              <p className="step__desc">SSLCommerz validates payment before stock is reserved.</p>
            </li>
            <li className="step">
              <div className="step__head"><span className="step__num">4</span></div>
              <h3 className="step__title">Receive after harvest</h3>
              <p className="step__desc">Your grower packs on picking day and dispatches the order.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="home-season" aria-labelledby="season-heading">
        <div className="container home-season__grid">
          <div className="home-season__calendar">
            <p className="eyebrow">Season notes</p>
            <h2 className="t-h2" id="season-heading">The crop sets the calendar.</h2>
            <p className="t-muted mt-3 max-w-lg">
              Each listing carries its own harvest date and available weight.
              Browse the crop calendar to find what growers have listed now.
            </p>
            {cropError ? (
              <p className="alert alert--warn mt-5" role="status">{cropError}</p>
            ) : seasonCrops.length ? (
              <ul className="crop-note-list" aria-label="Active crop calendar">
                {seasonCrops.map((crop) => <li key={crop._id}><CropNote crop={crop} /></li>)}
              </ul>
            ) : (
              <p className="field-note mt-5">The crop calendar will appear when active crops are listed.</p>
            )}
          </div>
          <div className="home-season__ledger">
            <p className="eyebrow eyebrow--light">Why reserve from the farm</p>
            <h2 className="t-h2">A small promise, written clearly.</h2>
            <ul className="trust-list">
              <li><MapPin className="icon" aria-hidden="true" /><span><strong>Know the origin</strong>District and grower are shown with every harvest.</span></li>
              <li><Clock3 className="icon" aria-hidden="true" /><span><strong>Know the date</strong>Every batch names its harvest day before you order.</span></li>
              <li><PackageCheck className="icon" aria-hidden="true" /><span><strong>Know the amount</strong>Price per kg, minimum order and delivery charge stay visible.</span></li>
            </ul>
            <Link className="text-link text-link--light" href="/about">
              How the marketplace works <ArrowRight className="icon" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="home-assistant section" aria-labelledby="assistant-heading">
        <div className="container home-assistant__inner">
          <div>
            <p className="eyebrow">A guide to the live catalogue</p>
            <h2 className="t-h2" id="assistant-heading">Not sure what to look for?</h2>
            <p className="t-muted mt-3 max-w-xl">
              Ask the Harvest Assistant about open batches, districts and
              upcoming harvest dates. Its answers draw from current listings.
            </p>
          </div>
          <div className="prompt-samples" aria-label="Example questions">
            <span>“Find mangoes from Rajshahi”</span>
            <span>“What can I pre-order this week?”</span>
            <Link className="btn btn--primary" href="/assistant">
              Ask the Harvest Assistant <ArrowRight className="icon" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="home-grower" aria-labelledby="grower-heading">
        <div className="container home-grower__inner">
          <div>
            <p className="eyebrow eyebrow--light">For growers</p>
            <h2 className="t-h2" id="grower-heading">Sell before you harvest.</h2>
            <p>List your crop, harvest date and available kilograms. Buyers reserve before picking day.</p>
          </div>
          <div className="home-grower__actions">
            <Button asChild variant="primary"><Link href="/register?role=operator">Register as a grower</Link></Button>
            <Button asChild variant="outlineLight"><Link href="/about">How it works</Link></Button>
          </div>
        </div>
      </section>
    </>
  );
}
