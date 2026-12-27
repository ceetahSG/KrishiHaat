import Link from "next/link";

function FieldLedgerIllustration() {
  return (
    <svg
      viewBox="0 0 240 160"
      aria-hidden="true"
      focusable="false"
      className="mx-auto h-auto w-full max-w-[15rem]"
    >
      <circle cx="120" cy="80" r="66" fill="var(--color-husk)" />

      <g transform="rotate(-4 93 78)">
        <rect
          x="54"
          y="42"
          width="78"
          height="72"
          rx="10"
          fill="var(--color-cotton)"
          stroke="var(--color-chaff)"
          strokeWidth="1.5"
        />
        <path
          d="M54 56c0-7.7 6.3-14 14-14h50c7.7 0 14 6.3 14 14v6H54v-6Z"
          fill="var(--color-forest)"
        />
        <circle cx="67" cy="52" r="3.2" fill="var(--color-mango-bright)" />
        <path
          d="M77 52h26"
          stroke="var(--color-rice)"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity=".75"
        />
        <path
          d="M67 70h10"
          stroke="var(--color-mango)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M67 78h38M67 89h50M67 100h30"
          stroke="var(--color-chaff)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      <g>
        <path
          d="M160 118V78"
          stroke="var(--color-forest)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M160 92c1.5-14 10-23 26-23 0 14-10 23-26 23Z"
          fill="var(--color-forest)"
        />
        <path
          d="M160 103c-1.4-11-8-18-20-18 0 11 8 18 20 18Z"
          fill="var(--color-mango)"
        />
        <path
          d="M146 118h28"
          stroke="var(--color-clay)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>

      <g
        stroke="var(--color-chaff)"
        strokeWidth="1.2"
        strokeDasharray="3 6"
        strokeLinecap="round"
      >
        <path d="M40 128h160" />
        <path d="M54 140h132" />
      </g>

      <circle cx="196" cy="44" r="5" fill="var(--color-mango)" opacity=".9" />
      <circle cx="46" cy="60" r="2.5" fill="var(--color-clay)" opacity=".55" />
    </svg>
  );
}

/**
 * 404 composition (DESIGN_SYSTEM §6.7): editorial line-art ledger and seedling
 * with the shared not-found copy and recovery links. Public layouts supply the
 * surrounding `<main id="main">`; the root boundary uses it standalone.
 */
export function NotFoundContent() {
  return (
    <section aria-labelledby="not-found-title" className="container section">
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <FieldLedgerIllustration />
        <p className="eyebrow mb-0 justify-center">404 · Page not found</p>
        <h1 id="not-found-title" className="t-display-sm mt-2">
          This field hasn&apos;t been planted yet.
        </h1>
        <p className="t-lead t-muted mt-3 max-w-md text-[0.98rem]">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
          Head back home or explore this season&apos;s open harvests.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Link className="btn btn--primary" href="/">
            Back to Home
          </Link>
          <Link className="btn btn--outline" href="/batches">
            Browse Harvests
          </Link>
        </div>
      </div>
    </section>
  );
}
