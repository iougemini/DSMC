// 页面外壳：head / 侧栏 / 顶栏 / 视图容器 / 抽屉 / 弹窗 / 数据注入
import { icon } from './icons.js';
import { CSS } from './styles.js';
import { escapeHtml, safeJson } from './data.js';
import { FAVICON_LINK, THEME_COLOR_META } from './favicon.js';
import {
  overviewView, domainsView, expiringView, accountsView,
  marketView, settingsView, notifyView, aboutView
} from './views.js';
import { formsHtml } from './forms.js';
import { clientScript } from './client.js';
import { FOOTER_CSS, footerHtml } from './footer.js';

const esc = escapeHtml;

function navItem(view, iconName, label, badge, active) {
  return '<button class="nav-item' + (active ? ' active' : '') + '" data-view-link="' + view + '">' +
    icon(iconName, 17) + '<span>' + label + '</span>' +
    (badge !== null && badge !== undefined ? '<em class="badge' + (view === 'expiring' && badge > 0 ? ' warn' : '') + '">' + badge + '</em>' : '') +
    '</button>';
}

export function renderPage(model) {
  const { domains, stats, isAdmin, version, project, freeDomains } = model;
  const alertCount = stats.expiring + stats.expired;
  const title = project.NAME + ' · ' + project.FULL_NAME;
  // 没设访问密码时前台是公开的，没有"登录"可退；管理员页永远有会话可退
  const showLogout = isAdmin || Boolean(model.authEnabled);
  const logoutHref = isAdmin ? '/admin-logout' : '/logout';

  const head = '<!DOCTYPE html>\n<html lang="zh-CN" data-style="tibosay" data-theme="light">\n<head>\n' +
    '<meta charset="UTF-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '<meta name="color-scheme" content="light dark">\n' +
    '<meta name="description" content="' + esc(project.DESCRIPTION) + '">\n' +
    '<title>' + (isAdmin ? '管理后台' : '域名监控') + ' · ' + esc(title) + '</title>\n' +
    FAVICON_LINK + THEME_COLOR_META +
    '<script>try{var S={"tibosay":1,"neo":1,"modern":1},s=localStorage.getItem("dsmc-style"),t=localStorage.getItem("dsmc-theme")||localStorage.getItem("dk-theme");if(!S[s]){var lg=localStorage.getItem("dsmc-market-theme");if(t==="tibosay"){s="tibosay";t="light";}else if(lg==="neo"){s="neo";if(t!=="dark")t="light";}else if(lg==="tibosay"){s="tibosay";if(t!=="dark")t="light";}else if(lg==="dark"){s="modern";t="dark";}else if(lg==="light"){s="modern";t="light";}else{s="tibosay";}}if(t!=="light"&&t!=="dark")t="light";document.documentElement.dataset.style=s;document.documentElement.dataset.theme=t;var cs=document.querySelector("meta[name=color-scheme]");if(cs)cs.setAttribute("content",t);}catch(e){}</script>\n' +
    '<style>' + CSS + FOOTER_CSS + '</style>\n</head>\n<body>\n';

  const rail = '<div class="app">' +
    '<aside class="rail">' +
      '<div class="brand" title="' + esc(project.FULL_NAME) + '"><span class="mark">' + icon('shield', 17) + '</span>' +
        '<div><b>' + esc(project.NAME) + '</b><small>v' + esc(version) + '</small></div></div>' +
      '<div class="nav-label">工作台</div>' +
      navItem('overview', 'grid', '概览', null, true) +
      navItem('domains', 'globe', '域名', stats.total, false) +
      navItem('expiring', 'clock', '续费', alertCount, false) +
      // 「管理」这个分组标题只在管理员下出现。访客那四项全被隐藏后，
      // 只剩一个孤零零的分组标题挂着，看着像导航加载失败
      (isAdmin ? '<div class="nav-label">管理</div>' : '') +
      // 账户页只有管理员能看：访客看到的不只是"只读"，而是账户标签、Cloudflare
      // 用户名和 Token 掩码 —— 这些不该出现在一个只读视图里
      (isAdmin ? navItem('accounts', 'layers', '账户', null, false) : '') +
      (isAdmin ? navItem('market', 'tag', '米表', null, false) : '') +
      (isAdmin ? navItem('notify', 'bell', '通知', null, false) : '') +
      (isAdmin ? navItem('settings', 'sliders', '设置', null, false) : '') +
      '<div class="nav-label">项目</div>' +
      navItem('about', 'info', '关于', null, false) +
      '<div class="rail-foot">' +
        '<div class="style-toggle" role="group" aria-label="主题风格切换">' +
          '<button data-style-set="tibosay" class="on" aria-pressed="true">暖纸</button>' +
          '<button data-style-set="neo" aria-pressed="false">波普</button>' +
          '<button data-style-set="modern" aria-pressed="false">简约</button>' +
        '</div>' +
        '<div class="theme-toggle" role="group" aria-label="明暗模式切换">' +
          '<button data-theme-set="light" class="on" aria-pressed="true">' + icon('sun', 13) + '白天</button>' +
          '<button data-theme-set="dark" aria-pressed="false">' + icon('moon', 13) + '黑夜</button>' +
        '</div>' +
        '<div class="user"><span class="avatar">' + (isAdmin ? 'A' : 'G') + '</span>' +
          '<div><b>' + (isAdmin ? '管理员' : '访客') + '</b><small>' + (isAdmin ? '可编辑' : '只读') + '</small></div></div>' +
      '</div>' +
    '</aside>';

  // 有域名没查完时给一条明确说明。用户看到"查询中"的徽标不至于以为是坏了，
  // 也知道点一下就能拿到完整结果
  const pendingNote = model.pending > 0
    ? '<div class="callout info" id="pendingNote" style="margin-bottom:14px;align-items:flex-start">' + icon('refresh', 16) +
        '<div style="flex:1;min-width:0"><b>' + model.pending + ' 个域名正在后台查询</b><br>' +
        '为了不让页面一直等，这里先显示已缓存的数据；其余的在后台继续查，稍后重新加载即可看到完整结果。</div>' +
        '<button class="btn sm" data-action="reload-page" style="flex:none">重新加载</button>' +
      '</div>'
    : '';

  const topbar = '<div class="main">' +
    '<header class="topbar">' +
      '<div><h1 id="pageTitle">概览</h1><p id="pageSub">全部账户 · 共 ' + stats.total + ' 个域名</p></div>' +
      '<div class="topbar-actions">' +
        '<div class="theme-pop" id="topbarThemePop">' +
          '<button class="btn ghost icon topbar-theme" data-action="toggle-theme" aria-haspopup="menu" aria-expanded="false" aria-controls="topbarThemeMenu" title="切换主题与明暗" aria-label="切换主题与明暗">' +
            '<span class="book">' + icon('book', 15) + '</span><span class="spark">' + icon('spark', 15) + '</span><span class="layers">' + icon('layers', 15) + '</span></button>' +
          '<div class="theme-menu" id="topbarThemeMenu" role="menu" aria-label="选择主题与明暗" hidden>' +
            '<div class="theme-menu-hd">主题风格</div>' +
            '<button type="button" class="theme-opt on" role="menuitemradio" data-style-set="tibosay" aria-checked="true"><span class="sw sw-tibo" aria-hidden="true"></span><span>暖纸手账</span></button>' +
            '<button type="button" class="theme-opt" role="menuitemradio" data-style-set="neo" aria-checked="false"><span class="sw sw-neo" aria-hidden="true"></span><span>复古波普</span></button>' +
            '<button type="button" class="theme-opt" role="menuitemradio" data-style-set="modern" aria-checked="false"><span class="sw sw-modern" aria-hidden="true"></span><span>现代简约</span></button>' +
            '<div class="theme-menu-sep"></div>' +
            '<div class="theme-menu-mode" role="group" aria-label="明暗模式">' +
              '<button type="button" data-theme-set="light" class="on" aria-pressed="true">' + icon('sun', 13) + '白天</button>' +
              '<button type="button" data-theme-set="dark" aria-pressed="false">' + icon('moon', 13) + '黑夜</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<button class="btn ghost icon" data-action="focus-search" title="搜索域名（/）" aria-label="搜索域名">' + icon('search', 16) + '</button>' +
        (isAdmin ? '<button class="btn icon" data-action="manual-query" title="手动 WHOIS 查询" aria-label="手动 WHOIS 查询">' + icon('globe', 16) + '</button>' : '') +
        (isAdmin ? '<button class="btn icon" id="btnRefresh" data-action="refresh-all" title="刷新全部" aria-label="刷新全部">' + icon('refresh', 16) + '</button>' : '') +
        (isAdmin ? '<button class="btn primary" id="btnAdd" data-action="add-domain">' + icon('plus', 15) + '添加域名</button>' : '') +
        // 米表入口对所有登录用户开放：访客本来就是买家，看得到报价才有意义。
        // 新开窗口 —— 点一下就去另一个标签页，面板这边的筛选和滚动位置都还在
        '<a class="btn ghost" id="btnMarket" href="/market" target="_blank" rel="noopener" title="打开公开米表" aria-label="查看米表">' + icon('tag', 15) + '查看米表</a>' +
        (showLogout ? '<a class="btn icon" href="' + logoutHref + '" title="退出登录" aria-label="退出登录">' + icon('logout', 16) + '</a>' : '') +
      '</div>' +
    '</header>' +
    '<div class="content">' +
      pendingNote +
      '<section data-view="overview">' + overviewView(model) + '</section>' +
      '<section data-view="domains" hidden>' + domainsView(model) + '</section>' +
      '<section data-view="expiring" hidden>' + expiringView(model) + '</section>' +
      (isAdmin ? '<section data-view="accounts" hidden>' + accountsView(model) + '</section>' : '') +
      (isAdmin ? '<section data-view="market" hidden>' + marketView(model) + '</section>' : '') +
      (isAdmin ? '<section data-view="notify" hidden>' + notifyView(model) + '</section>' : '') +
      (isAdmin ? '<section data-view="settings" hidden>' + settingsView(model) + '</section>' : '') +
      '<section data-view="about" hidden>' + aboutView(model) + '</section>' +
    '</div>' +
    // 友链是全站页脚的一部分：公开页、访客面板、管理员面板长得一样。
    // model.market 可能为空（没读配置的场景），退化成不渲染这一排
    footerHtml({
      version,
      project,
      friends: (model.market && model.market.friends) || [],
      providers: model.providers || []
    }) +
  '</div></div>';

  const overlays = '<div class="backdrop" id="backdrop" data-action="close-drawer"></div>' +    '<aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-label="域名详情"></aside>' +
    '<dialog class="modal" id="modal"></dialog>' +
    '<div class="bulkbar" id="bulkbar"></div>' +
    '<div class="toasts" id="toasts" aria-live="polite"></div>';

  const data = '<script type="application/json" id="dsmc-data">' + safeJson({
    admin: isAdmin,
    total: stats.total,
    freeDomains: (freeDomains || []).map(e => ({
      suffix: e.suffix,
      category: e.category,
      registrar: e.registrar,
      renew: e.renew,
      provider: e.provider,
      note: e.note,
      source: e.source,
      disabled: Boolean(e.disabled),
      lookup: e.lookup || null
    })),
    // 管理页数据：账户 / DNSHE 凭证 / 设置 / 通知渠道 —— 一律仅向管理员下发，
    // 访客页面没有这些视图，下发只会泄露内部 Webhook 域名、邮箱、自建代理与掩码凭证
    accounts: isAdmin ? (model.accounts || []) : [],
    market: isAdmin ? (model.market || null) : null,
    accountSource: isAdmin ? (model.accountSource || 'none') : 'none',
    dnshe: isAdmin ? (model.dnsheCredentials || []) : [],
    dnsheEnv: isAdmin ? (model.dnsheEnv || { hasKey: false, hasSecret: false }) : { hasKey: false, hasSecret: false },
    settings: isAdmin ? (model.settings || {}) : {},
    notify: isAdmin ? (model.notify || { enabled: false, rules: {}, channels: [] }) : { enabled: false, rules: {}, channels: [] },
    notifyState: isAdmin ? (model.notifyState || null) : null,
    notifyTypes: isAdmin ? (model.notifyTypes || []) : [],
    domains: domains.map(d => ({
      name: d.name, account: d.account, registrar: d.registrar,
      registrationDate: d.registrationDate, expirationDate: d.expirationDate,
      // 备注可能包含底价、预算或客户隐私，仅管理员可见
      nameServers: d.nameServers, notes: isAdmin ? d.notes : '', plan: d.plan,
      isCustom: d.isCustom, isFree: d.isFree, isPermanent: d.isPermanent, manuallyEdited: d.manuallyEdited,
      dataSource: d.dataSource || null, lookupError: d.lookupError || null,
      whoisError: d.whoisError || null,
      lookupStatus: d.lookupStatus || null,
      // 查询结论类别：抽屉要据此把「无接口」和「查询异常」的说明分开写，
      // 只带 status.label 的话文案只能取通用值
      probeState: d.probeState || null,
      // group 必须带出来：抽屉靠它区分"已暂停"与其他状态，缺了不会报错，
      // 只是 isSuspended 恒为 false，于是已暂停的域名仍然主推「标记已续费」
      status: {
        key: d.status.key,
        label: d.status.label,
        tone: d.status.tone,
        days: d.status.days,
        group: d.status.group
      },
      // 巡检结论。抽屉要显示 DNS 与注册局状态，字段必须在这一层显式带出来 ——
      // 视图读的是投影结果，漏一个字段不会报错，只会恒为 undefined
      health: d.health
        ? {
          level: d.health.level,
          dns: d.health.dns,
          dnsLabel: d.health.dnsLabel,
          registry: d.health.registry || null,
          checkedAt: d.health.checkedAt || null
        }
        : null
    }))
  }) + '</script>\n';

  const script = '<script>' + clientScript() + '</script>\n';

  return head + rail + topbar + overlays + formsHtml() + data + script + '</body>\n</html>';
}
