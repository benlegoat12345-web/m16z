import { safeUrl, RESERVED, USERNAME_RE, dashCsp, profileCsp, page, redirect } from "./util.js";
import { randomToken, logout } from "./auth.js";
import { parseStoredTheme, formToTheme } from "./themes.js";
import { renderProfile } from "./profile.js";
import { readSocials } from "./socials.js";
import { getAnalytics } from "./stats.js";
import { badgesFor } from "./badges.js";
import { renderDashboard, renderClaim, MAX_LINKS, TABS } from "./dashview.js";

const back = (code, tab) => redirect(`/dashboard?m=${code}${tab ? "#" + tab : ""}`);
const clip = (v, n) => String(v ?? "").trim().slice(0, n);
const NOSTORE = { "Cache-Control": "no-store" };

function readLinks(f) {
  const links = [];
  for (let i = 0; i < MAX_LINKS; i++) {
    const href = safeUrl(clip(f.get(`url_${i}`), 300));
    if (!href) continue;
    links.push({ type: "custom", label: clip(f.get(`label_${i}`), 40) || null, url: href });
  }
  return links;
}

export async function showDashboard(request, env, user) {
  const profile = await env.DB.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first();
  const m = new URL(request.url).searchParams.get("m");
  const nonce = randomToken(16);
  if (!profile) return page(renderClaim({ m, nonce }), 200, dashCsp(nonce), NOSTORE);

  const { results: all } = await env.DB
    .prepare("SELECT id, type, label, url FROM links WHERE profile_id = ? ORDER BY position")
    .bind(profile.id)
    .all();
  const links = all.filter((l) => l.type === "custom").slice(0, MAX_LINKS);
  const socials = all.filter((l) => l.type !== "custom");
  const analytics = await getAnalytics(env, profile.id, profile.views);
  const badges = badgesFor({ userId: user.id, plan: user.plan, profile, linkCount: all.length, views: profile.views });

  const html = renderDashboard({
    profile, theme: parseStoredTheme(profile.theme), links, socials, analytics, badges,
    plan: user.plan, flashCode: m, nonce
  });
  return page(html, 200, dashCsp(nonce), NOSTORE);
}

