"use client";

/**
 * components/contact/contact-uplink.tsx
 *
 * Client component for Contact & Ground Report Feedback Form.
 * Consumes typed channel and form metadata from `lib/contact.ts` and
 * respects `reducedMotion` from SiteModeProvider.
 */

import { useState } from "react";
import { useSiteMode } from "@/components/console/site-mode-context";
import { Plate, ScaleDivider } from "@/components/plate/plate";
import {
  CONTACT_CONFIG,
  DIFFICULTY_RATINGS,
  FEEDBACK_CATEGORIES,
  type FeedbackCategory,
} from "@/lib/contact";

export function ContactUplink() {
  const { reducedMotion } = useSiteMode();

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState<FeedbackCategory>("general");
  const [message, setMessage] = useState("");
  const [difficultyRating, setDifficultyRating] = useState(
    CONTACT_CONFIG.defaultDifficulty,
  );
  const [botField, setBotField] = useState(""); // Honeypot field

  // Status state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">(
    "idle",
  );
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus("idle");
    setErrorMessage("");

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          category,
          message,
          difficultyRating:
            category === "game" ? parseInt(difficultyRating, 10) : undefined,
          botField,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSubmitStatus("success");
        setName("");
        setEmail("");
        setCategory("general");
        setMessage("");
        setDifficultyRating(CONTACT_CONFIG.defaultDifficulty);
      } else {
        setSubmitStatus("error");
        setErrorMessage(data.error || "Uplink transmission failed.");
      }
    } catch {
      setSubmitStatus("error");
      setErrorMessage("Uplink channel connection lost.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-dvh px-4 pt-20 pb-20 sm:px-6"
      style={{ color: "var(--text-primary)" }}
    >
      <div className="mx-auto w-full max-w-4xl">
        <Plate
          title="UPLINK"
          plateNumber="PLATE 07"
          code="COMMS"
          showDefaultScaleBar
          footerTitle="TRANSMISSION"
          footerMeta={
            <>
              <span>{CONTACT_CONFIG.sysLabel}</span>
              <span>{CONTACT_CONFIG.email.toUpperCase()}</span>
            </>
          }
          contentClassName="p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* ── Left Column: Direct Uplinks ── */}
            <div>
              <header className="font-mono text-xs">
                <span className="plate-label text-amber">
                  {CONTACT_CONFIG.sysLabel}
                </span>
                <h2 className="mt-2 font-sans text-xl sm:text-2xl font-medium uppercase tracking-[0.26em] leading-snug text-text-primary">
                  {CONTACT_CONFIG.pageTitle}
                </h2>
                <p className="mt-1.5 text-text-muted">
                  {CONTACT_CONFIG.subtitle}
                </p>
              </header>

              <ScaleDivider className="my-6" />

              <div className="space-y-6 font-mono text-xs text-text-muted">
                <div className="border border-text-muted/20 p-4">
                  <span className="block mb-2 text-amber">
                    {"// EMAIL_UPLINK"}
                  </span>
                  <a
                    href={`mailto:${CONTACT_CONFIG.email}`}
                    className="hover:opacity-85 font-semibold text-text-primary text-sm break-all"
                  >
                    {CONTACT_CONFIG.email}
                  </a>
                </div>

                <div className="border border-text-muted/20 p-4">
                  <span className="block mb-2 text-amber">
                    {"// REGISTRY_PLATFORMS"}
                  </span>
                  <ul className="space-y-3">
                    {CONTACT_CONFIG.channels.map((channel) => (
                      <li key={channel.href}>
                        <a
                          href={channel.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`hover:opacity-85 block ${
                            channel.accent === "green"
                              ? "text-green"
                              : "text-text-primary"
                          }`}
                        >
                          {channel.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* ── Right Column: Ground Report Form ── */}
            <div>
              <div className="border border-amber/25 bg-navy/25 p-6">
                <h2 className="font-sans text-xs font-medium uppercase tracking-[0.24em] mb-4 border-b border-text-muted/20 pb-2 text-text-primary">
                  {CONTACT_CONFIG.formTitle}
                </h2>

                {submitStatus === "success" ? (
                  /* Themed confirmation state screen */
                  <div className="font-mono text-xs py-10 text-center space-y-4">
                    <span className="text-green text-2xl block">
                      ✓ UPLINK_SUCCESS
                    </span>
                    <p className="text-text-primary">
                      REPORT RECEIVED. DATA RECORDED IN SYSTEM SHIELD LOGS.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitStatus("idle")}
                      className="px-3 py-1.5 border border-amber/35 text-amber hover:bg-amber/5"
                    >
                      TRANSMIT NEW REPORT
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Honeypot field (hidden from users, but filled by spam bots) */}
                    <div
                      className="opacity-0 absolute w-0 h-0 pointer-events-none -z-50"
                      aria-hidden="true"
                    >
                      <label htmlFor="botField">Leave this empty</label>
                      <input
                        id="botField"
                        type="text"
                        value={botField}
                        onChange={(e) => setBotField(e.target.value)}
                        tabIndex={-1}
                        autoComplete="off"
                      />
                    </div>

                    {/* Name (Optional) */}
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="name"
                        className="plate-label text-text-muted"
                      >
                        Operator Name (Optional)
                      </label>
                      <input
                        id="name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter name"
                        className="bg-void border border-text-muted/30 p-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-amber"
                      />
                    </div>

                    {/* Email (Optional) */}
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="email"
                        className="plate-label text-text-muted"
                      >
                        Return Coordinates [Email] (Optional)
                      </label>
                      <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@domain.com"
                        className="bg-void border border-text-muted/30 p-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-amber"
                      />
                    </div>

                    {/* Category */}
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="category"
                        className="plate-label text-text-muted"
                      >
                        Report Classification
                      </label>
                      <select
                        id="category"
                        value={category}
                        onChange={(e) =>
                          setCategory(e.target.value as FeedbackCategory)
                        }
                        className="bg-void border border-text-muted/30 p-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-amber"
                      >
                        {FEEDBACK_CATEGORIES.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Difficulty Rating (Conditional) */}
                    {category === "game" && (
                      <div
                        className={`flex flex-col gap-1 border-l-2 border-amber pl-3 py-1${
                          reducedMotion ? "" : " animate-pulse"
                        }`}
                      >
                        <label
                          htmlFor="difficulty"
                          className="plate-label text-text-muted"
                        >
                          {CONTACT_CONFIG.difficultyLabel}
                        </label>
                        <select
                          id="difficulty"
                          value={difficultyRating}
                          onChange={(e) => setDifficultyRating(e.target.value)}
                          className="bg-void border border-text-muted/30 p-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-amber"
                        >
                          {DIFFICULTY_RATINGS.map((rating) => (
                            <option key={rating.value} value={rating.value}>
                              {rating.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Message */}
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="message"
                        className="plate-label text-text-muted"
                      >
                        Telemetry Narrative [Message]
                      </label>
                      <textarea
                        id="message"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Enter message details..."
                        required
                        rows={4}
                        className="bg-void border border-text-muted/30 p-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-amber"
                      />
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full font-mono text-xs py-2 border border-amber text-amber bg-transparent uppercase text-center hover:bg-amber/5 focus:outline-none focus-visible:ring-1"
                      style={
                        {
                          "--tw-ring-color": "var(--phosphor-amber)",
                        } as React.CSSProperties
                      }
                    >
                      {isSubmitting ? "TRANSMITTING..." : "TRANSMIT REPORT"}
                    </button>

                    {/* Error messages */}
                    {submitStatus === "error" && (
                      <div
                        role="alert"
                        className="plate-label text-center mt-2 text-signal"
                      >
                        Error: {errorMessage}
                      </div>
                    )}
                  </form>
                )}
              </div>
            </div>
          </div>
        </Plate>
      </div>
    </div>
  );
}
