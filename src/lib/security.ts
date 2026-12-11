const documentDirectives = [
  "default-src 'none'",
  "base-uri 'none'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' mailto:",
  "img-src 'self' https: data:",
  "font-src 'self'",
  "connect-src 'self' https://challenges.cloudflare.com",
  'frame-src https://challenges.cloudflare.com',
  "script-src-attr 'none'"
];

export const scriptSources = [
  "'self'",
  'https://challenges.cloudflare.com',
  "'inline-speculation-rules'"
];
export const styleSources = ["'self'", "'unsafe-inline'"];
const modulePolicy = `script-src ${scriptSources.join(' ')}; style-src ${styleSources.join(' ')}`;

export function applySecurityHeaders(
  response: Response,
  url: URL,
  site: URL,
  webMcpTrialToken = ''
) {
  const result = new Response(response.body, response);
  const production = url.protocol === 'https:' && url.host === site.host;
  result.headers.set('X-Content-Type-Options', 'nosniff');
  if (production) {
    // Other subdomains (notably mail) are independently operated.
    result.headers.set('Strict-Transport-Security', 'max-age=31536000');
  }
  if (response.headers.get('Content-Type')?.split(';')[0]?.trim() !== 'text/html') return result;
  if (production && webMcpTrialToken.trim()) {
    result.headers.set('Origin-Trial', webMcpTrialToken.trim());
  }

  const generatedPolicy = response.headers.get('Content-Security-Policy');
  result.headers.set(
    'Content-Security-Policy',
    [
      ...documentDirectives,
      // The prerendered home asset supplies Astro's exact hashes for its island bootstrap.
      generatedPolicy ?? modulePolicy
    ].join('; ')
  );
  result.headers.set('X-Frame-Options', 'DENY');
  result.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  result.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return result;
}
