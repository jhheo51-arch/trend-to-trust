const site = "https://jhheo51-arch.github.io";

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/copy-summary" && request.method === "GET") {
      if (!env.COPY_REPORT_TOKEN || request.headers.get("Authorization") !== "Bearer " + env.COPY_REPORT_TOKEN)
        return new Response(null, {status: 403});
      const {results} = await env.DB.prepare("SELECT * FROM copy_summary ORDER BY version").all();
      return Response.json(results, {headers: {"Cache-Control": "no-store"}});
    }
    if (!["/step", "/step/revised"].includes(path) || request.method !== "POST") {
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
    const table = path === "/step" ? "transitions" : "revised_transitions";
    await env.DB.prepare(`INSERT INTO ${table}(previous,reached,visits) VALUES(?,?,1)
      ON CONFLICT(previous,reached) DO UPDATE SET visits=visits+1`)
      .bind(Number(pair[0])-1, Number(pair[1])-1).run();
    return new Response(null, { status: 204, headers });
  }
};
