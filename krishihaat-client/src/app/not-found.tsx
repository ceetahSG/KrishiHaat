import { Footer } from "@/components/public/Footer";
import { Navbar } from "@/components/public/Navbar";
import { NotFoundContent } from "@/components/shared/NotFoundContent";

export default function RootNotFound() {
  return (
    <>
      <Navbar />
      <main id="main" tabIndex={-1}>
        <NotFoundContent />
      </main>
      <Footer />
    </>
  );
}
