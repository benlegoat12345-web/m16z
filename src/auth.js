import { page, layout, redirect } from "./util.js";

const SESSION_COOKIE = "m16_session";
const STATE_COOKIE = "m16_oauth_state";
const SESSION_TTL = 60 * 60 * 24 * 30; // 30 days

export function randomToken(bytes = 32) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function getCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

function setCookie(name, value, maxAge) {
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

// CSRF protection for POST requests: the Origin header must match our own origin
export function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  return !!origin && origin === new URL(request.url).origin;
}

export async function getUser(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const id = await env.CACHE.get(`session:${await sha256(token)}`);
  if (!id) return null;
  return await env.DB.prepare("SELECT id, plan FROM users WHERE id = ?").bind(Number(id)).first();
}

function notConfigured() {
  return page(
    layout("m16.wtf", `<main><h1>Login unavailable</h1><p class="bio">Discord login isn't configured yet.</p></main>`),
    503
  );
}

export async function login(request, env) {
  if (!env.DISCORD_CLIENT_ID) return notConfigured();
  const origin = new URL(request.url).origin;
  const state = randomToken(16);
  const params = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID,
    response_type: "code",
    redirect_uri: `${origin}/auth/callback`,
    scope: "identify",
    state
  });
  const headers = new Headers({ Location: `https://discord.com/oauth2/authorize?${params}` });
  headers.append("Set-Cookie", setCookie(STATE_COOKIE, state, 600));
  return new Response(null, { status: 302, headers });
}

export async function callback(request, env) {
  if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) return notConfigured();
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = getCookie(request, STATE_COOKIE);
  if (!code || !state || !expected || state !== expected) {
    return page(layout("m16.wtf", `<main><h1>Login failed</h1><p class="bio">Please try again.</p><a class="link" href="/login">Log in with Discord</a></main>`), 400);
  }

  const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID,
      client_secret: env.DISCORD_CLIENT_SECRET,
      grant_type: "authorization_code",
      code,
      redirect_uri: `${url.origin}/auth/callback`
    })
  });
  if (!tokenRes.ok) return page(layout("m16.wtf", `<main><h1>Login failed</h1><p class="bio">Discord refused the request.</p></main>`), 502);
  const { access_token } = await tokenRes.json();

  const meRes = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${access_token}` }
  });
  if (!meRes.ok) return page(layout("m16.wtf", `<main><h1>Login failed</h1><p class="bio">Could not read your Discord account.</p></main>`), 502);
  const me = await meRes.json();
  const discordId = String(me.id || "");
  if (!/^\d{5,25}$/.test(discordId)) return page(layout("m16.wtf", `<main><h1>Login failed</h1></main>`), 502);

  await env.DB.prepare("INSERT INTO users (discord_id) VALUES (?) ON CONFLICT(discord_id) DO NOTHING").bind(discordId).run();
  const user = await env.DB.prepare("SELECT id FROM users WHERE discord_id = ?").bind(discordId).first();

  const token = randomToken(32);
  await env.CACHE.put(`session:${await sha256(token)}`, String(user.id), { expirationTtl: SESSION_TTL });

  const headers = new Headers({ Location: "/dashboard" });
  headers.append("Set-Cookie", setCookie(SESSION_COOKIE, token, SESSION_TTL));
  headers.append("Set-Cookie", setCookie(STATE_COOKIE, "", 0));
  return new Response(null, { status: 302, headers });
}

export async function logout(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (token && /^[0-9a-f]{64}$/.test(token)) await env.CACHE.delete(`session:${await sha256(token)}`);
  const headers = new Headers({ Location: "/" });
  headers.append("Set-Cookie", setCookie(SESSION_COOKIE, "", 0));
  return new Response(null, { status: 303, headers });
}
