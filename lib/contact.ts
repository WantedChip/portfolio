/**
 * lib/contact.ts
 *
 * Typed contact channels, Ground Report categories, and form metadata.
 * Categories align directly with `app/api/feedback/route.ts`.
 */

export type FeedbackCategory = "general" | "game" | "ux" | "bug";

export interface FeedbackCategoryOption {
  readonly value: FeedbackCategory;
  readonly label: string;
}

export interface DifficultyRatingOption {
  readonly value: string;
  readonly label: string;
}

export interface ContactChannel {
  readonly label: string;
  readonly href: string;
  readonly accent: "green" | "primary";
}

export interface ContactConfig {
  readonly sysLabel: string;
  readonly pageTitle: string;
  readonly subtitle: string;
  readonly email: string;
  readonly channels: readonly ContactChannel[];
  readonly formTitle: string;
  readonly difficultyLabel: string;
  readonly defaultDifficulty: string;
}

export const FEEDBACK_CATEGORIES: readonly FeedbackCategoryOption[] = [
  { value: "general", label: "GENERAL COMMENTS" },
  { value: "game", label: "GAME DIFFICULTY" },
  { value: "ux", label: "USER EXPERIENCE" },
  { value: "bug", label: "BUG REPORT" },
] as const;

export const DIFFICULTY_RATINGS: readonly DifficultyRatingOption[] = [
  { value: "1", label: "1 - DRIFT (VERY EASY)" },
  { value: "2", label: "2 - ACCRETION (EASY)" },
  { value: "3", label: "3 - ACCELERATION (STANDARD)" },
  { value: "4", label: "4 - GRAVITY WELL (HARD)" },
  { value: "5", label: "5 - EVENT HORIZON (EXTREME)" },
] as const;

export const CONTACT_CONFIG: ContactConfig = {
  sysLabel: "COMM_LINK // SYS_PORT_09",
  pageTitle: "Establish Uplink",
  subtitle: "DIRECT TELEMETRY CONNECTIONS TO THE OPERATOR.",
  email: "sohammishra016@gmail.com",
  channels: [
    {
      label: "→ GITHUB: WantedChip",
      href: "https://github.com/WantedChip",
      accent: "green",
    },
    {
      label: "→ LINKEDIN: mishrasoham",
      href: "https://www.linkedin.com/in/mishrasoham/",
      accent: "primary",
    },
    {
      label: "→ X_PLATFORM: @wantedchip007",
      href: "https://x.com/wantedchip007",
      accent: "primary",
    },
  ],
  formTitle: "Ground Report Registry",
  difficultyLabel: "Simulation Difficulty [1 - 5] (Observatory / Outer Rim)",
  defaultDifficulty: "3",
} as const;
