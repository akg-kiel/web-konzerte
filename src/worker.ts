import { handle } from '@astrojs/cloudflare/handler';
import { site } from 'astro:config/server';

import { applyRobotsPolicy } from './lib/seo';
import { applySecurityHeaders } from './lib/security';

// Worker-first routing is required: Astro middleware cannot wrap static assets.
export default {
  async fetch(request: Request, env: Env, context: ExecutionContext) {
    const url = new URL(request.url);
    const siteUrl = new URL(site!);
    const response = applyRobotsPolicy(await handle(request, env, context), url, siteUrl);
    // Vite's development scripts and HMR require a different policy.
    return import.meta.env.DEV
      ? response
      : applySecurityHeaders(response, url, siteUrl, env.WEBMCP_ORIGIN_TRIAL_TOKEN);
  }
} satisfies ExportedHandler<Env>;
