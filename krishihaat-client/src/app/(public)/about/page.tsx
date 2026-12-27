import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, MapPin, Scale, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About KrishiHaat",
  description: "How KrishiHaat connects Bangladeshi growers and buyers before harvest day.",
};

const steps = [
  {
    title: "Choose a harvest",
    description: "Compare the grower, crop, district, harvest date and kilograms still available.",
  },
  {
    title: "Reserve by weight",
    description: "Choose a whole-kilogram quantity that meets the batch minimum.",
  },
  {
    title: "Pay securely",
    description: "SSLCommerz validates payment before the reserved stock is confirmed.",
  },
  {
    title: "Receive after picking",
    description: "The grower harvests to demand, packs on picking day and dispatches your order.",
  },
];

const questions = [
  {
    question: "What am I agreeing to when I pre-order?",
    answer:
      "You are reserving a quantity from a future harvest, not buying same-day delivery. Payment must be validated before stock is reserved, and the batch page shows the planned harvest date and delivery window.",
  },
  {
    question: "When will my order arrive?",
    answer:
      "Each batch shows its planned harvest date. The grower packs on picking day and dispatches after harvest; check the batch details for its delivery window.",
  },
  {
    question: "When is stock reserved?",
    answer:
      "Stock is reserved only after SSLCommerz validates the payment. The amount, including the flat delivery charge, is shown before checkout.",
  },
  {
    question: "Who can sell on KrishiHaat?",
    answer:
      "Growers can register an operator account and submit farm or group details. New operator accounts are reviewed before they can list batches.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="about-hero">
        <div className="container about-hero__inner">
          <p className="eyebrow eyebrow--light">About KrishiHaat</p>
          <h1>How KrishiHaat works</h1>
          <p>
            A harvest pre-order marketplace connecting Bangladeshi growers with
            buyers before crops leave the field.
          </p>
          <Link className="text-link text-link--light" href="/batches">
            Browse open harvests <ArrowRight className="icon" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="about-steps-heading">
        <div className="container">
          <div className="sec-head">
            <div className="sec-head__main">
              <p className="eyebrow">From field to home</p>
              <h2 className="sec-head__title" id="about-steps-heading">A harvest, accounted for</h2>
            </div>
            <p className="sec-head__note">
              The listing is the plan: what is growing, who is growing it and when it is ready.
            </p>
          </div>
          <ol className="steps">
            {steps.map((step, index) => (
              <li className="step" key={step.title}>
                <div className="step__head">
                  <span className="step__num">{index + 1}</span>
                  {index < steps.length - 1 ? <span className="step__line" aria-hidden="true" /> : null}
                </div>
                <h3 className="step__title">{step.title}</h3>
                <p className="step__desc">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="about-story" aria-labelledby="about-story-heading">
        <div className="container about-story__grid">
          <div className="about-story__image">
            <Image
              src="/images/harvest-hero.webp"
              alt="Harvested mangoes gathered on a farm"
              fill
              sizes="(max-width: 767px) 100vw, 48vw"
            />
            <span className="about-story__caption">A plan made before picking day</span>
          </div>
          <div className="about-story__copy">
            <p className="eyebrow">A better harvest plan</p>
            <h2 className="t-h2" id="about-story-heading">The crop sets the date. The order gives it a destination.</h2>
            <p>
              Growers list a specific harvest with its date, kilograms and
              price. Buyers can see the farm and district before reserving a
              share in whole kilograms.
            </p>
            <p>
              That shared plan helps growers prepare for known demand and gives
              buyers a clearer view of where their food comes from. It is a
              pre-order, not an instant-delivery promise.
            </p>
            <div className="about-proof">
              <p><MapPin className="icon" aria-hidden="true" /><span><strong>Origin on the docket</strong>District and grower accompany the crop.</span></p>
              <p><CalendarDays className="icon" aria-hidden="true" /><span><strong>Date before order</strong>Harvest timing is visible before checkout.</span></p>
              <p><Scale className="icon" aria-hidden="true" /><span><strong>Weight made clear</strong>Available kg and minimum order stay in view.</span></p>
            </div>
          </div>
        </div>
      </section>

      <section className="about-verification section" aria-labelledby="verification-heading">
        <div className="container about-verification__inner">
          <div className="about-verification__mark" aria-hidden="true">
            <ShieldCheck className="icon" />
          </div>
          <div>
            <p className="eyebrow">Grower accounts</p>
            <h2 className="t-h2" id="verification-heading">Listings belong to a real account.</h2>
            <p className="t-muted mt-3">
              Grower accounts are reviewed before listing harvest batches.
              Public batch pages show the farm name, grower and district so
              buyers can make an informed choice.
            </p>
          </div>
          <ul className="verification-points">
            <li><Check className="icon" aria-hidden="true" />Account review before listing</li>
            <li><Check className="icon" aria-hidden="true" />Batch-specific harvest details</li>
            <li><Check className="icon" aria-hidden="true" />Payment validation through SSLCommerz</li>
          </ul>
        </div>
      </section>

      <section className="section about-faq" id="pre-order-terms" aria-labelledby="faq-heading">
        <div className="container">
          <div className="about-faq__head">
            <p className="eyebrow">Good to know</p>
            <h2 className="t-h2" id="faq-heading">Before you reserve</h2>
          </div>
          <div className="about-faq__list">
            {questions.map(({ question, answer }) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="about-cta">
        <div className="container about-cta__inner">
          <div>
            <p className="eyebrow eyebrow--light">The next harvest</p>
            <h2>See what growers are opening.</h2>
            <p>Browse live batch details before choosing what to reserve.</p>
          </div>
          <Button asChild size="lg" variant="primary">
            <Link href="/batches">Browse harvests <ArrowRight className="icon" aria-hidden="true" /></Link>
          </Button>
        </div>
      </section>
    </>
  );
}
