export const RESERVED = new Set([
  "admin", "api", "login", "logout", "register", "signup", "dashboard", "settings",
  "about", "terms", "privacy", "tos", "help", "support", "contact", "abuse",
  "assets", "static", "premium", "pricing", "www", "m16", "root", "null", "undefined",
  "auth", "cdn", "logo", "favicon"
]);

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

const BASE_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin"
};

export const PUBLIC_CSP =
  "default-src 'none'; img-src 'self' https: data:; style-src 'unsafe-inline'; media-src https:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
export const DASH_CSP =
  "default-src 'none'; img-src 'self' https: data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function safeUrl(value, { httpsOnly = false } = {}) {
  try {
    const u = new URL(value);
    if (u.protocol === "https:" || (!httpsOnly && u.protocol === "http:")) return u.href;
  } catch {}
  return "";
}

// uploaded images live at /cdn/u/<userId>/<kind>-<16 hex>.<ext>
const CDN_PATH_RE = /^\/cdn\/u\/\d+\/[a-z]+-[0-9a-f]{16}\.(png|jpg|gif|webp)$/;
export function mediaUrl(value) {
  if (typeof value === "string" && CDN_PATH_RE.test(value)) return value;
  return safeUrl(value, { httpsOnly: true });
}

// safely embed a URL inside url('...') in CSS
export function cssUrl(href) {
  return href.replace(/['"()\\\s]/g, (c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"));
}

export function safeColor(value, fallback) {
  return typeof value === "string" && /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
}

export function parseTheme(raw) {
  let t = {};
  try { t = JSON.parse(raw || "{}") || {}; } catch {}
  return {
    bg: safeColor(t.bg, "#0b0b0f"),
    text: safeColor(t.text, "#f2f2f5"),
    accent: safeColor(t.accent, "#ff3b5c")
  };
}

export function page(html, status = 200, csp = PUBLIC_CSP, extra = {}) {
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": csp, ...BASE_HEADERS, ...extra }
  });
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...BASE_HEADERS }
  });
}

export function redirect(location, status = 303) {
  return new Response(null, { status, headers: { Location: location } });
}

export const DEFAULT_THEME = { bg: "#0b0b0f", text: "#f2f2f5", accent: "#ff3b5c" };

export function layout(title, body, theme = DEFAULT_THEME, extraStyle = "") {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
background:${theme.bg};color:${theme.text};font-family:system-ui,-apple-system,Segoe UI,sans-serif;${extraStyle}}
main{width:100%;max-width:420px;padding:32px 20px;text-align:center}
img.avatar{width:110px;height:110px;border-radius:50%;object-fit:cover;border:3px solid ${theme.accent}}
img.logo{width:96px;height:96px}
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
