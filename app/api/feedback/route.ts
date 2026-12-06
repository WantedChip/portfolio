import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";

/**
 * app/api/feedback/route.ts — Transactional feedback API route handler
 *
 * Phase 7C & Phase 13A Hardening:
 *   - Per-IP sliding-window rate limiting with bounded in-memory store
 *   - Request size guard (Content-Length + raw body byte length)
 *   - Strict Zod payload validation (allowlisted category, bounded lengths, optional email)
 *   - Honeypot check (botField): quietly discards automated spam when populated with a string
 *   - HTML entity escaping for email body and CRLF/control-char stripping for headers/logs
 *   - Explicit Resend `{ error }` handling returning HTTP 502 on upstream failure
 *   - Environment-configured FEEDBACK_FROM / FEEDBACK_TO with safe defaults
 */

const MAX_BODY_BYTES = 16 * 1024; // 16 KB
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 5;
const MAX_TRACKED_IPS = 1000;

const ipRequestLog = new Map<string, number[]>();

const feedbackSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .max(100, "Operator name must be 100 characters or fewer.")
    .optional()
    .default(""),
  email: z
    .string()
    .trim()
    .max(254, "Email coordinate must be 254 characters or fewer.")
    .refine(
      (value) => value === "" || z.email().safeParse(value).success,
      "Return coordinate must be a valid email address."
    )
    .optional()
    .default(""),
  category: z.enum(["general", "game", "ux", "bug"]),
  message: z
    .string()
    .trim()
    .min(1, "Message narrative is required.")
    .max(4000, "Message narrative must be 4000 characters or fewer."),
  difficultyRating: z.number().int().min(1).max(5).optional(),
  botField: z.string().max(200).optional().default(""),
});

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeSingleLine(input: string, maxLength = 200): string {
  return input
    .replace(/[\r\n\u0000-\u001F\u007F]+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function redactEmail(email: string): string {
  if (!email) return "None";
  const atIndex = email.indexOf("@");
  if (atIndex <= 0) return "[REDACTED]";
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  const visiblePrefix = local.slice(0, Math.min(2, local.length));
  return `${visiblePrefix}***@${sanitizeSingleLine(domain, 120)}`;
}

function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return sanitizeSingleLine(firstIp, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return sanitizeSingleLine(realIp, 64);
  return "unknown";
}

function checkRateLimit(clientIp: string, now: number): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  if (!ipRequestLog.has(clientIp) && ipRequestLog.size >= MAX_TRACKED_IPS) {
    for (const [ip, timestamps] of ipRequestLog.entries()) {
      const active = timestamps.filter((ts) => ts > windowStart);
      if (active.length === 0) {
        ipRequestLog.delete(ip);
      } else {
        ipRequestLog.set(ip, active);
      }
      if (ipRequestLog.size < MAX_TRACKED_IPS) break;
    }
    if (ipRequestLog.size >= MAX_TRACKED_IPS) {
      const oldestKey = ipRequestLog.keys().next().value;
      if (oldestKey !== undefined) ipRequestLog.delete(oldestKey);
    }
  }

  const recent = (ipRequestLog.get(clientIp) ?? []).filter(
    (ts) => ts > windowStart
  );

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequestLog.set(clientIp, recent);
    const oldestInWindow = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  ipRequestLog.set(clientIp, recent);
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function POST(request: Request) {
  try {
    // ── Rate Limiting ──
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(clientIp, Date.now());
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait before transmitting again." },
        {
          status: 429,
          headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
        }
      );
    }

    // ── Body Size Guard ──
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
      const declaredBytes = Number(contentLengthHeader);
      if (Number.isFinite(declaredBytes) && declaredBytes > MAX_BODY_BYTES) {
        return NextResponse.json(
          { error: "Transmission payload exceeds size limit." },
          { status: 413 }
        );
      }
    }

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Transmission payload exceeds size limit." },
        { status: 413 }
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: "Malformed JSON payload." },
        { status: 400 }
      );
    }

    // ── Honeypot Spam Mitigation ──
    if (
      typeof parsedJson === "object" &&
      parsedJson !== null &&
      "botField" in parsedJson &&
      typeof (parsedJson as { botField: unknown }).botField === "string" &&
      (parsedJson as { botField: string }).botField.trim() !== ""
    ) {
      console.warn("[spam_mitigation] Honeypot field populated. Quietly discarding.");
      return NextResponse.json({ success: true, telemetry: "discarded" });
    }

    // ── Strict Schema Validation ──
    const validation = feedbackSchema.safeParse(parsedJson);
    if (!validation.success) {
      const firstIssue = validation.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message || "Invalid transmission payload.",
        },
        { status: 400 }
      );
    }

    const { name, email, category, message, difficultyRating } = validation.data;
    const safeCategory = category.toUpperCase();
    const effectiveDifficulty =
      category === "game" && difficultyRating !== undefined
        ? difficultyRating
        : undefined;

    const resendApiKey = process.env.RESEND_API_KEY;

    // ── Safe Local Fallback ──
    if (!resendApiKey) {
      console.log("[SYS_LOG_FEEDBACK] Ground report received (fallback mode):", {
        operator: name ? sanitizeSingleLine(name, 60) : "Anonymous",
        email: redactEmail(email),
        category: safeCategory,
        difficultyRating: effectiveDifficulty ?? null,
        narrativePreview: sanitizeSingleLine(message, 160),
      });

      return NextResponse.json({ success: true, fallback: true });
    }

    // ── Resend Email Integration ──
    const resend = new Resend(resendApiKey);
    const fromAddress = process.env.FEEDBACK_FROM || "onboarding@resend.dev";
    const toAddress = process.env.FEEDBACK_TO || "sohammishra016@gmail.com";

    const emailSubject = sanitizeSingleLine(
      `[Cosmos Registry] Ground Report: ${safeCategory}`,
      120
    );
    const escapedName = escapeHtml(name || "Anonymous");
    const escapedEmail = escapeHtml(email || "None");
    const escapedCategory = escapeHtml(safeCategory);
    const escapedMessage = escapeHtml(message);

    const emailHtml = `
      <h2>System Ground Report Registry</h2>
      <p><strong>Operator Name:</strong> ${escapedName}</p>
      <p><strong>Return Coordinate/Email:</strong> ${escapedEmail}</p>
      <p><strong>Classification:</strong> ${escapedCategory}</p>
      ${
        effectiveDifficulty !== undefined
          ? `<p><strong>Game Difficulty Rating:</strong> ${effectiveDifficulty} / 5</p>`
          : ""
      }
      <hr />
      <h3>Narrative:</h3>
      <p style="white-space: pre-wrap;">${escapedMessage}</p>
    `;

    const { error } = await resend.emails.send({
      from: fromAddress,
      to: toAddress,
      replyTo: email ? sanitizeSingleLine(email, 254) : undefined,
      subject: emailSubject,
      html: emailHtml,
    });

    if (error) {
      console.error("[api/feedback] Resend dispatch error:", {
        name: sanitizeSingleLine(error.name, 60),
        statusCode: error.statusCode,
        message: sanitizeSingleLine(error.message, 160),
      });
      return NextResponse.json(
        { error: "Upstream mail dispatch failed." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(
      "[api/feedback] Route handler exception:",
      error instanceof Error ? sanitizeSingleLine(error.message, 160) : "Unknown error"
    );
    return NextResponse.json(
      { error: "Internal transmission error occurred." },
      { status: 500 }
    );
  }
}
