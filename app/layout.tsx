import type { Metadata } from "next";
import { JetBrains_Mono, Inter } from "next/font/google";
import "./globals.css";

import { SiteModeProvider } from "@/components/console/site-mode-context";
import { GsapProvider } from "@/components/console/gsap-provider";
import { QuasarAnchor } from "@/components/console/quasar-anchor";
import { Nav } from "@/components/console/nav";
import { ViewModeToggle } from "@/components/console/view-mode-toggle";
import { AudioToggle } from "@/components/console/audio-toggle";
import { NebulaWash } from "@/components/console/nebula-wash";
import { SITE_CONFIG } from "@/lib/site-config";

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
      className={`${jetbrainsMono.variable} ${inter.variable} h-full`}
    >
      <body className={`${jetbrainsMono.variable} ${inter.variable} font-sans min-h-full flex flex-col`}>
        <GsapProvider>
          {/*
           * SiteModeProvider wraps everything — every child can consume
           * reducedMotion, soundEnabled, and viewMode via useSiteMode().
           *
           * Shell elements (QuasarAnchor, Nav, ViewModeToggle, AudioToggle)
           * are rendered here so they persist across all routes.
           */}
          <SiteModeProvider>
            {/* Global paint-once nebula wash backdrop (skipped on /cosmos and game routes) */}
            <NebulaWash />

            {/* Persistent shell */}
            <QuasarAnchor />
            <Nav />
            <aside
              aria-label="View and audio controls"
              className="fixed top-6 right-[4.75rem] z-30 flex h-10 items-center gap-2"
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
