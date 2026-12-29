// *.md comes from /public in this repo. Everything else goes to Webflow.
export default {
  async fetch(request, env) {
    if (!new URL(request.url).pathname.endsWith(".md")) return fetch(request);
    const res = await env.ASSETS.fetch(request);
    if (!res.ok) return res;
    const headers = new Headers(res.headers);
    headers.set("content-type", "text/markdown; charset=utf-8");
    headers.set("x-robots-tag", "noindex");
    return new Response(res.body, { status: res.status, headers });
  },
};
