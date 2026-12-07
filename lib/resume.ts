/**
 * lib/resume.ts
 *
 * Typed structured resume data synced 100% with `public/resume.pdf`.
 */

export interface ResumeExperience {
  readonly date: string;
  readonly role: string;
  readonly company: string;
  readonly bullets: readonly string[];
}

export interface ResumeEducation {
  readonly date: string;
  readonly degree: string;
  readonly institution: string;
  readonly details: string;
}

export interface ResumeSkillCategory {
  readonly category: string;
  readonly items: readonly string[];
  readonly accent: "amber" | "green";
}

export interface ResumeProjectHighlight {
  readonly name: string;
  readonly context: string;
  readonly summary: string;
  readonly details?: readonly string[];
}

export interface ResumeData {
  readonly sysLabel: string;
  readonly pageTitle: string;
  readonly fullName: string;
  readonly location: string;
  readonly email: string;
  readonly phone: string;
  readonly summary: string;
  readonly pdfPath: string;
  readonly previewPath: string;
  readonly pdfDownloadName: string;
  readonly experience: readonly ResumeExperience[];
  readonly education: readonly ResumeEducation[];
  readonly technicalStack: readonly ResumeSkillCategory[];
  readonly projectHighlights: readonly ResumeProjectHighlight[];
  readonly achievements: readonly string[];
}

export const RESUME_DATA: ResumeData = {
  sysLabel: "REGISTRY // FLIGHT_LOG",
  pageTitle: "Flight Log",
  fullName: "Soham Mishra",
  location: "Mumbai, Maharashtra",
  email: "sohammishra016@gmail.com",
  phone: "+91 87796 96844",
  summary:
    "BE (EXTC) student and systems engineer with hands-on experience building production dashboards and serverless pipelines, plus personal work in full-stack AI, local-first web apps, and embedded systems. Comfortable across the stack – from REST APIs and cloud integrations (AWS) to hardware datapaths and React/Next.js frontends. Expanding into DevOps and CI/CD.",
  pdfPath: "/resume.pdf",
  previewPath: "/resume-preview.png",
  pdfDownloadName: "Soham_Mishra_Resume.pdf",
  experience: [
    {
      date: "SEPT 2025 – APR 2026",
      role: "TECH INTERN",
      company: "UNIPROC ENERGIES",
      bullets: [
        "Built a real-time fleet tracking dashboard with live map visualization, multi-status filtering (moving/idle/parked/stopped), and offline-resilient data access via browser IndexedDB fallback.",
        "Engineered a serverless ingestion pipeline (WebSockets + AWS Lambda) to filter and structure real-time telemetry into downloadable CSV/PDF reports (fleet performance, geofencing, driving behavior, fuel usage).",
      ],
    },
  ],
  education: [
    {
      date: "EXPECTED 2027",
      degree: "BACHELOR OF ENGINEERING – ELECTRONICS & TELECOMMUNICATION (EXTC)",
      institution: "DON BOSCO INSTITUTE OF TECHNOLOGY, MUMBAI",
      details: "HSC (Science): 60.50% (2022) — SSC: 79.60% (2020)",
    },
  ],
  technicalStack: [
    {
      category: "LANGUAGES",
      items: ["Python", "SQL", "C", "C++"],
      accent: "amber",
    },
    {
      category: "BACKEND",
      items: ["Flask", "REST APIs", "WebSockets"],
      accent: "amber",
    },
    {
      category: "FRONTEND",
      items: ["React.js", "Next.js", "Tailwind CSS", "shadcn UI"],
      accent: "amber",
    },
    {
      category: "CLOUD",
      items: ["AWS (S3, Bedrock, Polly, Lambda, DynamoDB)", "Cloudflare Workers"],
      accent: "amber",
    },
    {
      category: "EMBEDDED & DIGITAL",
      items: ["Arduino", "STM32", "ESP8266", "FPGA (Verilog HDL)"],
      accent: "green",
    },
    {
      category: "DEVOPS & TESTING",
      items: ["Git", "GitHub Actions (CI/CD)", "JMeter", "ZAP", "Wireshark"],
      accent: "green",
    },
    {
      category: "CURRENTLY LEARNING",
      items: ["Docker", "Kubernetes", "Linux", "GCP", "OCI", "LLMs/NLP", "Vector DBs"],
      accent: "green",
    },
  ],
  projectHighlights: [
    {
      name: "Sovereign",
      context: "Personal Project, v1 — Live Demo",
      summary: "Local-First, Zero-Server Knowledge Workspace.",
      details: [
        "Built a fully local-first knowledge workspace with real-time P2P collaboration (Yjs CRDTs over WebRTC) and a bidirectional knowledge graph, using React 19, TypeScript, and Tiptap v3 – no backend server.",
        "Implemented on-device AI (WebGPU-accelerated local LLM inference + hybrid BM25/vector semantic search) and a fully offline-capable PWA, deployed on Cloudflare Workers.",
      ],
    },
    {
      name: "Neta AI",
      context: "AI for Bharat Hackathon (hack2skill × AWS), 2025",
      summary: "Multilingual Government Scheme & Grievance Platform.",
      details: [
        "Deployed a live civic platform covering 10+ government schemes across WhatsApp and Web, by building a serverless backend with AWS Lambda for webhook/conversation flow and DynamoDB for message state management.",
        "Enabled AI-powered assistance in 8 Indian languages by integrating AWS Bedrock for eligibility checks and grievance classification, AWS Polly for voice output, and a React.js frontend with i18n and an admin dashboard.",
      ],
    },
    {
      name: "python-scripts",
      context: "Personal Project, Active — 300+ scripts",
      summary: "Open-Source Python Utility Monorepo.",
      details: [
        "Building a growing, categorized collection of standalone Python scripts (automation, checkers, tools), architected for long-term scale toward 1000+ scripts.",
        "Set up an automated CI/CD pipeline via GitHub Actions enforcing code quality (black, isort, flake8, pylint, mypy, bandit, vulture, pytest) across Linux, Windows, and macOS on Python 3.12–3.14.",
      ],
    },
    {
      name: "OmniLog (in dev)",
      context: "Observability Platform",
      summary:
        "High-throughput observability platform (50K+ events/sec) with Rust ingestion & AI incident triage.",
    },
    {
      name: "WhereToNext",
      context: "Travel Discovery",
      summary:
        "Tier-ranked travel discovery site with an interactive 3D globe and an AI-enriched Python data pipeline.",
    },
    {
      name: "8-bit ALU on FPGA",
      context: "Hardware / Digital",
      summary:
        "Verilog HDL ALU datapath (FSM, Double Dabble algo) with a Next.js companion app.",
    },
    {
      name: "AI Air Quality System",
      context: "IoT & ML",
      summary:
        "Random Forest AQI forecasting from live IoT sensor data via a Flask + React.js dashboard.",
    },
  ],
  achievements: [
    "AI for Bharat Hackathon (hack2skill × AWS, 2025) – Deployed Neta AI, a live multilingual civic platform with full AWS cloud integration.",
    "Smart India Hackathon (SIH) 2024 – Participated; submitted project for national-level screening.",
    "Winner Nominee, International Space Science Competition (ISSC 2020) – Nationally recognized space science research project.",
    "IETE Student Member (2024–2027); designing open-source AI/DevOps tools (MCP servers, agent tooling).",
  ],
} as const;
