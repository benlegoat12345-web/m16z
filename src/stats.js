const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|monitor|curl|wget|python|axios|node-fetch/i;
export const isBot = (request) => BOT.test(request.headers.get("User-Agent") || "");

const dayOf = (d = new Date()) => d.toISOString().slice(0, 10);

export function recordView(env, profileId, country) {
  const c = /^[A-Z]{2}$/.test(country || "") ? country : "XX";
  const day = dayOf();
  return env.DB.batch([
    env.DB.prepare("UPDATE profiles SET views = views + 1 WHERE id = ?").bind(profileId),
    env.DB.prepare("INSERT INTO stats_daily (profile_id, day, views) VALUES (?, ?, 1) ON CONFLICT(profile_id, day) DO UPDATE SET views = views + 1").bind(profileId, day),
    env.DB.prepare("INSERT INTO stats_country (profile_id, country, views) VALUES (?, ?, 1) ON CONFLICT(profile_id, country) DO UPDATE SET views = views + 1").bind(profileId, c)
  ]);
}

export function recordClick(env, profileId, url) {
  return env.DB.batch([
    env.DB.prepare("INSERT INTO link_clicks (profile_id, url, clicks) VALUES (?, ?, 1) ON CONFLICT(profile_id, url) DO UPDATE SET clicks = clicks + 1").bind(profileId, url),
    env.DB.prepare("INSERT INTO stats_daily (profile_id, day, clicks) VALUES (?, ?, 1) ON CONFLICT(profile_id, day) DO UPDATE SET clicks = clicks + 1").bind(profileId, dayOf())
  ]);
}

export async function getAnalytics(env, profileId, totalViews) {
  const start = new Date(Date.now() - 29 * 864e5);
  const [d, t, c] = await Promise.all([
    env.DB.prepare("SELECT day, views, clicks FROM stats_daily WHERE profile_id = ? AND day >= ? ORDER BY day").bind(profileId, dayOf(start)).all(),
    env.DB.prepare("SELECT url, clicks FROM link_clicks WHERE profile_id = ? ORDER BY clicks DESC LIMIT 8").bind(profileId).all(),
    env.DB.prepare("SELECT country, views FROM stats_country WHERE profile_id = ? ORDER BY views DESC LIMIT 8").bind(profileId).all()
  ]);
  const map = new Map(d.results.map((r) => [r.day, r]));
  const days = [];
  for (let i = 0; i < 30; i++) {
    const day = dayOf(new Date(start.getTime() + i * 864e5));
    const r = map.get(day);
    days.push({ day, views: r?.views || 0, clicks: r?.clicks || 0 });
  }
  const sum = (a, k) => a.reduce((n, x) => n + x[k], 0);
  return {
    total: Number(totalViews) || 0,
    v7: sum(days.slice(-7), "views"), v30: sum(days, "views"),
    c7: sum(days.slice(-7), "clicks"), c30: sum(days, "clicks"),
    days, top: t.results, countries: c.results
  };
}

export function countryName(code) {
  if (code === "XX") return "Unknown";
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code) || code; } catch { return code; }
}

// hand-built bar chart, colors come from the page's CSS variables
export function chartSvg(days) {
  const W = 600, H = 120, bw = W / days.length;
  const max = Math.max(1, ...days.map((d) => d.views));
  const bars = days.map((d, i) => {
    const h = Math.round((d.views / max) * H);
    return `<rect x="${(i * bw + 2).toFixed(1)}" y="${H - h}" width="${(bw - 4).toFixed(1)}" height="${Math.max(h, 1)}" rx="1.5" class="${d.views ? "bar" : "bar0"}"><title>${d.day}: ${d.views} view${d.views === 1 ? "" : "s"}, ${d.clicks} click${d.clicks === 1 ? "" : "s"}</title></rect>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H + 18}" class="chart" role="img" aria-label="Views over the last 30 days"><line x1="0" y1="${H + .5}" x2="${W}" y2="${H + .5}" class="axis"/>${bars}<text x="0" y="${H + 14}" class="tick">${days[0].day}</text><text x="${W}" y="${H + 14}" text-anchor="end" class="tick">${days[days.length - 1].day}</text><text x="${W}" y="9" text-anchor="end" class="tick">max ${max}</text></svg>`;
}
