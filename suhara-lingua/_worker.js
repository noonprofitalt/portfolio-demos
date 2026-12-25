/**
 * Cloudflare Pages Advanced Mode Worker (_worker.js)
 * Enables dynamic /t/<any-token> and /verify/<any-token> routes on a static
 * Next.js export (`output: "export"`) without 404s or 308 redirect loops.
 */
async function serveStaticShell(env, origin, shellPath) {
  let targetUrl = new URL(shellPath, origin).toString();
  let res = await env.ASSETS.fetch(new Request(targetUrl, { method: 'GET' }));

  // Follow at most 1 clean-URL normalization redirect (e.g. .html stripping)
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get('Location');
    if (loc) {
      targetUrl = new URL(loc, origin).toString();
      res = await env.ASSETS.fetch(new Request(targetUrl, { method: 'GET' }));
    }
  }

  const headers = new Headers(res.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  return new Response(res.body, { status: 200, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // Pass static assets & API requests directly to Pages static asset handler
    if (
      pathname.startsWith('/_next/') ||
      pathname.startsWith('/assessments/') ||
      pathname.includes('.')
    ) {
      return env.ASSETS.fetch(request);
    }

    // Try exact static match first
    const assetRes = await env.ASSETS.fetch(request);
    if (assetRes.status !== 404) {
      return assetRes;
    }

    // Dynamic test link fallback: /t/<any-generated-token> -> test portal HTML shell
    if (/^\/t\/[^/]+\/?$/.test(pathname)) {
      return serveStaticShell(env, url.origin, '/t/demo-dulsco-qb1');
    }

    // Dynamic verify link fallback: /verify/<any-generated-token> -> certificate HTML shell
    if (/^\/verify\/[^/]+\/?$/.test(pathname)) {
      return serveStaticShell(env, url.origin, '/verify/demo-completed-1');
    }

    return assetRes;
  },
};
