const origin = "https://mongforest.com";
const actions = new Set([
  "view", "explore", "seen_games", "seen_studio", "seen_support", "seen_contact",
  "preview_dice", "preview_bricks", "play_card", "play_help", "publisher", "email",
  "copy", "language", "theme", "faq_install", "faq_bug", "faq_purchase", "faq_privacy"
]);
const channels = new Set(["direct", "play", "google", "search", "social", "internal", "other"]);
const response = status => new Response(null, {
  status, headers: { "Access-Control-Allow-Origin": origin, "Cache-Control": "no-store" }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/count" || url.search || request.method !== "POST") return response(404);
    if (request.headers.get("Origin") !== origin) return response(403);
    if (!/^text\/plain(?:;|$)/i.test(request.headers.get("Content-Type") || "")) return response(415);
    const size = Number(request.headers.get("Content-Length"));
    if (!Number.isInteger(size) || size < 1 || size > 80 || request.headers.has("Content-Encoding")) return response(413);
    const parts = (await request.text()).split("|");
    const [action, source, screen, lang, first] = parts;
    if (parts.length !== 5 || !actions.has(action) || !channels.has(source) ||
        !["small", "medium", "large"].includes(screen) || !["ko", "en"].includes(lang) ||
        !["0", "1"].includes(first)) return response(400);
    // Server date in Korea. Only a successful increment returns 204.
    await env.DB.prepare(`
      INSERT INTO daily(day,action,source,screen,lang,hits,firsts)
      VALUES(date('now','+9 hours'),?,?,?,?,1,?)
      ON CONFLICT(day,action,source,screen,lang) DO UPDATE
      SET hits = hits + 1, firsts = firsts + excluded.firsts
    `).bind(action, source, screen, lang, Number(first)).run();
    return response(204);
  },
  async scheduled(_event, env) {
    await env.DB.prepare("DELETE FROM daily WHERE day < date('now','+9 hours','-89 days')").run();
  }
};
