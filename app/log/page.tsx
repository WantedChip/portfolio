/**
 * app/log/page.tsx — Log Page: Pulsar Log
 *
 * Phase 7A. Pre-renders updates log timeline.
 * Converts markdown body descriptions to HTML server-side,
 * resolves related project reference details, and renders
 * individual client-side PulseEntry nodes.
 */

import type { Metadata } from "next";
import { getAllUpdates, getProjectBySlug } from "@/lib/content";
import { markdownToHtml } from "@/lib/markdown";
import { PulseEntry } from "@/components/log/pulse-entry";
import { Plate, ScaleDivider } from "@/components/plate/plate";

export const metadata: Metadata = {
  title: "Pulsar Log",
  description:
    "Operational updates, logs, and system milestones — timed like a pulsar.",
};

export default async function LogPage() {
  const entries = getAllUpdates();

  // Convert markdown bodies to HTML on the server to pass to client row components
  const updatesWithHtml = await Promise.all(
    entries.map(async (entry) => {
      const htmlBody = await markdownToHtml(entry.body);
      const project = entry.frontmatter.relatedProject
        ? getProjectBySlug(entry.frontmatter.relatedProject)
        : undefined;

      return {
        update: entry.frontmatter,
        htmlBody,
        relatedProjectTitle: project?.frontmatter.title,
      };
    })
  );

  return (
    <div
      className="min-h-dvh px-4 pt-20 pb-20 sm:px-6"
      style={{ color: "var(--text-primary)" }}
    >
      <div className="mx-auto w-full max-w-3xl">
        <Plate
          title="PULSAR LOG"
          plateNumber="PLATE 06"
          code="CHRONO"
          showDefaultScaleBar
          footerTitle="PERIODICS"
          footerMeta={
            <>
              <span>SYS_LOG // PULSAR_PERIODICS</span>
              <span>
                {updatesWithHtml.length}{" "}
                {updatesWithHtml.length === 1 ? "ENTRY" : "ENTRIES"} LOGGED
              </span>
            </>
          }
          contentClassName="p-6 sm:p-8"
        >
          {/* Console telemetry header */}
          <header className="font-mono text-xs">
            <span className="plate-label text-amber">
              SYS_LOG // PULSAR_PERIODICS
            </span>
            <p className="mt-2 plate-label text-text-muted">
              PERIODIC WORKSPACE MILESTONES AND SYSTEM ACTIVITY FEEDS
            </p>
          </header>

          <ScaleDivider className="my-6" />

          {/* Timeline entries list */}
          <div className="relative pl-1">
            {updatesWithHtml.length === 0 ? (
              <div className="font-mono text-xs italic border border-dashed border-text-muted/20 p-6 text-center text-text-muted">
                [SYSTEM_LOG] NO SYSTEM ACTIVITY LOGGED YET.
              </div>
            ) : (
              updatesWithHtml.map((item, idx) => (
                <PulseEntry
                  key={idx}
                  update={item.update}
                  htmlBody={item.htmlBody}
                  relatedProjectTitle={item.relatedProjectTitle}
                />
              ))
            )}
          </div>
        </Plate>
      </div>
    </div>
  );
}
