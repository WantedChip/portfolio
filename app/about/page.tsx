/**
 * app/about/page.tsx — About Page: Operator Profile
 *
 * Static text-forward narrative reading from `lib/about.ts` (synced with
 * `public/resume.pdf`). Sections wrapped in ScrollReveal for GSAP scroll reveals.
 */

import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import { ScrollReveal } from "@/components/console/scroll-reveal";
import { Plate, ScaleDivider } from "@/components/plate/plate";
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
      className={`${fraunces.variable} min-h-dvh px-4 pt-20 pb-20 sm:px-6`}
      style={{ color: "var(--text-primary)" }}
    >
      <div className="mx-auto w-full max-w-3xl">
        <Plate
          title="ABOUT"
          plateNumber="PLATE 04"
          code="OP-PROFILE"
          showDefaultScaleBar
          footerTitle="OPERATOR"
          footerMeta={
            <>
              <span>{ABOUT_PROFILE.sysLabel}</span>
              <span>
                {ABOUT_PROFILE.role} · {ABOUT_PROFILE.location}
              </span>
            </>
          }
          contentClassName="p-6 sm:p-8"
        >
          {/* Telemetry metadata header */}
          <header className="font-mono text-xs">
            <span className="plate-label text-amber">
              {ABOUT_PROFILE.sysLabel}
            </span>
            <h2 className="mt-2 font-sans text-xl sm:text-2xl font-medium uppercase tracking-[0.26em] leading-snug text-text-primary">
              {ABOUT_PROFILE.fullName}
            </h2>
            <p className="mt-1.5 plate-label text-text-muted">
              {ABOUT_PROFILE.role} · {ABOUT_PROFILE.location}
            </p>
          </header>

          <ScaleDivider className="my-6" />

          {/* Main text narrative */}
          <div className="space-y-6 font-sans text-sm md:text-base leading-relaxed text-text-muted">
            <ScrollReveal>
              <section className="about-prose space-y-4">
                {ABOUT_PROFILE.introParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </section>
            </ScrollReveal>

            <ScaleDivider />

            {/* Narrative background & education */}
            <ScrollReveal delay={0.05}>
              <section className="space-y-4">
                <h2 className="font-sans text-xs font-medium uppercase tracking-[0.24em] text-amber">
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

            <ScaleDivider />

            {/* Active coordinates / focus areas */}
            <ScrollReveal delay={0.1}>
              <section className="space-y-4">
                <h2 className="font-sans text-xs font-medium uppercase tracking-[0.24em] text-amber">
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

            <ScaleDivider />

            {/* Technical capabilities */}
            <ScrollReveal delay={0.12}>
              <section className="space-y-4">
                <h2 className="font-sans text-xs font-medium uppercase tracking-[0.24em] text-amber">
                  {ABOUT_PROFILE.skillsSection.heading}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                  {ABOUT_PROFILE.skillsSection.groups.map((group) => (
                    <div
                      key={group.category}
                      className="border border-text-muted/20 bg-navy/25 p-3"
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

            <ScaleDivider />

            {/* Links section */}
            <ScrollReveal delay={0.15}>
              <section className="space-y-4">
                <h2 className="font-sans text-xs font-medium uppercase tracking-[0.24em] text-amber">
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
        </Plate>
      </div>
    </div>
  );
}
