import { esc, safeUrl, safeColor, parseTheme, mediaUrl, RESERVED, USERNAME_RE, DASH_CSP, page, redirect } from "./util.js";
import { randomToken } from "./auth.js";

const MAX_LINKS = 10;
const LIMITS = { avatar: 2 * 1024 * 1024, background: 5 * 1024 * 1024 };

const MESSAGES = {
  saved: ["ok", "Profile saved."],
  claimed: ["ok", "Username claimed. Welcome!"],
  uploaded: ["ok", "Image uploaded."],
  e_username: ["err", "Username must be 3-20 characters: lowercase letters, numbers or underscore."],
  e_taken: ["err", "That username is not available."],
  e_type: ["err", "Only PNG, JPEG, GIF or WebP images are allowed."],
  e_size: ["err", "That file is too large (avatar max 2 MB, background max 5 MB)."],
  e_file: ["err", "Please choose a file."],
  e_origin: ["err", "Request blocked. Please try again."]
};

const to = (code) => redirect(`/dashboard?m=${code}`);

function sniffImage(bytes) {
  const b = bytes;
  if (b.length > 12 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a)
    return { ext: "png", type: "image/png" };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.length > 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61)
    return { ext: "gif", type: "image/gif" };
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50)
    return { ext: "webp", type: "image/webp" };
  return null;
}

