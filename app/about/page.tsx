/**
 * app/about/page.tsx — About Page: Operator Profile
 *
 * Static text-forward narrative reading from `lib/about.ts` (synced with
 * `public/resume.pdf`). Sections wrapped in ScrollReveal for GSAP scroll reveals.
 */

import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import { ScrollReveal } from "@/components/console/scroll-reveal";
import { ABOUT_PROFILE } from "@/lib/about";

const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["opsz", "SOFT", "WONK"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Operator Profile",
  description: `About ${ABOUT_PROFILE.fullName} — ${ABOUT_PROFILE.metadataDescription}`,
};

export default function AboutPage() {
  return (
    <div
      className={`${fraunces.variable} min-h-dvh px-6 pt-24 pb-16 max-w-2xl mx-auto`}
      style={{ color: "var(--text-primary)" }}
    >
      {/* Telemetry metadata header */}
      <header className="mb-8 border-b border-text-muted/20 pb-6 font-mono text-xs">
        <span className="text-amber">{ABOUT_PROFILE.sysLabel}</span>
        <h1 className="font-display text-3xl md:text-4xl leading-tight mt-2 text-text-primary">
          {ABOUT_PROFILE.fullName}
        </h1>
        <p className="mt-1 uppercase text-text-muted">
          {ABOUT_PROFILE.role} · {ABOUT_PROFILE.location}
        </p>
      </header>

      {/* Main text narrative */}
      <div className="space-y-6 font-sans text-sm md:text-base leading-relaxed text-text-muted">
        <ScrollReveal>
          <section className="about-prose space-y-4">
            {ABOUT_PROFILE.introParagraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </section>
        </ScrollReveal>

        {/* Narrative background & education */}
        <ScrollReveal delay={0.05}>
          <section className="space-y-4 pt-6 border-t border-text-muted/15">
            <h2 className="font-mono text-xs tracking-widest uppercase text-amber">
              {ABOUT_PROFILE.background.heading}
            </h2>
            <p>
              {ABOUT_PROFILE.background.leadBeforeInstitution}
              <strong className="text-text-primary">
                {ABOUT_PROFILE.background.institution}
              </strong>
              {ABOUT_PROFILE.background.leadAfterInstitution}
            </p>
            <p>{ABOUT_PROFILE.background.followUp}</p>
          </section>
        </ScrollReveal>

        {/* Active coordinates / focus areas */}
        <ScrollReveal delay={0.1}>
          <section className="space-y-4 pt-6 border-t border-text-muted/15">
            <h2 className="font-mono text-xs tracking-widest uppercase text-amber">
              {ABOUT_PROFILE.focusSection.heading}
            </h2>
            <p>{ABOUT_PROFILE.focusSection.intro}</p>
            <ul className="list-disc pl-5 space-y-2.5 font-mono text-xs text-text-muted">
              {ABOUT_PROFILE.focusSection.areas.map((area) => (
                <li key={area.id}>
                  <strong className="text-text-primary">{area.title}:</strong>{" "}
                  {area.summary}
                </li>
              ))}
            </ul>
          </section>
        </ScrollReveal>

        {/* Technical capabilities */}
        <ScrollReveal delay={0.12}>
          <section className="space-y-4 pt-6 border-t border-text-muted/15">
            <h2 className="font-mono text-xs tracking-widest uppercase text-amber">
              {ABOUT_PROFILE.skillsSection.heading}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
              {ABOUT_PROFILE.skillsSection.groups.map((group) => (
                <div
                  key={group.category}
                  className="border border-text-muted/15 bg-navy/25 p-3"
                >
                  <span className="block mb-1.5 text-green">
                    {"// "}
                    {group.category.toUpperCase()}
                  </span>
                  <p className="text-text-muted leading-relaxed">
                    {group.items.join(" · ")}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </ScrollReveal>

        {/* Links section */}
        <ScrollReveal delay={0.15}>
          <section className="space-y-4 pt-6 border-t border-text-muted/15">
            <h2 className="font-mono text-xs tracking-widest uppercase text-amber">
              {ABOUT_PROFILE.uplinkSection.heading}
            </h2>
            <p className="text-xs">{ABOUT_PROFILE.uplinkSection.intro}</p>
            <div className="flex flex-wrap gap-x-6 gap-y-3 font-mono text-xs">
              {ABOUT_PROFILE.uplinkSection.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`hover:opacity-85 ${
                    link.accent === "amber" ? "text-amber" : "text-green"
                  }`}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </section>
        </ScrollReveal>
      </div>
    </div>
  );
}
