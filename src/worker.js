// Serves the static site and records outbound clicks as structured log lines
// (Workers Logs, query/group by `slug` in the Cloudflare dashboard). No cookies, no IPs, no user ids.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/click' && request.method === 'POST') {
      try {
        const { slug } = JSON.parse((await request.text()).slice(0, 200));
        if (typeof slug === 'string' && /^[a-z0-9-]{1,60}$/.test(slug)) {
          console.log(JSON.stringify({ event: 'outbound_click', slug }));
        }
      } catch {}
      return new Response(null, { status: 204 });
    }
    return env.ASSETS.fetch(request);
  },
};
