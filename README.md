<div align="center">

# Portfolio Cosmos — System Console

**Operational Knowledge, Projects & Systems Ledger**

[![Deployed on Cloudflare Workers](https://img.shields.io/badge/Deployed%20on-Cloudflare%20Workers-F38020?logo=cloudflare)](https://portfolio.sohamlabs.workers.dev)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38B2AC?logo=tailwind-css)

[**Live Preview**](https://portfolio.sohamlabs.workers.dev) · [Projects](#projects) · [Deployment](#hosting--deployment)

</div>

---

### 🌐 Live System Preview
> **Live Site Preview:** [https://portfolio.sohamlabs.workers.dev](https://portfolio.sohamlabs.workers.dev)

A personal portfolio styled as an interactive retro-futuristic telemetry console and galaxy cosmos. Built with Next.js App Router, GSAP animations, Zod content validation, and Web Audio API sound synthesis.

---

## 🛠️ Stack & Architecture

- **Framework**: Next.js 16 (App Router, Static Generation)
- **Styling**: Tailwind CSS v4 + Vanilla CSS Tokens
- **Animation**: GSAP + `@gsap/react` (MotionPathPlugin, ScrollTrigger)
- **Content Engine**: Local Markdown with gray-matter & Zod schema validation
- **Hosting**: Cloudflare Workers

---

## ☁️ Hosting & Deployment (Cloudflare Workers)

This application is configured for deployment to **Cloudflare Workers** using Wrangler and OpenNext.

### Key Deployment Notes

1. **Adapter**: Recommended path uses `@opennextjs/cloudflare` to transform Next.js build output into Cloudflare Workers `workerd` runtime bundles.
2. **Node.js Compatibility**: Enabled via `compatibility_flags = ["nodejs_compat"]` in `wrangler.toml`.
3. **Static Assets**: Static assets are bound to `[assets]` in `wrangler.toml` for low-latency edge delivery.

### Configuration Files
- [`wrangler.toml`](file:///c:/Users/Lenovo/Downloads/Documents/workspace/portfolio/wrangler.toml): Cloudflare Workers deployment configuration.
- [`wrangler.js`](file:///c:/Users/Lenovo/Downloads/Documents/workspace/portfolio/wrangler.js): Worker entry handler and local binding wrapper.

### Commands

```bash
# Start local development server
npm run dev

# Build production bundle
npm run build

# Deploy to Cloudflare Workers via Wrangler
npx wrangler deploy
```
