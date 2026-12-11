import { describe, expect, it } from 'vite-plus/test';

import { applySecurityHeaders } from './security.ts';

const site = new URL('https://petruskirche.events/');

const html = (headers = {}) =>
  new Response('<main>Test</main>', {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...headers }
  });

describe('security headers', () => {
  it('enforces resource and framing restrictions without allowing inline scripts', async () => {
    const response = applySecurityHeaders(html(), site, site);
    const csp = response.headers.get('Content-Security-Policy');
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("script-src-attr 'none'");
    expect(csp).toContain('frame-src https://challenges.cloudflare.com');
    expect(csp.match(/(?:^|; )script-src [^;]+/)[0]).not.toContain("'unsafe-inline'");
    expect(response.headers.get('X-Frame-Options')).toBe('DENY');
    expect(response.headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin');
    expect(response.headers.get('Strict-Transport-Security')).toBe('max-age=31536000');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.status).toBe(404);
    expect(await response.text()).toBe('<main>Test</main>');
  });

  it('retains Astro-generated script hashes and existing robots policy', () => {
    const generated = "script-src 'self' 'sha256-example'; style-src 'self'";
    const response = applySecurityHeaders(
      html({ 'Content-Security-Policy': generated, 'X-Robots-Tag': 'noindex, follow' }),
      site,
      site
    );
    const csp = response.headers.get('Content-Security-Policy');
    expect(csp).toContain(generated);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, follow');
  });

  it('does not set HSTS on previews, local HTTP, or any other host', () => {
    for (const url of ['https://preview.example/', 'http://petruskirche.events/']) {
      expect(
        applySecurityHeaders(html(), new URL(url), site).headers.has('Strict-Transport-Security')
      ).toBe(false);
    }
  });

  it('only advertises a configured WebMCP trial token on production documents', () => {
    expect(applySecurityHeaders(html(), site, site).headers.has('Origin-Trial')).toBe(false);
    expect(
      applySecurityHeaders(html(), site, site, 'sample-token').headers.get('Origin-Trial')
    ).toBe('sample-token');
    expect(
      applySecurityHeaders(
        html(),
        new URL('https://preview.example/'),
        site,
        'sample-token'
      ).headers.has('Origin-Trial')
    ).toBe(false);
  });

  it('keeps non-document responses and their cache headers intact', async () => {
    const response = applySecurityHeaders(
      new Response('font', {
        headers: {
          'Content-Type': 'font/woff2',
          'Cache-Control': 'public, max-age=31536000, immutable'
        }
      }),
      site,
      site
    );
    expect(response.headers.has('Content-Security-Policy')).toBe(false);
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('Strict-Transport-Security')).toBe('max-age=31536000');
    expect(response.headers.get('Cache-Control')).toContain('immutable');
    expect(await response.text()).toBe('font');
  });
});
