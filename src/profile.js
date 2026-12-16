import { esc, safeUrl, mediaUrl, cssUrl } from "./util.js";
import { FONTS } from "./themes.js";

const AUDIO_RE = /\.(mp3|ogg|m4a)$/;
const VIDEO_RE = /\.(mp4|webm)$/;

const CSS = `
*{box-sizing:border-box}
html,body{margin:0}
body{min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bgfill);color:var(--text);font-family:var(--font);overflow-x:hidden}
.bgl{position:fixed;inset:0;z-index:-2;background-size:cover;background-position:center}
.bgl video{width:100%;height:100%;object-fit:cover;display:block}
.dim{position:fixed;inset:0;z-index:-1;background:rgba(0,0,0,var(--dim))}
#fx{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
#card{position:relative;z-index:1;width:100%;max-width:440px;margin:24px;padding:34px 24px 26px;text-align:center;border-radius:24px;transition:transform .15s ease-out}
.card-glass #card{background:rgba(255,255,255,.07);-webkit-backdrop-filter:blur(var(--blur));backdrop-filter:blur(var(--blur));border:1px solid rgba(255,255,255,.16);box-shadow:0 20px 60px -20px rgba(0,0,0,.6)}
.card-solid #card{background:color-mix(in srgb,var(--text) 7%,transparent);border:1px solid color-mix(in srgb,var(--text) 16%,transparent)}
.card-none #card{background:none;border:0}
.avatar{width:112px;height:112px;border-radius:50%;object-fit:cover;border:3px solid var(--accent);box-shadow:0 0 28px color-mix(in srgb,var(--accent) 45%,transparent)}
h1{margin:16px 0 6px;font-size:1.65rem}
.bio{margin:0 0 24px;opacity:.85;min-height:1.2em;white-space:pre-wrap;overflow-wrap:anywhere}
.bio.caret::after{content:"|";margin-left:2px;animation:bl 1s steps(1) infinite}
@keyframes bl{50%{opacity:0}}
a.link{display:block;margin:10px 0;padding:14px 18px;border-radius:14px;text-decoration:none;color:var(--text);font-weight:500;overflow-wrap:anywhere;
border:1px solid color-mix(in srgb,var(--accent) 70%,transparent);background:color-mix(in srgb,var(--accent) 10%,transparent);transition:transform .15s,background .15s,box-shadow .15s}
a.link:hover{transform:translateY(-2px);background:color-mix(in srgb,var(--accent) 26%,transparent);box-shadow:0 8px 24px -10px var(--accent)}
.views{margin-top:26px;font-size:.78rem;opacity:.5}
#enter{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--bg) 88%,transparent);
-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);cursor:pointer;font-size:1.2rem;letter-spacing:.2em;transition:opacity .5s;padding:24px;text-align:center}
#enter span{animation:pulse 2s ease-in-out infinite}
#enter.out{opacity:0;pointer-events:none}
@keyframes pulse{50%{opacity:.4}}
#mute{position:fixed;right:16px;bottom:16px;z-index:40;width:44px;height:44px;border-radius:50%;cursor:pointer;font-size:1.1rem;color:var(--text);
border:1px solid color-mix(in srgb,var(--text) 25%,transparent);background:color-mix(in srgb,var(--bg) 70%,transparent);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
#mute.off{opacity:.55}
#mute.off::after{content:"";position:absolute;left:11px;right:11px;top:50%;border-top:2px solid var(--text);transform:rotate(-35deg)}
.nocur,.nocur *{cursor:none!important}
#cur{position:fixed;left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:var(--accent);pointer-events:none;z-index:99}
#cur2{position:fixed;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;pointer-events:none;z-index:98;background:radial-gradient(circle,color-mix(in srgb,var(--accent) 50%,transparent),transparent 70%)}
.al-left #card{text-align:left}
.sh-rounded .avatar{border-radius:28px}.sh-square .avatar{border-radius:6px}
.glow h1{text-shadow:0 0 20px var(--accent)}
.sub{margin:-2px 0 12px;font-size:.84rem;opacity:.6}
.badges{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 14px}.al-left .badges,.al-left .socials{justify-content:flex-start}
.tag{font-size:.7rem;padding:3px 9px;border-radius:99px;border:1px solid color-mix(in srgb,var(--text) 22%,transparent);opacity:.85}
.socials{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:0 0 20px}
a.chip{padding:6px 13px;border-radius:99px;font-size:.82rem;text-decoration:none;color:var(--text);border:1px solid color-mix(in srgb,var(--accent) 60%,transparent);transition:background .15s}
a.chip:hover{background:color-mix(in srgb,var(--accent) 24%,transparent)}
.ls-outline a.link{background:none}
.ls-solid a.link{background:var(--accent);color:var(--bg);border-color:transparent}
.ls-solid a.link:hover{background:var(--accent);filter:brightness(1.12)}
.ls-minimal a.link{background:none;border:0;border-bottom:1px solid color-mix(in srgb,var(--text) 25%,transparent);border-radius:0;padding-left:2px;padding-right:2px}
.ls-minimal a.link:hover{background:none;box-shadow:none;border-bottom-color:var(--accent)}
.foot{margin-top:22px;font-size:.72rem;opacity:.45}.foot a{color:inherit}
#mt{position:fixed;right:68px;bottom:27px;z-index:40;font-size:.78rem;opacity:.7;max-width:50vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;

const JS = `(()=>{
const b=document.body,d=b.dataset,$=s=>document.querySelector(s);
const rm=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(pointer:fine)').matches;
const au=$('#bgm'),en=$('#enter'),mu=$('#mute'),bio=$('#bio');
function typeBio(){
 if(d.typing!=='1'||!bio||rm)return;
 const t=bio.dataset.text||'';bio.textContent='';bio.classList.add('caret');let i=0;
 (function s(){bio.textContent=t.slice(0,++i);if(i<t.length)setTimeout(s,35);else bio.classList.remove('caret');})();
}
function play(){
 if(!au)return;au.volume=(+d.volume||0)/100;
 const p=au.play();if(p&&p.then)p.then(()=>mu&&mu.classList.remove('off')).catch(()=>{});
}
let started=false;
function start(){
 if(started)return;started=true;
 if(en){en.classList.add('out');setTimeout(()=>en.remove(),600);}
 play();typeBio();
}
if(en){
 en.addEventListener('click',start);
 en.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();start();}});
 en.focus();
}else{
 typeBio();
 if(au){
  const evs=['click','keydown','touchstart'];
  const once=()=>{play();evs.forEach(t=>removeEventListener(t,once));};
  evs.forEach(t=>addEventListener(t,once,{passive:true}));
  play();
 }
}
if(mu&&au)mu.addEventListener('click',e=>{e.stopPropagation();if(au.paused)play();else{au.pause();mu.classList.add('off');}});

