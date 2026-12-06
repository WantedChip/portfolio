/**
 * lib/about.ts
 *
 * Typed operator profile data for `/about` and future 3D inspector panels.
 * Synced directly with `public/resume.pdf`.
 */

export interface FocusArea {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

export interface SkillGroup {
  readonly category: string;
  readonly items: readonly string[];
}

export interface ProfileLink {
  readonly label: string;
  readonly href: string;
  readonly accent: "amber" | "green";
}

export interface AboutProfile {
  readonly sysLabel: string;
  readonly handle: string;
  readonly fullName: string;
  readonly role: string;
  readonly location: string;
  readonly metadataDescription: string;
  readonly introParagraphs: readonly string[];
  readonly background: {
    readonly heading: string;
    readonly institution: string;
    readonly degree: string;
    readonly expectedGraduation: string;
    readonly leadBeforeInstitution: string;
    readonly leadAfterInstitution: string;
    readonly followUp: string;
  };
  readonly focusSection: {
    readonly heading: string;
    readonly intro: string;
    readonly areas: readonly FocusArea[];
  };
  readonly skillsSection: {
    readonly heading: string;
    readonly groups: readonly SkillGroup[];
  };
  readonly uplinkSection: {
    readonly heading: string;
    readonly intro: string;
    readonly links: readonly ProfileLink[];
  };
}

export const ABOUT_PROFILE: AboutProfile = {
  sysLabel: "SYS_STATUS // OPERATOR_PROFILE",
  handle: "Soham",
  fullName: "Soham Mishra",
  role: "B.E. EXTC STUDENT & SYSTEMS ENGINEER",
  location: "Mumbai, Maharashtra",
  metadataDescription:
    "B.E. Electronics & Telecommunication (EXTC) student and systems engineer building production dashboards, serverless pipelines, full-stack AI, and embedded systems.",
  introParagraphs: [
    "BE (EXTC) student and systems engineer with hands-on experience building production dashboards and serverless pipelines, plus personal work in full-stack AI, local-first web apps, and embedded systems.",
    "Comfortable across the stack — from REST APIs, WebSockets, and AWS cloud integrations to FPGA/STM32 hardware datapaths and React/Next.js frontends. Currently expanding into DevOps and CI/CD.",
  ],
  background: {
    heading: "Background & Evolution",
    institution: "Don Bosco Institute of Technology (DBIT)",
    degree: "Bachelor of Engineering – Electronics & Telecommunication (EXTC)",
    expectedGraduation: "Expected 2027",
    leadBeforeInstitution: "My engineering foundation is rooted in ",
    leadAfterInstitution:
      ", Mumbai, where I am pursuing a B.E. in Electronics & Telecommunication (EXTC, Expected 2027). Working with digital hardware datapaths, embedded controllers like STM32 and ESP8266, and Verilog HDL on FPGAs trained me to treat software as constrained signal and state flow.",
    followUp:
      "That systems discipline carries directly into full-stack engineering — whether architecting offline-resilient fleet telemetry at Uniproc Energies, local-first CRDT collaboration and WebGPU inference in Sovereign, or serverless multilingual AI workflows on AWS.",
  },
  focusSection: {
    heading: "Active Coordinates",
    intro: "Current engineering operations span production systems and personal R&D:",
    areas: [
      {
        id: "uniproc",
        title: "Uniproc Energies (Tech Intern, Sept 2025 – Apr 2026)",
        summary:
          "Built a real-time fleet tracking dashboard with live map visualization, multi-status filtering, browser IndexedDB offline fallback, and a serverless WebSockets + AWS Lambda telemetry report pipeline.",
      },
      {
        id: "sovereign",
        title: "Sovereign (Local-First Knowledge Workspace)",
        summary:
          "Zero-server workspace featuring real-time P2P collaboration (Yjs CRDTs over WebRTC), bidirectional knowledge graph, on-device WebGPU LLM inference + hybrid BM25/vector search, and an offline PWA on Cloudflare Workers.",
      },
      {
        id: "neta-ai",
        title: "Neta AI (AI for Bharat Hackathon, 2025)",
        summary:
          "Multilingual civic platform covering 10+ government schemes across WhatsApp and Web in 8 Indian languages using AWS Lambda, DynamoDB, AWS Bedrock, AWS Polly, and React.js.",
      },
      {
        id: "python-scripts",
        title: "python-scripts (Open-Source Monorepo)",
        summary:
          "300+ standalone Python utilities scaling toward 1000+ scripts, backed by a cross-OS GitHub Actions CI/CD pipeline (black, isort, flake8, pylint, mypy, bandit, vulture, pytest) on Python 3.12–3.14.",
      },
    ],
  },
  skillsSection: {
    heading: "Technical Capabilities",
    groups: [
      {
        category: "Languages & Backend",
        items: ["Python", "SQL", "C", "C++", "Flask", "REST APIs", "WebSockets"],
      },
      {
        category: "Frontend & Cloud",
        items: [
          "React.js",
          "Next.js",
          "Tailwind CSS",
          "shadcn UI",
          "AWS (S3, Bedrock, Polly, Lambda, DynamoDB)",
          "Cloudflare Workers",
        ],
      },
      {
        category: "Embedded & Digital",
        items: ["Arduino", "STM32", "ESP8266", "FPGA (Verilog HDL)"],
      },
      {
        category: "DevOps, Testing & Exploring",
        items: [
          "Git",
          "GitHub Actions (CI/CD)",
          "JMeter",
          "ZAP",
          "Wireshark",
          "Docker / Kubernetes / Linux / GCP / OCI / LLMs & Vector DBs",
        ],
      },
    ],
  },
  uplinkSection: {
    heading: "Communications Uplink",
    intro: "Direct telemetry lines and operational registries:",
    links: [
      {
        label: "→ GITHUB // WANTEDCHIP",
        href: "https://github.com/WantedChip",
        accent: "amber",
      },
      {
        label: "→ LINKEDIN",
        href: "https://www.linkedin.com/in/mishrasoham/",
        accent: "green",
      },
      {
        label: "→ X_PLATFORM",
        href: "https://x.com/wantedchip007",
        accent: "green",
      },
    ],
  },
} as const;
