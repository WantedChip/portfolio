/**
 * wrangler.js
 *
 * Cloudflare Workers entry script & configuration helper.
 * When deploying with OpenNext + Cloudflare Workers, this file provides
 * worker environment bindings and entry routing for local testing / Wrangler CLI.
 */

export default {
  async fetch(request, env, ctx) {
    // Delegates fetch requests to the OpenNext worker or assets binding
    if (env.ASSETS) {
      const assetResponse = await env.ASSETS.fetch(request);
      if (assetResponse.status !== 404) {
        return assetResponse;
      }
    }
    return new Response("Portfolio Cloudflare Worker is running.", {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  },
};
