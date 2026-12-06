import type { Metadata } from "next";
import { Fraunces, JetBrains_Mono, Inter } from "next/font/google";
import "./globals.css";

import { SiteModeProvider } from "@/components/console/site-mode-context";
import { GsapProvider } from "@/components/console/gsap-provider";
import { QuasarAnchor } from "@/components/console/quasar-anchor";
import { Nav } from "@/components/console/nav";
import { ViewModeToggle } from "@/components/console/view-mode-toggle";
import { AudioToggle } from "@/components/console/audio-toggle";
import { SITE_CONFIG } from "@/lib/site-config";

// ── Display / Headings ────────────────────────────────────────────────────────
const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["opsz", "SOFT", "WONK"],
  display: "swap",
});

// ── Console / Data / Telemetry ────────────────────────────────────────────────
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

// ── Body Copy ─────────────────────────────────────────────────────────────────
const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.liveUrl),
  title: {
    default: SITE_CONFIG.title,
    template: SITE_CONFIG.titleTemplate,
  },
  description: SITE_CONFIG.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${jetbrainsMono.variable} ${inter.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        <GsapProvider>
          {/*
           * SiteModeProvider wraps everything — every child can consume
           * reducedMotion, soundEnabled, and viewMode via useSiteMode().
           *
           * Shell elements (QuasarAnchor, Nav, ViewModeToggle, AudioToggle)
           * are rendered here so they persist across all routes.
           */}
          <SiteModeProvider>
            {/* Persistent shell */}
            <QuasarAnchor />
            <Nav />
            <aside
              aria-label="View and audio controls"
              className="fixed bottom-6 right-6 z-40 flex items-center gap-2"
            >
              <ViewModeToggle />
              <AudioToggle />
            </aside>

            {/* Page content */}
            <main className="flex-1">{children}</main>
          </SiteModeProvider>
        </GsapProvider>
      </body>
    </html>
  );
}
