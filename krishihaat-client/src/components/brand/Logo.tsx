import Link from "next/link";
import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  /** Use the rice tile (`#i-mark-inverse`) on dark forest surfaces. */
  inverse?: boolean;
  className?: string;
}

/** KrishiHaat two-leaf sprout mark (`#i-mark` / `#i-mark-inverse`). */
export function BrandMark({ inverse = false, className }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
      className={cn("brand__mark", className)}
    >
      {inverse ? (
        <>
          <rect width="40" height="40" rx="11" fill="#FAF6EE" />
          <path
            d="M9 29h22"
            fill="none"
            stroke="#C4552D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M20 29V16.5"
            fill="none"
            stroke="#1F4D2E"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M20 20.5c.2-4.8 3.4-8 8.5-8 0 4.8-3.3 8-8.5 8Z"
            fill="#1F4D2E"
          />
          <path
            d="M20 24.6c-.2-3.7-2.8-6.2-7-6.2 0 3.7 2.8 6.2 7 6.2Z"
            fill="#E39A2B"
          />
        </>
      ) : (
        <>
          <rect width="40" height="40" rx="11" fill="#1F4D2E" />
          <path
            d="M9 29h22"
            fill="none"
            stroke="#E39A2B"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M20 29V16.5"
            fill="none"
            stroke="#FAF6EE"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M20 20.5c.2-4.8 3.4-8 8.5-8 0 4.8-3.3 8-8.5 8Z"
            fill="#FAF6EE"
          />
          <path
            d="M20 24.6c-.2-3.7-2.8-6.2-7-6.2 0 3.7 2.8 6.2 7 6.2Z"
            fill="#F4B25C"
          />
        </>
      )}
    </svg>
  );
}

export interface BrandProps {
  href?: string;
  /** Light-on-forest lockup for footer, sidebar and dark bands. */
  light?: boolean;
  /** Accessible name when the wordmark may be visually hidden (icon rail). */
  ariaLabel?: string;
  className?: string;
}

/**
 * Shared KrishiHaat lockup: mark + Latin wordmark + Bangla signature.
 * The visible text is the accessible name; the SVG is decorative.
 */
export function Brand({
  href = "/",
  light = false,
  ariaLabel,
  className,
}: BrandProps) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={cn("brand", light && "brand--light", className)}
    >
      <BrandMark inverse={light} />
      <span className="brand__text">
        <span className="brand__name">KrishiHaat</span>
        <span className="brand__bn" lang="bn">
          কৃষিহাট
        </span>
      </span>
    </Link>
  );
}

/** Current X logo glyph for footer social links (replaces the old bird). */
export function XSocialIcon({
  className,
  label = "X (Twitter)",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-label={label}
      role="img"
      className={cn("icon", className)}
    >
      <path
        fill="currentColor"
        stroke="none"
        d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.22-6.82-5.96 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z"
      />
    </svg>
  );
}
