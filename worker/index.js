import maritimeData from '../src/data/maritimeData.json' with { type: 'json' };
import treatyNames from '../src/data/treatyNames.json' with { type: 'json' };

const APEX_HOST = 'maritimetreaties.org';

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join('; ');

function toSlug(str) {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const VALID_STATE_SLUGS = new Set(maritimeData.entities.map((e) => toSlug(e.n)));
const VALID_TREATY_SLUGS = new Set(treatyNames.map((t) => t.slug));

const LEGACY_STATE_REDIRECTS = new Map([['t-rkiye', 'turkiye']]);
const LEGACY_TREATY_REDIRECTS = new Map(
  treatyNames
    .filter((t) => t.legacySlug && t.legacySlug !== t.slug)
    .map((t) => [t.legacySlug, t.slug])
);

const TRAILING_SLASH_PATHS = new Set([
  '/states',
  '/treaties',
  '/about',
  '/methodology',
  '/legal',
]);

function withHeaders(response, url) {
  const headers = new Headers(response.headers);
  const isApex = url.hostname === APEX_HOST;

  if (isApex) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  } else {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
  headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY);

  const contentType = headers.get('Content-Type') || '';
  if (url.pathname.startsWith('/assets/')) {
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (
    url.pathname === '/' ||
    url.pathname === '/index.html' ||
    contentType.includes('text/html')
  ) {
    headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function redirect301(targetUrl, requestUrl) {
  return withHeaders(
    new Response(null, {
      status: 301,
      headers: { Location: targetUrl },
    }),
    requestUrl
  );
}

function notFoundPage(requestUrl) {
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Page not found | Maritime Treaties Atlas</title>
  </head>
  <body style="font-family:system-ui,-apple-system,sans-serif;max-width:42rem;margin:3rem auto;padding:0 1.25rem;line-height:1.6;color:#181C1C;background:#F7FAF8;">
    <h1 style="font-size:1.75rem;margin:0 0 0.75rem;">Page not found</h1>
    <p style="margin:0 0 1.25rem;">The state or treaty page you requested does not exist in the Maritime Treaties Atlas.</p>
    <ul style="padding-left:1.25rem;">
      <li><a href="/" style="color:#004435;">Home — Maritime Treaties Atlas</a></li>
      <li><a href="/states/" style="color:#004435;">All 201 States and entities</a></li>
      <li><a href="/treaties/" style="color:#004435;">All 64 maritime treaties</a></li>
    </ul>
  </body>
</html>`;
  return withHeaders(
    new Response(html, {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    }),
    requestUrl
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === 'http:' || url.hostname === 'www.maritimetreaties.org') {
      url.protocol = 'https:';
      url.hostname = APEX_HOST;
      return Response.redirect(url.toString(), 301);
    }

    const pathname = url.pathname;

    // 301 trailing slash redirects for hub and info paths
    if (TRAILING_SLASH_PATHS.has(pathname)) {
      return redirect301(`${url.origin}${pathname}/${url.search}`, url);
    }

    // /state/... handling
    if (pathname === '/state' || pathname.startsWith('/state/')) {
      const match = pathname.match(/^\/state\/([^/]+)(\/)?$/);
      if (!match) {
        return notFoundPage(url);
      }
      let slug;
      try {
        slug = decodeURIComponent(match[1]).toLowerCase();
      } catch {
        return notFoundPage(url);
      }
      const hasSlash = Boolean(match[2]);
      if (LEGACY_STATE_REDIRECTS.has(slug)) {
        const canonicalSlug = LEGACY_STATE_REDIRECTS.get(slug);
        return redirect301(`${url.origin}/state/${canonicalSlug}/${url.search}`, url);
      }
      if (!hasSlash) {
        return redirect301(`${url.origin}/state/${match[1]}/${url.search}`, url);
      }
      if (!VALID_STATE_SLUGS.has(slug)) {
        return notFoundPage(url);
      }
    }

    // /treaty/... handling
    if (pathname === '/treaty' || pathname.startsWith('/treaty/')) {
      const match = pathname.match(/^\/treaty\/([^/]+)(\/)?$/);
      if (!match) {
        return notFoundPage(url);
      }
      let slug;
      try {
        slug = decodeURIComponent(match[1]).toLowerCase();
      } catch {
        return notFoundPage(url);
      }
      const hasSlash = Boolean(match[2]);
      if (LEGACY_TREATY_REDIRECTS.has(slug)) {
        const canonicalSlug = LEGACY_TREATY_REDIRECTS.get(slug);
        return redirect301(`${url.origin}/treaty/${canonicalSlug}/${url.search}`, url);
      }
      if (!hasSlash) {
        return redirect301(`${url.origin}/treaty/${match[1]}/${url.search}`, url);
      }
      if (!VALID_TREATY_SLUGS.has(slug)) {
        return notFoundPage(url);
      }
    }

    const assetResponse = await env.ASSETS.fetch(request);
    return withHeaders(assetResponse, url);
  },
};
