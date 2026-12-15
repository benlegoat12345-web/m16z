import { RESERVED, page, json, redirect, layout, profileCsp } from "./util.js";
import { getUser, login, callback, logout, sameOrigin, randomToken } from "./auth.js";
import { showDashboard, claim, save, upload, remove, preview, serveCdn } from "./dashboard.js";
import { renderProfile } from "./profile.js";
import { parseStoredTheme } from "./themes.js";
import { landing } from "./landing.js";

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (err) {
      console.error(err);
      return page(layout("Error | m16.wtf", "<main><h1>Something went wrong</h1><p class=\"bio\">Please try again later.</p></main>"), 500);
    }
  }
};

async function route(request, env, ctx) {
  const { pathname } = new URL(request.url);
  const method = request.method;

  // ----- POST routes (dashboard actions) -----
  if (method === "POST") {
    if (!sameOrigin(request)) return new Response("Forbidden", { status: 403 });
    if (pathname === "/logout") return logout(request, env);
    const actions = {
      "/dashboard/claim": claim,
      "/dashboard/save": save,
      "/dashboard/upload": upload,
      "/dashboard/remove": remove,
      "/dashboard/preview": preview
    };
    const action = actions[pathname];
    if (!action) return new Response("Not found", { status: 404 });
    const user = await getUser(request, env);
    if (!user) return redirect("/login");
    return action(request, env, user);
  }

  if (method !== "GET" && method !== "HEAD") return new Response("Method not allowed", { status: 405 });

  // ----- GET routes -----
  if (pathname === "/") return page(landing());
  if (pathname === "/api/health") return json({ ok: true });
  if (pathname === "/login") return login(request, env);
  if (pathname === "/auth/callback") return callback(request, env);
  if (pathname.startsWith("/cdn/")) return serveCdn(request, env, pathname);
  if (pathname === "/dashboard") {
    const user = await getUser(request, env);
    if (!user) return redirect("/login", 302);
    return showDashboard(request, env, user);
  }

  // ----- public profile: /username -----
  const match = pathname.match(/^\/([A-Za-z0-9_]{1,20})\/?$/);
  if (!match) return notFound();
  const username = match[1].toLowerCase();
  if (RESERVED.has(username)) return notFound();

  const profile = await env.DB
    .prepare(
      "SELECT id, username, display_name, bio, avatar_url, background_url, music_url, theme, views FROM profiles WHERE username = ? AND suspended = 0"
    )
    .bind(username)
    .first();
  if (!profile) return notFound();

  const { results: links } = await env.DB
    .prepare("SELECT label, url FROM links WHERE profile_id = ? ORDER BY position LIMIT 30")
    .bind(profile.id)
    .all();

  ctx.waitUntil(env.DB.prepare("UPDATE profiles SET views = views + 1 WHERE id = ?").bind(profile.id).run());

  const nonce = randomToken(16);
  const html = renderProfile(profile, links, parseStoredTheme(profile.theme), { nonce });
  return page(html, 200, profileCsp(nonce));
}

function notFound() {
  return page(layout("404 | m16.wtf", "<main><h1>404</h1><p class=\"bio\">This page doesn't exist.</p></main>"), 404);
}
