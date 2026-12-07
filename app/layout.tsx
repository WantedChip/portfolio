import type { Metadata } from "next";
import { JetBrains_Mono, Inter } from "next/font/google";
import "./globals.css";

import { SiteModeProvider } from "@/components/console/site-mode-context";
import { GsapProvider } from "@/components/console/gsap-provider";
import { QuasarAnchor } from "@/components/console/quasar-anchor";
import { Nav } from "@/components/console/nav";
import { CalibrationModal } from "@/components/console/calibration-modal";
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
  icons: {
    icon: [
      { url: "/brand-s.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: [{ url: "/favicon.ico" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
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
           * experienceMode, reducedMotion, soundEnabled, and viewMode via useSiteMode().
           *
           * Shell elements (QuasarAnchor, Nav, CalibrationModal)
           * are rendered here so they persist across all routes.
           */}
          <SiteModeProvider>
            {/* Global paint-once nebula wash backdrop (skipped on /cosmos and game routes) */}
            <NebulaWash />

            {/* Session experience selection menu */}
            <CalibrationModal />

            {/* Persistent shell */}
            <QuasarAnchor />
            <Nav />

            {/* Page content */}
            <main className="flex-1">{children}</main>
          </SiteModeProvider>
        </GsapProvider>
      </body>
    </html>
  );
}
