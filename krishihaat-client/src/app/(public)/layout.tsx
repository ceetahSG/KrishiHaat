import type { ReactNode } from "react";
import { Footer } from "@/components/public/Footer";
import { Navbar } from "@/components/public/Navbar";
import { RouteChangeFocus } from "@/components/shared/RouteChangeFocus";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar />
      <main id="main" tabIndex={-1}>
        <RouteChangeFocus />
        {children}
      </main>
      <Footer />
    </>
  );
}
