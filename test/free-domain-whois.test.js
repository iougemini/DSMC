import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { parseWhoisText, parseWhoisDate, FreeDomainLookup } from '../src/services/free-domain-lookup.js';
import { WhoisService } from '../src/services/whois.js';
import { FreeDomainManager } from '../src/managers/free-domain.js';
import { normalizeSuffixPayload } from '../src/handlers.js';
import {
  upsertEntry,
  dropEntry,
  loadFreeDomainEntries,
  saveFreeDomainEntries,
  invalidateFreeDomainConfig
} from '../src/managers/free-domain-store.js';

// whois.pp.ua 的真实响应（字段冒号后没有空格，这一点很容易解析错）
const PPUA_REGISTERED = `
Domain ID:1070071_PPUA-DRS
Domain Name:YUEDU.PP.UA
Created On:10-Oct-2022 06:55:49 UTC
Last Updated On:10-Sep-2026 05:12:23 UTC
Expiration Date:10-Oct-2027 06:55:49 UTC
Sponsoring Registrar:NIC.UA LLC (nic-mnt-cunic)
Status:serverDeleteProhibited
Registrant Name:Coleman Betty G
Admin Name:<not disclosed>
Name Server:JACK.NS.CLOUDFLARE.COM
Name Server:TEAGAN.NS.CLOUDFLARE.COM

`;

const PPUA_APEX = `
Domain ID:69013_UA-DRS
Domain Name:PP.UA
Created On:06-Nov-2009 11:56:47 UTC
Expiration Date:UNKNOWN
Sponsoring Registrar:Service Online LLC (root-mnt-cunic)
Status:ok
Name Server:NS1.UADNS.COM
`;

// whois.furry.box 的真实响应（HTTP 纯文本，字段冒号后有空格）
const FURRYBOX_REGISTERED = `% whois.furry.box
% Query: z.site.tv

Domain Name:      z.site.tv
Registry:         FurryBox
Suffix:           site.tv
Status:           active
Created:          2026-11-14 17:13:59 UTC
Expires:          2027-11-14 17:13:59 UTC
DNS Records:      0
Name Servers:     ns1.furrydns.com
                  ns2.furrydns.com
                  (FurryBox default)

Registrant:       not disclosed
% The owner has not opted in to WHOIS disclosure.

% Queried at 2026-11-17 04:18:42 UTC
% https://www.furry.box/whois
`;

// 永久域名：到期日一栏不是日期
const FURRYBOX_PERMANENT = `% whois.furry.box
Domain Name:      nic.owo.name
Registry:         FurryBox
Status:           permanent
Created:          2026-10-29 14:44:43 UTC
Expires:          never (permanent)
Name Servers:     ns1.furrydns.com
                  ns2.furrydns.com
`;

// 未注册：HTTP 200，正文写 "Domain not registered."
const FURRYBOX_UNREGISTERED = `% whois.furry.box
% Query: nope-does-not-exist.site.tv

Domain not registered.

% The suffix belongs to FurryBox, this name is available.
`;

