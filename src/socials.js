// platform id, label, text shown before the input, URL prefix
export const PLATFORMS = [
  ["discord",   "Discord",   "discord.gg/",         "https://discord.gg/"],
  ["x",         "X",         "x.com/",              "https://x.com/"],
  ["instagram", "Instagram", "instagram.com/",      "https://instagram.com/"],
  ["tiktok",    "TikTok",    "tiktok.com/@",        "https://tiktok.com/@"],
  ["youtube",   "YouTube",   "youtube.com/@",       "https://youtube.com/@"],
  ["twitch",    "Twitch",    "twitch.tv/",          "https://twitch.tv/"],
  ["github",    "GitHub",    "github.com/",         "https://github.com/"],
  ["spotify",   "Spotify",   "open.spotify.com/user/", "https://open.spotify.com/user/"],
  ["steam",     "Steam",     "steamcommunity.com/id/", "https://steamcommunity.com/id/"],
  ["reddit",    "Reddit",    "reddit.com/user/",    "https://reddit.com/user/"],
  ["snapchat",  "Snapchat",  "snapchat.com/add/",   "https://snapchat.com/add/"],
  ["telegram",  "Telegram",  "t.me/",               "https://t.me/"]
];

const HANDLE_RE = /^[A-Za-z0-9._-]{1,40}$/;

// only the handle is stored by the user; the full URL is built here, so it can only point to that platform
export function readSocials(form) {
  const out = [];
  for (const [id, label, , base] of PLATFORMS) {
    const h = String(form.get("s_" + id) || "").trim().replace(/^@/, "");
    if (h && HANDLE_RE.test(h)) out.push({ type: id, label, url: base + h });
  }
  return out;
}

export function handleOf(type, url) {
  const p = PLATFORMS.find((x) => x[0] === type);
  return p && typeof url === "string" && url.startsWith(p[3]) ? url.slice(p[3].length) : "";
}
