import { esc, mediaUrl } from "./util.js";
import { PRESETS } from "./themes.js";
import { PLATFORMS, handleOf } from "./socials.js";
import { chartSvg, countryName } from "./stats.js";

export const MAX_LINKS = 10;

const MESSAGES = {
  saved: ["ok", "Changes saved."],
  claimed: ["ok", "Username claimed. Welcome!"],
  uploaded: ["ok", "File uploaded."],
  removed: ["ok", "File removed."],
  renamed: ["ok", "Username changed."],
  e_username: ["err", "Usernames are 3 to 20 characters: lowercase letters, numbers or underscore."],
  e_taken: ["err", "That username is not available."],
  e_cooldown: ["err", "You can only change your username once every 7 days."],
  e_confirm: ["err", "The confirmation didn't match. Nothing was deleted."],
  e_type: ["err", "Unsupported file. Images: PNG, JPEG, GIF, WebP. Video: MP4, WebM. Audio: MP3, OGG, M4A."],
  e_size: ["err", "That file is too large (avatar 2 MB, background 15 MB, music 10 MB)."],
  e_file: ["err", "Please choose a file."]
};

// small hand-drawn line icons, 24x24 grid
const ICONS = {
  overview: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  socials: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
  links: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  appearance: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-1-.8-1.5-.8-2.4 0-.9.7-1.6 1.7-1.6H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>',
  effects: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"/>',
  media: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/>',
  analytics: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  privacy: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  account: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'
};
const ico = (k) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;

const NAV = [
  ["Page", [["overview", "Overview"], ["profile", "Profile"], ["socials", "Socials"], ["links", "Links"]]],
  ["Design", [["appearance", "Appearance"], ["effects", "Effects"], ["media", "Media"]]],
  ["Insights", [["analytics", "Analytics"]]],
  ["Settings", [["privacy", "Privacy"], ["account", "Account"]]]
];
export const TABS = NAV.flatMap(([, items]) => items.map((i) => i[0]));
const PREVIEW_TABS = new Set(["profile", "socials", "links", "appearance", "effects", "media"]);