describe('parseWhoisText', () => {
  it('解析 pp.ua 的真实文本响应', () => {
    const r = parseWhoisText(PPUA_REGISTERED);
    assert.equal(r.registered, true);
    assert.equal(r.registrationDate, '2022-10-10');
    assert.equal(r.expirationDate, '2027-10-10');
    assert.equal(r.source, 'whois');
  });

  it('去掉注册商后面的 handle', () => {
    const r = parseWhoisText(PPUA_REGISTERED);
    assert.equal(r.registrar, 'NIC.UA LLC');
  });

  it('收集多个 nameserver 并转小写', () => {
    const r = parseWhoisText(PPUA_REGISTERED);
    assert.deepEqual(r.nameServers, ['jack.ns.cloudflare.com', 'teagan.ns.cloudflare.com']);
  });

  it('未注册返回 registered=false，而不是解析失败', () => {
    const r = parseWhoisText('No entries found.\r\n\r\n');
    assert.equal(r.registered, false);
    assert.equal(r.status, 'not-registered');
  });

  it('Expiration Date:UNKNOWN 视为未知日期', () => {
    const r = parseWhoisText(PPUA_APEX);
    assert.equal(r.registered, true);
    assert.equal(r.expirationDate, 'Unknown');
    assert.equal(r.registrationDate, '2009-11-06');
  });

  it('空输入返回 null', () => {
    assert.equal(parseWhoisText(''), null);
    assert.equal(parseWhoisText(null), null);
  });

  it('缺少 Domain Name 的文本不当作有效结果', () => {
    assert.equal(parseWhoisText('Status: ok\nRegistrar: foo'), null);
  });

  // ── FurryBox：字段冒号后有空格、NS 多行、永久域名不写日期 ──────────
  it('解析 FurryBox 的 HTTP WHOIS 文本', () => {
    const r = parseWhoisText(FURRYBOX_REGISTERED);
    assert.equal(r.registered, true);
    assert.equal(r.registrationDate, '2026-11-14');
    assert.equal(r.expirationDate, '2027-11-14');
    assert.equal(r.isPermanent, false);
    assert.equal(r.registrar, 'FurryBox');
  });

  it('FurryBox 的 Name Servers 是多行，续行也要收进来', () => {
    // 只有第一行带 "Name Servers:"，后面是缩进的裸主机名；
    // 认不出来就只拿到一台 NS，页面上看着像漏了配置
    const r = parseWhoisText(FURRYBOX_REGISTERED);
    assert.deepEqual(r.nameServers, ['ns1.furrydns.com', 'ns2.furrydns.com']);
  });

  it('Expires: never (permanent) 判成永久域名，不是「未知」', () => {
    const r = parseWhoisText(FURRYBOX_PERMANENT);
    assert.equal(r.registered, true);
    assert.equal(r.isPermanent, true);
    assert.equal(r.expirationDate, '9999-12-31');
  });

  it('FurryBox 未注册返回 200 + 正文，也要认成未注册', () => {
    const r = parseWhoisText(FURRYBOX_UNREGISTERED);
    assert.equal(r.registered, false);
    assert.equal(r.status, 'not-registered');
  });
});

describe('parseWhoisDate', () => {
  it('支持 DD-Mon-YYYY', () => {
    assert.equal(parseWhoisDate('10-Oct-2022 06:55:49 UTC'), '2022-10-10');
    assert.equal(parseWhoisDate('1-jan-2024'), '2024-01-01');
  });

  it('支持 ISO', () => {
    assert.equal(parseWhoisDate('2024-05-30T00:00:00Z'), '2024-05-30');
  });

  it('非法值返回 null', () => {
    assert.equal(parseWhoisDate('UNKNOWN'), null);
    assert.equal(parseWhoisDate(''), null);
    assert.equal(parseWhoisDate(undefined), null);
  });
});

describe('pp.ua 接入注册表', () => {
  it('pp.ua 配置了 whois/TCP 查询', () => {
    const m = new FreeDomainManager();
    const info = m.getInfo('yuedu.pp.ua');
    assert.ok(info);
    assert.equal(info.lookup.type, 'whois');
    assert.equal(info.lookup.endpoint, 'whois.pp.ua:43');
    assert.equal(info.renewMode, 'manual');
  });

  it('查询失败时回退为人工维护（不会静默变成自动续期）', () => {
    const m = new FreeDomainManager();
    const info = m.getInfo('yuedu.pp.ua');
    assert.equal(info.expirationDate, null);
    assert.equal(info.isPermanent, false);
  });
});

describe('公益域名', () => {
  const m = new FreeDomainManager();

  it('is-a.dev / js.org / eu.org 都按永久处理', () => {
    for (const d of ['foo.is-a.dev', 'bar.js.org', 'baz.eu.org']) {
      assert.equal(m.isFree(d), true, d);
      assert.equal(m.isPermanent(d), true, d);
    }
  });

  it('自动匹配注册商', () => {
    assert.equal(m.getInfo('foo.is-a.dev').registrar, 'is-a.dev');
    assert.equal(m.getInfo('bar.js.org').registrar, 'JS.ORG');
    assert.equal(m.getInfo('baz.eu.org').registrar, 'NIC.EU.ORG');
  });

  it('子域名没有伪造的注册日期', () => {
    assert.equal(m.getInfo('foo.is-a.dev').registrationDate, 'N/A');
  });

  it('category 标记为 public', () => {
    assert.equal(m.getInfo('foo.is-a.dev').category, 'public');
    assert.equal(m.getInfo('foo.us.kg').category, 'free');
  });
});

