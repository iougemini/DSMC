// 登录页（访问密码 / 管理员密码共用）
import { escapeHtml } from './data.js';
import { FAVICON_LINK, THEME_COLOR_META } from './favicon.js';
import { FOOTER_CSS, footerHtml } from './footer.js';

// 导出给测试用（校验大括号配平、居中规则），运行时不依赖外部引用
export const LOGIN_CSS = `
*,*::before,*::after{box-sizing:border-box}
:root{--font:"Inter","SF Pro Text",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;--t:160ms cubic-bezier(.2,.7,.3,1)}
html[data-theme="dark"]{
  --bg:#070A0F;--surface:#0F1620;--surface-2:#131C27;--border:rgba(255,255,255,.08);--border-2:rgba(255,255,255,.14);
  --text:#E8EFF7;--text-2:#9BAABC;--text-3:#7C8CA0;--accent:#4C8DFF;--accent-soft:rgba(76,141,255,.14);
  --danger:#FB7185;--danger-soft:rgba(251,113,133,.12);
  --grid:rgba(255,255,255,.035);--glow1:rgba(76,141,255,.18);
  color-scheme:dark;
}
html[data-theme="light"]{
  --bg:#F5F7FA;--surface:#FFFFFF;--surface-2:#F7F9FC;--border:#E4EAF2;--border-2:#D3DDEA;
  --text:#0E1A2B;--text-2:#4B5C70;--text-3:#59687A;--accent:#2563EB;--accent-soft:rgba(37,99,235,.08);
  --danger:#DC2626;--danger-soft:rgba(220,38,38,.08);
  --grid:rgba(15,26,43,.04);--glow1:rgba(37,99,235,.10);
  color-scheme:light;
}
html[data-style="tibosay"]{
  --bg:#FFF6E5;--surface:#FFFDF7;--surface-2:#F7EBD4;--border:rgba(79,56,29,.28);--border-2:#604F3E;
  --text:#26201A;--text-2:#5C5347;--text-3:#6B5F4F;--accent:#B13D17;--accent-soft:rgba(255,92,43,.14);
  --danger:#B13D17;--danger-soft:rgba(255,92,43,.14);
  --grid:rgba(96,79,62,.16);--glow1:rgba(255,216,77,.24);
  --tb-sun:#FFD84D;--tb-sun-h:#FFE070;--tb-ink:#604F3E;--tb-soft:rgba(79,56,29,.2);
  --tb-on-sun:#26201A;--tb-sh:2px 3px 0 rgba(66,48,31,.68),0 10px 24px rgba(68,49,24,.10);
  --tb-sm:1px 2px 0 rgba(66,48,31,.68);
  color-scheme:light;
}
html[data-style="tibosay"][data-theme="dark"]{
  --bg:#17130F;--surface:#231E19;--surface-2:#2C251E;--border:hsla(35,81%,83%,.23);--border-2:#6E5C4B;
  --text:#F3E9D8;--text-2:#B9AD9B;--text-3:#A69987;--accent:#FF956F;--accent-soft:rgba(255,110,64,.18);
  --danger:#FF956F;--danger-soft:rgba(255,110,64,.18);
  --grid:rgba(243,233,216,.12);--glow1:rgba(217,167,56,.14);
  --tb-sun:#D9A738;--tb-sun-h:#E5B548;--tb-ink:#6E5C4B;--tb-soft:hsla(35,81%,83%,.15);
  --tb-on-sun:#17130F;--tb-sh:2px 3px 0 rgba(8,6,4,.78),0 10px 24px rgba(0,0,0,.32);
  --tb-sm:1px 2px 0 rgba(8,6,4,.78);
  color-scheme:dark;
}
html[data-style="neo"]{
  --bg:#F4EFE3;--surface:#FFFCF3;--surface-2:#F7F1E3;--border:#141210;--border-2:#141210;
  --text:#141210;--text-2:#4C463C;--text-3:#5E574B;--accent:#6B4EE6;--accent-soft:rgba(107,78,230,.16);
  --danger:#C2410C;--danger-soft:rgba(255,169,201,.38);
  --grid:rgba(20,18,16,.13);--glow1:transparent;
  --neo-edge:#141210;--neo-sh:#141210;--neo-hl:#F7E85B;--neo-cta:#6B4EE6;--neo-cta-ink:#FFFFFF;
  color-scheme:light;
}
html[data-style="neo"][data-theme="dark"]{
  --bg:#131118;--surface:#1E1B26;--surface-2:#272334;--border:#E9E1CF;--border-2:#E9E1CF;
  --text:#F6F1E4;--text-2:#C7BEAE;--text-3:#A59C8D;--accent:#B49BFF;--accent-soft:rgba(139,110,255,.22);
  --danger:#FF8FA3;--danger-soft:rgba(255,143,163,.16);
  --grid:rgba(233,225,207,.16);--glow1:transparent;
  --neo-edge:#E9E1CF;--neo-sh:#7C5CFF;--neo-hl:#4B3399;--neo-cta:#F7E85B;--neo-cta-ink:#141210;
  color-scheme:dark;
}
body{margin:0;min-height:100vh;min-height:100dvh;background:var(--bg);color:var(--text);font-family:var(--font);font-size:14px;-webkit-font-smoothing:antialiased;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 24px 86px;position:relative;overflow-x:hidden;overflow-y:auto}
body::before{content:'';position:fixed;inset:0;background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:44px 44px;mask-image:radial-gradient(circle at 50% 40%,#000 0%,transparent 78%);-webkit-mask-image:radial-gradient(circle at 50% 40%,#000 0%,transparent 78%)}
body::after{content:'';position:fixed;width:900px;height:900px;left:50%;top:-420px;transform:translateX(-50%);background:radial-gradient(circle,var(--glow1),transparent 62%);pointer-events:none}
.wrap{position:relative;z-index:1;width:100%;max-width:400px}
.card{background:var(--surface);border:1px solid var(--border);border-radius:18px;padding:30px 28px 24px;box-shadow:0 30px 70px -40px rgba(0,0,0,.85)}
html[data-theme="light"] .card{box-shadow:0 24px 60px -34px rgba(15,26,43,.28)}
/* 头部（logo / 品牌 / 标题 / 说明）居中，表单区保持左对齐——
   标签与输入框左对齐才好扫读，把整张卡片都居中反而更难填 */
.hd{text-align:center}
.mark{width:44px;height:44px;border-radius:13px;display:grid;place-items:center;color:#fff;background:linear-gradient(160deg,#5F9BFF,#2F6BE8);box-shadow:0 10px 24px -10px rgba(76,141,255,.95);margin:0 auto 16px}
h1{font-size:20px;font-weight:650;letter-spacing:-.025em;margin:0 0 7px}
.brand{font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);margin-bottom:7px}
.sub{font-size:12.5px;color:var(--text-2);line-height:1.6;margin:0 auto 22px;text-wrap:pretty}
label.fl{display:block;font-size:12px;color:var(--text-2);margin-bottom:7px;font-weight:500}
.input{display:flex;align-items:center;gap:9px;height:42px;padding:0 12px;border-radius:10px;border:1px solid var(--border-2);background:var(--surface-2);transition:border-color var(--t),box-shadow var(--t)}
.input svg{color:var(--text-3);flex:none}
.input input{flex:1;min-width:0;background:none;border:0;outline:0;font-size:14px;color:var(--text)}
.input input::placeholder{color:var(--text-3)}
input[type="password"]::-ms-reveal,input[type="password"]::-ms-clear{display:none}
input::-webkit-credentials-auto-fill-button{display:none!important;visibility:hidden;pointer-events:none}
.input:focus-within{border-color:rgba(76,141,255,.6);box-shadow:0 0 0 3px var(--accent-soft)}
.input.err{border-color:rgba(251,113,133,.6);box-shadow:0 0 0 3px var(--danger-soft)}
.eye{width:26px;height:26px;display:grid;place-items:center;border-radius:6px;color:var(--text-3);flex:none;background:none;border:0;padding:0;cursor:pointer}
.eye:hover{color:var(--text);background:var(--surface-3,rgba(128,128,128,.12))}
.msg{display:none;align-items:center;gap:6px;font-size:12px;color:var(--danger);margin-top:8px}
.msg.on{display:flex}
button.submit{width:100%;height:42px;margin-top:18px;border:1px solid #3C7CF5;border-radius:10px;background:linear-gradient(180deg,#5A97FF,#3C7CF5);color:#fff;font:inherit;font-weight:600;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 12px 26px -14px rgba(76,141,255,1);transition:filter var(--t)}
button.submit:hover{filter:brightness(1.07)}
button.submit[disabled]{opacity:.7;cursor:default}
.foot{margin-top:20px;padding-top:16px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:center;gap:8px;font-size:11.5px;color:var(--text-3);flex-wrap:wrap}
.foot .sep{padding-left:9px;border-left:1px solid var(--border-2)}
.foot a{color:var(--text-2);text-decoration:none}
.foot a:hover{color:var(--text)}
.theme-bar{position:fixed;top:16px;right:16px;z-index:5;display:inline-flex;align-items:center;gap:6px}
.theme-switch{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;border:1px solid var(--border-2);background:var(--surface);box-shadow:0 6px 18px -10px rgba(0,0,0,.35)}
.theme-switch button{height:28px;padding:0 10px;border:0;border-radius:999px;background:transparent;color:var(--text-2);font:inherit;font-size:12px;font-weight:550;cursor:pointer;transition:background var(--t),color var(--t)}
.theme-switch button:hover{color:var(--text)}
.theme-switch button.on{background:var(--surface-2);color:var(--text);font-weight:650;box-shadow:inset 0 0 0 1px var(--border)}
.mode-btn{width:34px;height:34px;border-radius:999px;border:1px solid var(--border-2);background:var(--surface);color:var(--text-2);display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 18px -10px rgba(0,0,0,.35);transition:background var(--t),color var(--t),transform .14s}
.mode-btn:hover{color:var(--text)}
.mode-btn .moon{display:none}
html[data-theme="dark"] .mode-btn .moon{display:block}
html[data-theme="dark"] .mode-btn .sun{display:none}
html[data-style="tibosay"] body{font-family:"SF Pro Rounded","Hiragino Maru Gothic ProN","PingFang SC","Microsoft YaHei",sans-serif}
html[data-style="tibosay"] body::before{background-image:radial-gradient(var(--grid) 1px,transparent 1.3px);background-size:18px 18px;mask-image:none;-webkit-mask-image:none}
html[data-style="tibosay"] .card{border:1.5px solid var(--tb-ink);border-radius:16px;box-shadow:var(--tb-sh)}
html[data-style="tibosay"] .mark{background:linear-gradient(160deg,#FF7A45,#FF5C2B);border:1.5px solid var(--tb-ink);box-shadow:var(--tb-sm)}
html[data-style="tibosay"] .input{border:1.5px solid var(--border);background:var(--bg);border-radius:11px}
html[data-style="tibosay"] .input:focus-within{border-color:#FF5C2B;box-shadow:0 0 0 3px rgba(255,92,43,.18)}
html[data-style="tibosay"] button.submit{background:var(--tb-sun);color:var(--tb-on-sun);border:1.5px solid var(--tb-ink);border-radius:999px;box-shadow:var(--tb-sm);transition:transform .14s,box-shadow .14s,background .14s}
html[data-style="tibosay"] button.submit:hover{filter:none;background:var(--tb-sun-h);transform:translateY(-1px)}
html[data-style="tibosay"] button.submit:active{transform:translate(1px,2px);box-shadow:none}
html[data-style="tibosay"] .foot{border-top:1px dashed var(--tb-soft)}
html[data-style="tibosay"] .theme-switch,html[data-style="tibosay"] .mode-btn{border:1.5px solid var(--tb-ink);background:var(--surface);box-shadow:var(--tb-sm)}
html[data-style="tibosay"] .theme-switch button.on{background:var(--tb-sun);color:var(--tb-on-sun);box-shadow:none}
html[data-style="tibosay"] .mode-btn:hover{background:var(--tb-sun);color:var(--tb-on-sun)}
html[data-style="neo"] body::before{background-image:radial-gradient(var(--grid) 1px,transparent 1.4px);background-size:16px 16px;mask-image:none;-webkit-mask-image:none}
html[data-style="neo"] .card{border:2px solid var(--neo-edge);border-radius:16px;box-shadow:5px 5px 0 var(--neo-sh)}
html[data-style="neo"] .mark{background:var(--neo-cta);color:var(--neo-cta-ink);border:2px solid var(--neo-edge);box-shadow:3px 3px 0 var(--neo-sh)}
html[data-style="neo"] .input{border:1.5px solid var(--neo-edge);background:var(--bg);border-radius:10px}
html[data-style="neo"] button.submit{background:var(--neo-cta);color:var(--neo-cta-ink);border:2px solid var(--neo-edge);border-radius:10px;box-shadow:3px 3px 0 var(--neo-sh);font-weight:700;transition:transform .14s,box-shadow .14s}
html[data-style="neo"] button.submit:hover{filter:none;transform:translate(-1px,-1px);box-shadow:4px 4px 0 var(--neo-sh)}
html[data-style="neo"] .theme-switch,html[data-style="neo"] .mode-btn{border:2px solid var(--neo-edge);background:var(--surface);box-shadow:3px 3px 0 var(--neo-sh);border-radius:10px}
html[data-style="neo"] .theme-switch button{border-radius:7px}
html[data-style="neo"] .theme-switch button.on{background:var(--neo-hl);color:var(--text);box-shadow:none}
html[data-style="neo"][data-theme="light"] .theme-switch button.on{color:#141210}
html[data-style="neo"][data-theme="dark"] .theme-switch button.on{color:#FFFDF5}
.brandline{position:fixed;bottom:20px;left:0;right:0;text-align:center;font-size:11px;color:var(--text-3);z-index:1}
.spinner{width:15px;height:15px;border-radius:50%;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;animation:spin .7s linear infinite}
html[data-style="tibosay"] .spinner,html[data-style="neo"][data-theme="dark"] .spinner{border-color:rgba(23,19,15,.28);border-top-color:#17130F}
@keyframes spin{to{transform:rotate(360deg)}}
.shake{animation:shake .32s}
@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
@media(max-width:420px){.card{padding:24px 20px 20px}.theme-bar{top:10px;right:10px;gap:5px}.theme-switch button{height:26px;padding:0 8px;font-size:11.5px}.mode-btn{width:32px;height:32px}}
@media(max-height:620px){body{justify-content:flex-start;padding:56px 20px 24px}.site-foot.fixed{position:static;margin-top:20px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

const SHIELD = '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>';
const LOCK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
const EYE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg>';
const ALERT = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>';
const MOON = '<svg class="moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
const SUN = '<svg class="sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>';

export function renderLogin(title, action, errorMessage) {
  const isAdmin = String(action).indexOf('admin') !== -1;
  const err = errorMessage ? String(errorMessage) : '';

  return '<!DOCTYPE html>\n<html lang="zh-CN" data-style="tibosay" data-theme="light">\n<head>\n' +
    '<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '<meta name="color-scheme" content="light dark">\n' +
    '<title>' + escapeHtml(title) + ' · DSMC</title>\n' +
    FAVICON_LINK + THEME_COLOR_META +
    '<script>try{var S={"tibosay":1,"neo":1,"modern":1},s=localStorage.getItem("dsmc-style"),t=localStorage.getItem("dsmc-theme")||localStorage.getItem("dk-theme");if(!S[s]){var lg=localStorage.getItem("dsmc-market-theme");if(t==="tibosay"){s="tibosay";t="light";}else if(lg==="neo"){s="neo";if(t!=="dark")t="light";}else if(lg==="tibosay"){s="tibosay";if(t!=="dark")t="light";}else if(lg==="dark"){s="modern";t="dark";}else if(lg==="light"){s="modern";t="light";}else{s="tibosay";}}if(t!=="light"&&t!=="dark")t="light";document.documentElement.dataset.style=s;document.documentElement.dataset.theme=t;var cs=document.querySelector("meta[name=color-scheme]");if(cs)cs.setAttribute("content",t);}catch(e){}</script>\n' +
    '<style>' + LOGIN_CSS + FOOTER_CSS + '</style>\n</head>\n<body>\n' +
    '<div class="theme-bar">' +
      '<div class="theme-switch" id="themeSwitch" role="group" aria-label="选择主题风格">' +
        '<button type="button" data-style-set="tibosay" aria-pressed="true">暖纸</button>' +
        '<button type="button" data-style-set="neo" aria-pressed="false">波普</button>' +
        '<button type="button" data-style-set="modern" aria-pressed="false">简约</button>' +
      '</div>' +
      '<button type="button" class="mode-btn" id="modeBtn" title="切换白天/黑夜" aria-label="切换白天/黑夜">' + SUN + MOON + '</button>' +
    '</div>' +
    '<div class="wrap"><div class="card" id="card">' +
      '<div class="hd">' +
        '<div class="mark" aria-hidden="true">' + SHIELD + '</div>' +
        '<div class="brand">DSMC</div>' +
        '<h1>' + escapeHtml(title) + '</h1>' +
        '<p class="sub">' + (isAdmin ? '输入管理员密码，管理 API 密钥与域名信息。' : '输入访问密码，查看所有账户的域名状态与到期提醒。') + '</p>' +
      '</div>' +
      '<form method="POST" action="' + escapeHtml(action) + '" id="form">' +
        '<label class="fl" for="pwd">' + (isAdmin ? '管理员密码' : '访问密码') + '</label>' +
        '<div class="input' + (err ? ' err' : '') + '" id="inputWrap">' + LOCK +
          '<input id="pwd" name="password" type="password" placeholder="' + (isAdmin ? '请输入管理员密码' : '请输入访问密码') + '" autocomplete="current-password" autofocus required>' +
          '<button type="button" class="eye" id="eye" aria-label="显示密码">' + EYE + '</button>' +
        '</div>' +
        '<div class="msg' + (err ? ' on' : '') + '" id="msg" role="alert" aria-live="assertive">' + ALERT + '<span id="msgText">' + escapeHtml(err || '密码不正确，请重试') + '</span></div>' +
        '<button class="submit" id="submit" type="submit">登录</button>' +
      '</form>' +
      '<div class="foot">' + LOCK +
        '<span>密码通过 HMAC 签名 Cookie 校验</span>' +
        '<a class="sep" href="' + (isAdmin ? '/' : '/admin') + '">' + (isAdmin ? '返回首页' : '管理员登录') + '</a>' +
      '</div>' +
    '</div></div>' +
    footerHtml({ fixed: true }) +
    '<script>\n' +
    'var root=document.documentElement;\n' +
    'var sw=document.getElementById("themeSwitch");\n' +
    'var modeBtn=document.getElementById("modeBtn");\n' +
    'var csMeta=document.querySelector("meta[name=color-scheme]");\n' +
    'function applyLoginTheme(s,t,persist){if(s!=="tibosay"&&s!=="neo"&&s!=="modern")s="tibosay";if(t!=="light"&&t!=="dark")t="light";root.dataset.style=s;root.dataset.theme=t;if(csMeta)csMeta.setAttribute("content",t);if(sw)Array.prototype.forEach.call(sw.querySelectorAll("[data-style-set]"),function(b){var on=b.getAttribute("data-style-set")===s;b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on));});if(modeBtn){var lb=t==="dark"?"切换到白天模式":"切换到黑夜模式";modeBtn.setAttribute("aria-label",lb);modeBtn.title=lb;}if(persist){try{localStorage.setItem("dsmc-style",s);localStorage.setItem("dsmc-theme",t);localStorage.setItem("dk-theme",t);}catch(e){}}}\n' +
    'applyLoginTheme(root.dataset.style||"tibosay",root.dataset.theme||"light",false);\n' +
    'if(sw)sw.addEventListener("click",function(e){var b=e.target.closest("[data-style-set]");if(b)applyLoginTheme(b.getAttribute("data-style-set"),root.dataset.theme||"light",true);});\n' +
    'if(modeBtn)modeBtn.addEventListener("click",function(){applyLoginTheme(root.dataset.style||"tibosay",root.dataset.theme==="dark"?"light":"dark",true);});\n' +
    'window.addEventListener("storage",function(e){if(e.key==="dsmc-style"&&e.newValue)applyLoginTheme(e.newValue,root.dataset.theme||"light",false);if(e.key==="dsmc-theme"&&e.newValue)applyLoginTheme(root.dataset.style||"tibosay",e.newValue,false);});\n' +
    'var pwd=document.getElementById("pwd");\n' +
    'var eye=document.getElementById("eye");\n' +
    'eye.addEventListener("click",function(){var show=pwd.type==="password";pwd.type=show?"text":"password";eye.setAttribute("aria-label",show?"隐藏密码":"显示密码");pwd.focus();});\n' +
    'var wrap=document.getElementById("inputWrap");\n' +
    'var msg=document.getElementById("msg");\n' +
    'var msgText=document.getElementById("msgText");\n' +
    'pwd.addEventListener("input",function(){wrap.classList.remove("err");if(!msg.dataset.server)msg.classList.remove("on");});\n' +
    'var form=document.getElementById("form");\n' +
    'form.addEventListener("submit",function(e){if(!pwd.value.trim()){e.preventDefault();wrap.classList.add("err");msgText.textContent="请输入密码";msg.classList.add("on");document.getElementById("card").classList.add("shake");setTimeout(function(){document.getElementById("card").classList.remove("shake");},360);pwd.focus();return;}var s=document.getElementById("submit");s.disabled=true;s.innerHTML=\'<span class="spinner"></span> 正在验证…\';});\n' +
    'if(msg.classList.contains("on"))msg.dataset.server="1";\n' +
    '</script>\n</body>\n</html>';
}
