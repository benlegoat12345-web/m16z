import { esc, safeUrl, mediaUrl, RESERVED, USERNAME_RE, dashCsp, profileCsp, page, redirect } from "./util.js";
import { randomToken } from "./auth.js";
import { PRESETS, parseStoredTheme, formToTheme } from "./themes.js";
import { renderProfile } from "./profile.js";

const MAX_LINKS = 10;
const MB = 1024 * 1024;

const KINDS = {
  avatar:     { col: "avatar_url",     groups: ["image"],          max: 2 * MB },
  background: { col: "background_url", groups: ["image", "video"], max: 15 * MB },
  music:      { col: "music_url",      groups: ["audio"],          max: 10 * MB }
};

const MESSAGES = {
  saved: ["ok", "Saved."],
  claimed: ["ok", "Username claimed. Welcome!"],
  uploaded: ["ok", "File uploaded."],
  removed: ["ok", "Removed."],
  e_username: ["err", "Username must be 3-20 characters: lowercase letters, numbers or underscore."],
  e_taken: ["err", "That username is not available."],
  e_type: ["err", "Unsupported file. Images: PNG, JPEG, GIF, WebP. Video: MP4, WebM. Audio: MP3, OGG, M4A."],
  e_size: ["err", "That file is too large (avatar 2 MB, background 15 MB, music 10 MB)."],
  e_file: ["err", "Please choose a file."]
};

const to = (code) => redirect(`/dashboard?m=${code}`);
const clip = (v, n) => String(v ?? "").trim().slice(0, n);

