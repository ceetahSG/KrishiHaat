import { Suspense, type ReactNode } from "react";
import { Brand } from "@/components/brand/Logo";
import { Footer } from "@/components/public/Footer";
import { Navbar } from "@/components/public/Navbar";
import { RouteChangeFocus } from "@/components/shared/RouteChangeFocus";

/**
 * Deterministic fallback shown only when URL-dependent nav state streams in
 * (for example on dynamic batch routes). Mirrors the sticky nav bar height.
 */
function NavbarFallback() {
  return (
    <div className="kh-nav kh-nav--sticky" aria-hidden="true">
      <div className="container kh-nav__inner">
        <Brand href="/" />
      </div>
    </div>
  );
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  // Keep the Navbar and route focus helper prerenderable on dynamic routes
  // while they read `usePathname` for active states.
  return (
    <>
      <Suspense fallback={<NavbarFallback />}>
        <Navbar />
      </Suspense>
      <main id="main" tabIndex={-1}>
        <Suspense fallback={null}>
          <RouteChangeFocus />
        </Suspense>
        {children}
      </main>
      <Footer />
    </>
  );
}