const row = (title, hint, ctl, cls = "") => `<div class="row"><div class="lbl"><b>${title}</b>${hint ? `<span>${hint}</span>` : ""}</div><div class="ctl ${cls}">${ctl}</div></div>`;
const sw = (name, on) => `<label class="sw"><input type="checkbox" name="${name}"${on ? " checked" : ""}><i></i></label>`;
const seg = (name, opts, cur) => `<div class="seg">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"${v === cur ? " checked" : ""}><span>${l}</span></label>`).join("")}</div>`;
const rng = (name, min, max, val, unit = "") => `<div class="rng"><input type="range" name="${name}" min="${min}" max="${max}" value="${val}" data-u="${unit}"><output>${val}${unit}</output></div>`;
const panel = (id, title, sub, inner) => `<section class="panel" id="p-${id}" data-prev="${PREVIEW_TABS.has(id) ? 1 : 0}"><h1>${title}</h1><p class="sub">${sub}</p>${inner}</section>`;
const box = (title, inner) => `<div class="box">${title ? `<h2>${title}</h2>` : ""}${inner}</div>`;
const n = (v) => Number(v).toLocaleString("en-US");

const CSS = `
:root{--bg:#0c0c0e;--side:#09090b;--pan:#111114;--l1:#1c1c21;--l2:#2a2a31;--tx:#e9e9ee;--mu:#85858f;--ac:#a97bd8;--acd:#241a33}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--tx);font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.app{display:grid;grid-template-columns:216px minmax(0,1fr);min-height:100vh}
.side{background:var(--side);border-right:1px solid var(--l1);padding:16px 10px;display:flex;flex-direction:column;position:sticky;top:0;height:100vh;overflow-y:auto}
.logo{display:flex;align-items:center;gap:9px;padding:2px 8px 14px;font-weight:700;letter-spacing:-.01em}
.logo img{height:26px;width:auto}
.grp{font-size:11px;text-transform:uppercase;letter-spacing:.09em;color:var(--mu);padding:16px 10px 6px}
.nav{display:flex;align-items:center;gap:10px;width:100%;margin:1px 0;padding:7px 10px;border:0;border-radius:6px;background:none;color:#b4b4be;font:inherit;text-align:left;cursor:pointer}
.nav:hover{background:#15151a;color:var(--tx)}
.nav.on{background:var(--acd);color:#e9dcf8}
.who{margin-top:auto;padding:12px 10px 2px;border-top:1px solid var(--l1);font-size:12px;color:var(--mu)}
.who b{display:block;color:var(--tx);font-weight:600;font-size:13px}
.main{min-width:0}
.top{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 24px;background:rgba(12,12,14,.94);border-bottom:1px solid var(--l1)}
.url{display:flex;align-items:center;gap:8px;font-size:13px;min-width:0}
.pill{padding:5px 10px;border:1px solid var(--l2);border-radius:6px;background:var(--pan);white-space:nowrap}
.pill b{font-weight:600}
.act{display:flex;align-items:center;gap:8px}
.btn{padding:6px 12px;border:1px solid var(--l2);border-radius:6px;background:var(--pan);color:var(--tx);font:inherit;font-size:13px;cursor:pointer;text-decoration:none;display:inline-block}
.btn:hover{border-color:#3d3d48}
.btn.pri{background:var(--ac);border-color:var(--ac);color:#140c1d;font-weight:600}
.btn.danger{border-color:#5a2a25;color:#f08a7c}
.btn.danger:hover{background:#2a1512}
.lnk{background:none;border:0;color:var(--ac);font:inherit;cursor:pointer;padding:0}
#dirty{font-size:12px;color:#d9b25c}
#prevbtn{display:none}
.body{display:grid;grid-template-columns:minmax(0,1fr) 360px}
.noprev .body{grid-template-columns:minmax(0,1fr)}
.noprev .prev{display:none}
.content{padding:26px 28px 90px;max-width:900px;width:100%}
.noprev .content{margin:0 auto}
.panel{display:none}.panel.on{display:block}
h1{margin:0 0 4px;font-size:21px;letter-spacing:-.015em;font-weight:650}
.sub{margin:0 0 22px;color:var(--mu)}
.box{border:1px solid var(--l1);border-radius:8px;background:var(--pan);margin-bottom:16px;overflow:hidden}
.box>h2{margin:0;padding:11px 16px;font-size:11.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--mu);font-weight:600;border-bottom:1px solid var(--l1)}
.row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:18px;align-items:center;padding:13px 16px;border-bottom:1px solid var(--l1)}
.row:last-child{border-bottom:0}
.lbl b{display:block;font-weight:550}
.lbl span{display:block;color:var(--mu);font-size:12.5px;margin-top:1px}
.ctl{display:flex;justify-content:flex-end;align-items:center;gap:8px;min-width:0}
.ctl.col{flex-direction:column;align-items:stretch}
input[type=text],input[type=url],input:not([type]),textarea,select{width:100%;padding:7px 10px;border:1px solid var(--l2);border-radius:6px;background:var(--bg);color:var(--tx);font:inherit}
textarea{resize:vertical;min-height:70px}
input:focus,textarea:focus,select:focus{outline:2px solid var(--ac);outline-offset:-1px;border-color:transparent}
input[type=file]{width:100%;padding:6px;border:1px dashed var(--l2);border-radius:6px;background:var(--bg);color:var(--mu);font:inherit;font-size:12.5px}
input[type=color]{width:44px;height:30px;padding:2px;border:1px solid var(--l2);border-radius:6px;background:var(--bg);cursor:pointer}
.sw{position:relative;display:inline-block;width:36px;height:20px;flex:none}
.sw input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer;z-index:1}
.sw i{position:absolute;inset:0;border-radius:20px;background:#2a2a31;transition:.15s}
.sw i::after{content:"";position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#cfcfd8;transition:.15s}
.sw input:checked+i{background:var(--ac)}
.sw input:checked+i::after{transform:translateX(16px);background:#140c1d}
.sw input:focus-visible+i{outline:2px solid var(--ac);outline-offset:2px}
.seg{display:inline-flex;flex-wrap:wrap;border:1px solid var(--l2);border-radius:6px;overflow:hidden}
.seg label{position:relative}
.seg input{position:absolute;opacity:0;inset:0;margin:0}
.seg span{display:block;padding:5px 11px;font-size:12.5px;color:#b4b4be;cursor:pointer;border-left:1px solid var(--l2)}
.seg label:first-child span{border-left:0}
.seg input:checked+span{background:var(--acd);color:#e9dcf8}
.seg input:focus-visible+span{outline:2px solid var(--ac);outline-offset:-2px}
.rng{display:flex;align-items:center;gap:10px;width:100%}
.rng input{flex:1;accent-color:var(--ac)}
.rng output{width:44px;text-align:right;color:var(--mu);font-variant-numeric:tabular-nums}
.pfx{display:flex;align-items:center;width:100%;border:1px solid var(--l2);border-radius:6px;background:var(--bg)}
.pfx span{padding-left:10px;color:var(--mu);font-size:12px;white-space:nowrap}
.pfx input{border:0;background:none;padding-left:2px}
.pres{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px;padding:14px 16px}
.pre{margin:0;padding:0;border:1px solid var(--l2);border-radius:7px;background:var(--bg);color:var(--tx);font:inherit;font-size:12.5px;cursor:pointer;overflow:hidden;text-align:left}
.pre i{display:block;height:42px;border-bottom:1px solid var(--l2)}
.pre span{display:block;padding:6px 9px}
.pre.on{border-color:var(--ac);box-shadow:0 0 0 1px var(--ac)}
.tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:16px}
.tile{border:1px solid var(--l1);border-radius:8px;background:var(--pan);padding:12px 14px}
.tile small{display:block;color:var(--mu);font-size:12px}
.tile b{display:block;font-size:24px;font-weight:650;letter-spacing:-.02em;font-variant-numeric:tabular-nums;margin-top:2px}
.ck{list-style:none;margin:0;padding:6px 16px}
.ck li{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--l1)}
.ck li:last-child{border-bottom:0}
.mk{width:15px;height:15px;border:1px solid var(--l2);border-radius:4px;flex:none}
.ck .done .mk{background:var(--ac);border-color:var(--ac)}
.ck .done span:nth-child(2){color:var(--mu);text-decoration:line-through}
.ck li .lnk{margin-left:auto}
.prog{height:4px;background:var(--l1);border-radius:3px;overflow:hidden;margin:0 16px 12px}
.prog i{display:block;height:100%;background:var(--ac)}
.tags{display:flex;flex-wrap:wrap;gap:8px;padding:14px 16px}
.tag{border:1px solid var(--l2);border-radius:6px;padding:6px 10px;font-size:12.5px}
.tag small{display:block;color:var(--mu);font-size:11.5px}
.chart{width:100%;height:auto;display:block;padding:14px 16px}
.bar{fill:var(--ac)}.bar0{fill:#1d1d23}.axis{stroke:var(--l2)}.tick{fill:var(--mu);font-size:9px}
table{width:100%;border-collapse:collapse}
td,th{padding:9px 16px;border-bottom:1px solid var(--l1);text-align:left;font-weight:400}
th{color:var(--mu);font-size:12px}
tr:last-child td{border-bottom:0}
td:last-child,th:last-child{text-align:right;font-variant-numeric:tabular-nums}
td.u{max-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.empty{padding:16px;color:var(--mu)}
.lrow{display:grid;grid-template-columns:20px minmax(0,1fr) minmax(0,2fr) auto;gap:8px;align-items:center;padding:6px 16px}
.lrow.drag{opacity:.4}
.grip{cursor:grab;color:var(--mu);text-align:center;user-select:none;letter-spacing:-2px}
.mvs{display:flex;gap:3px}
.mv{padding:4px 7px;font-size:10px;border:1px solid var(--l2);border-radius:5px;background:var(--bg);color:var(--mu);cursor:pointer}
.thumb{display:block;max-width:100%;max-height:90px;border-radius:6px;border:1px solid var(--l2)}
.thumb.round{width:64px;height:64px;border-radius:50%;object-fit:cover}
.up{display:flex;flex-direction:column;gap:8px}
.flash{padding:10px 14px;border-radius:6px;margin-bottom:16px;border:1px solid}
.flash.ok{background:#10261c;border-color:#1e5a3c}
.flash.err{background:#2a1512;border-color:#6a2c25}
.note{color:var(--mu);font-size:12.5px;padding:12px 16px}
.prev{position:sticky;top:53px;height:calc(100vh - 53px);padding:18px 20px;border-left:1px solid var(--l1)}
.prev .cap{display:flex;justify-content:space-between;font-size:12px;color:var(--mu);margin-bottom:8px}
#preview{width:100%;height:calc(100% - 26px);border:1px solid var(--l2);border-radius:10px;background:#000}
.claim{max-width:420px;margin:12vh auto;padding:0 20px}
@media(max-width:1100px){
 .body{grid-template-columns:minmax(0,1fr)}
 .prev{display:none;position:fixed;inset:0;z-index:50;height:auto;background:var(--bg);border:0;padding:14px}
 .showprev .prev{display:block}
 .noprev .prev{display:none}
 #prevbtn{display:inline-block}
 .content{margin:0 auto}
}
@media(max-width:820px){
 .app{grid-template-columns:minmax(0,1fr)}
 .side{position:static;height:auto;flex-direction:row;align-items:center;overflow-x:auto;padding:8px;border-right:0;border-bottom:1px solid var(--l1)}
 .grp,.who{display:none}.logo{padding:0 10px 0 4px}
 .nav{width:auto;white-space:nowrap;margin:0}
 .top{position:static;padding:10px 14px;flex-wrap:wrap}
 .content{padding:18px 14px 90px}
 .row{grid-template-columns:minmax(0,1fr)}.ctl{justify-content:flex-start}
 .tiles{grid-template-columns:1fr 1fr}
 .lrow{grid-template-columns:20px minmax(0,1fr) auto}.lrow .url{grid-column:2/3;grid-row:2}.lrow .mvs{grid-row:1/3;grid-column:3}
}
`;

const JS = `(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const form=$('#editor');if(!form)return;
const presets=JSON.parse($('#presets').textContent);
let t,isDirty=false;
function refresh(){clearTimeout(t);t=setTimeout(()=>{const a=form.action,g=form.target;form.action='/dashboard/preview';form.target='preview';form.submit();form.action=a;form.target=g;},350);}
function dirty(){isDirty=true;$('#dirty').hidden=false;}

function go(id){
 const el=document.getElementById('p-'+id);if(!el){id='overview';}
 const cur=document.getElementById('p-'+id);
 $$('.panel').forEach(p=>p.classList.toggle('on',p===cur));
 $$('.nav').forEach(n=>n.classList.toggle('on',n.dataset.go===id));
 form.elements.tab.value=id;
 document.body.classList.toggle('noprev',cur.dataset.prev!=='1');
 document.body.classList.remove('showprev');
 history.replaceState(null,'','#'+id);scrollTo(0,0);
}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();go(g.dataset.go);}});
go(location.hash.slice(1)||'overview');

const STYLE=new Set(['bg','bg2','text','accent','grad','font','card','particles','cursor']);
form.addEventListener('input',e=>{
 const el=e.target;
 if(STYLE.has(el.name)){form.elements.preset.value='custom';$$('.pre').forEach(x=>x.classList.remove('on'));}
 if(el.type==='range'&&el.nextElementSibling)el.nextElementSibling.textContent=el.value+(el.dataset.u||'');
 dirty();refresh();
});
form.addEventListener('submit',()=>{isDirty=false;});
addEventListener('beforeunload',e=>{if(isDirty){e.preventDefault();e.returnValue='';}});

$$('.pre').forEach(b=>b.addEventListener('click',()=>{
 const p=presets[b.dataset.preset];if(!p)return;
 for(const k in p){if(k==='label')continue;const el=form.elements[k];if(!el)continue;if(el.type==='checkbox')el.checked=!!p[k];else el.value=p[k];}
 form.elements.preset.value=b.dataset.preset;
 $$('.pre').forEach(x=>x.classList.toggle('on',x===b));
 dirty();refresh();
}));

const list=$('#links');let drag=null;
function reindex(){$$('#links .lrow').forEach((r,i)=>{r.querySelector('.lab').name='label_'+i;r.querySelector('.url').name='url_'+i;});}
list.addEventListener('mousedown',e=>{const r=e.target.closest('.lrow');if(r)r.draggable=!!e.target.closest('.grip');});
list.addEventListener('dragstart',e=>{drag=e.target.closest('.lrow');if(!drag)return;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','');drag.classList.add('drag');});
list.addEventListener('dragover',e=>{
 if(!drag)return;e.preventDefault();
 const after=[...list.querySelectorAll('.lrow:not(.drag)')].find(r=>e.clientY<r.getBoundingClientRect().top+r.offsetHeight/2);
 list.insertBefore(drag,after||null);
});
list.addEventListener('dragend',()=>{if(drag){drag.classList.remove('drag');drag.draggable=false;drag=null;reindex();dirty();refresh();}});
list.addEventListener('click',e=>{
 const m=e.target.closest('.mv');if(!m)return;
 const r=m.closest('.lrow'),d=+m.dataset.d;
 if(d<0&&r.previousElementSibling)list.insertBefore(r,r.previousElementSibling);
 else if(d>0&&r.nextElementSibling)list.insertBefore(r.nextElementSibling,r);
 reindex();dirty();refresh();
});

const cp=$('#copy');
if(cp)cp.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.origin+'/'+cp.dataset.u);cp.textContent='Copied';setTimeout(()=>{cp.textContent='Copy link';},1500);}catch(e){}});
const pb=$('#prevbtn');
if(pb)pb.addEventListener('click',()=>document.body.classList.toggle('showprev'));
const pc=$('#prevclose');
if(pc)pc.addEventListener('click',()=>document.body.classList.remove('showprev'));
refresh();
})();`;

function shell(title, nonce, bodyHtml, bodyClass = "") {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | m16.wtf</title><link rel="icon" href="/logo.png" type="image/png">
<style>${CSS}</style></head>
<body class="${bodyClass}">${bodyHtml}</body></html>`;
}

const flashHtml = (code) => (code && Object.hasOwn(MESSAGES, code) ? `<div class="flash ${MESSAGES[code][0]}" role="status">${esc(MESSAGES[code][1])}</div>` : "");

export function renderClaim({ m, nonce }) {
  return shell("Claim your username", nonce, `<div class="claim">
<div class="logo"><img src="/logo.png" alt=""><span>m16.wtf</span></div>
${flashHtml(m)}
<h1>Pick your username</h1>
<p class="sub">Your page will live at <span class="mono">m16.wtf/username</span>.</p>
<form method="post" action="/dashboard/claim">
<input name="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" placeholder="yourname" autocomplete="off" autofocus>
<p><button class="btn pri">Claim username</button></p>
</form>
<form method="post" action="/logout"><button class="lnk">Log out</button></form>
</div>`);
}

export function renderDashboard({ profile, theme, links, socials, analytics: a, badges, plan, flashCode, nonce }) {
  const u = esc(profile.username);
  const handles = Object.fromEntries(socials.map((s) => [s.type, handleOf(s.type, s.url)]));
  const opt = (name, list, cur) => seg(name, list, cur);

  const checks = [
    ["Add an avatar", !!profile.avatar_url, "media"],
    ["Write a short bio", !!profile.bio, "profile"],
    ["Add at least 3 links or socials", links.length + socials.length >= 3, "links"],
    ["Choose a theme", !!profile.theme && profile.theme !== "{}", "appearance"],
    ["Add music", !!profile.music_url, "media"]
  ];
  const doneN = checks.filter((c) => c[1]).length;

  const overview = panel("overview", "Overview", "How your page is doing.", `
<div class="tiles">
<div class="tile"><small>Views, all time</small><b>${n(a.total)}</b></div>
<div class="tile"><small>Views, 7 days</small><b>${n(a.v7)}</b></div>
<div class="tile"><small>Link clicks, 7 days</small><b>${n(a.c7)}</b></div>
<div class="tile"><small>Links and socials</small><b>${links.length + socials.length}</b></div>
</div>
${box("Set up your page", `<ul class="ck">${checks.map(([l, d, t]) => `<li class="${d ? "done" : ""}"><i class="mk"></i><span>${l}</span>${d ? "" : `<button type="button" class="lnk" data-go="${t}">Open</button>`}</li>`).join("")}</ul><div class="prog"><i style="width:${(doneN / checks.length) * 100}%"></i></div>`)}
${box("Badges", badges.length ? `<div class="tags">${badges.map((b) => `<div class="tag">${esc(b.label)}<small>${esc(b.desc)}</small></div>`).join("")}</div>` : `<div class="empty">No badges yet. Complete your page to earn some.</div>`)}`);

  const profileP = panel("profile", "Profile", "What visitors see at the top of your page.", box("", [
    row("Display name", "Up to 32 characters.", `<input name="display_name" maxlength="32" value="${esc(profile.display_name)}">`),
    row("Bio", "Up to 160 characters.", `<textarea name="bio" maxlength="160" rows="3">${esc(profile.bio)}</textarea>`),
    row("Location", "Optional, shown under your name.", `<input name="location" maxlength="40" value="${esc(profile.location)}" placeholder="Paris, FR">`),
    row("Show badges", "Display your earned badges.", sw("showBadges", theme.showBadges)),
    row("Show view counter", "Display the number of views.", sw("showViews", theme.showViews))
  ].join("")));

  const socialsP = panel("socials", "Socials", "Type only your handle. The link is built for you and always points to the right site.", box("", PLATFORMS.map(([id, label, pre]) =>
    row(label, "", `<div class="pfx"><span class="mono">${esc(pre)}</span><input name="s_${id}" maxlength="40" value="${esc(handles[id] || "")}" autocomplete="off"></div>`)).join("")));

  const rows = Array.from({ length: MAX_LINKS }, (_, i) => {
    const l = links[i] || {};
    return `<div class="lrow"><span class="grip" title="Drag to reorder">&#8942;&#8942;</span><input class="lab" name="label_${i}" maxlength="40" placeholder="Label" value="${esc(l.label)}"><input class="url" name="url_${i}" maxlength="300" placeholder="https://..." value="${esc(l.url)}"><span class="mvs"><button type="button" class="mv" data-d="-1" aria-label="Move up">&#9650;</button><button type="button" class="mv" data-d="1" aria-label="Move down">&#9660;</button></span></div>`;
  }).join("");
  const linksP = panel("links", "Links", "Up to 10 links, in the order you want. Drag the handle, or use the arrows on a phone.", box("", `<div id="links" style="padding:8px 0">${rows}</div>`));

  const presetBtns = Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="pre${theme.preset === k ? " on" : ""}" data-preset="${k}"><i style="background:linear-gradient(135deg,${p.bg},${p.grad ? p.bg2 : p.bg});box-shadow:inset 0 -4px 0 ${p.accent}"></i><span>${esc(p.label)}</span></button>`).join("");
  const appearance = panel("appearance", "Appearance", "Pick a starting point, then change anything.", `
${box("Themes", `<div class="pres">${presetBtns}</div>`)}
${box("Colors", [
    row("Background", "", `<input type="color" name="bg" value="${theme.bg}">`),
    row("Gradient", "Blend into a second color.", `${sw("grad", theme.grad)}<input type="color" name="bg2" value="${theme.bg2}">`),
    row("Text", "", `<input type="color" name="text" value="${theme.text}">`),
    row("Accent", "Borders, buttons and glow.", `<input type="color" name="accent" value="${theme.accent}">`)
  ].join(""))}
${box("Layout", [
    row("Font", "", opt("font", [["sans", "Sans"], ["rounded", "Rounded"], ["serif", "Serif"], ["mono", "Mono"]], theme.font)),
    row("Card", "", opt("card", [["glass", "Glass"], ["solid", "Solid"], ["none", "None"]], theme.card)),
    row("Card blur", "Only for the glass card.", rng("blur", 0, 40, theme.blur, "px")),
    row("Link style", "", opt("linkStyle", [["soft", "Soft"], ["outline", "Outline"], ["solid", "Solid"], ["minimal", "Minimal"]], theme.linkStyle)),
    row("Avatar shape", "", opt("avatarShape", [["circle", "Circle"], ["rounded", "Rounded"], ["square", "Square"]], theme.avatarShape)),
    row("Alignment", "", opt("align", [["center", "Center"], ["left", "Left"]], theme.align)),
    row("Background darkness", "Helps text stand out on busy images.", rng("dim", 0, 80, theme.dim, "%"))
  ].join(""))}`);

  const effects = panel("effects", "Effects", "Animation and sound. Everything respects reduced-motion settings.", `
${box("Entrance", [
    row("Click to enter screen", "Also starts your music.", sw("enter", theme.enter)),
    row("Enter screen text", "", `<input name="enterText" maxlength="40" value="${esc(theme.enterText)}">`)
  ].join(""))}
${box("Motion", [
    row("Particles", "", opt("particles", [["none", "None"], ["stars", "Stars"], ["snow", "Snow"], ["sparks", "Sparks"]], theme.particles)),
    row("Cursor", "Desktop only.", opt("cursor", [["default", "Default"], ["dot", "Dot"], ["glow", "Glow"]], theme.cursor)),
    row("Typing effect", "Types out your bio.", sw("typing", theme.typing)),
    row("3D tilt", "The card follows your mouse.", sw("tilt", theme.tilt)),
    row("Name glow", "", sw("glow", theme.glow))
  ].join(""))}
${box("Music", [
    row("Volume", "", rng("volume", 0, 100, theme.volume, "%")),
    row("Track title", "Shown next to the music button.", `<input name="musicTitle" maxlength="40" value="${esc(theme.musicTitle)}" placeholder="Artist - Title">`)
  ].join(""))}`);

  const privacy = panel("privacy", "Privacy", "Control who can find your page.", `
${box("", [
    row("Hide my page", "Visitors will see a 404 until you turn this off.", sw("hide_page", profile.hidden)),
    row("Ask search engines not to index", "Your page stays reachable by link.", sw("noindex", theme.noindex))
  ].join(""))}
${box("What we collect about your visitors", `<div class="note">We count page views, link clicks and the visitor's country. We don't store IP addresses and we don't set cookies for visitors. Known bots are not counted.</div>`)}`);

  const avatar = mediaUrl(profile.avatar_url), bg = mediaUrl(profile.background_url), music = mediaUrl(profile.music_url);
  const bgVideo = bg && /\.(mp4|webm)$/.test(bg);
  const upForm = (kind, accept, current) => `<form class="up" method="post" action="/dashboard/upload" enctype="multipart/form-data"><input type="hidden" name="kind" value="${kind}">${current}<input type="file" name="file" accept="${accept}" required><button class="btn">Upload</button></form>`;
  const rmForm = (kind, has) => (has ? `<form method="post" action="/dashboard/remove"><input type="hidden" name="kind" value="${kind}"><button class="btn danger">Remove current file</button></form>` : "");
  const mediaP = panel("media", "Media", "Uploads apply right away, no need to save.", box("", [
    row("Avatar", "PNG, JPEG, GIF or WebP, up to 2 MB.", upForm("avatar", "image/png,image/jpeg,image/gif,image/webp", avatar ? `<img class="thumb round" src="${esc(avatar)}" alt="">` : "") + rmForm("avatar", avatar), "col"),
    row("Background", "Image, or MP4/WebM video, up to 15 MB.", upForm("background", "image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm", bg ? (bgVideo ? `<video class="thumb" src="${esc(bg)}" muted loop autoplay playsinline></video>` : `<img class="thumb" src="${esc(bg)}" alt="">`) : "") + rmForm("background", bg), "col"),
    row("Music", "MP3, OGG or M4A, up to 10 MB. Only use music you have the right to use.", upForm("music", "audio/mpeg,audio/ogg,audio/mp4,.mp3,.ogg,.m4a", music ? `<audio class="thumb" controls src="${esc(music)}"></audio>` : "") + rmForm("music", music), "col")
  ].join("")));

  const analytics = panel("analytics", "Analytics", "The last 30 days. Updated live.", `
<div class="tiles">
<div class="tile"><small>Views, 30 days</small><b>${n(a.v30)}</b></div>
<div class="tile"><small>Clicks, 30 days</small><b>${n(a.c30)}</b></div>
<div class="tile"><small>Click rate</small><b>${a.v30 ? Math.round((a.c30 / a.v30) * 100) : 0}%</b></div>
<div class="tile"><small>Views, all time</small><b>${n(a.total)}</b></div>
</div>
${box("Views per day", chartSvg(a.days))}
${box("Top links", a.top.length ? `<table><tr><th>Link</th><th>Clicks</th></tr>${a.top.map((t) => `<tr><td class="u mono">${esc(t.url.replace(/^https?:\/\//, ""))}</td><td>${n(t.clicks)}</td></tr>`).join("")}</table>` : `<div class="empty">No clicks yet.</div>`)}
${box("Countries", a.countries.length ? `<table><tr><th>Country</th><th>Views</th></tr>${a.countries.map((c) => `<tr><td>${esc(countryName(c.country))}</td><td>${n(c.views)}</td></tr>`).join("")}</table>` : `<div class="empty">No visits yet.</div>`)}`);

  const account = panel("account", "Account", "Your login, your username and your data.", `
${box("Account", [
    row("Login", "You sign in with Discord. We never see your password.", `<span class="pill">Discord</span>`),
    row("Plan", "", `<span class="pill">${plan === "premium" ? "Premium" : "Free"}</span>`)
  ].join(""))}
${box("Username", `<form method="post" action="/dashboard/username">${row("Change username", "Allowed once every 7 days. Your old link stops working.", `<input name="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" value="${u}" autocomplete="off"><button class="btn">Change</button>`)}</form>`)}
${box("Your data", row("Download a copy", "Account, profile, links and stats as a JSON file.", `<a class="btn" href="/dashboard/export">Download JSON</a>`))}
${box("Danger zone", `<form method="post" action="/dashboard/delete">${row("Delete my account", `Removes your page, files, links and stats for good. Type <b class="mono">${u}</b> to confirm.`, `<input name="confirm" required autocomplete="off" placeholder="${u}"><button class="btn danger">Delete</button>`)}</form>`)}`);

  const nav = NAV.map(([g, items]) => `<div class="grp">${g}</div>${items.map(([id, label]) => `<button type="button" class="nav" data-go="${id}">${ico(id)}<span>${label}</span></button>`).join("")}`).join("");

  const body = `<div class="app">
<aside class="side"><div class="logo"><img src="/logo.png" alt=""><span>m16.wtf</span></div>${nav}
<div class="who"><b>${u}</b><form method="post" action="/logout"><button class="lnk">Log out</button></form></div></aside>
<div class="main">
<header class="top"><div class="url"><span class="pill mono">m16.wtf/<b>${u}</b></span><button type="button" class="btn" id="copy" data-u="${u}">Copy link</button><a class="btn" href="/${u}" target="_blank">Open</a></div>
<div class="act"><span id="dirty" hidden>Unsaved changes</span><button type="button" class="btn" id="prevbtn">Preview</button><button class="btn pri" form="editor">Save changes</button></div></header>
<div class="body"><div class="content">
${flashHtml(flashCode)}
${overview}
<form id="editor" method="post" action="/dashboard/save">
<input type="hidden" name="preset" value="${esc(theme.preset)}"><input type="hidden" name="tab" value="overview">
${profileP}${socialsP}${linksP}${appearance}${effects}${privacy}
</form>
${mediaP}${analytics}${account}
</div>
<aside class="prev"><div class="cap"><span>Live preview</span><button type="button" class="lnk" id="prevclose">Close</button></div><iframe name="preview" id="preview" title="Live preview"></iframe></aside>
</div></div></div>
<script type="application/json" id="presets">${JSON.stringify(PRESETS).replace(/</g, "\\u003c")}</script>
<script nonce="${nonce}">${JS}</script>`;
  return shell("Dashboard", nonce, body);
}
