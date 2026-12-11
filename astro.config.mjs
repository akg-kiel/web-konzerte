import { appendFile, readFile } from 'node:fs/promises';

import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';

import { scriptSources, styleSources } from './src/lib/security.ts';

export default defineConfig({
  adapter: cloudflare({ imageService: { build: 'compile', runtime: 'cloudflare-binding' } }),
  integrations: [
    react(),
    {
      name: 'home-csp-header',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          // Astro hashes the generated server-island bootstrap, including its per-build ID.
          // Publish that policy as an asset header rather than weakening script-src.
          const html = await readFile(new URL('index.html', dir), 'utf8');
          const policy = html.match(
            /<meta\b[^>]*http-equiv="content-security-policy"[^>]*content="([^"]+)"/i
          )?.[1];
          if (!policy) throw new Error('Missing generated home CSP');
          await appendFile(new URL('_headers', dir), `\n/\n  Content-Security-Policy: ${policy}\n`);
        }
      }
    }
  ],
  vite: {
    server: { allowedHosts: ['.trycloudflare.com'] },
    // ClientRouter can keep the current document's CSP across page swaps.
    // External modules are valid under both the old and new document's policy.
    build: { assetsInlineLimit: (path) => (path.endsWith('.js') ? false : undefined) }
  },
  // Local mobile Lighthouse runs favored inlining the shared stylesheet on cold loads.
  build: { client: '.', inlineStylesheets: 'always' },
  security: {
    csp: {
      scriptDirective: { resources: scriptSources },
      styleDirective: { resources: styleSources }
    }
  },
  experimental: { clientPrerender: true },
  image: { remotePatterns: [{ protocol: 'https', hostname: 'akg-kiel.church.tools' }] },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  session: false,
  site: 'https://petruskirche.events',
  trailingSlash: 'always'
});