const cv=$('#fx');
if(cv&&!rm){
 const ctx=cv.getContext('2d'),kind=d.particles,col=d.accent;let W=0,H=0,P=[];
 function size(){const r=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*r;cv.height=H*r;ctx.setTransform(r,0,0,r,0,0);}
 function mk(init){
  const p={x:Math.random()*W,y:init?Math.random()*H:0,r:0,vx:0,vy:0,a:1,ph:Math.random()*6.28};
  if(kind==='snow'){p.r=1+Math.random()*2.2;p.vy=.4+Math.random()*1.1;p.vx=(Math.random()-.5)*.4;p.y=init?p.y:-8;}
  else if(kind==='stars'){p.r=.4+Math.random()*1.3;p.vy=.03+Math.random()*.08;p.vx=0;p.y=init?p.y:-4;}
  else{p.r=1+Math.random()*1.8;p.vy=-(.5+Math.random()*1.4);p.vx=(Math.random()-.5)*.5;p.y=init?p.y:H+8;p.a=init?Math.random():1;}
  return p;
 }
 function fill(){P=[];const n=Math.min(140,Math.floor(W*H/13000));for(let i=0;i<n;i++)P.push(mk(true));}
 size();fill();addEventListener('resize',()=>{size();fill();});
 let t=0;
 (function f(){
  t+=.02;ctx.clearRect(0,0,W,H);
  for(let i=0;i<P.length;i++){
   const p=P[i];p.y+=p.vy;
   if(kind==='snow'){p.x+=p.vx+Math.sin(t+p.ph)*.35;ctx.globalAlpha=.8;ctx.fillStyle='#fff';}
   else if(kind==='stars'){ctx.globalAlpha=.2+.8*Math.abs(Math.sin(t*(.5+p.ph/6)+p.ph));ctx.fillStyle='#fff';}
   else{p.x+=p.vx;p.a-=.006;ctx.globalAlpha=Math.max(p.a,0);ctx.fillStyle=col;}
   ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fill();
   if(p.y>H+10||p.y<-12||p.x<-10||p.x>W+10||(kind==='sparks'&&p.a<=0))P[i]=mk(false);
  }
  requestAnimationFrame(f);
 })();
}

if((d.cursor==='dot'||d.cursor==='glow')&&fine){
 document.documentElement.classList.add('nocur');
 const a=document.createElement('div');a.id='cur';b.appendChild(a);
 let g=null;if(d.cursor==='glow'){g=document.createElement('div');g.id='cur2';b.appendChild(g);}
 let x=-60,y=-60,gx=-60,gy=-60;
 addEventListener('mousemove',e=>{x=e.clientX;y=e.clientY;a.style.transform='translate('+x+'px,'+y+'px)';},{passive:true});
 if(g)(function f(){gx+=(x-gx)*.15;gy+=(y-gy)*.15;g.style.transform='translate('+gx+'px,'+gy+'px)';requestAnimationFrame(f);})();
}

