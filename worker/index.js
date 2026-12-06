const EARTH_VIEW_HOST = 'earthview.brentstees.com';
const EARTH_VIEW_ROUTES = new Map([
  ['/', { asset: '/_earthview/index-page.data', type: 'text/html; charset=utf-8', page: true }],
  ['/privacy.html', { asset: '/_earthview/privacy-policy.data', type: 'text/html; charset=utf-8', page: true }],
  ['/support.html', { asset: '/_earthview/support-page.data', type: 'text/html; charset=utf-8', page: true }],
  ['/assets/earth-background.jpg', { asset: '/_earthview/assets/earth-background.jpg', type: 'image/jpeg' }],
  ['/assets/shared-area.jpg', { asset: '/_earthview/assets/shared-area.jpg', type: 'image/jpeg' }],
  ['/assets/weather-conditions.jpg', { asset: '/_earthview/assets/weather-conditions.jpg', type: 'image/jpeg' }],
]);

// Serves the static Astro build, with host-specific routing for the portfolio
// and the isolated Earth View landing, privacy, support, and image assets.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.brentstees.com') {
      url.hostname = 'brentstees.com';
      return Response.redirect(url.toString(), 301);
    }

    if (url.hostname === EARTH_VIEW_HOST) {
      const route = EARTH_VIEW_ROUTES.get(url.pathname);
      if (!route) {
        return new Response('Not found', {
          status: 404,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      // Cloudflare's automatic HTML handling redirects public *.html assets to
      // extensionless URLs. Fetching private backing assets preserves the exact
      // public routes while keeping portfolio pages isolated from the subdomain.
      const assetURL = new URL(route.asset, url.origin);
      const response = await env.ASSETS.fetch(new Request(assetURL, request));
      const headers = new Headers(response.headers);
      headers.set('Content-Type', route.type);
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Cross-Origin-Resource-Policy', 'same-origin');

      if (route.page) {
        headers.set(
          'Content-Security-Policy',
          "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        );
        headers.set('Permissions-Policy', 'camera=(), geolocation=(), microphone=()');
        headers.set('Referrer-Policy', 'no-referrer');
      } else {
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      }

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }

    if (url.pathname === '/_earthview' || url.pathname.startsWith('/_earthview/')) {
      return new Response('Not found', { status: 404 });
    }
    return env.ASSETS.fetch(request);
  },
};