// identify a file by its first bytes; never trust the browser-provided MIME type
function sniffMedia(b) {
  const at = (i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b.length > 12 && b[0] === 0x89 && at(1, "PNG") && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return { group: "image", ext: "png", type: "image/png" };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { group: "image", ext: "jpg", type: "image/jpeg" };
  if (b.length > 6 && at(0, "GIF8") && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return { group: "image", ext: "gif", type: "image/gif" };
  if (b.length > 12 && at(0, "RIFF") && at(8, "WEBP")) return { group: "image", ext: "webp", type: "image/webp" };
  if (b.length > 12 && at(4, "ftyp")) return at(8, "M4A ") ? { group: "audio", ext: "m4a", type: "audio/mp4" } : { group: "video", ext: "mp4", type: "video/mp4" };
  if (b.length > 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { group: "video", ext: "webm", type: "video/webm" };
  if (b.length > 4 && at(0, "OggS")) return { group: "audio", ext: "ogg", type: "audio/ogg" };
  if (b.length > 4 && (at(0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0))) return { group: "audio", ext: "mp3", type: "audio/mpeg" };
  return null;
}

function readLinks(f) {
  const links = [];
  for (let i = 0; i < MAX_LINKS; i++) {
    const href = safeUrl(clip(f.get(`url_${i}`), 300));
    if (!href) continue;
    links.push({ label: clip(f.get(`label_${i}`), 40) || null, url: href });
  }
  return links;
}

/* ---------------- dashboard page ---------------- */

const DASH_JS = `(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const form=$('#editor');if(!form)return;
const presets=JSON.parse($('#presets').textContent);
let t;
function refresh(){
 clearTimeout(t);
 t=setTimeout(()=>{const a=form.action,g=form.target;form.action='/dashboard/preview';form.target='preview';form.submit();form.action=a;form.target=g;},350);
}
form.addEventListener('input',refresh);form.addEventListener('change',refresh);

$$('.pre').forEach(b=>b.addEventListener('click',()=>{
 const p=presets[b.dataset.preset];if(!p)return;
 for(const k in p){if(k==='label')continue;const el=form.elements[k];if(!el)continue;if(el.type==='checkbox')el.checked=!!p[k];else el.value=p[k];}
 form.elements.preset.value=b.dataset.preset;
 $$('.pre').forEach(x=>x.classList.toggle('on',x===b));
 refresh();
}));
['bg','bg2','text','accent','grad','font','card','particles','cursor'].forEach(n=>{
 const el=form.elements[n];
 if(el)el.addEventListener('input',()=>{form.elements.preset.value='custom';$$('.pre').forEach(x=>x.classList.remove('on'));});
});

const list=$('#links');let drag=null;
function reindex(){$$('#links .lrow').forEach((r,i)=>{r.querySelector('.lab').name='label_'+i;r.querySelector('.url').name='url_'+i;});}
list.addEventListener('mousedown',e=>{const r=e.target.closest('.lrow');if(r)r.draggable=!!e.target.closest('.grip');});
list.addEventListener('dragstart',e=>{drag=e.target.closest('.lrow');if(!drag)return;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','');drag.classList.add('drag');});
list.addEventListener('dragover',e=>{
 if(!drag)return;e.preventDefault();
 const after=[...list.querySelectorAll('.lrow:not(.drag)')].find(r=>e.clientY<r.getBoundingClientRect().top+r.offsetHeight/2);
 list.insertBefore(drag,after||null);
});
list.addEventListener('dragend',()=>{if(drag){drag.classList.remove('drag');drag.draggable=false;drag=null;reindex();refresh();}});
list.addEventListener('click',e=>{
 const m=e.target.closest('.mv');if(!m)return;
 const r=m.closest('.lrow'),d=+m.dataset.d;
 if(d<0&&r.previousElementSibling)list.insertBefore(r,r.previousElementSibling);
 else if(d>0&&r.nextElementSibling)list.insertBefore(r.nextElementSibling,r);
 reindex();refresh();
});
refresh();
})();`;

export async function showDashboard(request, env, user) {
  const profile = await env.DB.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first();
  const m = new URL(request.url).searchParams.get("m");
  const flash = m && Object.hasOwn(MESSAGES, m) ? MESSAGES[m] : null;
  const flashHtml = flash ? `<div class="flash ${flash[0]}">${esc(flash[1])}</div>` : "";
  const nonce = randomToken(16);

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
    const theme = parseStoredTheme(profile.theme);
    const { results: links } = await env.DB
      .prepare("SELECT label, url FROM links WHERE profile_id = ? ORDER BY position LIMIT ?")
      .bind(profile.id, MAX_LINKS)
      .all();

    const rows = Array.from({ length: MAX_LINKS }, (_, i) => {
      const l = links[i] || {};
      return `<div class="lrow"><span class="grip" title="Drag to reorder">&#8942;&#8942;</span><input class="lab" name="label_${i}" maxlength="40" placeholder="Label" value="${esc(l.label)}"><input class="url" name="url_${i}" maxlength="300" placeholder="https://..." value="${esc(l.url)}"><span class="mvs"><button type="button" class="mv" data-d="-1" aria-label="Move up">&#9650;</button><button type="button" class="mv" data-d="1" aria-label="Move down">&#9660;</button></span></div>`;
    }).join("");

    const presetBtns = Object.entries(PRESETS)
      .map(([k, p]) => `<button type="button" class="pre${theme.preset === k ? " on" : ""}" data-preset="${k}"><i style="background:linear-gradient(135deg,${p.bg},${p.grad ? p.bg2 : p.bg});border-color:${p.accent}"></i>${esc(p.label)}</button>`)
      .join("");

    const opt = (list, cur) => list.map(([v, l]) => `<option value="${v}"${v === cur ? " selected" : ""}>${l}</option>`).join("");
    const chk = (n, on) => `name="${n}"${on ? " checked" : ""}`;

    const avatar = mediaUrl(profile.avatar_url);
    const bg = mediaUrl(profile.background_url);
    const music = mediaUrl(profile.music_url);
    const bgIsVideo = bg && /\.(mp4|webm)$/.test(bg);

    const uploadForm = (kind, title, accept, preview) => `<form class="up" method="post" action="/dashboard/upload" enctype="multipart/form-data">
<input type="hidden" name="kind" value="${kind}">
<label>${title}${preview}<input type="file" name="file" accept="${accept}" required></label>
<button>Upload</button>
</form>`;
    const removeForm = (kind, has) => (has ? `<form class="rm" method="post" action="/dashboard/remove"><input type="hidden" name="kind" value="${kind}"><button class="ghost">Remove current</button></form>` : "");

    content = `<div class="cols"><div class="left">
<section>
<h2>Your page</h2>
<p><a href="/${esc(profile.username)}" target="_blank">m16.wtf/${esc(profile.username)}</a> &middot; ${Number(profile.views)} views</p>
</section>

<section>
<h2>Media</h2>
${uploadForm("avatar", "Avatar (image, max 2 MB)", "image/png,image/jpeg,image/gif,image/webp", avatar ? `<img class="thumb round" src="${esc(avatar)}" alt="">` : "")}
${removeForm("avatar", avatar)}
${uploadForm("background", "Background (image or MP4/WebM video, max 15 MB)", "image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm", bg ? (bgIsVideo ? `<video class="thumb" src="${esc(bg)}" muted loop autoplay playsinline></video>` : `<img class="thumb" src="${esc(bg)}" alt="">`) : "")}
${removeForm("background", bg)}
${uploadForm("music", "Music (MP3, OGG or M4A, max 10 MB)", "audio/mpeg,audio/ogg,audio/mp4,.mp3,.ogg,.m4a", music ? `<audio class="thumb" controls src="${esc(music)}"></audio>` : "")}
<p class="muted small">Only upload music, videos and images you have the right to use.</p>
${removeForm("music", music)}
</section>

<form id="editor" method="post" action="/dashboard/save">
<input type="hidden" name="preset" value="${esc(theme.preset)}">
<section>
<h2>Theme</h2>
<div class="pres">${presetBtns}</div>
<div class="colors">
<label>Background<input type="color" name="bg" value="${theme.bg}"></label>
<label>Gradient end<input type="color" name="bg2" value="${theme.bg2}"></label>
<label>Text<input type="color" name="text" value="${theme.text}"></label>
<label>Accent<input type="color" name="accent" value="${theme.accent}"></label>
</div>
<label class="inline"><input type="checkbox" ${chk("grad", theme.grad)}> Use gradient background</label>
<div class="two">
<label>Font<select name="font">${opt([["sans", "Sans"], ["rounded", "Rounded"], ["serif", "Serif"], ["mono", "Mono"]], theme.font)}</select></label>
<label>Card<select name="card">${opt([["glass", "Glass"], ["solid", "Solid"], ["none", "None"]], theme.card)}</select></label>
<label>Particles<select name="particles">${opt([["none", "None"], ["stars", "Stars"], ["snow", "Snow"], ["sparks", "Sparks"]], theme.particles)}</select></label>
<label>Cursor<select name="cursor">${opt([["default", "Default"], ["dot", "Dot"], ["glow", "Glow"]], theme.cursor)}</select></label>
</div>
<label>Background darkness<input type="range" name="dim" min="0" max="80" value="${theme.dim}"></label>
</section>

<section>
<h2>Effects</h2>
<label class="inline"><input type="checkbox" ${chk("enter", theme.enter)}> "Click to enter" screen (also starts your music)</label>
<label>Enter screen text<input name="enterText" maxlength="40" value="${esc(theme.enterText)}"></label>
<label class="inline"><input type="checkbox" ${chk("typing", theme.typing)}> Typing effect on your bio</label>
<label class="inline"><input type="checkbox" ${chk("tilt", theme.tilt)}> 3D tilt on mouse move</label>
<label>Music volume<input type="range" name="volume" min="0" max="100" value="${theme.volume}"></label>
</section>

<section>
<h2>Profile</h2>
<label>Display name<input name="display_name" maxlength="32" value="${esc(profile.display_name)}"></label>
<label>Bio<textarea name="bio" maxlength="160" rows="3">${esc(profile.bio)}</textarea></label>
<h3>Links <span class="muted small">(drag &#8942;&#8942; or use the arrows to reorder)</span></h3>
<div id="links">${rows}</div>
</section>
<button class="save">Save changes</button>
</form>
</div>
<aside class="right"><div class="sticky"><iframe name="preview" id="preview" title="Live preview"></iframe><p class="muted small">Live preview. Music and the enter screen are disabled here.</p></div></aside>
</div>
<script type="application/json" id="presets">${JSON.stringify(PRESETS).replace(/</g, "\\u003c")}</script>
<script nonce="${nonce}">${DASH_JS}</script>`;
  }

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dashboard | m16.wtf</title><link rel="icon" href="/logo.png" type="image/png">
<style>
*{box-sizing:border-box}
body{margin:0;background:#0a0710;color:#f3eefa;font-family:system-ui,-apple-system,Segoe UI,sans-serif}
.wrap{max-width:1120px;margin:0 auto;padding:20px 16px 80px}
header{display:flex;align-items:center;justify-content:space-between;margin-bottom:22px}
header .brand{display:flex;align-items:center;gap:10px;font-weight:700}
header img{height:36px;width:auto}
.cols{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:22px;align-items:start}
.sticky{position:sticky;top:16px}
#preview{width:100%;height:640px;border:1px solid #2c1f3e;border-radius:22px;background:#000}
section{background:#150e20;border:1px solid #2c1f3e;border-radius:16px;padding:18px;margin-bottom:16px}
h2{margin:0 0 12px;font-size:1.1rem} h3{margin:18px 0 8px;font-size:.95rem}
label{display:block;margin:10px 0;font-size:.85rem}
label.inline{display:flex;align-items:center;gap:10px}
label.inline input{width:auto;margin:0}
input,textarea,select{display:block;width:100%;margin-top:6px;padding:10px;border-radius:8px;border:1px solid #33243f;background:#0a0710;color:#f3eefa;font:inherit}
input[type=color]{padding:2px;height:40px}
input[type=range]{padding:0;accent-color:#b05bd1}
input[type=file]{padding:8px}
.colors{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pres{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}
.pre{display:flex;align-items:center;gap:8px;margin:0;padding:8px 12px;border-radius:10px;border:1px solid #33243f;background:#0a0710;color:#f3eefa;font:inherit;font-size:.85rem;cursor:pointer}
.pre i{width:18px;height:18px;border-radius:50%;border:2px solid}
.pre.on{border-color:#b05bd1;background:#241437}
.lrow{display:grid;grid-template-columns:22px 1fr 2fr auto;gap:8px;align-items:center;margin-bottom:8px;border-radius:10px}
.lrow input{margin:0}
.lrow.drag{opacity:.4}
.grip{cursor:grab;color:#7d6e8d;user-select:none;text-align:center}
.mvs{display:flex;gap:4px}
.mv{margin:0;padding:6px 8px;font-size:.7rem;background:#241437;border:1px solid #33243f;border-radius:6px;color:#f3eefa;cursor:pointer}
button{margin-top:12px;padding:10px 16px;border:0;border-radius:8px;background:linear-gradient(135deg,#b05bd1,#7c3785);color:#fff;font:inherit;font-weight:600;cursor:pointer}
button.ghost{background:transparent;border:1px solid #33243f;color:#f3eefa;margin:0}
.save{width:100%;padding:14px;position:sticky;bottom:12px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
form.up{margin-bottom:6px}
form.rm{margin-bottom:16px}
a{color:#c77ee4}
.muted{opacity:.65}.small{font-size:.78rem}
.flash{padding:12px 14px;border-radius:10px;margin-bottom:16px;font-size:.9rem}
.flash.ok{background:#12301f;border:1px solid #1f6b3d}
.flash.err{background:#35121a;border:1px solid #7a2233}
.thumb{display:block;max-width:100%;max-height:120px;margin:8px 0;border-radius:8px}
.thumb.round{width:80px;height:80px;border-radius:50%;object-fit:cover}
@media(max-width:900px){.cols{grid-template-columns:1fr}.right{order:-1}.sticky{position:static}#preview{height:460px}.colors{grid-template-columns:1fr 1fr}.lrow{grid-template-columns:22px 1fr auto}.lrow .url{grid-column:2/3;grid-row:2}.lrow .mvs{grid-row:1/3;grid-column:3}}
</style></head>
<body><div class="wrap">
<header><div class="brand"><img src="/logo.png" alt=""><span>m16.wtf</span></div>
<form method="post" action="/logout"><button class="ghost">Log out</button></form></header>
${flashHtml}
${content}
</div></body></html>`;

  return page(html, 200, dashCsp(nonce), { "Cache-Control": "no-store" });
}

/* ---------------- actions ---------------- */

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
  const profile = await env.DB.prepare("SELECT id FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (!profile) return redirect("/dashboard");
  const f = await request.formData();
  const theme = formToTheme(f);
  const links = readLinks(f);

  await env.DB.batch([
    env.DB
      .prepare("UPDATE profiles SET display_name = ?, bio = ?, theme = ? WHERE id = ?")
      .bind(clip(f.get("display_name"), 32) || null, clip(f.get("bio"), 160) || null, JSON.stringify(theme), profile.id),
    env.DB.prepare("DELETE FROM links WHERE profile_id = ?").bind(profile.id),
    ...links.map((l, pos) =>
      env.DB
        .prepare("INSERT INTO links (profile_id, type, label, url, position) VALUES (?, 'custom', ?, ?, ?)")
        .bind(profile.id, l.label, l.url, pos)
    )
  ]);
  return to("saved");
}

// renders the profile from unsaved form data, for the live preview (nothing is stored)
export async function preview(request, env, user) {
  const profile = await env.DB.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (!profile) return new Response("No profile yet", { status: 400 });
  const f = await request.formData();
  const nonce = randomToken(16);
  const p = { ...profile, display_name: clip(f.get("display_name"), 32) || null, bio: clip(f.get("bio"), 160) || null };
  const html = renderProfile(p, readLinks(f), formToTheme(f), { nonce, preview: true });
  return page(html, 200, profileCsp(nonce, true), { "Cache-Control": "no-store" });
}

export async function upload(request, env, user) {
  const profile = await env.DB.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (!profile) return redirect("/dashboard");

  const form = await request.formData();
  const kind = String(form.get("kind"));
  if (!Object.hasOwn(KINDS, kind)) return to("e_file");
  const cfg = KINDS[kind];
  const file = form.get("file");
  if (!file || typeof file === "string" || !file.size) return to("e_file");
  if (file.size > cfg.max) return to("e_size");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const info = sniffMedia(bytes);
  if (!info || !cfg.groups.includes(info.group)) return to("e_type");

  const key = `u/${user.id}/${kind}-${randomToken(8)}.${info.ext}`;
  await env.ASSETS.put(key, bytes, { httpMetadata: { contentType: info.type } });
  await env.DB.prepare(`UPDATE profiles SET ${cfg.col} = ? WHERE id = ?`).bind(`/cdn/${key}`, profile.id).run();
  await deleteOwned(env, user.id, profile[cfg.col]);
  return to("uploaded");
}

export async function remove(request, env, user) {
  const profile = await env.DB.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (!profile) return redirect("/dashboard");
  const kind = String((await request.formData()).get("kind"));
  if (!Object.hasOwn(KINDS, kind)) return to("e_file");
  const col = KINDS[kind].col;
  await env.DB.prepare(`UPDATE profiles SET ${col} = NULL WHERE id = ?`).bind(profile.id).run();
  await deleteOwned(env, user.id, profile[col]);
  return to("removed");
}

// delete a stored file, but only if it belongs to this user
async function deleteOwned(env, userId, url) {
  if (typeof url === "string" && url.startsWith(`/cdn/u/${userId}/`) && mediaUrl(url)) {
    await env.ASSETS.delete(url.slice("/cdn/".length));
  }
}

/* ---------------- file delivery (with Range support for audio/video) ---------------- */

export async function serveCdn(request, env, pathname) {
  if (!mediaUrl(pathname)) return new Response("Not found", { status: 404 });
  const key = pathname.slice("/cdn/".length);
  const headers = {
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Accept-Ranges": "bytes"
  };

  const rangeHeader = request.headers.get("Range");
  if (rangeHeader) {
    const head = await env.ASSETS.head(key);
    if (!head) return new Response("Not found", { status: 404 });
    const size = head.size;
    const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    let start, end;
    if (m && (m[1] || m[2])) {
      if (m[1] === "") { start = Math.max(0, size - Number(m[2])); end = size - 1; }
      else { start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
    }
    if (start === undefined || start > end || start >= size) {
      return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
    }
    const obj = await env.ASSETS.get(key, { range: { offset: start, length: end - start + 1 } });
    if (!obj) return new Response("Not found", { status: 404 });
    return new Response(obj.body, {
      status: 206,
      headers: {
        ...headers,
        "Content-Type": head.httpMetadata?.contentType || "application/octet-stream",
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Length": String(end - start + 1)
      }
    });
  }

  const obj = await env.ASSETS.get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      ...headers,
      "Content-Type": obj.httpMetadata?.contentType || "application/octet-stream",
      "Content-Length": String(obj.size)
    }
  });
}