describe('禁用条目', () => {
  it('KV 的 disabled 标记让内置后缀失效，但仍能在列表里看到', () => {
    const m = new FreeDomainManager({ kvEntries: [{ suffix: 'eu.org', disabled: true }] });

    assert.equal(m.isFree('foo.eu.org'), false);
    const entry = m.listAll().find(e => e.suffix === 'eu.org');
    assert.ok(entry);
    assert.equal(entry.disabled, true);
    // 禁用不应该丢掉内置的注册商信息
    assert.equal(entry.registrar, 'NIC.EU.ORG');
  });

  it('禁用后 size 不把它算进去', () => {
    const base = new FreeDomainManager().size;
    const m = new FreeDomainManager({ kvEntries: [{ suffix: 'eu.org', disabled: true }] });
    assert.equal(m.size, base - 1);
  });
});

describe('FreeDomainLookup · WHOIS/TCP', () => {
  const spec = { type: 'whois', endpoint: 'whois.pp.ua:43' };

  it('注入 transport 后能拿到真实日期', async () => {
    let seen = null;
    const lookup = new FreeDomainLookup({
      whoisTransport: async (host, port, query) => {
        seen = { host, port, query };
        return PPUA_REGISTERED;
      }
    });

    const r = await lookup.lookup('yuedu.pp.ua', spec);
    assert.equal(r.expirationDate, '2027-10-10');
    assert.deepEqual(seen, { host: 'whois.pp.ua', port: 43, query: 'yuedu.pp.ua' });
  });

  it('没有 transport 时降级为 error，不抛异常', async () => {
    const lookup = new FreeDomainLookup({});
    const r = await lookup.lookup('yuedu.pp.ua', spec);
    assert.ok(r.error);
  });

  it('transport 抛错时降级为 error', async () => {
    const lookup = new FreeDomainLookup({
      whoisTransport: async () => { throw new Error('connect ECONNREFUSED'); }
    });
    const r = await lookup.lookup('yuedu.pp.ua', spec);
    assert.match(r.error, /ECONNREFUSED/);
  });

  it('endpoint 省略端口时默认 43', async () => {
    let port = null;
    const lookup = new FreeDomainLookup({
      whoisTransport: async (host, p) => { port = p; return PPUA_REGISTERED; }
    });
    await lookup.lookup('yuedu.pp.ua', { type: 'whois', endpoint: 'whois.pp.ua' });
    assert.equal(port, 43);
  });
});

describe('FreeDomainLookup · WHOIS/HTTP（纯文本）', () => {
  const spec = { type: 'whois-http', endpoint: 'https://whois.furry.box/{domain}' };

  function stubFetch(body, status = 200) {
    const calls = [];
    const fetchImpl = async (url, init) => {
      calls.push({ url, init });
      return {
        ok: status >= 200 && status < 300,
        status,
        text: async () => body
      };
    };
    return { calls, fetchImpl };
  }

  it('纯文本响应直接交给解析器，不走 JSON.parse', async () => {
    const { calls, fetchImpl } = stubFetch(FURRYBOX_REGISTERED);
    const lookup = new FreeDomainLookup({ fetchImpl });

    const r = await lookup.lookup('z.site.tv', spec);
    assert.equal(r.expirationDate, '2027-11-14');
    // 走 JSON 分支的话这里会是「响应不是 JSON（可能被 WAF 拦截）」
    assert.equal(r.error, undefined);
    assert.equal(calls[0].url, 'https://whois.furry.box/z.site.tv');
  });

  it('Accept 头要 text/plain，不是 RDAP 的 json', async () => {
    const { calls, fetchImpl } = stubFetch(FURRYBOX_REGISTERED);
    const lookup = new FreeDomainLookup({ fetchImpl });
    await lookup.lookup('z.site.tv', spec);
    assert.equal(calls[0].init.headers.Accept, 'text/plain');
  });

  it('域名要编码进 URL', async () => {
    const { calls, fetchImpl } = stubFetch(FURRYBOX_REGISTERED);
    const lookup = new FreeDomainLookup({ fetchImpl });
    await lookup.lookup('a b.site.tv', spec);
    assert.equal(calls[0].url, 'https://whois.furry.box/a%20b.site.tv');
  });

  it('永久域名经网络层也能标成 isPermanent', async () => {
    const { fetchImpl } = stubFetch(FURRYBOX_PERMANENT);
    const lookup = new FreeDomainLookup({ fetchImpl });
    const r = await lookup.lookup('nic.owo.name', spec);
    assert.equal(r.isPermanent, true);
  });

  it('非 2xx 时降级为 error，不抛异常', async () => {
    const { fetchImpl } = stubFetch('oops', 502);
    const lookup = new FreeDomainLookup({ fetchImpl });
    const r = await lookup.lookup('z.site.tv', spec);
    assert.match(r.error, /502/);
  });
});

