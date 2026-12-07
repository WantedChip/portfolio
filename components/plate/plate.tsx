import { useId, type RefObject } from "react";

export interface PlateProps {
  /** Top tracked-caps plate title (e.g., "PROJECTS", "INSTRUMENTS"). */
  title: string;
  /** Semantic heading level for the top title (defaults to "h1"). */
  headingLevel?: "h1" | "h2";
  /** Optional ref attached directly to the top heading element (e.g. NGC-404 Fx). */
  titleRef?: RefObject<HTMLHeadingElement | null>;
  /** Optional plate number (e.g., "PLATE 04"). */
  plateNumber?: string;
  /** Optional sector or catalog code (e.g., "SOL-SYS"). */
  code?: string;
  /** Optional scale bar mounted directly beneath the top title (e.g., 14D timeline). */
  scaleBar?: React.ReactNode;
  /** When true and `scaleBar` is omitted, renders a static `--scale-bar` strip. */
  showDefaultScaleBar?: boolean;
  /** Optional bottom tracked-caps word (e.g., "EXPLORATION", "ARCHIVE"). */
  footerTitle?: string;
  /** Optional bottom metadata slot (colophon, coordinates, or legend). */
  footerMeta?: React.ReactNode;
  /** Landmark/container element — never renders a second <main>. */
  as?: "section" | "div";
  /** Optional classes applied to the outer plate frame. */
  className?: string;
  /** Optional classes applied to the inner plate body container. */
  contentClassName?: string;
  /** Controls the ~85% --deep-navy scrim behind text blocks ("scrim" default, "clear" for open visual stages). */
  stageBackdrop?: "scrim" | "clear";
  children: React.ReactNode;
}

const CORNER_MARKS = [
  "top-1.5 left-1.5 border-t border-l",
  "top-1.5 right-1.5 border-t border-r",
  "bottom-1.5 left-1.5 border-b border-l",
  "bottom-1.5 right-1.5 border-b border-r",
] as const;

/**
 * Numbered star-atlas plate frame inspired by the 1986 NASA
 * "Solar System Exploration" mission plate.
 *
 * Uses CSS letter-spacing tracking (never literal spaced letters) and
 * design tokens exclusively. Always renders a <section> or <div>, never <main>.
 */
export function Plate({
  title,
  headingLevel = "h1",
  titleRef,
  plateNumber,
  code,
  scaleBar,
  showDefaultScaleBar = false,
  footerTitle,
  footerMeta,
  as = "section",
  className = "",
  contentClassName = "",
  stageBackdrop = "scrim",
  children,
}: PlateProps) {
  const headingId = useId();
  const Container = as;
  const Heading = headingLevel;
  const plateDesignation = [plateNumber, code].filter(Boolean).join(" / ");
  const isClear = stageBackdrop === "clear";
  const outerBgClass = isClear ? "bg-transparent" : "bg-navy/85";
  const headerChromeBgClass = isClear
    ? "bg-navy/85 -mx-3 -mt-3 px-3 pt-3 sm:-mx-5 sm:-mt-5 sm:px-5 sm:pt-5"
    : "";
  const footerChromeBgClass = isClear
    ? "bg-navy/85 -mx-3 -mb-3 px-3 pb-3 sm:-mx-5 sm:-mb-5 sm:px-5 sm:pb-5"
    : "";
  const innerBgClass = "bg-transparent";

  return (
    <Container
      aria-labelledby={as === "section" ? headingId : undefined}
      className={`relative w-full border border-text-muted/25 ${outerBgClass} p-3 sm:p-5 ${className}`}
    >
      {/* Corner registration ticks */}
      {CORNER_MARKS.map((positionClasses) => (
        <span
          key={positionClasses}
          aria-hidden="true"
          className={`pointer-events-none absolute z-10 h-2.5 w-2.5 border-amber/60 ${positionClasses}`}
        />
      ))}

      {/* Top plate header */}
      <header className={`pb-3 ${headerChromeBgClass}`}>
        {plateDesignation && (
          <div className="mb-2 flex items-center justify-between gap-4">
            <span className="plate-label text-text-muted">{plateDesignation}</span>
          </div>
        )}

        <Heading
          id={headingId}
          ref={titleRef}
          className="plate-title ps-[var(--tracking-title)] text-center text-sm sm:text-base md:text-lg leading-snug text-text-primary"
        >
          {title}
        </Heading>

        {scaleBar ? (
          <div className="mt-3">{scaleBar}</div>
        ) : showDefaultScaleBar ? (
          <div
            aria-hidden="true"
            className="mt-3 h-1.5 w-full border border-text-muted/25"
            style={{ backgroundImage: "var(--scale-bar)" }}
          />
        ) : null}
      </header>

      {/* Main hairline-framed plate interior */}
      <div
        className={`relative border border-text-muted/25 ${innerBgClass} ${contentClassName}`}
      >
        {children}
      </div>

      {/* Bottom plate footer */}
      {(footerTitle || footerMeta) && (
        <footer className={`pt-3 flex flex-col gap-2 ${footerChromeBgClass}`}>
          {footerTitle && (
            <p className="plate-title ps-[var(--tracking-title)] text-center text-xs sm:text-sm leading-snug text-text-primary">
              {footerTitle}
            </p>
          )}
          {footerMeta && (
            <div className="plate-label text-text-muted flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              {footerMeta}
            </div>
          )}
        </footer>
      )}
    </Container>
  );
}

/**
 * Reusable --scale-bar motif divider for content sections inside <Plate>.
 */
export function ScaleDivider({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`h-1 w-full border border-text-muted/20 ${className}`}
      style={{ backgroundImage: "var(--scale-bar)" }}
    />
  );
}
