// 概览页的「精选域名」模块 + 顶栏的「查看米表」入口。
//
// 这两处都容易出「看起来有、其实没数据」的错：模块读的是米表配置，
// 入口是纯静态链接。所以断言要落在"内容真的渲染出来了"上，而不是
// "标题字面出现过"。
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDomains, buildStats } from '../src/ui/data.js';
import { overviewView, expiringView } from '../src/ui/views.js';
import { renderPage } from '../src/ui/shell.js';

const PROJECT = {
  NAME: 'DSMC',
  FULL_NAME: 'Domain Status Manager for Cloudflare',
  DESCRIPTION: '域名状态管理',
  GITHUB: '',
  COMMUNITY: '',
  LICENSE: 'MIT'
};

function domainsOf() {
  return normalizeDomains([
    { name: 'abc.com', registrationDate: '2021-03-04', expirationDate: '2028-03-04' },
    { name: 'xyz.net', registrationDate: '2022-01-01', expirationDate: '2027-01-01' }
  ]);
}

function makeModel(market, isAdmin = true) {
  const domains = domainsOf();
  return { domains, stats: buildStats(domains), isAdmin, market };
}

const MARKET = {
  enabled: true,
  entries: [
    { name: 'abc.com', priceType: 'fixed', price: 699, category: '品牌', description: '三字母', featured: false, order: 0 },
    { name: 'xyz.net', priceType: 'inquire', price: 0, category: '工具', description: '好记又短', featured: true, order: 0 }
  ]
};

describe('overviewView 精选域名', () => {
  it('米表启用了就列出勾选的域名，精品排在前面', () => {
    const html = overviewView(makeModel(MARKET));

    assert.ok(html.includes('精选域名'));
    assert.ok(html.includes('abc') && html.includes('xyz'));
    assert.ok(html.indexOf('xyz') < html.indexOf('abc'), '精品应排在普通条目之前');
  });

  it('报价与卖点都在，面议不会显示成 ¥ 0', () => {
    const html = overviewView(makeModel(MARKET));

    assert.ok(html.includes('¥ 699'));
    assert.ok(html.includes('价格面议'));
    assert.ok(!html.includes('¥ 0'), '面议不该渲染成 ¥ 0');
    assert.ok(html.includes('三字母'));
    assert.ok(html.includes('好记又短'));
  });

  it('到期日从域名列表里取，不是米表自己存一份', () => {
    const html = overviewView(makeModel(MARKET));
    assert.ok(html.includes('2028-03-04'));
  });

  it('模块里带一个去公开米表的入口', () => {
    const html = overviewView(makeModel(MARKET));
    assert.ok(html.includes('href="/market"'));
  });

  it('米表没启用时整块不出现', () => {
    const html = overviewView(makeModel({ enabled: false, entries: MARKET.entries }));
    assert.ok(!html.includes('精选域名'));
  });

  it('条目为空时不渲染一个空模块', () => {
    const html = overviewView(makeModel({ enabled: true, entries: [] }));
    assert.ok(!html.includes('精选域名'));
  });

  it('没有 market 数据时也不崩（访客与未配置两种情况都会走到）', () => {
    const html = overviewView(makeModel(null));
    assert.ok(!html.includes('精选域名'));
    assert.ok(html.includes('需要关注'), '其余模块应照常渲染');
  });

  it('访客也能看到精选域名 —— 米表本来就对所有人公开', () => {
    const html = overviewView(makeModel(MARKET, false));
    assert.ok(html.includes('精选域名'));
  });
});

describe('顶栏的米表入口', () => {
  const page = isAdmin => renderPage({
    ...makeModel(MARKET, isAdmin),
    version: '2.8.5',
    project: PROJECT,
    freeDomains: [],
    accounts: [],
    accountSource: 'none',
    dnsheCredentials: [],
    dnsheEnv: { hasKey: false, hasSecret: false },
    settings: {},
    notify: { enabled: false, rules: {}, channels: [] },
    notifyState: null,
    notifyTypes: [],
    authEnabled: true
  });

  it('管理员看得到「查看米表」，且指向 /market', () => {
    const html = page(true);
    assert.ok(html.includes('查看米表'));
    assert.ok(html.includes('href="/market"'));
  });

  it('访客也看得到 —— 买家登录进来就是为了看报价', () => {
    const html = page(false);
    assert.ok(html.includes('查看米表'));
  });

  it('入口在「添加域名」之后，不是挤在搜索那一堆图标里', () => {
    const html = page(true);
    assert.ok(html.indexOf('添加域名') < html.indexOf('查看米表'));
  });

  it('新开窗口：点一下不该把面板丢掉', () => {
    const html = page(true);
    const i = html.indexOf('查看米表');
    const tag = html.slice(html.lastIndexOf('<a', i), i);
    assert.ok(tag.includes('target="_blank"'), '缺少 target=_blank：' + tag);
  });
});