export async function showDashboard(request, env, user) {
  const profile = await env.DB.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first();
  const m = new URL(request.url).searchParams.get("m");
  const flash = m && Object.hasOwn(MESSAGES, m) ? MESSAGES[m] : null;
  const flashHtml = flash ? `<div class="flash ${flash[0]}">${esc(flash[1])}</div>` : "";

  let content;
  if (!profile) {
    content = `<section>
<h2>Claim your username</h2>
<p class="muted">Your page will live at m16.wtf/<b>username</b>.</p>
<form method="post" action="/dashboard/claim">
<label>Username<input name="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" placeholder="yourname" autocomplete="off"></label>
<button>Claim</button>
</form></section>`;
  } else {
    const theme = parseTheme(profile.theme);
    const { results: links } = await env.DB
      .prepare("SELECT label, url FROM links WHERE profile_id = ? ORDER BY position LIMIT ?")
      .bind(profile.id, MAX_LINKS)
      .all();
    const rows = Array.from({ length: MAX_LINKS }, (_, i) => {
      const l = links[i] || {};
      return `<div class="row"><input name="label_${i}" maxlength="40" placeholder="Label" value="${esc(l.label)}"><input name="url_${i}" maxlength="300" placeholder="https://..." value="${esc(l.url)}"></div>`;
    }).join("");
    const avatar = mediaUrl(profile.avatar_url);
    const bg = mediaUrl(profile.background_url);

    content = `<section>
<h2>Your page</h2>
<p><a href="/${esc(profile.username)}" target="_blank">m16.wtf/${esc(profile.username)}</a> &middot; ${Number(profile.views)} views</p>
</section>
<section>
<h2>Images</h2>
<form method="post" action="/dashboard/upload" enctype="multipart/form-data">
<input type="hidden" name="kind" value="avatar">
<label>Avatar (max 2 MB) ${avatar ? `<img class="thumb round" src="${esc(avatar)}" alt="">` : ""}<input type="file" name="file" accept="image/png,image/jpeg,image/gif,image/webp" required></label>
<button>Upload avatar</button>
</form>
<form method="post" action="/dashboard/upload" enctype="multipart/form-data">
<input type="hidden" name="kind" value="background">
<label>Background (max 5 MB) ${bg ? `<img class="thumb" src="${esc(bg)}" alt="">` : ""}<input type="file" name="file" accept="image/png,image/jpeg,image/gif,image/webp" required></label>
<button>Upload background</button>
</form>
</section>
<section>
<h2>Profile</h2>
<form method="post" action="/dashboard/save">
<label>Display name<input name="display_name" maxlength="32" value="${esc(profile.display_name)}"></label>
<label>Bio<textarea name="bio" maxlength="160" rows="3">${esc(profile.bio)}</textarea></label>
<div class="colors">
<label>Background<input type="color" name="bg" value="${esc(theme.bg.length === 7 ? theme.bg : "#0b0b0f")}"></label>
<label>Text<input type="color" name="text" value="${esc(theme.text.length === 7 ? theme.text : "#f2f2f5")}"></label>
<label>Accent<input type="color" name="accent" value="${esc(theme.accent.length === 7 ? theme.accent : "#ff3b5c")}"></label>
</div>
<h3>Links</h3>
${rows}
<button>Save</button>
</form>
</section>`;
  }

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dashboard | m16.wtf</title><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
*{box-sizing:border-box}
body{margin:0;background:#0b0b0f;color:#f2f2f5;font-family:system-ui,-apple-system,Segoe UI,sans-serif}
.wrap{max-width:640px;margin:0 auto;padding:24px 16px 64px}
header{display:flex;align-items:center;justify-content:space-between;margin-bottom:24px}
header .brand{display:flex;align-items:center;gap:10px;font-weight:700}
header img{width:36px;height:36px}
section{background:#14141b;border:1px solid #23232e;border-radius:14px;padding:18px;margin-bottom:16px}
h2{margin:0 0 12px;font-size:1.1rem} h3{margin:18px 0 8px;font-size:.95rem}
label{display:block;margin:10px 0;font-size:.85rem;opacity:.9}
input,textarea{display:block;width:100%;margin-top:6px;padding:10px;border-radius:8px;border:1px solid #2c2c3a;background:#0b0b0f;color:#f2f2f5;font:inherit}
input[type=color]{padding:2px;height:40px}
.colors{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.row{display:grid;grid-template-columns:1fr 2fr;gap:8px;margin-bottom:8px}
.row input{margin-top:0}
button{margin-top:12px;padding:10px 16px;border:0;border-radius:8px;background:#ff3b5c;color:#fff;font:inherit;font-weight:600;cursor:pointer}
button.ghost{background:transparent;border:1px solid #2c2c3a;color:#f2f2f5;margin:0}
a{color:#ff3b5c}
.muted{opacity:.7}
.flash{padding:12px 14px;border-radius:10px;margin-bottom:16px;font-size:.9rem}
.flash.ok{background:#12301f;border:1px solid #1f6b3d}
.flash.err{background:#35121a;border:1px solid #7a2233}
.thumb{display:block;max-width:100%;max-height:120px;margin:8px 0;border-radius:8px}
.thumb.round{width:80px;height:80px;border-radius:50%;object-fit:cover}
</style></head>
<body><div class="wrap">
<header><div class="brand"><img src="/favicon.svg" alt=""><span>m16.wtf</span></div>
<form method="post" action="/logout"><button class="ghost">Log out</button></form></header>
${flashHtml}
${content}
</div></body></html>`;

  return page(html, 200, DASH_CSP, { "Cache-Control": "no-store" });
}

export async function claim(request, env, user) {
  const form = await request.formData();
  const username = String(form.get("username") || "").trim().toLowerCase();
  if (!USERNAME_RE.test(username)) return to("e_username");
  if (RESERVED.has(username)) return to("e_taken");
  const existing = await env.DB.prepare("SELECT id FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (existing) return to("saved");
  try {
    await env.DB
      .prepare("INSERT INTO profiles (user_id, username, display_name) VALUES (?, ?, ?)")
      .bind(user.id, username, username)
      .run();
  } catch {
    return to("e_taken");
  }
  return to("claimed");
}

export async function save(request, env, user) {
  const profile = await env.DB.prepare("SELECT id, theme FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (!profile) return redirect("/dashboard");
  const f = await request.formData();
  const clip = (v, n) => String(v ?? "").trim().slice(0, n);

  const old = parseTheme(profile.theme);
  const theme = {
    bg: safeColor(f.get("bg"), old.bg),
    text: safeColor(f.get("text"), old.text),
    accent: safeColor(f.get("accent"), old.accent)
  };

  const links = [];
  for (let i = 0; i < MAX_LINKS; i++) {
    const href = safeUrl(clip(f.get(`url_${i}`), 300));
    if (!href) continue;
    links.push([clip(f.get(`label_${i}`), 40) || null, href]);
  }

  await env.DB.batch([
    env.DB
      .prepare("UPDATE profiles SET display_name = ?, bio = ?, theme = ? WHERE id = ?")
      .bind(clip(f.get("display_name"), 32) || null, clip(f.get("bio"), 160) || null, JSON.stringify(theme), profile.id),
    env.DB.prepare("DELETE FROM links WHERE profile_id = ?").bind(profile.id),
    ...links.map(([label, url], pos) =>
      env.DB
        .prepare("INSERT INTO links (profile_id, type, label, url, position) VALUES (?, 'custom', ?, ?, ?)")
        .bind(profile.id, label, url, pos)
    )
  ]);
  return to("saved");
}

export async function upload(request, env, user) {
  const profile = await env.DB
    .prepare("SELECT id, avatar_url, background_url FROM profiles WHERE user_id = ?")
    .bind(user.id)
    .first();
  if (!profile) return redirect("/dashboard");

  const form = await request.formData();
  const kind = form.get("kind");
  if (kind !== "avatar" && kind !== "background") return to("e_file");
  const file = form.get("file");
  if (!file || typeof file === "string" || !file.size) return to("e_file");
  if (file.size > LIMITS[kind]) return to("e_size");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kindInfo = sniffImage(bytes); // never trust the browser-provided MIME type
  if (!kindInfo) return to("e_type");

  const key = `u/${user.id}/${kind}-${randomToken(8)}.${kindInfo.ext}`;
  await env.ASSETS.put(key, bytes, { httpMetadata: { contentType: kindInfo.type } });

  const column = kind === "avatar" ? "avatar_url" : "background_url";
  await env.DB.prepare(`UPDATE profiles SET ${column} = ? WHERE id = ?`).bind(`/cdn/${key}`, profile.id).run();

  // delete the previous image of this user, if it was one of ours
  const previous = profile[column];
  const prefix = `/cdn/u/${user.id}/`;
  if (typeof previous === "string" && previous.startsWith(prefix) && mediaUrl(previous)) {
    await env.ASSETS.delete(previous.slice("/cdn/".length));
  }
  return to("uploaded");
}

export async function serveCdn(env, pathname) {
  if (!mediaUrl(pathname)) return new Response("Not found", { status: 404 });
  const obj = await env.ASSETS.get(pathname.slice("/cdn/".length));
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox"
    }
  });
}
