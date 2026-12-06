/**
 * app/resume/page.tsx — Resume Page: Flight Log
 *
 * Structured resume ledger reading from `lib/resume.ts` (100% synced with
 * `public/resume.pdf`). Includes embedded PDF viewer + download button and
 * ScrollReveal section animations.
 */

import type { Metadata } from "next";
import { ScrollReveal } from "@/components/console/scroll-reveal";
import { RESUME_DATA } from "@/lib/resume";

export const metadata: Metadata = {
  title: "Flight Log",
  description: `Operational flight log, experience, education, and technical resume for ${RESUME_DATA.fullName}.`,
};

export default function ResumePage() {
  return (
    <div
      className="min-h-dvh px-6 pt-24 pb-16 max-w-2xl mx-auto"
      style={{ color: "var(--text-primary)" }}
    >
      {/* Registry flight log header */}
      <header className="mb-10 border-b border-text-muted/20 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <span className="font-mono text-xs tracking-widest uppercase text-amber">
            {RESUME_DATA.sysLabel}
          </span>
          <h1 className="font-display text-3xl md:text-4xl leading-tight mt-1 text-text-primary">
            {RESUME_DATA.pageTitle}
          </h1>
          <p className="font-mono text-xs text-text-muted mt-1">
            {RESUME_DATA.fullName} · {RESUME_DATA.location}
          </p>
        </div>

        {/* Download PDF button */}
        <a
          href={RESUME_DATA.pdfPath}
          download={RESUME_DATA.pdfDownloadName}
          className="font-mono text-xs px-4 py-2 border text-center transition-colors duration-150 focus:outline-none focus-visible:ring-1 border-amber text-amber bg-transparent hover:bg-amber/5"
          style={
            {
              "--tw-ring-color": "var(--phosphor-amber)",
            } as React.CSSProperties
          }
        >
          DOWNLOAD_PDF [ATS_COMPAT]
        </a>
      </header>

      <div className="space-y-10">
        {/* PDF Document Preview */}
        <ScrollReveal>
          <section className="p-4 border border-amber/20 bg-navy/40 rounded">
            <div className="flex items-center justify-between mb-3 font-mono text-xs">
              <span className="text-amber">
                [DOCUMENT_VIEWER] // PUBLIC_RESUME.PDF
              </span>
              <a
                href={RESUME_DATA.pdfPath}
                target="_blank"
                rel="noopener noreferrer"
                className="text-green hover:underline"
              >
                OPEN_FULLSCREEN ↗
              </a>
            </div>
            <iframe
              src={RESUME_DATA.pdfPath}
              title="Resume Document"
              className="w-full h-[550px] rounded border border-text-muted/20 bg-void"
            />
          </section>
        </ScrollReveal>

        {/* Summary */}
        <ScrollReveal>
          <section className="border-t border-text-muted/15 pt-6">
            <h2 className="font-mono text-xs tracking-widest uppercase mb-3 text-amber">
              OPERATOR_SUMMARY
            </h2>
            <p className="font-sans text-sm leading-relaxed text-text-muted">
              {RESUME_DATA.summary}
            </p>
          </section>
        </ScrollReveal>

        {/* Experience log timelines */}
        <ScrollReveal>
          <section>
            <h2 className="font-mono text-xs tracking-widest uppercase mb-6 border-b border-text-muted/20 pb-1 text-text-primary">
              OPERATIONAL_HISTORY
            </h2>
            <div className="space-y-8 relative pl-4 border-l border-dashed border-text-muted/20">
              {RESUME_DATA.experience.map((exp, i) => (
                <div key={i} className="relative group">
                  {/* Timeline node dot */}
                  <span
                    className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full border border-amber bg-void"
                    aria-hidden="true"
                  />
                  <div className="font-mono text-xs mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-amber">[{exp.date}]</span>
                    <span className="font-semibold text-text-primary">
                      {exp.role}
                    </span>
                    <span className="text-text-muted">{"//"}</span>
                    <span className="text-text-muted">{exp.company}</span>
                  </div>
                  <ul className="space-y-1.5 list-disc pl-4 font-sans text-sm leading-relaxed text-text-muted">
                    {exp.bullets.map((bullet, idx) => (
                      <li key={idx}>{bullet}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </ScrollReveal>

        {/* Academic foundation log */}
        <ScrollReveal delay={0.05}>
          <section>
            <h2 className="font-mono text-xs tracking-widest uppercase mb-6 border-b border-text-muted/20 pb-1 text-text-primary">
              ACADEMIC_FOUNDATION
            </h2>
            <div className="space-y-8 relative pl-4 border-l border-dashed border-text-muted/20">
              {RESUME_DATA.education.map((edu, i) => (
                <div key={i} className="relative group">
                  {/* Timeline node green dot */}
                  <span
                    className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full border border-green bg-void"
                    aria-hidden="true"
                  />
                  <div className="font-mono text-xs mb-1 flex flex-wrap items-center gap-2">
                    <span className="text-green">[{edu.date}]</span>
                    <span className="font-semibold text-text-primary">
                      {edu.degree}
                    </span>
                    <span className="text-text-muted">{"//"}</span>
                    <span className="text-text-muted">{edu.institution}</span>
                  </div>
                  <p className="font-sans text-sm leading-relaxed text-text-muted">
                    {edu.details}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </ScrollReveal>

        {/* Technical core systems specifications */}
        <ScrollReveal delay={0.1}>
          <section className="pt-6 border-t border-text-muted/15">
            <h2 className="font-mono text-xs tracking-widest uppercase mb-4 text-amber">
              SYSTEMS_CAPABILITIES
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
              {RESUME_DATA.technicalStack.map((group) => (
                <div
                  key={group.category}
                  className="border border-text-muted/15 bg-navy/25 p-3"
                >
                  <span
                    className={`block mb-2 ${
                      group.accent === "amber" ? "text-amber" : "text-green"
                    }`}
                  >
                    {"// "}
                    {group.category}
                  </span>
                  <p className="text-text-muted leading-relaxed">
                    {group.items.join(", ")}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </ScrollReveal>

        {/* Project highlights */}
        <ScrollReveal delay={0.12}>
          <section className="pt-6 border-t border-text-muted/15">
            <h2 className="font-mono text-xs tracking-widest uppercase mb-4 text-amber">
              PROJECT_HIGHLIGHTS
            </h2>
            <div className="space-y-4">
              {RESUME_DATA.projectHighlights.map((proj) => (
                <div
                  key={proj.name}
                  className="border border-text-muted/15 bg-navy/20 p-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1 font-mono text-xs">
                    <span className="font-semibold text-text-primary text-sm">
                      {proj.name}
                    </span>
                    <span className="text-amber">{proj.context}</span>
                  </div>
                  <p className="font-sans text-sm text-text-muted leading-relaxed">
                    {proj.summary}
                  </p>
                  {proj.details && proj.details.length > 0 && (
                    <ul className="mt-2 space-y-1 list-disc pl-4 font-sans text-xs leading-relaxed text-text-muted">
                      {proj.details.map((detail, idx) => (
                        <li key={idx}>{detail}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        </ScrollReveal>

        {/* Achievements & Activities */}
        <ScrollReveal delay={0.15}>
          <section className="pt-6 border-t border-text-muted/15">
            <h2 className="font-mono text-xs tracking-widest uppercase mb-4 text-amber">
              ACHIEVEMENTS_AND_ACTIVITIES
            </h2>
            <ul className="space-y-2 list-disc pl-5 font-sans text-sm leading-relaxed text-text-muted">
              {RESUME_DATA.achievements.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>
        </ScrollReveal>
      </div>
    </div>
  );
}
