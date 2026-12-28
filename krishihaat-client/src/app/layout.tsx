import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const fraunces = localFont({
  src: [
    {
      path: "../assets/fonts/fraunces-normal-latin.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "../assets/fonts/fraunces-italic-latin.woff2",
      weight: "100 900",
      style: "italic",
    },
  ],
  variable: "--font-fraunces",
  display: "swap",
  fallback: ["Iowan Old Style", "Palatino Linotype", "Georgia", "serif"],
});

const inter = localFont({
  src: "../assets/fonts/inter-latin.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
});

const hindSiliguri = localFont({
  src: [
    {
      path: "../assets/fonts/hind-siliguri-bengali-500.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../assets/fonts/hind-siliguri-bengali-600.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-hind-siliguri",
  display: "swap",
  fallback: ["Noto Sans Bengali", "sans-serif"],
});

export const metadata: Metadata = {
  title: {
    default: "KrishiHaat — Pre-order the harvest, straight from the farm",
    template: "%s · KrishiHaat",
  },
  description:
    "KrishiHaat is Bangladesh's farm-to-home harvest pre-order marketplace. Reserve your share of a grower's crop in kilograms before it is harvested.",
  applicationName: "KrishiHaat",
  keywords: [
    "KrishiHaat",
    "Bangladesh",
    "harvest pre-order",
    "farm to home",
    "fresh crops",
    "growers",
  ],
  icons: {
    icon: [
      {
        url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='11' fill='%231F4D2E'/%3E%3Cpath d='M9 29h22' stroke='%23E39A2B' stroke-width='2.4' stroke-linecap='round'/%3E%3Cpath d='M20 29V16.5' stroke='%23FAF6EE' stroke-width='2.4' stroke-linecap='round'/%3E%3Cpath d='M20 20.5c.2-4.8 3.4-8 8.5-8 0 4.8-3.3 8-8.5 8Z' fill='%23FAF6EE'/%3E%3Cpath d='M20 24.6c-.2-3.7-2.8-6.2-7-6.2 0 3.7 2.8 6.2 7 6.2Z' fill='%23F4B25C'/%3E%3C/svg%3E",
        type: "image/svg+xml",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF6EE" },
    { media: "(prefers-color-scheme: dark)", color: "#0F1D16" },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-BD"
      suppressHydrationWarning
      className={`${fraunces.variable} ${inter.variable} ${hindSiliguri.variable}`}
    >
      <body>
        <ThemeProvider>
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
