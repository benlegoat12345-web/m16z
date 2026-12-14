const RESERVED = new Set([
  "admin", "api", "login", "logout", "register", "signup", "dashboard", "settings",
  "about", "terms", "privacy", "tos", "help", "support", "contact", "abuse",
  "assets", "static", "premium", "pricing", "www", "m16", "root", "null", "undefined"
]);

const SECURITY_HEADERS = {
  "Content-Security-Policy":
    "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; media-src https:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin"
};

export default {
  async fetch(request, env, ctx) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405 });
    }

    const { pathname } = new URL(request.url);

    if (pathname === "/") return page(landing());
    if (pathname === "/api/health") return json({ ok: true });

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

    ctx.waitUntil(
      env.DB.prepare("UPDATE profiles SET views = views + 1 WHERE id = ?").bind(profile.id).run()
    );

    return page(renderProfile(profile, links));
  }
};

/* ---------- helpers ---------- */

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeUrl(value, { httpsOnly = false } = {}) {
  try {
    const u = new URL(value);
    if (u.protocol === "https:" || (!httpsOnly && u.protocol === "http:")) return u.href;
  } catch {}
  return "";
}

// safely embed a URL inside url('...') in CSS
function cssUrl(href) {
  return href.replace(/['"()\\\s]/g, (c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"));
}

function safeColor(value, fallback) {
  return typeof value === "string" && /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
}

function parseTheme(raw) {
  let t = {};
  try { t = JSON.parse(raw || "{}"); } catch {}
  return {
    bg: safeColor(t.bg, "#0b0b0f"),
    text: safeColor(t.text, "#f2f2f5"),
    accent: safeColor(t.accent, "#ff3b5c")
  };
}

function page(html, status = 200) {
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", ...SECURITY_HEADERS }
  });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...SECURITY_HEADERS }
  });
}

function notFound() {
  return page(
    layout("404 | m16.wtf", "<main><h1>404</h1><p>This page doesn't exist.</p></main>", {
      bg: "#0b0b0f", text: "#f2f2f5", accent: "#ff3b5c"
    }),
    404
  );
}

function layout(title, body, theme, extraStyle = "") {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
background:${theme.bg};color:${theme.text};font-family:system-ui,-apple-system,Segoe UI,sans-serif;${extraStyle}}
main{width:100%;max-width:420px;padding:32px 20px;text-align:center}
img.avatar{width:110px;height:110px;border-radius:50%;object-fit:cover;border:3px solid ${theme.accent}}
h1{margin:16px 0 4px;font-size:1.6rem}
p.bio{margin:0 0 24px;opacity:.8}
a.link{display:block;margin:10px 0;padding:14px 18px;border-radius:12px;text-decoration:none;
color:${theme.text};border:1px solid ${theme.accent};background:rgba(255,255,255,.04);transition:transform .15s,background .15s}
a.link:hover{transform:translateY(-2px);background:${theme.accent}}
.views{margin-top:28px;font-size:.8rem;opacity:.5}
</style>
</head>
<body>${body}</body>
</html>`;
}

function renderProfile(p, links) {
  const theme = parseTheme(p.theme);
  const bg = safeUrl(p.background_url, { httpsOnly: true });
  const avatar = safeUrl(p.avatar_url, { httpsOnly: true });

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
    `<main><h1>m16.wtf</h1><p class="bio">Coming soon.</p></main>`,
    { bg: "#0b0b0f", text: "#f2f2f5", accent: "#ff3b5c" }
  );
}