if(d.tilt==='1'&&fine&&!rm){
 const c=$('#card');
 addEventListener('mousemove',e=>{c.style.transform='perspective(900px) rotateX('+((e.clientY/innerHeight-.5)*-10)+'deg) rotateY('+((e.clientX/innerWidth-.5)*10)+'deg)';},{passive:true});
 document.addEventListener('mouseleave',()=>{c.style.transform='';});
}
})();`;

export function renderProfile(p, links, theme, { nonce, preview = false, badges = [] } = {}) {
  const bgUrl = mediaUrl(p.background_url);
  const isVideo = !!bgUrl && VIDEO_RE.test(bgUrl);
  const avatar = mediaUrl(p.avatar_url);
  const musicRaw = mediaUrl(p.music_url);
  const music = !preview && musicRaw && AUDIO_RE.test(musicRaw) ? musicRaw : "";
  const name = p.display_name || p.username;
  const bio = p.bio || "";
  const views = Number(p.views);

  const bgHtml = bgUrl
    ? isVideo
      ? `<div class="bgl"><video src="${esc(bgUrl)}" autoplay muted loop playsinline preload="auto"></video></div>`
      : `<div class="bgl" style="background-image:url('${cssUrl(bgUrl)}')"></div>`
    : "";

  // saved links are tracked through /out/<id>; unsaved (preview) links point straight at the target
  const hrefOf = (l) => (l.id ? `/out/${Number(l.id)}` : safeUrl(l.url));
  const valid = links.filter((l) => safeUrl(l.url));
  const anchor = (l, cls) => `<a class="${cls}" href="${esc(hrefOf(l))}" target="_blank" rel="noopener noreferrer nofollow ugc">${esc(l.label || l.url)}</a>`;
  const socialHtml = valid.filter((l) => l.type && l.type !== "custom").map((l) => anchor(l, "chip")).join("");
  const linkHtml = valid.filter((l) => !l.type || l.type === "custom").map((l) => anchor(l, "link")).join("");

  const bgfill = theme.grad ? `linear-gradient(135deg,${theme.bg},${theme.bg2})` : theme.bg;
  const enter = theme.enter && !preview;
  const showBadges = theme.showBadges && badges.length;
  const cls = [`card-${theme.card}`, `ls-${theme.linkStyle}`, `sh-${theme.avatarShape}`, theme.align === "left" ? "al-left" : "", theme.glow ? "glow" : ""].join(" ");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)} | m16.wtf</title>
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(bio.slice(0, 120))}">
${preview || theme.noindex ? '<meta name="robots" content="noindex">' : ""}
<link rel="icon" href="/logo.png" type="image/png">
<style>
:root{--bg:${theme.bg};--bgfill:${bgfill};--text:${theme.text};--accent:${theme.accent};--font:${FONTS[theme.font]};--dim:${theme.dim / 100};--blur:${theme.blur}px}
${CSS}</style>
</head>
<body class="${cls}" data-particles="${theme.particles}" data-cursor="${theme.cursor}" data-typing="${preview ? 0 : theme.typing}" data-tilt="${theme.tilt}" data-volume="${theme.volume}" data-accent="${theme.accent}">
${bgHtml}<div class="dim"></div>
${theme.particles !== "none" ? '<canvas id="fx"></canvas>' : ""}
${enter ? `<div id="enter" role="button" tabindex="0"><span>${esc(theme.enterText)}</span></div>` : ""}
<main id="card">
${avatar ? `<img class="avatar" src="${esc(avatar)}" alt="">` : ""}
<h1>${esc(name)}</h1>
${p.location ? `<div class="sub">${esc(p.location)}</div>` : ""}
${showBadges ? `<div class="badges">${badges.map((b) => `<span class="tag" title="${esc(b.desc)}">${esc(b.label)}</span>`).join("")}</div>` : ""}
${bio ? `<p class="bio" id="bio" data-text="${esc(bio)}">${esc(bio)}</p>` : ""}
${socialHtml ? `<div class="socials">${socialHtml}</div>` : ""}
${linkHtml}
${theme.showViews ? `<div class="views">${views} ${views === 1 ? "view" : "views"}</div>` : ""}
<div class="foot"><a href="/">m16.wtf</a></div>
</main>
${music ? `<audio id="bgm" src="${esc(music)}" loop preload="none"></audio>${theme.musicTitle ? `<span id="mt">${esc(theme.musicTitle)}</span>` : ""}<button id="mute" class="off" aria-label="Toggle music">&#9835;</button>` : ""}
<script nonce="${nonce}">${JS}</script>
</body>
</html>`;
}
