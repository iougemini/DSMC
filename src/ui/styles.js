// 设计令牌 + 组件样式（自包含，不依赖 Bootstrap / FontAwesome）
export const CSS = `
*,*::before,*::after{box-sizing:border-box}
:root{
  --font:"Inter","SF Pro Text",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  --mono:"SFMono-Regular",ui-monospace,"JetBrains Mono",Consolas,monospace;
  --r-lg:14px;--r-md:10px;--r-sm:8px;
  --t:160ms cubic-bezier(.2,.7,.3,1);
}
html[data-theme="dark"]{
  --bg:#070A0F;--bg-2:#0B1017;--surface:#0F1620;--surface-2:#131C27;--surface-3:#18222F;
  --border:rgba(255,255,255,.07);--border-2:rgba(255,255,255,.13);
  --text:#E8EFF7;--text-2:#9BAABC;--text-3:#7C8CA0;
  --accent:#4C8DFF;--accent-2:#7FAEFF;--accent-soft:rgba(76,141,255,.13);
  --ok:#3DDC97;--ok-soft:rgba(61,220,151,.12);
  --warn:#F5B942;--warn-soft:rgba(245,185,66,.13);
  --danger:#FB7185;--danger-soft:rgba(251,113,133,.13);
  --violet:#A78BFA;--violet-soft:rgba(167,139,250,.13);
  --shadow:0 20px 44px -20px rgba(0,0,0,.9);
  --glow:radial-gradient(1100px 520px at 72% -12%,rgba(76,141,255,.10),transparent 62%);
  --grid:rgba(255,255,255,.07);
  --hero-glow:radial-gradient(520px 200px at 0% 0%,rgba(245,185,66,.10),transparent 72%);
  --topbar:rgba(7,10,15,.78);
  --chevron:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%237C8CA0' stroke-width='2'><path d='M6 9l6 6 6-6'/></svg>");
  color-scheme:dark;
}
html[data-theme="light"]{
  --bg:#F5F7FA;--bg-2:#FFFFFF;--surface:#FFFFFF;--surface-2:#F7F9FC;--surface-3:#EDF1F7;
  --border:#E4EAF2;--border-2:#D3DDEA;
  --text:#0E1A2B;--text-2:#4B5C70;--text-3:#59687A;
  --accent:#2563EB;--accent-2:#1D4ED8;--accent-soft:rgba(37,99,235,.08);
  --ok:#0E9F6E;--ok-soft:rgba(14,159,110,.10);
  --warn:#B45309;--warn-soft:rgba(245,158,11,.14);
  --danger:#DC2626;--danger-soft:rgba(220,38,38,.09);
  --violet:#7C3AED;--violet-soft:rgba(124,58,237,.09);
  --shadow:0 12px 30px -14px rgba(15,26,43,.22);
  --glow:radial-gradient(900px 420px at 80% -10%,rgba(37,99,235,.07),transparent 62%);
  --grid:rgba(15,23,42,.07);
  --hero-glow:radial-gradient(520px 200px at 0% 0%,rgba(245,158,11,.07),transparent 72%);
  --topbar:rgba(255,255,255,.82);
  --chevron:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236B7B8E' stroke-width='2'><path d='M6 9l6 6 6-6'/></svg>");
  color-scheme:light;
}
/* ── 主题一：暖纸手账（TiboSay · 白天 + 黑夜）──────────────────────────── */
html[data-style="tibosay"]{
  --bg:#FFF6E5;--bg-2:#FFFDF7;--surface:#FFFDF7;--surface-2:#F7EBD4;--surface-3:#EFE0C2;
  --border:rgba(79,56,29,.26);--border-2:#604F3E;
  --text:#26201A;--text-2:#5C5347;--text-3:#6B5F4F;
  --accent:#FF5C2B;--accent-2:#B13D17;--accent-soft:rgba(255,216,77,.42);
  --ok:#217346;--ok-soft:rgba(185,230,166,.46);
  --warn:#9A4D09;--warn-soft:rgba(255,216,77,.45);
  --danger:#B91C1C;--danger-soft:rgba(255,185,204,.46);
  --violet:#6D28D9;--violet-soft:rgba(165,220,255,.42);
  --shadow:2px 3px 0 rgba(66,48,31,.68),0 10px 24px rgba(68,49,24,.12);
  --glow:radial-gradient(900px 420px at 80% -10%,rgba(255,216,77,.22),transparent 62%);
  --grid:rgba(96,79,62,.16);
  --hero-glow:radial-gradient(520px 220px at 0% 0%,rgba(255,240,189,.75),transparent 72%);
  --topbar:rgba(255,246,229,.90);
  --tb-watch:#FFF0BD;--tb-sun:#FFD84D;--tb-sun-h:#FFE070;--tb-ink:#604F3E;--tb-soft:rgba(79,56,29,.20);
  --tb-on-sun:#26201A;--tb-sm:1px 2px 0 rgba(66,48,31,.68);
  --tb-card-sh:0 2px 0 rgba(68,49,24,.08),0 4px 10px rgba(68,49,24,.05);
  --chevron:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%235C5347' stroke-width='2'><path d='M6 9l6 6 6-6'/></svg>");
  color-scheme:light;
}
html[data-style="tibosay"][data-theme="dark"]{
  --bg:#17130F;--bg-2:#1E1914;--surface:#231E19;--surface-2:#2C251E;--surface-3:#362E25;
  --border:hsla(35,81%,83%,.23);--border-2:#6E5C4B;
  --text:#F3E9D8;--text-2:#B9AD9B;--text-3:#A69987;
  --accent:#FF6E40;--accent-2:#FF956F;--accent-soft:rgba(217,167,56,.24);
  --ok:#6EB578;--ok-soft:rgba(110,181,120,.18);
  --warn:#E5B548;--warn-soft:rgba(217,167,56,.22);
  --danger:#FF8A75;--danger-soft:rgba(255,110,64,.20);
  --violet:#9CC7E8;--violet-soft:rgba(110,168,204,.20);
  --shadow:2px 3px 0 rgba(8,6,4,.78),0 10px 24px rgba(0,0,0,.32);
  --glow:radial-gradient(900px 420px at 80% -10%,rgba(217,167,56,.12),transparent 62%);
  --grid:rgba(243,233,216,.12);
  --hero-glow:radial-gradient(520px 220px at 0% 0%,rgba(56,44,24,.9),transparent 72%);
  --topbar:rgba(23,19,15,.88);
  --tb-watch:#382C18;--tb-sun:#D9A738;--tb-sun-h:#E5B548;--tb-ink:#6E5C4B;--tb-soft:hsla(35,81%,83%,.15);
  --tb-on-sun:#17130F;--tb-sm:1px 2px 0 rgba(8,6,4,.78);
  --tb-card-sh:0 2px 0 rgba(0,0,0,.24),0 4px 10px rgba(0,0,0,.16);
  --chevron:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23B9AD9B' stroke-width='2'><path d='M6 9l6 6 6-6'/></svg>");
  color-scheme:dark;
}
/* ── 主题二：复古波普（Neo · 白天 + 黑夜）──────────────────────────────── */
html[data-style="neo"]{
  --bg:#F4EFE3;--bg-2:#FFFCF3;--surface:#FFFCF3;--surface-2:#F7F1E3;--surface-3:#ECE3CE;
  --border:#141210;--border-2:#141210;
  --text:#141210;--text-2:#4C463C;--text-3:#5E574B;
  --accent:#6B4EE6;--accent-2:#5A3ED6;--accent-soft:#EDE6FF;
  --ok:#157A42;--ok-soft:#DDF7C6;
  --warn:#A3380A;--warn-soft:#FFE5B4;
  --danger:#B91C1C;--danger-soft:#FFD6E4;
  --violet:#5A3ED6;--violet-soft:#E8DDFF;
  --shadow:4px 4px 0 #141210;
  --glow:none;--grid:rgba(20,18,16,.13);
  --hero-glow:linear-gradient(135deg,rgba(237,230,255,.85),transparent 65%);
  --topbar:rgba(244,239,227,.94);
  --neo-edge:#141210;--neo-sh:#141210;--neo-hl:#F7E85B;--neo-hl-ink:#141210;
  --neo-lime:#C8F169;--neo-cta:#6B4EE6;--neo-cta-ink:#FFFFFF;
  --chevron:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23141210' stroke-width='2'><path d='M6 9l6 6 6-6'/></svg>");
  color-scheme:light;
}
html[data-style="neo"][data-theme="dark"]{
  --bg:#131118;--bg-2:#191622;--surface:#1E1B26;--surface-2:#272334;--surface-3:#322D42;
  --border:#E9E1CF;--border-2:#E9E1CF;
  --text:#F6F1E4;--text-2:#C7BEAE;--text-3:#A59C8D;
  --accent:#9D84FF;--accent-2:#C8B6FF;--accent-soft:#2B2248;
  --ok:#4ADE80;--ok-soft:rgba(74,222,128,.16);
  --warn:#FBBF24;--warn-soft:rgba(251,191,36,.18);
  --danger:#FF7A99;--danger-soft:rgba(255,122,153,.18);
  --violet:#C8B6FF;--violet-soft:rgba(157,132,255,.22);
  --shadow:4px 4px 0 #7C5CFF;
  --glow:none;--grid:rgba(233,225,207,.16);
  --hero-glow:linear-gradient(135deg,rgba(43,34,72,.92),transparent 68%);
  --topbar:rgba(19,17,24,.92);
  --neo-edge:#E9E1CF;--neo-sh:#7C5CFF;--neo-hl:#4B3399;--neo-hl-ink:#FFFDF5;
  --neo-lime:#C8F169;--neo-cta:#F7E85B;--neo-cta-ink:#141210;
  --chevron:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23F6F1E4' stroke-width='2'><path d='M6 9l6 6 6-6'/></svg>");
  color-scheme:dark;
}
html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--text);font-family:var(--font);font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased}
body::before{content:'';position:fixed;inset:0;background:var(--glow);pointer-events:none;z-index:0}
/* 网格和柔光分两个伪元素：mask 要单独作用于网格，混在同一个 background 里
   会把右上角那团柔光一起裁掉。和公开米表页用的是同一套参数（72px 格、7% 不透明度），
   两个页面切换时背景是连续的 */
body::after{content:'';position:fixed;inset:0;pointer-events:none;z-index:0;
background:
repeating-linear-gradient(to right,var(--grid) 0 1px,transparent 1px 72px),
repeating-linear-gradient(to bottom,var(--grid) 0 1px,transparent 1px 72px);
-webkit-mask-image:radial-gradient(ellipse 90% 52% at 50% 0%,#000 24%,transparent 82%);
mask-image:radial-gradient(ellipse 90% 52% at 50% 0%,#000 24%,transparent 82%)}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
input,select,textarea{font:inherit;color:inherit}
a{color:inherit;text-decoration:none}
h1,h2,h3,h4,p{margin:0}
[hidden]{display:none!important}
::selection{background:var(--accent-soft)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:6px}
.i{flex:none;display:block}
.mono{font-family:var(--mono);font-size:12px;font-variant-numeric:tabular-nums}
.dim{color:var(--text-2)}
.right{text-align:right}

/* Shell */
.app{position:relative;z-index:1;display:grid;grid-template-columns:232px minmax(0,1fr);min-height:100vh}
.rail{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;padding:18px 12px 14px;border-right:1px solid var(--border);background:linear-gradient(180deg,var(--bg-2),var(--bg));overflow-y:auto;overscroll-behavior:contain}
.brand{display:flex;align-items:center;gap:10px;padding:2px 8px 16px}
.mark{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;color:#fff;background:linear-gradient(160deg,#5F9BFF,#2F6BE8);box-shadow:0 8px 18px -8px rgba(76,141,255,.9)}
.brand b{display:block;font-size:13.5px;font-weight:600;letter-spacing:-.01em}
.brand small{display:block;font-size:10px;color:var(--text-3);letter-spacing:.06em}
.nav-label{font-size:10px;color:var(--text-3);letter-spacing:.09em;text-transform:uppercase;padding:14px 10px 6px;font-weight:500}
.nav-item{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border-radius:9px;color:var(--text-2);font-size:13.5px;transition:background var(--t),color var(--t);text-align:left}
.nav-item svg{color:var(--text-3);transition:color var(--t)}
.nav-item:hover{background:var(--surface-2);color:var(--text)}
.nav-item:hover svg{color:var(--text-2)}
.nav-item.active{background:var(--accent-soft);color:var(--text);box-shadow:inset 0 0 0 1px rgba(76,141,255,.22)}
.nav-item.active svg{color:var(--accent-2)}
.badge{margin-left:auto;font-style:normal;font-size:11px;padding:1px 6px;border-radius:999px;background:var(--surface-3);color:var(--text-2);font-variant-numeric:tabular-nums;font-weight:500}
.badge.warn{background:var(--warn-soft);color:var(--warn)}
.rail-foot{margin-top:auto;display:grid;gap:8px}
.style-toggle,.theme-toggle{display:grid;gap:2px;background:var(--surface-2);border:1px solid var(--border);padding:3px;border-radius:9px}
.style-toggle{grid-template-columns:repeat(3,minmax(0,1fr))}
.theme-toggle{grid-template-columns:1fr 1fr}
.style-toggle button,.theme-toggle button{display:flex;align-items:center;justify-content:center;gap:5px;padding:6px 2px;border-radius:6px;font-size:11.5px;color:var(--text-3);transition:background var(--t),color var(--t);white-space:nowrap}
.style-toggle button.on,.theme-toggle button.on{background:var(--surface-3);color:var(--text);font-weight:600}
.user{display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:9px}
.avatar{width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,#7C5CFF,#4C8DFF);display:grid;place-items:center;font-size:11px;font-weight:600;color:#fff;flex:none}
.user b{display:block;font-size:12.5px;font-weight:500}
.user small{display:block;font-size:10.5px;color:var(--text-3)}

.main{min-width:0;display:flex;flex-direction:column}
.topbar{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:16px;padding:14px 26px;border-bottom:1px solid var(--border);background:var(--topbar);backdrop-filter:blur(14px) saturate(140%)}
.topbar h1{font-size:16.5px;font-weight:600;letter-spacing:-.015em}
.topbar p{margin-top:2px;font-size:11.5px;color:var(--text-3)}
.topbar-actions{margin-left:auto;display:flex;align-items:center;gap:8px}
.theme-pop{position:relative;display:none}
.topbar-theme{display:inline-flex}
.topbar-theme .spark,.topbar-theme .layers{display:none}
html[data-style="neo"] .topbar-theme .spark{display:block}
html[data-style="neo"] .topbar-theme .book{display:none}
html[data-style="modern"] .topbar-theme .layers{display:block}
html[data-style="modern"] .topbar-theme .book{display:none}
.theme-menu{position:absolute;top:calc(100% + 6px);right:0;min-width:168px;padding:6px;border-radius:12px;border:1px solid var(--border-2);background:var(--surface);box-shadow:var(--shadow);display:grid;gap:2px;z-index:45}
.theme-menu[hidden]{display:none}
.theme-menu-hd{font-size:10.5px;font-weight:600;color:var(--text-3);padding:3px 8px 4px;letter-spacing:.04em}
.theme-opt{display:flex;align-items:center;gap:8px;width:100%;padding:7px 9px;border-radius:8px;font-size:12.5px;color:var(--text-2);text-align:left;white-space:nowrap;transition:background var(--t),color var(--t)}
.theme-opt:hover{background:var(--surface-2);color:var(--text)}
.theme-opt.on{background:var(--surface-3);color:var(--text);font-weight:600}
.theme-opt .sw{width:13px;height:13px;border-radius:50%;flex:none;border:1.5px solid rgba(128,128,128,.35)}
.theme-opt .sw-tibo{background:linear-gradient(135deg,#FFF6E5 52%,#FFD84D 52%);border-color:#604F3E}
.theme-opt .sw-neo{background:linear-gradient(135deg,#F4EFE3 52%,#6F52EB 52%);border-color:#141210}
.theme-opt .sw-modern{background:linear-gradient(135deg,#FFFFFF 52%,#2563EB 52%);border-color:#94A3B8}
.theme-menu-sep{height:1px;background:var(--border);margin:4px 4px}
.theme-menu-mode{display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:2px;border-radius:8px;background:var(--surface-2);border:1px solid var(--border)}
.theme-menu-mode button{display:flex;align-items:center;justify-content:center;gap:5px;padding:6px 4px;border-radius:6px;font-size:12px;color:var(--text-2);white-space:nowrap}
.theme-menu-mode button.on{background:var(--surface);color:var(--text);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.content{padding:20px 26px 8px;width:100%;max-width:1560px;margin:0 auto;flex:1 1 auto}

/* Buttons */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:34px;padding:0 13px;border-radius:8px;font-size:13px;font-weight:500;border:1px solid var(--border-2);background:var(--surface-2);color:var(--text);transition:background var(--t),border-color var(--t);white-space:nowrap;text-decoration:none}
.btn:hover{background:var(--surface-3)}
.btn.primary{background:linear-gradient(180deg,#5A97FF,#3C7CF5);border-color:#3C7CF5;color:#fff;box-shadow:0 8px 20px -10px rgba(76,141,255,.95)}
.btn.primary:hover{filter:brightness(1.07)}
.btn.ghost{background:transparent}
.btn.ghost:hover{background:var(--surface-2)}
.btn.sm{height:28px;padding:0 10px;font-size:12px;border-radius:7px}
.btn.icon{width:34px;padding:0}
.icon-btn{width:28px;height:28px;border-radius:7px;display:inline-grid;place-items:center;color:var(--text-3);transition:background var(--t),color var(--t)}
.icon-btn:hover{background:var(--surface-3);color:var(--text)}

/* Cards */
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.span2{grid-column:span 2}
.span3{grid-column:span 3}
.card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);overflow:hidden}
.card-head{display:flex;align-items:center;gap:10px;padding:15px 18px 0}
.card-head h3{font-size:13.5px;font-weight:600;letter-spacing:-.01em}
.card-head .sub{margin-left:auto;font-size:11.5px;color:var(--text-3);display:inline-flex;align-items:center;gap:4px}
.card-body{padding:14px 18px 18px}

/* Hero */
.hero{grid-column:span 2;display:grid;grid-template-columns:1.3fr .7fr;background:var(--hero-glow),var(--surface)}
.hero-main{padding:20px 22px}
.eyebrow{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:500;color:var(--warn);background:var(--warn-soft);padding:3px 9px;border-radius:999px}
.eyebrow.ok{color:var(--ok);background:var(--ok-soft)}
.hero-num{font-size:42px;line-height:1.05;font-weight:650;letter-spacing:-.035em;margin:14px 0 4px;font-variant-numeric:tabular-nums}
.hero-num span{font-size:13px;font-weight:500;color:var(--text-2);margin-left:9px;letter-spacing:0}
.hero-sub{font-size:12.5px;color:var(--text-2);max-width:430px}
.hero-sub b{color:var(--text);font-weight:600}
.hero-actions{display:flex;gap:8px;margin-top:18px;flex-wrap:wrap}
.hero-side{border-left:1px solid var(--border);display:grid;align-content:center;gap:1px;padding:14px}
.mini{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:9px;cursor:pointer;transition:background var(--t);text-align:left;width:100%}
.mini:hover{background:var(--surface-2)}
.mini b{display:block;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.25}
.mini small{display:block;font-size:11.5px;color:var(--text-3)}
.dot{width:7px;height:7px;border-radius:50%;background:var(--text-3);flex:none}
.dot.ok{background:var(--ok);box-shadow:0 0 0 3px var(--ok-soft)}
.dot.warn{background:var(--warn);box-shadow:0 0 0 3px var(--warn-soft)}
.dot.danger{background:var(--danger);box-shadow:0 0 0 3px var(--danger-soft)}
.dot.violet{background:var(--violet);box-shadow:0 0 0 3px var(--violet-soft)}

/* Donut */
.donut-body{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.donut-wrap{position:relative;width:132px;height:132px;flex:none}
.donut{width:132px;height:132px;display:block}
.donut-center{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
.donut-center b{display:block;font-size:22px;font-weight:650;letter-spacing:-.03em;font-variant-numeric:tabular-nums;line-height:1.1}
.donut-center small{font-size:10.5px;color:var(--text-3)}
.legend{list-style:none;margin:0;padding:0;display:grid;gap:7px;flex:1;min-width:120px}
.legend li{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text-2)}
.legend i{width:7px;height:7px;border-radius:2px;flex:none}
.legend b{margin-left:auto;color:var(--text);font-weight:550;font-variant-numeric:tabular-nums}

/* Bars */
.bars{display:flex;align-items:flex-end;gap:6px;height:150px;padding-top:14px}
.bar-col{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px;height:100%}
.bar-val{font-size:10.5px;color:var(--text-2);font-variant-numeric:tabular-nums;line-height:1}
.bar{width:100%;max-width:26px;border-radius:4px 4px 2px 2px;background:var(--text-3);opacity:.24;min-height:3px;transition:background var(--t)}
/* 整行宽的到期分布（访客看不到账户卡，那块归它）柱子跟着放宽一点，
   否则 13 根 26px 的细柱散在一千多像素里像掉了几颗钉子 */
.span3 .bar{max-width:44px}
.bar.hot{background:linear-gradient(180deg,var(--warn),rgba(245,185,66,.35));opacity:1}
.bar.zero{opacity:.12}
.bar-label{font-size:10px;color:var(--text-3);font-variant-numeric:tabular-nums;white-space:nowrap}
.bars-note{display:flex;align-items:center;gap:14px;margin-top:12px;font-size:11px;color:var(--text-3)}
.bars-note span{display:inline-flex;align-items:center;gap:5px}
.bars-note i{width:8px;height:8px;border-radius:2px}

/* Account list */
.acct-list{list-style:none;margin:0;padding:0;display:grid;gap:2px}
.acct-item{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;padding:9px 8px;border-radius:9px}
.acct-item:hover{background:var(--surface-2)}
.acct-item b{font-size:12.5px;font-weight:500;display:block}
.acct-item small{font-size:10.5px;color:var(--text-3)}
.acct-item .num{font-size:12px;color:var(--text-2);font-variant-numeric:tabular-nums}

/* Table */
.table-wrap{overflow-x:auto}
.table{width:100%;border-collapse:separate;border-spacing:0;font-size:13px}
.table thead th{text-align:left;font-size:11px;font-weight:500;letter-spacing:.04em;color:var(--text-3);padding:9px 12px;background:var(--surface-2);border-bottom:1px solid var(--border);white-space:nowrap}
.table thead th.right{text-align:right}
.table thead th.sortable{cursor:pointer;user-select:none}
.table thead th.sortable:hover{color:var(--text-2)}
.table thead th .arw{display:inline-block;margin-left:4px;opacity:.55;font-size:9px}
.table tbody td{padding:10px 12px;border-bottom:1px solid var(--border);vertical-align:middle}
.table tbody tr{transition:background var(--t);cursor:pointer}
.table tbody tr:hover td{background:var(--surface-2)}
.table tbody tr:last-child td{border-bottom:0}
.table .cb{width:36px;padding-right:0}
input[type="checkbox"]{width:15px;height:15px;accent-color:var(--accent);cursor:pointer;margin:0}
.dom{display:flex;align-items:center;gap:10px;min-width:0}
.dom>div{min-width:0}
.favi{width:26px;height:26px;border-radius:7px;display:grid;place-items:center;font-size:11px;font-weight:600;background:var(--surface-3);color:var(--text-2);border:1px solid var(--border);flex:none;text-transform:uppercase}
.dom b{display:block;font-size:13px;font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dom small{display:block;font-size:10.5px;color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill{display:inline-flex;align-items:center;gap:5px;height:21px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:500;border:1px solid transparent;white-space:nowrap}
.pill i{width:5px;height:5px;border-radius:50%;background:currentColor;flex:none}
.pill.ok{color:var(--ok);background:var(--ok-soft);border-color:rgba(61,220,151,.22)}
.pill.warn{color:var(--warn);background:var(--warn-soft);border-color:rgba(245,185,66,.26)}
.pill.danger{color:var(--danger);background:var(--danger-soft);border-color:rgba(251,113,133,.24)}
.pill.neutral{color:var(--text-2);background:var(--surface-3);border-color:var(--border)}
.pill.violet{color:var(--violet);background:var(--violet-soft);border-color:rgba(167,139,250,.24)}
.meter-cell{display:flex;align-items:center;gap:9px;min-width:128px}
.meter{flex:1;height:4px;border-radius:999px;background:var(--surface-3);overflow:hidden;min-width:42px}
.meter span{display:block;height:100%;border-radius:999px;background:var(--ok)}
.meter span.warn{background:var(--warn)}
.meter span.danger{background:var(--danger)}
.meter span.violet{background:var(--violet)}
.meter-cell b{font-size:11.5px;font-weight:500;color:var(--text-2);min-width:58px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.meter-cell b.warn{color:var(--warn)}
.meter-cell b.danger{color:var(--danger)}
.rowact{display:flex;gap:2px;justify-content:flex-end;opacity:.7;transition:opacity var(--t)}
.rowact .icon-btn{color:var(--text-2)}
tr:hover .rowact{opacity:1}

/* Toolbar */
.toolbar{display:flex;align-items:center;gap:10px;padding:13px 16px;border-bottom:1px solid var(--border);flex-wrap:wrap}
.search{display:flex;align-items:center;gap:8px;height:34px;padding:0 10px;border-radius:8px;border:1px solid var(--border);background:var(--surface-2);flex:1;min-width:200px;max-width:300px;transition:border-color var(--t),box-shadow var(--t)}
.search svg{color:var(--text-3)}
.search input{flex:1;background:none;border:0;outline:0;font-size:13px;min-width:0}
.search input::placeholder{color:var(--text-3)}
.search kbd{font:inherit;font-size:10.5px;padding:1px 5px;border-radius:4px;border:1px solid var(--border-2);color:var(--text-3);background:var(--surface)}
.search:focus-within{border-color:rgba(76,141,255,.55);box-shadow:0 0 0 3px var(--accent-soft)}
.chips{display:flex;gap:6px;flex-wrap:wrap}
.chip{height:30px;padding:0 11px;border-radius:999px;border:1px solid var(--border);background:transparent;color:var(--text-2);font-size:12.5px;display:inline-flex;align-items:center;gap:6px;transition:background var(--t),color var(--t),border-color var(--t)}
.chip:hover{background:var(--surface-2);color:var(--text)}
.chip.on{background:var(--text);color:var(--bg);border-color:var(--text)}
.chip[data-group="suspended"]{border-color:rgba(251,113,133,.45);color:var(--danger)}
.chip[data-group="suspended"]:hover{background:var(--danger-soft);color:var(--danger)}
.chip[data-group="suspended"].on{background:var(--danger);border-color:var(--danger);color:#fff}
.chip .n{font-size:10.5px;opacity:.62;font-variant-numeric:tabular-nums}
.subtabs{display:flex;gap:4px;border-bottom:1px solid var(--border);margin-bottom:14px;overflow-x:auto;scrollbar-width:none}
.subtabs::-webkit-scrollbar{display:none}
.subtab{position:relative;height:38px;padding:0 14px;border:0;background:transparent;color:var(--text-3);font-size:13px;font-weight:500;white-space:nowrap;cursor:pointer;transition:color var(--t)}
.subtab:hover{color:var(--text)}
.subtab.on{color:var(--text)}
.subtab.on::after{content:"";position:absolute;left:10px;right:10px;bottom:-1px;height:2px;border-radius:2px;background:var(--accent)}
.subtab .n{font-size:10.5px;opacity:.62;font-variant-numeric:tabular-nums;margin-left:4px}
/* 米表管理表：列多，窄屏靠横向滚动，不要挤成一团 */
.mk-table{min-width:1020px}
.mk-table th{white-space:nowrap}
.mk-table td{vertical-align:middle;padding-top:8px;padding-bottom:8px}
.mk-table .input,.mk-table .field{height:32px;font-size:12.5px}
.mk-table .switch{flex:none}

/* 米表自定义导航：名称 + 链接 + 删除，一行一组 */
.mk-nav{display:grid;gap:8px;max-width:620px}
.mk-nav-row{display:grid;grid-template-columns:1fr 1.5fr auto;gap:8px;align-items:center}
.mk-nav-row .input{height:32px;font-size:12.5px}
.mk-nav-add{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.field{height:34px;border-radius:8px;border:1px solid var(--border);background:var(--surface-2);padding:0 28px 0 10px;font-size:12.5px;color:var(--text-2);appearance:none;background-image:var(--chevron);background-repeat:no-repeat;background-position:right 9px center;cursor:pointer;max-width:180px}
.toolbar-right{margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.table-foot{display:flex;align-items:center;gap:12px;padding:11px 16px;border-top:1px solid var(--border);font-size:12px;color:var(--text-3);flex-wrap:wrap}
.pager{margin-left:auto;display:flex;gap:4px;align-items:center}
.pager button{min-width:28px;height:28px;padding:0 8px;border-radius:7px;font-size:12px;color:var(--text-2);border:1px solid transparent}
.pager button:hover{background:var(--surface-2);color:var(--text)}
.pager button.on{background:var(--surface-3);border-color:var(--border-2);color:var(--text)}
.pager button:disabled{opacity:.35;cursor:not-allowed}

/* Accounts view */
.acct-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
.acct-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:16px 16px 14px;display:grid;gap:14px}
.acct-top{display:flex;align-items:center;gap:10px}
.acct-top .favi{width:30px;height:30px;border-radius:8px}
.acct-top b{display:block;font-size:13.5px;font-weight:600}
.acct-top small{display:block;font-size:11px;color:var(--text-3)}
.acct-top .pill{margin-left:auto}
.acct-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.acct-nums div{background:var(--surface-2);border:1px solid var(--border);border-radius:9px;padding:9px 10px}
.acct-nums b{display:block;font-size:18px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1.2}
.acct-nums b.warn{color:var(--warn)}
.acct-nums b.danger{color:var(--danger)}
.acct-nums small{font-size:10.5px;color:var(--text-3)}
.acct-foot{display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--text-3);border-top:1px solid var(--border);padding-top:12px}
.acct-foot .btn{margin-left:auto}
.seg{display:flex;gap:2px;height:4px;border-radius:999px;overflow:hidden}
.seg i{display:block;height:100%}

/* Switch */
.switch{width:34px;height:19px;border-radius:999px;background:var(--surface-3);border:1px solid var(--border-2);position:relative;transition:background var(--t),border-color var(--t);flex:none}
.switch::after{content:'';position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:50%;background:var(--text-3);transition:left var(--t),background var(--t)}
.switch.on{background:var(--ok-soft);border-color:rgba(61,220,151,.42)}
.switch.on::after{left:17px;background:var(--ok)}

/* Drawer */
.backdrop{position:fixed;inset:0;background:rgba(3,6,10,.55);backdrop-filter:blur(2px);opacity:0;pointer-events:none;transition:opacity 200ms;z-index:40}
.backdrop.on{opacity:1;pointer-events:auto}
.drawer{position:fixed;top:0;right:0;height:100vh;height:100dvh;width:min(448px,94vw);background:var(--surface);border-left:1px solid var(--border);transform:translateX(102%);transition:transform 280ms cubic-bezier(.22,.8,.3,1);z-index:41;display:flex;flex-direction:column;box-shadow:var(--shadow)}
.drawer.on{transform:none}
.drawer-head{display:flex;align-items:flex-start;gap:10px;padding:16px 16px 14px;border-bottom:1px solid var(--border)}
.drawer-head .dom b{font-size:14.5px}
.drawer-head .pill{margin-left:auto}
.drawer-head .icon-btn{margin-left:2px}
.drawer-body{padding:16px;overflow-y:auto;flex:1}
.drawer-body h4{font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:var(--text-3);font-weight:500;margin:20px 0 9px}
.drawer-body h4:first-child{margin-top:0}
.kv{display:grid;grid-template-columns:auto 1fr;gap:8px 14px;margin:0;font-size:12.5px}
.kv dt{color:var(--text-3)}
.kv dd{margin:0;text-align:right;color:var(--text);font-variant-numeric:tabular-nums;word-break:break-all}
.ns{display:flex;flex-wrap:wrap;gap:6px}
.ns span{font-family:var(--mono);font-size:11px;padding:4px 8px;border-radius:6px;background:var(--surface-2);border:1px solid var(--border);color:var(--text-2)}
.tl{list-style:none;margin:0;padding:0 0 0 16px;position:relative}
.tl::before{content:'';position:absolute;left:3px;top:6px;bottom:8px;width:1px;background:var(--border-2)}
.tl li{position:relative;padding-bottom:13px;font-size:11.5px;color:var(--text-3)}
.tl li:last-child{padding-bottom:0}
.tl li::before{content:'';position:absolute;left:-16px;top:4px;width:7px;height:7px;border-radius:50%;background:var(--surface-3);border:1px solid var(--border-2)}
.tl li.ok::before{background:var(--ok);border-color:transparent}
.tl li.warn::before{background:var(--warn);border-color:transparent}
.tl li.danger::before{background:var(--danger);border-color:transparent}
.tl b{display:block;color:var(--text);font-weight:500;font-size:12.5px;margin-bottom:1px}
.drawer-foot{display:flex;gap:8px;padding:12px 16px;border-top:1px solid var(--border);background:var(--surface-2)}
.drawer-foot .primary{flex:1}
.callout{display:flex;gap:9px;padding:11px 12px;border-radius:9px;font-size:12px;line-height:1.55;border:1px solid transparent}
.callout.warn{background:var(--warn-soft);border-color:rgba(245,185,66,.24);color:var(--warn)}
.callout.danger{background:var(--danger-soft);border-color:rgba(251,113,133,.22);color:var(--danger)}
.callout.ok{background:var(--ok-soft);border-color:rgba(61,220,151,.22);color:var(--ok)}
.callout.info{background:var(--accent-soft);border-color:rgba(76,141,255,.24);color:var(--accent-2)}
.callout svg{margin-top:1px}
.callout code{font-family:var(--mono);font-size:11px;padding:1px 5px;border-radius:4px;background:rgba(128,128,128,.16);color:inherit}
.cand{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.cand-chip{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border-radius:7px;font-size:11.5px;font-family:var(--mono);color:inherit;background:rgba(128,128,128,.14);border:1px solid rgba(128,128,128,.22);transition:background var(--t)}
.cand-chip:hover{background:rgba(128,128,128,.24)}

/* Modal */
dialog.modal{border:0;padding:0;background:transparent;color:var(--text);width:min(520px,94vw);max-width:100%;max-height:92vh}
dialog.modal::backdrop{background:rgba(3,6,10,.64);backdrop-filter:blur(2px)}
.modal-panel{background:var(--surface);border:1px solid var(--border-2);border-radius:14px;overflow:hidden;box-shadow:var(--shadow)}
.m-head{display:flex;align-items:center;gap:10px;padding:15px 18px;border-bottom:1px solid var(--border)}
.m-head h3{font-size:14.5px;font-weight:600}
.m-head .icon-btn{margin-left:auto}
.m-body{padding:16px 18px;display:grid;gap:12px;max-height:70vh;overflow:auto}
.m-foot{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid var(--border);background:var(--surface-2)}
.frow{display:grid;gap:6px}
.frow>span{font-size:12px;color:var(--text-2)}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.input{width:100%;height:36px;border-radius:8px;border:1px solid var(--border-2);background:var(--surface-2);padding:0 10px;font-size:13px;outline:0;color:var(--text)}
select.input{appearance:none;background-image:var(--chevron);background-repeat:no-repeat;background-position:right 9px center;padding-right:26px;cursor:pointer}
.input[readonly]{opacity:.7;cursor:default}
textarea.input{height:auto;min-height:72px;padding:8px 10px;resize:vertical;line-height:1.5}
.input:focus{border-color:rgba(76,141,255,.55);box-shadow:0 0 0 3px var(--accent-soft)}
.hint{font-size:11.5px;color:var(--text-3);line-height:1.6}
.err-text{font-size:12px;color:var(--danger)}
.result{font-family:var(--mono);font-size:11.5px;line-height:1.6;background:var(--surface-2);border:1px solid var(--border);border-radius:9px;padding:10px 12px;white-space:pre-wrap;word-break:break-all;color:var(--text-2);max-height:240px;overflow:auto}

/* Bulk bar / toast */
.bulkbar{position:fixed;left:50%;bottom:22px;transform:translate(-50%,90px);opacity:0;display:flex;align-items:center;gap:10px;padding:8px 9px 8px 16px;border-radius:12px;background:var(--surface-3);border:1px solid var(--border-2);box-shadow:var(--shadow);z-index:30;transition:transform 240ms cubic-bezier(.2,.8,.3,1),opacity 200ms;pointer-events:none}
.bulkbar.on{transform:translate(-50%,0);opacity:1;pointer-events:auto}
.bulkbar .cnt{font-size:12.5px;color:var(--text-2)}
.bulkbar .cnt b{color:var(--text)}
.toasts{position:fixed;right:22px;bottom:22px;display:grid;gap:8px;z-index:50;max-width:340px}
.toast{display:flex;gap:9px;align-items:center;padding:11px 14px;border-radius:10px;background:var(--surface-3);border:1px solid var(--border-2);box-shadow:var(--shadow);font-size:12.5px;animation:toastIn 240ms cubic-bezier(.2,.8,.3,1)}
.toast.ok svg{color:var(--ok)}
.toast.info svg{color:var(--accent-2)}
.toast.warn svg{color:var(--warn)}
@keyframes toastIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}

/* Empty */
.empty{display:grid;place-items:center;text-align:center;gap:8px;padding:56px 20px;color:var(--text-3)}
.empty b{font-size:14px;color:var(--text-2);font-weight:550}
.empty p{font-size:12.5px;max-width:340px}
.empty .ico{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--surface-2);border:1px solid var(--border);color:var(--text-3)}
.section-head{display:flex;align-items:baseline;gap:10px;margin:22px 0 10px}
.section-head h2{font-size:13px;font-weight:600}
.section-head span{font-size:11.5px;color:var(--text-3)}
.section-head .btn{margin-left:auto}

/* About */
.about-hero{display:flex;gap:18px;padding:24px 22px;align-items:flex-start;background:var(--hero-glow),var(--surface)}
.about-mark{width:52px;height:52px;border-radius:14px;display:grid;place-items:center;color:#fff;background:linear-gradient(160deg,#5F9BFF,#2F6BE8);box-shadow:0 12px 26px -12px rgba(76,141,255,.95);flex:none}
.about-id{min-width:0}
.about-name{display:flex;align-items:center;gap:9px;font-size:24px;font-weight:650;letter-spacing:-.03em;line-height:1.2}
.about-name .ver{font-size:11px;font-weight:500;letter-spacing:0;color:var(--text-3);background:var(--surface-2);border:1px solid var(--border);border-radius:999px;padding:2px 8px}
.about-full{font-size:12px;color:var(--accent-2);letter-spacing:.04em;margin-top:3px;font-weight:500}
.about-desc{font-size:13px;color:var(--text-2);line-height:1.7;margin-top:10px;max-width:720px}
.about-actions{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap}
.about-list{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.about-list li{font-size:12.5px;color:var(--text-2);line-height:1.65;padding-left:14px;position:relative}
.about-list li::before{content:'';position:absolute;left:0;top:7px;width:5px;height:5px;border-radius:50%;background:var(--accent);opacity:.7}
.about-list b{color:var(--text);font-weight:600;margin-right:6px}
.about-list code{font-family:var(--mono);font-size:11px;padding:1px 5px;border-radius:4px;background:var(--surface-2);border:1px solid var(--border);color:var(--text-2)}
.link-row{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:9px;border:1px solid var(--border);background:var(--surface-2);transition:border-color var(--t),background var(--t)}
.link-row:hover{border-color:var(--border-2);background:var(--surface-3)}
.link-row.static{cursor:default}
.link-row.static:hover{background:var(--surface-2);border-color:var(--border)}
.link-row>div{min-width:0;flex:1}
.link-row b{display:block;font-size:12.5px;font-weight:550}
.link-row small{display:block;font-size:11px;color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.link-row>svg{color:var(--text-3);flex:none}
.link-ico{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;background:var(--surface-3);color:var(--text-2);flex:none}
.stack{display:flex;flex-wrap:wrap;gap:6px}
.stack span{font-size:11.5px;padding:3px 9px;border-radius:999px;background:var(--surface-2);border:1px solid var(--border);color:var(--text-2)}

/* 设置 / 通知页的表单 */
.stack-form{display:block}
.stack-form .grid2{align-items:start}
.inline-check{display:flex;align-items:flex-start;gap:8px;font-size:12.5px;color:var(--text-2);line-height:1.6;cursor:pointer}
.inline-check input{margin-top:2px;flex:none}
.inline-check b{color:var(--text);font-weight:550}
.form-actions{display:flex;align-items:center;gap:10px;margin-top:14px;padding:12px 16px;border:1px solid var(--border);border-radius:var(--r-lg);background:var(--surface-2);flex-wrap:wrap}
.form-actions .err-text{margin-right:auto}
.form-actions .btn.primary{margin-left:auto}
.req{color:var(--danger);font-style:normal;font-size:11px}
.frow .pill{margin-left:6px;height:18px;font-size:10.5px}
.frow .hint{font-size:11px;color:var(--text-3);line-height:1.55}

@media (max-width:1180px){
  .grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .span2,.hero{grid-column:span 2}
  .span3{grid-column:span 2}
  .hero{grid-template-columns:1fr .8fr}
}
@media (max-width:980px){
  .app{grid-template-columns:72px minmax(0,1fr)}
  .rail{padding:14px 10px;align-items:center}
  .brand{padding:2px 0 14px}
  .brand div,.nav-item span,.nav-item .badge,.rail-foot .style-toggle,.rail-foot .theme-toggle,.user div,.nav-label{display:none}
  .theme-pop{display:block}
  .nav-item{justify-content:center;padding:10px 0}
  .user{justify-content:center}
  .hero{grid-template-columns:1fr}
  .hero-side{border-left:0;border-top:1px solid var(--border);grid-template-columns:repeat(3,1fr)}
  .mini{flex-direction:column;align-items:flex-start;gap:4px}
}
@media (max-width:760px){
  .app{grid-template-columns:1fr}
  .rail{position:fixed;top:auto;bottom:0;left:0;right:0;height:60px;flex-direction:row;justify-content:space-around;align-items:center;padding:0 8px;border-right:0;border-top:1px solid var(--border);background:var(--bg-2);z-index:30}
  .brand,.rail-foot,.nav-label{display:none}
  .nav-item{flex-direction:column;gap:3px;font-size:10.5px;padding:6px 2px;width:auto;flex:1;min-width:0}
  .nav-item span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
  .nav-item .badge{display:none}
  .main{padding-bottom:60px}
  .topbar{padding:12px 16px}
  .content{padding:14px 14px 6px}
  .grid{grid-template-columns:1fr}
  .span2,.span3,.hero{grid-column:span 1}
  .hero{grid-template-columns:1fr}
  .hero-side{grid-template-columns:repeat(3,1fr)}
  .toolbar{padding:10px 12px;gap:8px}
  .search{max-width:none;width:100%}
  .chips{width:100%;overflow-x:auto;flex-wrap:nowrap;padding-bottom:2px}
  .chip{flex:none}
  .toolbar-right{width:100%;margin-left:0}
  .field{max-width:none;flex:1}
  .table .col-opt{display:none}
  .table .cb{display:none}
  /* 只隐藏域名表（点行即可开抽屉）的右侧操作列；账户/DNSHE/通知/免费域名表必须保留操作按钮 */
  .domain-table th.right,.domain-table td.right{display:none}
  .domain-table .favi{display:none}
  .domain-table .dom{max-width:calc(100vw - 210px)}
  .table tbody td{padding:9px 7px}
  .table thead th{padding:8px 7px}
  .domain-table tbody td:nth-last-child(2),.domain-table thead th:nth-last-child(2){padding-right:10px;white-space:nowrap}
  .meter{display:none}
  .meter-cell{min-width:auto;gap:0;justify-content:flex-end}
  .meter-cell b{min-width:auto;text-align:right;font-size:11.5px}
  #btnAdd{width:34px;padding:0;gap:0;font-size:0}
  #btnAdd svg{margin:0}
  .toasts{left:14px;right:14px;bottom:74px;max-width:none}
  .bulkbar{left:14px;right:14px;transform:translate(0,90px);bottom:70px}
  .bulkbar.on{transform:none}
  .about-hero{flex-direction:column;gap:14px;padding:18px 16px}
  .about-name{font-size:21px}
}
/* 抽屉 / 弹窗打开时锁住背景滚动。
   之前抽屉是 position:fixed，底下页面还能滚，手机上滑一下就会把背景滑走，
   关掉抽屉后位置全乱了。 */
html.no-scroll,body.no-scroll{overflow:hidden}

/* 触摸设备：26px 的图标按钮手指点不准，统一放大到 32px */
@media (pointer:coarse){
  .icon-btn{width:32px;height:32px}
  .rowact{gap:4px}
  .pager button{min-width:32px;height:32px}
}

/* 窄屏顶栏：副标题与次要文字收起来，避免 390px 下挤压标题或触发横向溢出 */
@media (max-width:520px){
  .topbar{padding:10px 12px;gap:8px}
  .topbar p{display:none}
  .topbar h1{font-size:15.5px;white-space:nowrap}
  .topbar-actions{gap:4px;flex:none}
  .topbar-actions .btn{height:32px}
  .topbar-actions .btn.icon,#btnAdd,#btnMarket{width:32px;padding:0;gap:0;font-size:0}
  #btnMarket svg{margin:0}
}

/* 窄屏的 13 周柱状图：默认间距和字号会把最后两根柱子挤出卡片 */
@media (max-width:760px){
  .bars{gap:3px;height:126px;padding-top:10px}
  .bar-label{font-size:9px}
  .bar-val{font-size:9.5px}
  .bar-col{gap:4px}
}

/* 手机上的 13 个周标签会互相咬住（每格只有 25px，「11/15」就要 24px）。
   隔一个显示一个，时间轴照样读得出来；柱子一根都不少 */
@media (max-width:520px){
  .bar-col:nth-child(even) .bar-label{visibility:hidden}
}

/* ── 暖纸手账（TiboSay · 日/夜共用结构）管理面板组件覆盖 ─────────────── */
html[data-style="tibosay"] body{font-family:"SF Pro Rounded","Hiragino Maru Gothic ProN","PingFang SC","Microsoft YaHei",sans-serif}
html[data-style="tibosay"] body::after{background:radial-gradient(var(--grid) 1px,transparent 1.3px) 0 0/18px 18px;opacity:.75;-webkit-mask-image:none;mask-image:none}
html[data-style="tibosay"] .rail{background:linear-gradient(180deg,var(--bg-2),var(--bg));border-right:1.5px dashed var(--tb-soft)}
html[data-style="tibosay"] .mark,html[data-style="tibosay"] .about-mark{background:linear-gradient(160deg,#FF7A45,var(--accent));border:1.5px solid var(--tb-ink);box-shadow:var(--tb-sm)}
html[data-style="tibosay"] .avatar{background:linear-gradient(135deg,#FF7A45,var(--tb-sun));color:var(--tb-on-sun);border:1.5px solid var(--tb-ink)}
html[data-style="tibosay"] .nav-item.active{background:var(--tb-sun);color:var(--tb-on-sun);font-weight:650;box-shadow:inset 0 0 0 1.5px var(--tb-ink),var(--tb-sm)}
html[data-style="tibosay"] .nav-item.active svg{color:var(--tb-on-sun)}
html[data-style="tibosay"] .style-toggle,html[data-style="tibosay"] .theme-toggle{border:1.5px solid var(--tb-ink);border-radius:999px;background:var(--surface);box-shadow:var(--tb-sm)}
html[data-style="tibosay"] .style-toggle button,html[data-style="tibosay"] .theme-toggle button{border-radius:999px;color:var(--text-2)}
html[data-style="tibosay"] .style-toggle button.on,html[data-style="tibosay"] .theme-toggle button.on{background:var(--tb-sun);color:var(--tb-on-sun)}
html[data-style="tibosay"] .topbar{border-bottom:1.5px dashed var(--tb-soft)}
html[data-style="tibosay"] .btn{border:1.5px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text);transition:transform .14s,box-shadow .14s,background .14s,border-color .14s}
html[data-style="tibosay"] .btn:hover{border-color:var(--tb-ink);background:var(--tb-sun-h);color:var(--tb-on-sun)}
html[data-style="tibosay"] .btn.primary{background:var(--tb-sun);border:1.5px solid var(--tb-ink);color:var(--tb-on-sun);font-weight:650;box-shadow:var(--tb-sm)}
html[data-style="tibosay"] .btn.primary:hover{filter:none;background:var(--tb-sun-h);transform:translateY(-1px)}
html[data-style="tibosay"] .btn.primary:active{transform:translate(1px,2px);box-shadow:none}
html[data-style="tibosay"] .btn.ghost{background:transparent;border-color:transparent}
html[data-style="tibosay"] .btn.ghost:hover{background:var(--surface-2);border-color:var(--border);color:var(--text)}
html[data-style="tibosay"] .card{border:1.5px solid var(--border);border-radius:16px;box-shadow:var(--tb-card-sh)}
html[data-style="tibosay"] .hero{border-color:var(--tb-ink);box-shadow:var(--tb-sm)}
html[data-style="tibosay"] .hero-side{border-left:1.5px dashed var(--tb-soft)}
html[data-style="tibosay"] .table thead th{background:var(--surface-2);border-bottom:1.5px solid var(--tb-ink);color:var(--text-2);font-weight:650}
html[data-style="tibosay"] .table tbody td{border-bottom:1px dashed var(--tb-soft)}
html[data-style="tibosay"] .table-foot{border-top:1px dashed var(--tb-soft)}
html[data-style="tibosay"] .toolbar{border-bottom:1px dashed var(--tb-soft)}
html[data-style="tibosay"] .search,html[data-style="tibosay"] .field,html[data-style="tibosay"] .input,html[data-style="tibosay"] textarea.input{border:1.5px solid var(--border);background:var(--bg);border-radius:11px}
html[data-style="tibosay"] .search:focus-within,html[data-style="tibosay"] .input:focus,html[data-style="tibosay"] .field:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(255,92,43,.16)}
html[data-style="tibosay"] .chip{border:1.5px solid var(--border);background:var(--surface);color:var(--text-2)}
html[data-style="tibosay"] .chip:hover{border-color:var(--tb-ink);background:var(--tb-sun-h);color:var(--tb-on-sun)}
html[data-style="tibosay"] .chip.on{background:var(--tb-sun);border-color:var(--tb-ink);color:var(--tb-on-sun);font-weight:650;box-shadow:var(--tb-sm)}
html[data-style="tibosay"] .pill{border-color:var(--border)}
html[data-style="tibosay"] .callout{border-style:dashed;border-width:1.5px;border-radius:12px}
html[data-style="tibosay"] .callout.info{background:var(--tb-watch);border-color:var(--tb-ink);color:var(--text)}
html[data-style="tibosay"] .drawer,html[data-style="tibosay"] .modal{border:1.5px solid var(--tb-ink);box-shadow:var(--shadow)}
html[data-style="tibosay"] .theme-menu{border:1.5px solid var(--tb-ink);box-shadow:var(--shadow)}
html[data-style="tibosay"] .theme-opt.on,html[data-style="tibosay"] .theme-menu-mode button.on{background:var(--tb-sun);color:var(--tb-on-sun)}
html[data-style="tibosay"] .toast{background:#1C1713;color:#F6E8CF;border:1.5px solid var(--tb-sun);border-radius:12px;box-shadow:var(--shadow)}
html[data-style="tibosay"] .site-foot{border-top:1.5px dashed var(--tb-soft)}
html[data-style="tibosay"] .site-friendbar{border-bottom:1.5px dashed var(--tb-soft)}

/* ── 复古波普（Neo · 日/夜共用结构）管理面板组件覆盖 ──────────────────── */
html[data-style="neo"] body::after{background:radial-gradient(var(--grid) 1px,transparent 1.4px) 0 0/16px 16px;opacity:1;-webkit-mask-image:none;mask-image:none}
html[data-style="neo"] .rail{background:var(--bg-2);border-right:2px solid var(--neo-edge)}
html[data-style="neo"] .mark,html[data-style="neo"] .about-mark{background:var(--neo-cta);color:var(--neo-cta-ink);border:2px solid var(--neo-edge);box-shadow:3px 3px 0 var(--neo-sh)}
html[data-style="neo"] .avatar{background:var(--neo-lime);color:#141210;border:1.5px solid var(--neo-edge)}
html[data-style="neo"] .nav-item.active{background:var(--neo-hl);color:var(--neo-hl-ink);font-weight:700;box-shadow:inset 0 0 0 1.5px var(--neo-edge),2px 2px 0 var(--neo-sh)}
html[data-style="neo"] .nav-item.active svg{color:var(--neo-hl-ink)}
html[data-style="neo"] .style-toggle,html[data-style="neo"] .theme-toggle{border:2px solid var(--neo-edge);border-radius:10px;background:var(--surface);box-shadow:2px 2px 0 var(--neo-sh)}
html[data-style="neo"] .style-toggle button.on,html[data-style="neo"] .theme-toggle button.on{background:var(--neo-hl);color:var(--neo-hl-ink);font-weight:700}
html[data-style="neo"] .topbar{border-bottom:2px solid var(--neo-edge)}
html[data-style="neo"] .btn{border:1.5px solid var(--neo-edge);border-radius:10px;background:var(--surface);color:var(--text);box-shadow:2px 2px 0 var(--neo-sh);transition:transform .14s,box-shadow .14s,background .14s}
html[data-style="neo"] .btn:hover{background:var(--neo-hl);color:var(--neo-hl-ink);transform:translate(-1px,-1px);box-shadow:3px 3px 0 var(--neo-sh)}
html[data-style="neo"] .btn.primary{background:var(--neo-cta);border:2px solid var(--neo-edge);color:var(--neo-cta-ink);font-weight:700;box-shadow:3px 3px 0 var(--neo-sh)}
html[data-style="neo"] .btn.primary:hover{filter:none;transform:translate(-1px,-1px);box-shadow:4px 4px 0 var(--neo-sh)}
html[data-style="neo"] .btn.ghost{box-shadow:none;border-color:transparent;background:transparent}
html[data-style="neo"] .btn.ghost:hover{background:var(--surface-2);border-color:var(--neo-edge);color:var(--text);box-shadow:2px 2px 0 var(--neo-sh)}
html[data-style="neo"] .card{border:2px solid var(--neo-edge);border-radius:14px;box-shadow:4px 4px 0 var(--neo-sh)}
html[data-style="neo"] .hero-side{border-left:2px solid var(--neo-edge)}
html[data-style="neo"] .table thead th{background:var(--surface-2);border-bottom:2px solid var(--neo-edge);color:var(--text);font-weight:700}
html[data-style="neo"] .table tbody td{border-bottom:1.5px solid rgba(128,128,128,.28)}
html[data-style="neo"] .search,html[data-style="neo"] .field,html[data-style="neo"] .input,html[data-style="neo"] textarea.input{border:1.5px solid var(--neo-edge);background:var(--bg);border-radius:9px}
html[data-style="neo"] .chip{border:1.5px solid var(--neo-edge);background:var(--surface);color:var(--text-2);box-shadow:2px 2px 0 var(--neo-sh);font-weight:600}
html[data-style="neo"] .chip:hover{background:var(--neo-hl);color:var(--neo-hl-ink)}
html[data-style="neo"] .chip.on{background:var(--neo-lime);border-color:var(--neo-edge);color:#141210;font-weight:700;box-shadow:2px 2px 0 var(--neo-sh)}
html[data-style="neo"] .drawer,html[data-style="neo"] .modal,html[data-style="neo"] .theme-menu{border:2px solid var(--neo-edge);box-shadow:5px 5px 0 var(--neo-sh)}
html[data-style="neo"] .theme-opt.on,html[data-style="neo"] .theme-menu-mode button.on{background:var(--neo-hl);color:var(--neo-hl-ink);font-weight:700}
html[data-style="neo"] .site-foot{border-top:2px solid var(--neo-edge)}
@media (max-width:760px){
  .theme-menu{left:0;right:auto}
  html[data-style="tibosay"] .rail{border-right:0;border-top:1.5px dashed var(--tb-soft);background:var(--bg)}
  html[data-style="tibosay"] .hero-side{border-left:0;border-top:1.5px dashed var(--tb-soft)}
  html[data-style="neo"] .rail{border-right:0;border-top:2px solid var(--neo-edge);background:var(--bg-2)}
  html[data-style="neo"] .hero-side{border-left:0;border-top:2px solid var(--neo-edge)}
}

@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;
