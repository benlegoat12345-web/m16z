export const FONTS = {
  sans: "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif",
  mono: "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace",
  serif: "Georgia,'Times New Roman',serif",
  rounded: "ui-rounded,'SF Pro Rounded',Nunito,'Varela Round',system-ui,sans-serif"
};

const CARDS = ["glass", "solid", "none"];
const PARTICLES = ["none", "snow", "stars", "sparks"];
const CURSORS = ["default", "dot", "glow"];

export const PRESETS = {
  neon:     { label: "Neon",     bg: "#0a0710", bg2: "#2a0f3a", grad: 1, text: "#f3eefa", accent: "#b05bd1", font: "sans",    card: "glass", particles: "stars",  cursor: "glow" },
  midnight: { label: "Midnight", bg: "#050b1a", bg2: "#0e2147", grad: 1, text: "#e8f0ff", accent: "#4da3ff", font: "sans",    card: "glass", particles: "snow",   cursor: "dot" },
  glass:    { label: "Glass",    bg: "#1b1140", bg2: "#0b4a6b", grad: 1, text: "#ffffff", accent: "#7de3ff", font: "rounded", card: "glass", particles: "stars",  cursor: "glow" },
  sunset:   { label: "Sunset",   bg: "#2b0a3d", bg2: "#ff6a3d", grad: 1, text: "#fff4ec", accent: "#ffd166", font: "rounded", card: "glass", particles: "sparks", cursor: "dot" },
  rose:     { label: "Rose",     bg: "#1a0a12", bg2: "#4a1030", grad: 1, text: "#ffe9f1", accent: "#ff6fa5", font: "serif",   card: "glass", particles: "snow",   cursor: "default" },
  terminal: { label: "Terminal", bg: "#020a04", bg2: "#020a04", grad: 0, text: "#7dff9b", accent: "#39ff6a", font: "mono",    card: "solid", particles: "none",   cursor: "dot" },
  minimal:  { label: "Minimal",  bg: "#f6f5f3", bg2: "#e9e6e1", grad: 0, text: "#151515", accent: "#151515", font: "sans",    card: "solid", particles: "none",   cursor: "default" }
};

const pick = (v, list, d) => (list.includes(v) ? v : d);
const color = (v, d) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : d);
const num = (v, min, max, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : d;
};
const flag = (v, d) => (v === undefined || v === null ? d : v === true || v === 1 || v === "1" || v === "on" || v === "true" ? 1 : 0);

// takes anything (stored JSON or form data) and returns a clean, safe theme object
export function normalizeTheme(src) {
  const s = src && typeof src === "object" ? src : {};
  const preset = Object.hasOwn(PRESETS, s.preset) ? s.preset : s.preset === "custom" ? "custom" : "neon";
  const b = PRESETS[preset] || PRESETS.neon;
  return {
    preset,
    bg: color(s.bg, b.bg),
    bg2: color(s.bg2, b.bg2),
    grad: flag(s.grad, b.grad),
    text: color(s.text, b.text),
    accent: color(s.accent, b.accent),
    font: pick(s.font, Object.keys(FONTS), b.font),
    card: pick(s.card, CARDS, b.card),
    particles: pick(s.particles, PARTICLES, b.particles),
    cursor: pick(s.cursor, CURSORS, b.cursor),
    typing: flag(s.typing, 0),
    tilt: flag(s.tilt, 0),
    enter: flag(s.enter, 0),
    enterText: String(s.enterText ?? "click to enter").trim().slice(0, 40) || "click to enter",
    dim: num(s.dim, 0, 80, 0),
    volume: num(s.volume, 0, 100, 50),
    linkStyle: pick(s.linkStyle, ["soft", "outline", "solid", "minimal"], "soft"),
    avatarShape: pick(s.avatarShape, ["circle", "rounded", "square"], "circle"),
    align: pick(s.align, ["center", "left"], "center"),
    blur: num(s.blur, 0, 40, 18),
    glow: flag(s.glow, 0),
    showViews: flag(s.showViews, 1),
    showBadges: flag(s.showBadges, 1),
    noindex: flag(s.noindex, 0),
    musicTitle: String(s.musicTitle ?? "").trim().slice(0, 40)
  };
}

export function parseStoredTheme(raw) {
  let t = {};
  try { t = JSON.parse(raw || "{}"); } catch {}
  return normalizeTheme(t);
}

// unchecked checkboxes are absent from form data, so they must become 0 explicitly
export function formToTheme(form) {
  const g = (k) => form.get(k);
  return normalizeTheme({
    preset: g("preset"),
    bg: g("bg"), bg2: g("bg2"), text: g("text"), accent: g("accent"),
    font: g("font"), card: g("card"), particles: g("particles"), cursor: g("cursor"),
    grad: g("grad") ? 1 : 0,
    typing: g("typing") ? 1 : 0,
    tilt: g("tilt") ? 1 : 0,
    enter: g("enter") ? 1 : 0,
    enterText: g("enterText"),
    dim: g("dim"),
    volume: g("volume"),
    linkStyle: g("linkStyle"), avatarShape: g("avatarShape"), align: g("align"), blur: g("blur"),
    glow: g("glow") ? 1 : 0,
    showViews: g("showViews") ? 1 : 0,
    showBadges: g("showBadges") ? 1 : 0,
    noindex: g("noindex") ? 1 : 0,
    musicTitle: g("musicTitle")
  });
}