/* ---------------- 布局：访客没有账户卡 ---------------- */

// 概览是三列网格。访客看不到账户卡，那一格就空着 —— 一块 1/3 宽的空洞
// 比图表本身更显眼。所以访客下「到期分布」要跨满整行
describe('概览布局：访客没有账户卡', () => {
  const expiryCardTag = isAdmin => {
    const html = overviewView(makeModel(MARKET, isAdmin));
    const at = html.indexOf('到期分布');
    assert.ok(at > 0, '没找到到期分布这一块');
    const open = html.lastIndexOf('<section', at);
    return html.slice(open, html.indexOf('>', open) + 1);
  };

  it('访客的到期分布跨满整行', () => {
    const tag = expiryCardTag(false);
    assert.ok(tag.includes('span3'), '访客下应独占整行，实际：' + tag);
  });

  it('管理员的到期分布仍是 2/3，右边留给账户卡', () => {
    const tag = expiryCardTag(true);
    assert.ok(tag.includes('span2'), '管理员下应留出账户卡的位置，实际：' + tag);
    assert.ok(!tag.includes('span3'), '管理员下不该跨满整行');
  });
});

/* ---------------- 侧栏分组标题 ---------------- */

describe('侧栏分组标题', () => {
  const page = isAdmin => renderPage({
    ...makeModel(MARKET, isAdmin),
    version: '2.8.7',
    project: PROJECT,
    freeDomains: [],
    accounts: [],
    accountSource: 'none',
    dnsheCredentials: [],
    dnsheEnv: { hasKey: false, hasSecret: false },
    settings: {},
    notify: { enabled: false, rules: {}, channels: [] },
    notifyState: null,
    notifyTypes: [],
    authEnabled: true
  });

  it('访客看不到「管理」分组标题 —— 那四项全被隐藏了，只剩标题挂着', () => {
    const html = page(false);
    assert.ok(!html.includes('>管理</div>'), '访客侧栏不该出现管理分组');
    // 其余两个分组标题照常
    assert.ok(html.includes('>工作台</div>'));
    assert.ok(html.includes('>项目</div>'));
  });

  it('管理员仍然看得到「管理」分组', () => {
    const html = page(true);
    assert.ok(html.includes('>管理</div>'));
    assert.ok(html.includes('>设置</span>') || html.includes('设置'));
  });

  it('默认暖纸手账白天，侧栏提供三主题 + 日夜切换，顶栏窄屏菜单同步支持', () => {
    const html = page(true);
    assert.match(html, /<html lang="zh-CN" data-style="tibosay" data-theme="light">/);
    assert.match(html, /class="btn ghost icon topbar-theme"[^>]*data-action="toggle-theme"/);
    assert.match(html, /id="topbarThemeMenu"/);
    assert.match(html, /data-style-set="tibosay"/);
    assert.match(html, /data-style-set="neo"/);
    assert.match(html, /data-style-set="modern"/);
    assert.match(html, /data-theme-set="light"/);
    assert.match(html, /data-theme-set="dark"/);
    assert.match(html, /暖纸手账/);
    assert.match(html, /复古波普/);
    assert.match(html, /现代简约/);
  });
});

describe('概览与续费表：列头与数据列严格对齐', () => {
  const soonDomains = normalizeDomains([
    { name: 'soon.com', registrar: 'Cloudflare', registrationDate: '2022-01-01', expirationDate: '2026-12-25' }
  ]);
  const model = { domains: soonDomains, stats: buildStats(soonDomains), isAdmin: true, market: null };

  for (const [label, renderFn] of [['概览需要关注表', overviewView], ['续费表', expiringView]]) {
    it(`${label} 表头与行单元格同为 6 列，包含注册商并标有 domain-table`, () => {
      const html = renderFn(model);
      const tbl = html.match(/<table class="table domain-table">([\s\S]*?)<\/table>/);
      assert.ok(tbl, `${label} 缺少 .domain-table`);
      const thead = tbl[1].match(/<thead><tr>([\s\S]*?)<\/tr><\/thead>/)[1];
      const firstRow = tbl[1].match(/<tr class="row"[\s\S]*?<\/tr>/)[0];
      const thCount = (thead.match(/<th\b/g) || []).length;
      const tdCount = (firstRow.match(/<td\b/g) || []).length;
      assert.equal(thCount, 6, `${label} 表头应为 6 列`);
      assert.equal(tdCount, 6, `${label} 数据行应为 6 列`);
      assert.ok(thead.includes('注册商'), `${label} 表头应包含注册商列`);
    });
  }
});
