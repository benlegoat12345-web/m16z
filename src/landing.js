// Landing page (static HTML, no JavaScript, CSS only)

const CSS = `
:root{--bg:#0a0710;--card:#150e20;--card2:#1b1229;--line:#2c1f3e;--text:#f3eefa;--muted:#a99bb8;--brand:#7c3785;--brand2:#b05bd1;--glow:rgba(176,91,209,.35)}
*{box-sizing:border-box;margin:0}
html{scroll-behavior:smooth}
body{background:radial-gradient(60% 560px at 50% 0,rgba(124,55,133,.45),transparent 70%) no-repeat,var(--bg);color:var(--text);
font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.55;-webkit-font-smoothing:antialiased;overflow-x:hidden}
a{color:inherit;text-decoration:none}
.wrap{max-width:1100px;margin:0 auto;padding:0 20px}
nav{display:flex;align-items:center;justify-content:space-between;padding:18px 0}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:1.05rem}
.brand img{height:40px;width:auto;filter:brightness(1.3) drop-shadow(0 0 10px rgba(176,91,209,.45))}
.navlinks{display:flex;align-items:center;gap:22px;font-size:.92rem;color:var(--muted)}
.navlinks a:hover{color:var(--text)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:13px 22px;border-radius:12px;font-weight:600;font-size:.98rem;border:1px solid transparent;transition:transform .15s,box-shadow .15s,background .15s}
.btn:hover{transform:translateY(-2px)}
.btn.primary{background:linear-gradient(135deg,var(--brand2),var(--brand));box-shadow:0 10px 34px -10px var(--glow)}
.btn.primary:hover{box-shadow:0 14px 40px -8px var(--glow)}
.btn.ghost{border-color:var(--line);background:rgba(255,255,255,.03)}
.btn.small{padding:9px 16px;font-size:.9rem}
.hero{display:grid;grid-template-columns:1.1fr .9fr;gap:48px;align-items:center;padding:56px 0 72px}
.badge{display:inline-block;padding:6px 14px;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.04);font-size:.82rem;color:var(--muted);margin-bottom:22px}
h1{font-size:clamp(2.4rem,6vw,4.1rem);line-height:1.04;letter-spacing:-.025em;font-weight:800}
h1 span{background:linear-gradient(135deg,#d9a6ee,var(--brand2) 45%,#8f4aa0);-webkit-background-clip:text;background-clip:text;color:transparent}
.lead{margin-top:20px;font-size:1.12rem;color:var(--muted);max-width:520px}
.claim{display:flex;align-items:center;max-width:470px;margin-top:30px;padding:6px 6px 6px 18px;border:1px solid var(--line);border-radius:14px;background:var(--card);transition:border-color .15s}
.claim:hover{border-color:var(--brand2)}
.claim span{color:var(--muted)}
.claim b{flex:1;margin-left:2px;font-weight:600;color:#d8c9ea}
.claim em{font-style:normal;padding:11px 18px;border-radius:10px;background:linear-gradient(135deg,var(--brand2),var(--brand));font-weight:600}
.cta-row{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px;align-items:center}
.note{margin-top:14px;font-size:.84rem;color:var(--muted)}
.phone{width:300px;margin:0 auto;padding:30px 22px 24px;border-radius:30px;border:1px solid var(--line);
background:linear-gradient(180deg,#1b1229,#0f0919);box-shadow:0 40px 90px -25px rgba(124,55,133,.7);text-align:center;animation:float 6s ease-in-out infinite}
.av{width:88px;height:88px;border-radius:50%;margin:0 auto 14px;border:3px solid var(--brand2);background:conic-gradient(from 200deg,#b05bd1,#7c3785,#3b1d52,#b05bd1)}
.pn{font-weight:700;font-size:1.2rem}
.pb{color:var(--muted);font-size:.9rem;margin:4px 0 18px}
.pl{display:block;margin:9px 0;padding:12px;border-radius:12px;border:1px solid var(--brand);background:rgba(124,55,133,.14);font-size:.93rem;font-weight:500}
.pv{margin-top:18px;font-size:.75rem;color:#7d6e8d}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
.trust{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;padding:22px;border:1px solid var(--line);border-radius:18px;background:rgba(255,255,255,.02)}
.trust div{font-size:.92rem;color:var(--muted)}
.trust b{display:block;color:var(--text);font-size:.98rem;margin-bottom:2px}
.trust b::before{content:"\\2713";color:var(--brand2);margin-right:8px}
section{padding:78px 0 0}
h2{text-align:center;font-size:clamp(1.7rem,4vw,2.5rem);letter-spacing:-.02em;line-height:1.15}
.sub{text-align:center;color:var(--muted);max-width:560px;margin:12px auto 0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;margin-top:38px}
.g3{grid-template-columns:repeat(3,1fr)}
.card{padding:24px;border-radius:18px;border:1px solid var(--line);background:var(--card);transition:border-color .15s,transform .15s}
.card:hover{border-color:var(--brand);transform:translateY(-3px)}
.ico{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font-size:1.3rem;background:rgba(124,55,133,.22);margin-bottom:14px}
.card h3{font-size:1.05rem;margin-bottom:6px}
.card p{color:var(--muted);font-size:.93rem}
.soon{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:26px}
.pill{padding:8px 16px;border-radius:999px;border:1px dashed var(--line);color:var(--muted);font-size:.88rem}
.pill i{font-style:normal;margin-left:8px;padding:2px 8px;border-radius:999px;background:rgba(176,91,209,.18);color:#d8a9ef;font-size:.72rem;font-weight:600}
.step .num{font-size:2.2rem;font-weight:800;background:linear-gradient(135deg,#d9a6ee,var(--brand));-webkit-background-clip:text;background-clip:text;color:transparent;line-height:1;margin-bottom:10px}
.faq{max-width:760px;margin:38px auto 0}
details{border:1px solid var(--line);border-radius:14px;background:var(--card);margin-bottom:10px;padding:0 20px}
summary{cursor:pointer;list-style:none;padding:17px 0;font-weight:600;display:flex;justify-content:space-between;gap:16px}
summary::-webkit-details-marker{display:none}
summary::after{content:"+";color:var(--brand2);font-size:1.3rem;line-height:1}
details[open] summary::after{content:"\\2212"}
details p{color:var(--muted);padding:0 0 18px;font-size:.94rem}
.final{margin-top:78px;padding:56px 24px;text-align:center;border-radius:26px;border:1px solid var(--line);
background:radial-gradient(70% 140% at 50% 0,rgba(124,55,133,.5),transparent 70%),var(--card)}
.final h2{margin-bottom:10px}
.final .btn{margin-top:24px}
footer{padding:44px 0 36px;text-align:center;color:#7d6e8d;font-size:.84rem}
footer .brand{justify-content:center;color:var(--text);margin-bottom:10px}
@media(max-width:860px){
 .g3{grid-template-columns:1fr 1fr}
 .hero{grid-template-columns:1fr;text-align:center;padding-top:30px}
 .lead,.claim{margin-left:auto;margin-right:auto}
 .cta-row{justify-content:center}
 .trust{grid-template-columns:1fr 1fr}
 .navlinks a.hide{display:none}
}
@media(max-width:600px){.g3{grid-template-columns:1fr}}
@media(max-width:480px){.trust{grid-template-columns:1fr}.phone{width:100%;max-width:300px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}html{scroll-behavior:auto}}
`;