// 后缀表是会长的。一个域名在加进表之前只会被通用代理查一次，那份结果能躺 7 天。
// 对平台自切的命名空间（wi.fs.kg）代理查的是父域在 TLD 注册局的记录：
// 注册商、名称服务器都没有，到期日还是父域的 —— 一个错数字却毫无异常迹象。
describe('缓存失效：走错通道的旧结果', () => {
  const SEUS_SPEC = { type: 'seus', endpoint: 'https://s.eus/api/whois?domain={domain}' };
  const SEUS_META = {
    registrar: 'SEUS Community',
    renewMode: 'auto',
    isPermanent: false,
    expirationDate: 'Auto-Renewal',
    lookup: SEUS_SPEC
  };

  /** 造一个 service：缓存固定返回 cached，免费域名元数据固定返回 freeInfo */
  function setup(cached, freeInfo) {
    let lookups = 0;
    const service = new WhoisService(
      'https://proxy.example.com',
      { async get() { return cached; }, async set() {} },
      { getInfo: () => freeInfo },
      {
        freeLookup: {
          async lookup() {
            lookups++;
            return {
              registered: true,
              registrar: 'SEUS Community',
              registrationDate: '2026-10-29',
              expirationDate: '2029-10-29',
              nameServers: ['a.ns.fs5.net', 'b.ns.fs5.net'],
              status: 'ok',
              source: 'seus'
            };
          }
        }
      }
    );
    return { service, count: () => lookups };
  }

  it('代理查的旧结果 + 后缀已归免费域名表 → 跳过缓存重查', async () => {
    const { service, count } = setup(
      { registrar: 'Unknown', expirationDate: '2029-10-25', dataSource: 'whois-proxy', probeState: 'ok' },
      SEUS_META
    );

    const r = await service.query('wi.fs.kg');
    assert.equal(count(), 1, '应该重查一次');
    assert.equal(r.registrar, 'SEUS Community', '注册商要补上');
    assert.equal(r.expirationDate, '2029-10-29', '到期日是平台记录，不是父域的');
    assert.deepEqual(r.nameServers, ['a.ns.fs5.net', 'b.ns.fs5.net']);
    assert.equal(r.dataSource, 'seus');
  });

  it('缓存已经来自免费域名通道时照常命中，不反复打接口', async () => {
    const cached = { registrar: 'SEUS Community', expirationDate: '2029-10-29', dataSource: 'seus' };
    const { service, count } = setup(cached, SEUS_META);

    const r = await service.query('wi.fs.kg');
    assert.equal(count(), 0);
    assert.equal(r, cached);
  });

  it('不在免费域名表里的普通域名，代理缓存照常命中', async () => {
    const cached = { registrar: 'X', expirationDate: '2029-10-29', dataSource: 'whois-proxy' };
    const { service, count } = setup(cached, null);

    const r = await service.query('example.com');
    assert.equal(count(), 0);
    assert.equal(r, cached);
  });

  it('forceRefresh 依然直接跳过缓存', async () => {
    const { service, count } = setup({ dataSource: 'seus' }, SEUS_META);
    await service.query('wi.fs.kg', { forceRefresh: true });
    assert.equal(count(), 1);
  });
});

