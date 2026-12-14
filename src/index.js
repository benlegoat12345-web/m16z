import {
  RESERVED, esc, safeUrl, mediaUrl, cssUrl, parseTheme, page, json, redirect, layout
} from "./util.js";
import { getUser, login, callback, logout, sameOrigin } from "./auth.js";
import { showDashboard, claim, save, upload, serveCdn } from "./dashboard.js";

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
    const actions = { "/dashboard/claim": claim, "/dashboard/save": save, "/dashboard/upload": upload };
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
  if (pathname.startsWith("/cdn/")) return serveCdn(env, pathname);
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
      "SELECT id, username, display_name, bio, avatar_url, background_url, theme, views FROM profiles WHERE username = ? AND suspended = 0"
    )
    .bind(username)
    .first();
  if (!profile) return notFound();

  const { results: links } = await env.DB
    .prepare("SELECT label, url FROM links WHERE profile_id = ? ORDER BY position LIMIT 30")
    .bind(profile.id)
    .all();

  ctx.waitUntil(env.DB.prepare("UPDATE profiles SET views = views + 1 WHERE id = ?").bind(profile.id).run());

  return page(renderProfile(profile, links));
}

function notFound() {
  return page(layout("404 | m16.wtf", "<main><h1>404</h1><p class=\"bio\">This page doesn't exist.</p></main>"), 404);
}

function renderProfile(p, links) {
  const theme = parseTheme(p.theme);
  const bg = mediaUrl(p.background_url);
  const avatar = mediaUrl(p.avatar_url);

  const extra = bg
    ? `background-image:url('${cssUrl(bg)}');background-size:cover;background-position:center;`
    : "";

  const linkHtml = links
    .map((l) => ({ label: l.label, href: safeUrl(l.url) }))
    .filter((l) => l.href)
    .map((l) => `<a class="link" href="${esc(l.href)}" target="_blank" rel="noopener noreferrer nofollow ugc">${esc(l.label || l.href)}</a>`)
    .join("");

  const views = Number(p.views) + 1;

  const body = `<main>
${avatar ? `<img class="avatar" src="${esc(avatar)}" alt="">` : ""}
<h1>${esc(p.display_name || p.username)}</h1>
${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ""}
${linkHtml}
<div class="views">${views} ${views === 1 ? "view" : "views"}</div>
</main>`;

  return layout(`${p.display_name || p.username} | m16.wtf`, body, theme, extra);
}

function landing() {
  return layout(
    "m16.wtf",
    `<main><img class="logo" src="/favicon.svg" alt="m16"><h1>m16.wtf</h1><p class="bio">Your link in bio, your way.</p><a class="link" href="/login">Log in with Discord</a></main>`
  );
}
