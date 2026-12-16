import { mediaUrl, redirect } from "./util.js";
import { randomToken } from "./auth.js";

// uploads always send the user back to the Media tab
const back = (code) => redirect(`/dashboard?m=${code}#media`);

const MB = 1024 * 1024;

const KINDS = {
  avatar:     { col: "avatar_url",     groups: ["image"],          max: 2 * MB },
  background: { col: "background_url", groups: ["image", "video"], max: 15 * MB },
  music:      { col: "music_url",      groups: ["audio"],          max: 10 * MB }
};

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

export async function upload(request, env, user) {
  const profile = await env.DB.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (!profile) return redirect("/dashboard");

  const form = await request.formData();
  const kind = String(form.get("kind"));
  if (!Object.hasOwn(KINDS, kind)) return back("e_file");
  const cfg = KINDS[kind];
  const file = form.get("file");
  if (!file || typeof file === "string" || !file.size) return back("e_file");
  if (file.size > cfg.max) return back("e_size");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const info = sniffMedia(bytes);
  if (!info || !cfg.groups.includes(info.group)) return back("e_type");

  const key = `u/${user.id}/${kind}-${randomToken(8)}.${info.ext}`;
  await env.ASSETS.put(key, bytes, { httpMetadata: { contentType: info.type } });
  await env.DB.prepare(`UPDATE profiles SET ${cfg.col} = ? WHERE id = ?`).bind(`/cdn/${key}`, profile.id).run();
  await deleteOwned(env, user.id, profile[cfg.col]);
  return back("uploaded");
}

export async function remove(request, env, user) {
  const profile = await env.DB.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first();
  if (!profile) return redirect("/dashboard");
  const kind = String((await request.formData()).get("kind"));
  if (!Object.hasOwn(KINDS, kind)) return back("e_file");
  const col = KINDS[kind].col;
  await env.DB.prepare(`UPDATE profiles SET ${col} = NULL WHERE id = ?`).bind(profile.id).run();
  await deleteOwned(env, user.id, profile[col]);
  return back("removed");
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