const BODY = `
<div class="wrap">
<nav>
  <a class="brand" href="/"><img src="/logo.png" alt="m16"><span>m16.wtf</span></a>
  <div class="navlinks">
    <a class="hide" href="#features">Features</a>
    <a class="hide" href="#how">How it works</a>
    <a class="hide" href="#faq">FAQ</a>
    <a class="btn ghost small" href="/login">Log in</a>
  </div>
</nav>

<header class="hero">
  <div>
    <span class="badge">Free to use &middot; Sign in with Discord &middot; No password</span>
    <h1>One link for <span>everything you are.</span></h1>
    <p class="lead">Build a custom bio page in minutes. Show your socials, your style and your vibe, all at one clean address you can share anywhere.</p>
    <a class="claim" href="/login" aria-label="Claim your username"><span>m16.wtf/</span><b>yourname</b><em>Claim</em></a>
    <div class="cta-row">
      <a class="btn primary" href="/login">Get started with Discord</a>
      <a class="btn ghost" href="/demo">See an example</a>
    </div>
    <p class="note">Takes about a minute. We never ask for your email or password.</p>
  </div>
  <div aria-hidden="true">
    <div class="phone">
      <div class="av"></div>
      <div class="pn">yourname</div>
      <div class="pb">Gamer. Creator. Always online.</div>
      <span class="pl">Discord server</span>
      <span class="pl">YouTube</span>
      <span class="pl">TikTok</span>
      <div class="pv">1,284 views</div>
    </div>
  </div>
</header>

<div class="trust">
  <div><b>Free to use</b>Create your page at no cost.</div>
  <div><b>No password</b>Log in securely with Discord.</div>
  <div><b>Minimal data</b>We only store what your page needs.</div>
  <div><b>Fast everywhere</b>Served from Cloudflare's global network.</div>
</div>

<section id="features">
  <h2>Everything you need to stand out</h2>
  <p class="sub">Simple to set up, easy to make your own.</p>
  <div class="grid g3">
    <div class="card"><div class="ico">&#127912;</div><h3>Your colors, your style</h3><p>Pick your own background, text and accent colors so your page looks like you.</p></div>
    <div class="card"><div class="ico">&#128444;&#65039;</div><h3>Avatar and background</h3><p>Upload your avatar and a full-page background image. PNG, JPEG, GIF and WebP supported.</p></div>
    <div class="card"><div class="ico">&#128279;</div><h3>All your links</h3><p>Add up to 10 links to your socials, servers, shop or anything else, in the order you want.</p></div>
    <div class="card"><div class="ico">&#128200;</div><h3>View counter</h3><p>See how many people visit your page, right from your dashboard.</p></div>
    <div class="card"><div class="ico">&#9889;</div><h3>Loads instantly</h3><p>Pages are lightweight and served from servers close to your visitors.</p></div>
    <div class="card"><div class="ico">&#128274;</div><h3>Built with security in mind</h3><p>HTTPS everywhere, strict content security rules, and checked uploads to keep pages safe.</p></div>
  </div>
  <div class="soon">
    <span class="pill">Music player<i>Soon</i></span>
    <span class="pill">Discord presence<i>Soon</i></span>
    <span class="pill">Profile effects<i>Soon</i></span>
    <span class="pill">Badges<i>Soon</i></span>
  </div>
</section>

<section id="how">
  <h2>Live in three steps</h2>
  <p class="sub">No design skills, no setup headaches.</p>
  <div class="grid g3">
    <div class="card step"><div class="num">1</div><h3>Log in with Discord</h3><p>One click. No account to create and no password to remember.</p></div>
    <div class="card step"><div class="num">2</div><h3>Claim your username</h3><p>Pick the name that becomes your link: m16.wtf/yourname.</p></div>
    <div class="card step"><div class="num">3</div><h3>Make it yours</h3><p>Add your avatar, colors and links, then share your page everywhere.</p></div>
  </div>
</section>

<section id="faq">
  <h2>Questions, answered</h2>
  <div class="faq">
    <details><summary>Is m16.wtf free?</summary><p>Yes. You can create and customize your page for free today.</p></details>
    <details><summary>Do I need to give you my email or password?</summary><p>No. You log in through Discord, and we only receive your public Discord user ID. We never see your Discord password and we don't ask for your email.</p></details>
    <details><summary>What do you store about me?</summary><p>Your Discord user ID, the username you choose, your display name, bio, colors, links, the images you upload and your page's view count.</p></details>
    <details><summary>Is my page public?</summary><p>Yes. Anyone with your link can see your page, so only add what you're happy to share.</p></details>
    <details><summary>What images can I upload?</summary><p>PNG, JPEG, GIF and WebP. Avatars can be up to 2 MB and backgrounds up to 5 MB.</p></details>
  </div>
</section>

<div class="final">
  <h2>Ready to claim your link?</h2>
  <p class="sub">Grab your username before someone else does.</p>
  <a class="btn primary" href="/login">Get started with Discord</a>
</div>

<footer>
  <div class="brand"><img src="/logo.png" alt=""><span>m16.wtf</span></div>
  <div>&copy; 2026 m16.wtf &middot; Not affiliated with or endorsed by Discord.</div>
</footer>
</div>
`;

export function landing() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>m16.wtf | Your link in bio, your way</title>
<meta name="description" content="Create a custom bio page in minutes. Your socials, your style, one clean link: m16.wtf/yourname. Free, sign in with Discord.">
<meta name="theme-color" content="#0a0710">
<meta property="og:type" content="website">
<meta property="og:title" content="m16.wtf | Your link in bio, your way">
<meta property="og:description" content="Create a custom bio page in minutes. Free, sign in with Discord.">
<meta property="og:image" content="https://m16.wtf/logo.png">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/logo.png" type="image/png">
<style>${CSS}</style>
</head>
<body>${BODY}</body>
</html>`;
}
