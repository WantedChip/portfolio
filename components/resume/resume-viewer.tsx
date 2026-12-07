"use client";

/**
 * components/resume/resume-viewer.tsx
 *
 * Inline document viewer for `[DOCUMENT_VIEWER] // PUBLIC_RESUME.PDF`.
 * Renders the pre-rendered high-DPI preview image (`/resume-preview.png`)
 * instead of an `<iframe src="/resume.pdf">`, preventing browser PDF handlers
 * or download managers from auto-downloading the file on page visit or
 * when opening fullscreen. Explicit downloads remain bound to
 * `DOWNLOAD_PDF [ATS_COMPAT]`.
 */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

interface ResumeViewerProps {
  previewPath: string;
  pdfPath: string;
  pdfDownloadName: string;
  fullName: string;
}

const MIN_ZOOM = 75;
const MAX_ZOOM = 175;
const ZOOM_STEP = 25;

export function ResumeViewer({
  previewPath,
  pdfPath,
  pdfDownloadName,
  fullName,
}: ResumeViewerProps) {
  const [zoom, setZoom] = useState(100);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!fullscreenOpen) return;

    const focusId = setTimeout(() => closeBtnRef.current?.focus(), 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setFullscreenOpen(false);
        openBtnRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusId);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [fullscreenOpen]);

  const zoomOut = () => setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP));
  const zoomIn = () => setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP));
  const zoomReset = () => setZoom(100);

  return (
    <>
      <section
        aria-label="Resume document viewer"
        className="p-4 border border-amber/20 bg-navy/40"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3 font-mono text-xs">
          <span className="text-amber">
            [DOCUMENT_VIEWER] // PUBLIC_RESUME.PDF
          </span>

          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Document zoom"
              className="inline-flex items-center border border-text-muted/25 bg-void/60"
            >
              <button
                type="button"
                onClick={zoomOut}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out"
                className="px-2 py-1 text-text-muted hover:text-text-primary disabled:opacity-40 focus:outline-none focus-visible:ring-1"
              >
                -
              </button>
              <button
                type="button"
                onClick={zoomReset}
                aria-label="Reset zoom to 100%"
                className="border-x border-text-muted/20 px-2 py-1 text-[11px] text-text-primary hover:text-amber focus:outline-none focus-visible:ring-1"
              >
                {zoom}%
              </button>
              <button
                type="button"
                onClick={zoomIn}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in"
                className="px-2 py-1 text-text-muted hover:text-text-primary disabled:opacity-40 focus:outline-none focus-visible:ring-1"
              >
                +
              </button>
            </div>

            <button
              ref={openBtnRef}
              type="button"
              onClick={() => setFullscreenOpen(true)}
              className="text-green hover:underline focus:outline-none focus-visible:ring-1 px-1 py-0.5"
              style={
                {
                  "--tw-ring-color": "var(--phosphor-green)",
                } as React.CSSProperties
              }
            >
              OPEN_FULLSCREEN ↗
            </button>
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Scrollable resume document preview"
          className="w-full h-[550px] overflow-auto border border-text-muted/20 bg-void/90 p-3 sm:p-4 focus:outline-none focus-visible:ring-1"
          style={
            {
              "--tw-ring-color": "var(--phosphor-amber)",
            } as React.CSSProperties
          }
        >
          <div
            className="mx-auto transition-[width] duration-150"
            style={{ width: `${zoom}%`, maxWidth: "none" }}
          >
            <Image
              src={previewPath}
              alt={`${fullName} — Resume Document (Page 1)`}
              width={1530}
              height={1980}
              priority
              unoptimized
              className="block w-full h-auto border border-text-muted/25 shadow-md"
            />
          </div>
        </div>
      </section>

      {fullscreenOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Fullscreen resume viewer"
            className="fixed inset-0 z-50 flex flex-col bg-void/95 backdrop-blur-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-text-muted/25 bg-navy/90 px-4 py-3 sm:px-6 font-mono text-xs">
              <span className="text-amber">
                [FULLSCREEN_VIEWER] // PUBLIC_RESUME.PDF
              </span>

              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="group"
                  aria-label="Fullscreen document zoom"
                  className="inline-flex items-center border border-text-muted/25 bg-void/70"
                >
                  <button
                    type="button"
                    onClick={zoomOut}
                    disabled={zoom <= MIN_ZOOM}
                    aria-label="Zoom out"
                    className="px-2.5 py-1 text-text-muted hover:text-text-primary disabled:opacity-40 focus:outline-none focus-visible:ring-1"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={zoomReset}
                    aria-label="Reset zoom to 100%"
                    className="border-x border-text-muted/20 px-2.5 py-1 text-text-primary hover:text-amber focus:outline-none focus-visible:ring-1"
                  >
                    {zoom}%
                  </button>
                  <button
                    type="button"
                    onClick={zoomIn}
                    disabled={zoom >= MAX_ZOOM}
                    aria-label="Zoom in"
                    className="px-2.5 py-1 text-text-muted hover:text-text-primary disabled:opacity-40 focus:outline-none focus-visible:ring-1"
                  >
                    +
                  </button>
                </div>

                <a
                  href={pdfPath}
                  download={pdfDownloadName}
                  className="border border-amber/40 px-3 py-1 text-amber hover:bg-amber/10 focus:outline-none focus-visible:ring-1"
                >
                  DOWNLOAD_PDF
                </a>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => {
                    setFullscreenOpen(false);
                    openBtnRef.current?.focus();
                  }}
                  className="border border-text-muted/35 px-3 py-1 text-text-primary hover:border-amber hover:text-amber focus:outline-none focus-visible:ring-1"
                >
                  CLOSE [ESC]
                </button>
              </div>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Fullscreen scrollable resume document"
              className="flex-1 overflow-auto p-4 sm:p-8 focus:outline-none"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setFullscreenOpen(false);
                  openBtnRef.current?.focus();
                }
              }}
            >
              <div
                className="mx-auto max-w-4xl transition-[width] duration-150"
                style={{ width: `${Math.max(85, zoom)}%` }}
              >
                <Image
                  src={previewPath}
                  alt={`${fullName} — Fullscreen Resume Document`}
                  width={1530}
                  height={1980}
                  unoptimized
                  className="block w-full h-auto border border-text-muted/30 shadow-2xl"
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
