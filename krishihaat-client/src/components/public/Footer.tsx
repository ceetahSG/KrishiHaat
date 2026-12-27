import Link from "next/link";
import { cacheLife } from "next/cache";
import { Clock, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Brand, XSocialIcon } from "@/components/brand/Logo";
import { FOOTER_CATEGORY_LINKS } from "@/lib/constants";

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
      <path
        fill="currentColor"
        stroke="none"
        d="M13.5 21v-7h2.4l.4-3h-2.8V9.2c0-.9.3-1.5 1.6-1.5h1.4V5.1c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8V11H8v3h2.6v7h2.9Z"
      />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
      <rect
        x="3.5"
        y="3.5"
        width="17"
        height="17"
        rx="5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle
        cx="12"
        cy="12"
        r="3.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="17.2" cy="6.9" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

async function getFooterYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/** Deep-forest footer with brand, explore links, categories and contact. */
export async function Footer() {
  const year = await getFooterYear();

  return (
    <footer className="kh-footer">
      <div className="container">
        <div className="kh-footer__grid">
          <div className="kh-footer__brand">
            <Brand href="/" light />
            <p className="kh-footer__tagline">
              Farm-fresh harvests, reserved before they leave the field.
            </p>
            <div className="kh-footer__socials">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="KrishiHaat on X (Twitter)"
              >
                <XSocialIcon />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="KrishiHaat on Facebook"
              >
                <FacebookIcon />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="KrishiHaat on Instagram"
              >
                <InstagramIcon />
              </a>
            </div>
          </div>

          <nav className="footer-col" aria-label="Quick links">
            <h3 className="footer-col__title">Explore</h3>
            <ul>
              <li>
                <Link href="/">Home</Link>
              </li>
              <li>
                <Link href="/batches">Harvest Batches</Link>
              </li>
              <li>
                <Link href="/assistant">AI Harvest Assistant</Link>
              </li>
              <li>
                <Link href="/about">About KrishiHaat</Link>
              </li>
            </ul>
          </nav>

          <nav className="footer-col" aria-label="Crop categories">
            <h3 className="footer-col__title">Crop categories</h3>
            <ul>
              {FOOTER_CATEGORY_LINKS.map((link) => (
                <li key={link.label}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="footer-col">
            <h3 className="footer-col__title">Talk to us</h3>
            <ul className="footer-contact">
              <li>
                <Mail className="icon" aria-hidden="true" />
                <a href="mailto:hello@krishihaat.com.bd">
                  hello@krishihaat.com.bd
                </a>
              </li>
              <li>
                <Phone className="icon" aria-hidden="true" />
                <a href="tel:+8801712345678">+880 1712-345678</a>
              </li>
              <li>
                <MapPin className="icon" aria-hidden="true" />
                <span>
                  House 12, Road 5, Dhanmondi,
                  <br />
                  Dhaka 1205, Bangladesh
                </span>
              </li>
              <li>
                <Clock className="icon" aria-hidden="true" />
                <span>Saturday–Thursday · 9am–6pm</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="kh-footer__bottom">
          <span>
            © {year} KrishiHaat. All rights reserved. Grown in Bangladesh,
            booked in Bangladesh.
          </span>
          <span>
            <ShieldCheck className="icon" aria-hidden="true" />
            Secure payments validated by SSLCommerz
          </span>
        </div>
      </div>
    </footer>
  );
}
