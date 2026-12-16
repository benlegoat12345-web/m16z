import { RESERVED, page, json, redirect, layout, profileCsp, safeUrl } from "./util.js";
import { getUser, login, callback, logout, sameOrigin, randomToken } from "./auth.js";
import { showDashboard, claim, save, preview, username as renameUser, exportData, deleteAccount } from "./dashboard.js";
import { upload, remove, serveCdn } from "./media.js";
import { isBot, recordView, recordClick } from "./stats.js";
import { badgesFor } from "./badges.js";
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
      "/dashboard/username": renameUser,
      "/dashboard/delete": deleteAccount,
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

  if (pathname === "/dashboard/export") {
    const user = await getUser(request, env);
    return user ? exportData(request, env, user) : redirect("/login", 302);
  }

  // ----- tracked link click: /out/<id> -----
  const out = pathname.match(/^\/out\/(\d{1,12})$/);
  if (out) {
    const l = await env.DB
      .prepare("SELECT l.url, l.profile_id FROM links l JOIN profiles p ON p.id = l.profile_id WHERE l.id = ? AND p.suspended = 0 AND p.hidden = 0")
      .bind(Number(out[1]))
      .first();
    const target = l && safeUrl(l.url);
    if (!target) return notFound();
    if (!isBot(request)) ctx.waitUntil(recordClick(env, l.profile_id, l.url));
    return new Response(null, { status: 302, headers: { Location: target, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  }

  // ----- public profile: /username -----
  const match = pathname.match(/^\/([A-Za-z0-9_]{1,20})\/?$/);
  if (!match) return notFound();
  const username = match[1].toLowerCase();
  if (RESERVED.has(username)) return notFound();

  const profile = await env.DB
    .prepare(
      "SELECT p.id, p.user_id, p.username, p.display_name, p.bio, p.location, p.avatar_url, p.background_url, p.music_url, p.theme, p.views, u.plan FROM profiles p JOIN users u ON u.id = p.user_id WHERE p.username = ? AND p.suspended = 0 AND p.hidden = 0"
    )
    .bind(username)
    .first();
  if (!profile) return notFound();

  const { results: links } = await env.DB
    .prepare("SELECT id, type, label, url FROM links WHERE profile_id = ? ORDER BY position LIMIT 40")
    .bind(profile.id)
    .all();

  const counted = method === "GET" && !isBot(request);
  if (counted) ctx.waitUntil(recordView(env, profile.id, request.cf && request.cf.country));
  const views = Number(profile.views) + (counted ? 1 : 0);

  const badges = badgesFor({ userId: profile.user_id, plan: profile.plan, profile, linkCount: links.length, views });
  const nonce = randomToken(16);
  const html = renderProfile({ ...profile, views }, links, parseStoredTheme(profile.theme), { nonce, badges });
  return page(html, 200, profileCsp(nonce));
}

function notFound() {
  return page(layout("404 | m16.wtf", "<main><h1>404</h1><p class=\"bio\">This page doesn't exist.</p></main>"), 404);
}
