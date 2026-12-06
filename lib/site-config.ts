/**
 * lib/site-config.ts
 *
 * Central site-wide identity, status strip copy, and shared navigation routes.
 * Single source of truth consumed by layout metadata, persistent shell chrome
 * (QuasarAnchor, Nav), CurrentOrbitStrip, and sitemap generation.
 */

export interface NavRoute {
  readonly label: string;
  readonly href: string;
  readonly code: string;
}

export interface SiteConfig {
  readonly title: string;
  readonly titleTemplate: string;
  readonly description: string;
  readonly homeDescription: string;
  readonly operatorHandle: string;
  readonly operatorFullName: string;
  readonly liveUrl: string;
  readonly statusHeadline: string;
  readonly statusPhase: string;
}

export const SITE_CONFIG: SiteConfig = {
  title: "Soham — Portfolio",
  titleTemplate: "%s | Soham",
  description:
    "The intersection of human curiosity and raw engineering. Projects, tools, and ideas in orbit.",
  homeDescription:
    "The intersection of human curiosity and raw engineering. Explore projects and tools in orbit.",
  operatorHandle: "Soham",
  operatorFullName: "Soham Mishra",
  liveUrl: "https://portfolio-sohamlabs.vercel.app",
  statusHeadline: "Portfolio Cosmos",
  statusPhase: "Phase 13 — Foundation & Polish",
} as const;

export const NAV_ROUTES: readonly NavRoute[] = [
  { label: "Home", href: "/", code: "~" },
  { label: "Projects", href: "/projects", code: "01" },
  { label: "Tools", href: "/tools", code: "02" },
  { label: "About", href: "/about", code: "03" },
  { label: "Resume", href: "/resume", code: "04" },
  { label: "Log", href: "/log", code: "05" },
  { label: "Contact", href: "/contact", code: "06" },
  { label: "Manual", href: "/manual", code: "07" },
] as const;
