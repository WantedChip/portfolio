---
title: "Sovereign"
slug: "sovereign"
catalogNumber: "SOL-001"
lifecycleStage: "active"
summary: "A privacy-first, zero-server knowledge workspace that runs entirely inside your browser — local-first editing, P2P sync, bidirectional knowledge graph, and on-device AI."
techStack:
  - "React 19"
  - "TypeScript"
  - "Vite"
  - "Tiptap v3"
  - "Yjs"
  - "OPFS"
  - "Orama"
  - "WebGPU"
  - "Tailwind CSS v4"
  - "Cloudflare Workers"
links:
  repo: "https://github.com/WantedChip/Sovereign"
  live: "https://sovereign.sohamlabs.workers.dev"
startDate: "2026-01-01"
featured: true
tags:
  - "privacy-first"
  - "local-first"
  - "webgpu"
  - "yjs"
  - "p2p-sync"
  - "knowledge-graph"
  - "on-device-ai"
---

### Overview

**Sovereign** is a privacy-first, zero-server knowledge workspace engineered to run entirely within the browser. Built on the principle of complete data ownership, Sovereign ensures your notes, knowledge graphs, search indices, and AI workflows remain 100% on your device—with zero data sent to external servers.

### Why Sovereign Exists

Most modern AI-assisted note-taking tools rely heavily on cloud APIs, centralized database synchronization, and monthly subscriptions. If the server goes down or a company changes its data policies, users risk losing control of their data.

Sovereign takes a local-first approach:
- **Local Storage**: Documents live in the browser's Origin Private File System (OPFS) and Dexie.js rather than a cloud database.
- **Peer-to-Peer Sync**: Multi-device collaboration happens directly over WebRTC data channels using Yjs CRDTs without central relay servers inspecting content.
- **On-Device AI**: Semantic search, vector embeddings, RAG chat, and LLM inference execute locally on the user's GPU via WebGPU (`@mlc-ai/web-llm` & `@huggingface/transformers`).

### Key Architecture & Capabilities

- **Local-First Rich Text Editor**: Powered by Tiptap v3 with slash commands, Markdown serialization, and `[[wiki-style]]` bidirectional linking.
- **Interactive Knowledge Graph**: Rendered dynamically using Cytoscape.js to track document backlinks and relationships in real time.
- **Client-Side Hybrid Search**: Fuses BM25 keyword search with 384-dimensional vector embeddings using Orama.
- **Full Offline PWA**: The application shell, WASM binaries, and model weights are cached via Service Workers for offline reliability.
- **Data Autonomy**: Supports single-click Markdown ZIP import and export (`fflate`), preventing data lock-in.

### Current Status

**Active & Deployed.** The application is live and hosted on Cloudflare Workers static edge. Full WebGPU AI features require a WebGPU-compatible Chromium browser, while storage, editing, knowledge graph, and P2P sync function seamlessly across all modern browsers.