describe('KV 配置存储', () => {
  function fakeKV() {
    const store = new Map();
    return {
      store,
      async get(key) { return store.has(key) ? store.get(key) : null; },
      async put(key, value) { store.set(key, value); }
    };
  }

  it('upsertEntry 同后缀只保留一条', () => {
    const out = upsertEntry(
      [{ suffix: 'a.dev', renew: 'auto' }, { suffix: 'b.dev' }],
      { suffix: 'A.dev', renew: 'permanent' }
    );
    assert.equal(out.length, 2);
    assert.equal(out.find(e => e.suffix === 'A.dev').renew, 'permanent');
  });

  it('dropEntry 按后缀删除（大小写不敏感）', () => {
    const out = dropEntry([{ suffix: 'a.dev' }, { suffix: 'b.dev' }], 'A.DEV');
    assert.deepEqual(out.map(e => e.suffix), ['b.dev']);
  });

  it('save 后 load 能读到，且 60 秒内走缓存', async () => {
    const kv = fakeKV();
    invalidateFreeDomainConfig();

    await saveFreeDomainEntries(kv, [{ suffix: 'x.dev', renew: 'auto' }]);
    const first = await loadFreeDomainEntries(kv);
    assert.equal(first.length, 1);

    // 绕过缓存直接改 KV：缓存期内仍返回旧值，这正是"60 秒生效"的含义
    kv.store.set('config:free-domains', JSON.stringify([]));
    const cached = await loadFreeDomainEntries(kv);
    assert.equal(cached.length, 1);

    invalidateFreeDomainConfig();
    const fresh = await loadFreeDomainEntries(kv);
    assert.equal(fresh.length, 0);
  });

  it('KV 里是坏 JSON 时返回空数组而不是抛错', async () => {
    const kv = fakeKV();
    kv.store.set('config:free-domains', '{not json');
    invalidateFreeDomainConfig();
    assert.deepEqual(await loadFreeDomainEntries(kv), []);
  });

  it('未绑定 KV 时返回空数组', async () => {
    invalidateFreeDomainConfig();
    assert.deepEqual(await loadFreeDomainEntries(null), []);
  });
});

describe('normalizeSuffixPayload（白名单写入校验）', () => {
  it('归一化大小写与首尾点号', () => {
    const e = normalizeSuffixPayload({ suffix: ' .Is-A.Dev. ' });
    assert.equal(e.suffix, 'is-a.dev');
  });

  it('续期模式默认 auto', () => {
    assert.equal(normalizeSuffixPayload({ suffix: 'a.dev' }).renew, 'auto');
  });

  it('拒绝非法后缀', () => {
    for (const bad of ['', 'http://x', 'a b', 'x..y', '-']) {
      assert.throws(() => normalizeSuffixPayload({ suffix: bad }), /后缀格式不正确/, bad);
    }
  });

  it('拒绝未知续期模式', () => {
    assert.throws(() => normalizeSuffixPayload({ suffix: 'a.dev', renew: 'forever' }), /续期模式/);
  });

  it('选了查询方式却没填端点时报错', () => {
    assert.throws(() => normalizeSuffixPayload({ suffix: 'a.dev', lookupType: 'rdap' }), /必须填写端点/);
  });

  it('拒绝未知查询类型', () => {
    assert.throws(() => normalizeSuffixPayload({ suffix: 'a.dev', lookupType: 'ftp', endpoint: 'x' }), /查询方式/);
  });

  it('WHOIS/TCP 端点必须是公网 host 或 host:port，且禁止危险特权端口', () => {
    assert.throws(
      () => normalizeSuffixPayload({ suffix: 'a.dev', lookupType: 'whois', endpoint: 'https://x/y' }),
      /WHOIS\/TCP 端点/
    );
    assert.throws(
      () => normalizeSuffixPayload({ suffix: 'a.dev', lookupType: 'whois', endpoint: '127.0.0.1:43' }),
      /内网|无效/
    );
    assert.throws(
      () => normalizeSuffixPayload({ suffix: 'a.dev', lookupType: 'whois', endpoint: 'whois.pp.ua:22' }),
      /43 端口|非特权端口/
    );
    assert.throws(
      () => normalizeSuffixPayload({ suffix: 'a.dev', lookupType: 'rdap', endpoint: 'http://192.168.1.1/{domain}' }),
      /内网|环回/
    );
    const ok = normalizeSuffixPayload({ suffix: 'a.dev', lookupType: 'whois', endpoint: 'whois.pp.ua:43' });
    assert.deepEqual(ok.lookup, { type: 'whois', endpoint: 'whois.pp.ua:43' });
  });

  it('不填查询方式时 lookup 为空（只用元数据）', () => {
    assert.equal(normalizeSuffixPayload({ suffix: 'a.dev' }).lookup, undefined);
  });
});

