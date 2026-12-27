import { Suspense } from "react";
import { Footer } from "@/components/public/Footer";
import { Navbar } from "@/components/public/Navbar";
import { NotFoundContent } from "@/components/shared/NotFoundContent";

export default function RootNotFound() {
  return (
    <>
      <Suspense
        fallback={<div className="kh-nav kh-nav--sticky" aria-hidden="true" />}
      >
        <Navbar />
      </Suspense>
      <main id="main" tabIndex={-1}>
        <NotFoundContent />
      </main>
      <Footer />
    </>
  );
}
