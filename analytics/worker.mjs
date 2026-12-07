const site = "https://jhheo51-arch.github.io";

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== "/step" || request.method !== "POST") {
      return new Response(null, { status: 404 });
    }
    const headers = { "Access-Control-Allow-Origin": site, "Cache-Control": "no-store" };
    if (request.headers.get("Origin") !== site) return new Response(null, { status: 403 });
    // All valid bodies have exactly two ASCII digits. No free-form fields.
    if (request.headers.get("Content-Length") !== "2" ||
        !request.headers.get("Content-Type")?.startsWith("text/plain")) {
      return new Response(null, { status: 400, headers });
    }
    const pair = await request.text();
    if (!/^[0-8][1-9]$/.test(pair) || pair[0] >= pair[1] || (pair[0] === "0" && pair !== "01")) {
      return new Response(null, { status: 400, headers });
    }
    await env.DB.prepare(`INSERT INTO transitions(previous,reached,visits) VALUES(?,?,1)
      ON CONFLICT(previous,reached) DO UPDATE SET visits=visits+1`)
      .bind(Number(pair[0])-1, Number(pair[1])-1).run();
    return new Response(null, { status: 204, headers });
  }
};