export async function claim(request, env, user) {
  const form = await request.formData();
  const username = String(form.get("username") || "").trim().toLowerCase();
  if (!USERNAME_RE.test(username)) return back("e_username");
  if (RESERVED.has(username)) return back("e_taken");
  const existing = await env.DB.prepare("SELECT id FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (existing) return back("saved");
  try {
    await env.DB.prepare("INSERT INTO profiles (user_id, username, display_name) VALUES (?, ?, ?)").bind(user.id, username, username).run();
  } catch {
    return back("e_taken");
  }
  return back("claimed", "overview");
}

export async function save(request, env, user) {
  const profile = await env.DB.prepare("SELECT id FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (!profile) return redirect("/dashboard");
  const f = await request.formData();
  const tab = TABS.includes(f.get("tab")) ? f.get("tab") : "overview";
  const theme = formToTheme(f);
  const links = readLinks(f);
  const socials = readSocials(f);

  await env.DB.batch([
    env.DB
      .prepare("UPDATE profiles SET display_name = ?, bio = ?, location = ?, hidden = ?, theme = ? WHERE id = ?")
      .bind(clip(f.get("display_name"), 32) || null, clip(f.get("bio"), 160) || null, clip(f.get("location"), 40) || null, f.get("hide_page") ? 1 : 0, JSON.stringify(theme), profile.id),
    env.DB.prepare("DELETE FROM links WHERE profile_id = ?").bind(profile.id),
    ...links.map((l, i) => env.DB.prepare("INSERT INTO links (profile_id, type, label, url, position) VALUES (?, 'custom', ?, ?, ?)").bind(profile.id, l.label, l.url, i)),
    ...socials.map((s, i) => env.DB.prepare("INSERT INTO links (profile_id, type, label, url, position) VALUES (?, ?, ?, ?, ?)").bind(profile.id, s.type, s.label, s.url, 100 + i))
  ]);
  return back("saved", tab);
}

// renders the profile from unsaved form data for the live preview (nothing is stored)
export async function preview(request, env, user) {
  const profile = await env.DB.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (!profile) return new Response("No profile yet", { status: 400 });
  const f = await request.formData();
  const nonce = randomToken(16);
  const links = [...readLinks(f), ...readSocials(f)];
  const p = { ...profile, display_name: clip(f.get("display_name"), 32) || null, bio: clip(f.get("bio"), 160) || null, location: clip(f.get("location"), 40) || null };
  const badges = badgesFor({ userId: user.id, plan: user.plan, profile, linkCount: links.length, views: profile.views });
  const html = renderProfile(p, links, formToTheme(f), { nonce, preview: true, badges });
  return page(html, 200, profileCsp(nonce, true), NOSTORE);
}

export async function username(request, env, user) {
  const form = await request.formData();
  const name = String(form.get("username") || "").trim().toLowerCase();
  if (!USERNAME_RE.test(name)) return back("e_username", "account");
  if (RESERVED.has(name)) return back("e_taken", "account");
  const profile = await env.DB.prepare("SELECT id, username FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (!profile) return redirect("/dashboard");
  if (profile.username === name) return back("saved", "account");
  if (await env.CACHE.get(`ucd:${user.id}`)) return back("e_cooldown", "account");
  try {
    await env.DB.prepare("UPDATE profiles SET username = ? WHERE id = ?").bind(name, profile.id).run();
  } catch {
    return back("e_taken", "account");
  }
  await env.CACHE.put(`ucd:${user.id}`, "1", { expirationTtl: 7 * 24 * 3600 });
  return back("renamed", "account");
}

export async function exportData(request, env, user) {
  const account = await env.DB.prepare("SELECT id, discord_id, plan, created_at FROM users WHERE id = ?").bind(user.id).first();
  const profile = await env.DB.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first();
  let links = [], daily = [], countries = [], clicks = [];
  if (profile) {
    const q = async (sql) => (await env.DB.prepare(sql).bind(profile.id).all()).results;
    links = await q("SELECT type, label, url, position FROM links WHERE profile_id = ? ORDER BY position");
    daily = await q("SELECT day, views, clicks FROM stats_daily WHERE profile_id = ? ORDER BY day");
    countries = await q("SELECT country, views FROM stats_country WHERE profile_id = ?");
    clicks = await q("SELECT url, clicks FROM link_clicks WHERE profile_id = ?");
  }
  const body = JSON.stringify({ exported_at: new Date().toISOString(), account, profile, links, stats: { daily, countries, link_clicks: clicks } }, null, 2);
  return new Response(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="m16-data.json"',
      "X-Content-Type-Options": "nosniff",
      ...NOSTORE
    }
  });
}

export async function deleteAccount(request, env, user) {
  const form = await request.formData();
  const profile = await env.DB.prepare("SELECT id, username FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (profile && String(form.get("confirm") || "").trim().toLowerCase() !== profile.username) return back("e_confirm", "account");

  // files first (list in pages), then database rows
  let cursor;
  do {
    const res = await env.ASSETS.list({ prefix: `u/${user.id}/`, cursor });
    for (const o of res.objects) await env.ASSETS.delete(o.key);
    cursor = res.truncated ? res.cursor : undefined;
  } while (cursor);

  const stmts = [];
  if (profile) {
    for (const t of ["links", "stats_daily", "stats_country", "link_clicks"]) {
      stmts.push(env.DB.prepare(`DELETE FROM ${t} WHERE profile_id = ?`).bind(profile.id));
    }
    stmts.push(env.DB.prepare("DELETE FROM profiles WHERE id = ?").bind(profile.id));
  }
  stmts.push(env.DB.prepare("DELETE FROM user_badges WHERE user_id = ?").bind(user.id));
  stmts.push(env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id));
  await env.DB.batch(stmts);
  await env.CACHE.delete(`ucd:${user.id}`);
  return logout(request, env); // clears the session cookie and goes to the home page
}
