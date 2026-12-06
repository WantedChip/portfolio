---
title: "MCP Sandbox Guard [MOCK]"
slug: "mock-mcp-sandbox"
category: "MCP Infrastructure"
lifecycleStage: "forming"
summary: "[MOCK] Capability-scoped filesystem and network policy proxy for untrusted MCP tool invocations."
techStack:
  - "Python"
  - "Docker"
  - "MCP"
  - "JSON-RPC"
links:
  repo: "https://github.com/WantedChip/mock-mcp-sandbox"
tags:
  - "mock"
  - "mcp"
  - "security"
---

## Overview

**MCP Sandbox Guard** is a temporary `[MOCK]` instrument fixture representing a **forming** policy boundary for local agent tool calls.

## Current Build State

- Per-directory read/write allowlists enforced at the JSON-RPC transport boundary.
- Structured audit log output for every denied or rate-limited invocation.
