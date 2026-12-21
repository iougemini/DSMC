import { appState } from './app-state.js';
import { CONFIG, PROJECT, getLocale, t } from './config.js';
import { getCookie, verifyAuthToken, createAuthToken, createCookieHeader, createClearCookieHeader } from './auth.js';
import { validateDomain, validateAction, validateExternalHttpUrl, validateWhoisTcpEndpoint } from './validators.js';
import { ApiError, ERROR_CODES, ValidationError, createErrorResponse, createSuccessResponse } from './errors.js';
import { AUDIT_EVENTS, getAuditLogger, logger } from './logger.js';
import { getRateLimiter, RATE_LIMIT_CONFIG } from './rate-limiter.js';
import {
  getWhoisService,
  fetchCloudflareDomainsInfo,
  fetchDomainInfo,
  collectDomainsForDigest,
  resolveMarketItems
} from './state.js';
import { testCloudflareApi } from './services/cloudflare.js';
import { FreeDomainManager, LOOKUP_ENDPOINTS, DEFAULT_SUFFIXES } from './managers/free-domain.js';
import { FreeDomainLookup } from './services/free-domain-lookup.js';
import { knownValue, mergeCustomDomainRecord, hasUsableExpiry } from './services/domain-merge.js';
// 回写规则单独成模块：它的失败是静默的（接口 200、前端提示「已更新」、
// 但 KV 里那条记录一动不动），必须能直接单测
import { syncCustomDomainFromLookup, syncNote, SYNC_PROBLEMS } from './services/custom-domain-sync.js';
import {
  loadFreeDomainEntries,
  updateFreeDomainEntries,
  upsertEntry,
  dropEntry
} from './managers/free-domain-store.js';
import { makeSecret } from './managers/kv-config.js';
import {
  publicSettings,
  normalizeSettingsPatch,
  saveSettings,
  loadSettingsWithMeta,
  applySettings,
  makePasswordRecord,
  verifyAccessPassword,
  verifyAdminPassword
} from './managers/settings-store.js';
import {
  loadDnsheCredentials,
  upsertDnsheCredential,
  removeDnsheCredential,
  toggleDnsheCredential,
  publicCredential
} from './managers/dnshe-store.js';
import {
  loadNotifyConfig,
  publicNotifyConfig,
  saveNotifyRules,
  upsertChannel,
  removeChannel,
  toggleChannel,
  testChannel,
  runDigest,
  loadNotifyState
} from './managers/notify-store.js';
import { channelMetas } from './services/notify.js';
import { generateHTML, generateLoginHTML } from './ui/index.js';
import { loadMarketConfig, saveMarketConfig, withBuiltinFriends } from './managers/market-store.js';
import { marketHtml, marketEmptyHtml } from './ui/market.js';
function getClientIp(request) {
  if (!request || !request.headers) return 'unknown';
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim();
  const xff = request.headers.get('X-Forwarded-For');
  if (xff) return xff.split(',')[0].trim() || 'unknown';
  return 'unknown';
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
};

function loginPageResponse(html, status = 200, extraHeaders = {}) {
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      ...SECURITY_HEADERS,
      ...extraHeaders
    }
  });
}

/**
 * 任一有效会话即可，返回角色名（'admin' / 'access'），都没有就返回 null。
 *
 * 用在「访客也要能用」的接口上 —— 目前只有域名页的 WHOIS 刷新。
 * 管理员手里只有 admin_token，没有 access_token，所以这里不能只认 access，
 * 否则管理员点刷新会被自己拦下来。
 */
async function requireAnySession(request) {
  const admin = await verifyAuthToken(getCookie(request, 'admin_token'), 'admin');
  if (admin) return 'admin';
  const access = await verifyAuthToken(getCookie(request, 'access_token'), 'access');
  if (access) return 'access';
  return null;
}

export async function handleManualQuery(request) {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "只支持POST请求" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  // 手动查询是管理员功能（入口按钮只在管理面板出现）。没有这道校验时，
  // 任何人都能拿这个 Worker 当免费 WHOIS 代理，白嫖第三方配额
  const admin = await verifyAuthToken(getCookie(request, 'admin_token'), 'admin');
  if (!admin) {
    return new Response(JSON.stringify({ error: '需要管理员权限' }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    });
  }

  // 速率限制检查
  const ip = getClientIp(request);
  const limiter = getRateLimiter(appState.env);
  if (limiter) {
    const { allowed, remaining, retryAfter } = await limiter.checkApiLimit(ip);
    if (!allowed) {
      logger.warn('API速率限制触发', { ip, retryAfter });
      return new Response(JSON.stringify({
        success: false,
        error: { code: 'RATE_LIMITED', message: '请求过于频繁,请稍后重试' }
      }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'X-RateLimit-Remaining': '0',
          'Retry-After': String(retryAfter || 60)
        }
      });
    }
  }

  try {

    const data = await request.json();

    // 验证域名输入
    let domain;
    try {
      domain = validateDomain(data.domain);
    } catch (error) {
      if (error instanceof ValidationError) {
        console.warn(`❌ 域名验证失败: ${error.message}`);
        return new Response(JSON.stringify({
          error: error.userMessage,
          field: error.field
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      throw error;
    }

    const forceRefresh = Boolean(data.forceRefresh || data.force);
    console.log('✅ 手动查询域名: ' + domain + (forceRefresh ? '（强制刷新）' : ''));
    const service = getWhoisService();
    const whoisInfo = await service.query(domain, { forceRefresh });

    return new Response(JSON.stringify(whoisInfo), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('手动查询异常:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// Cloudflare API密钥管理API（旧路径，保留兼容；实现已并入账户管理）
export async function handleCfKeysApi(request, env) {
  return handleAccountsApi(request, env);
}

/* ---------------- 账户管理（KV config:accounts） ---------------- */

/**
 * 账户 = 一个 Cloudflare API Token + 一个显示名。
 * 这一组接口取代了原来「环境变量 CF_API_KEYS / USERNAMES 两个数组」的做法，
 * 页面上可以直接增删改，不需要重新部署。
 */
export async function handleAccountsApi(request) {
  const token = getCookie(request, 'admin_token');
  const payload = await verifyAuthToken(token, 'admin');

  if (!payload) {
    return new Response(JSON.stringify({ error: '需要管理员权限' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const kv = appState.env ? appState.env.DOMAIN_INFO : null;

  try {
    if (request.method === 'GET') {
      return new Response(JSON.stringify({
        accounts: appState.apiKeyManager.getAllAccounts(),
        source: appState.accountSource,
        total: appState.apiKeyManager.keys.length,
        // 前端据此决定要不要显示"导入环境变量"按钮
        envAccounts: countEnvAccounts(appState.env)
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    if (!kv) {
      return new Response(JSON.stringify({ error: 'KV 未绑定（DOMAIN_INFO），无法保存账户' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const data = await request.json();
    let action;
    try {
      action = validateAction(data.action, [
        'add', 'update', 'remove', 'toggle', 'test', 'test-all', 'import'
      ]);
    } catch (error) {
      return jsonError(error, 400);
    }

    switch (action) {
      case 'add': {
        const created = await appState.apiKeyManager.addAccount({
          label: data.label,
          username: data.username,
          token: data.token,
          note: data.note
        });
        return jsonOk(`已添加账户 ${created.username}`, {
          accounts: appState.apiKeyManager.getAllAccounts()
        });
      }

      case 'update': {
        const updated = await appState.apiKeyManager.updateAccount(data.id, {
          label: data.label,
          username: data.username,
          token: data.token,
          note: data.note,
          enabled: data.enabled
        });
        return jsonOk(`已更新账户 ${updated.username}`, {
          accounts: appState.apiKeyManager.getAllAccounts()
        });
      }

      case 'remove': {
        await appState.apiKeyManager.removeAccount(data.id);
        return jsonOk('账户已删除', { accounts: appState.apiKeyManager.getAllAccounts() });
      }

      case 'toggle': {
        const active = await appState.apiKeyManager.toggleAccount(data.id);
        return jsonOk('账户已' + (active ? '启用' : '停用'), {
          active,
          accounts: appState.apiKeyManager.getAllAccounts()
        });
      }

      case 'test': {
        const result = await appState.apiKeyManager.testAccount(data.id);
        return jsonOk(result.ok ? '连接正常' : '连接失败', { result });
      }

      case 'test-all': {
        const results = await appState.apiKeyManager.testAll();
        const ok = results.filter(r => r.ok).length;
        return jsonOk(`测试完成：${ok}/${results.length} 个正常`, { results });
      }

      case 'import': {
        const result = await appState.apiKeyManager.importFromEnv();
        appState.accountSource = 'kv';
        return jsonOk(`已从环境变量导入 ${result.added} 个账户`, {
          ...result,
          accounts: appState.apiKeyManager.getAllAccounts()
        });
      }

      default:
        return jsonError(new Error('无效的操作'), 400);
    }
  } catch (error) {
    console.error('账户管理错误:', error);
    return jsonError(error, error.status || 400);
  }
}

function countEnvAccounts(env) {
  if (!env || !env.CF_API_KEYS) return 0;
  try {
    const list = JSON.parse(env.CF_API_KEYS);
    return Array.isArray(list) ? list.length : 0;
  } catch (e) {
    return 0;
  }
}

const API_JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
};

function jsonOk(message, extra) {
  return new Response(JSON.stringify({ success: true, message, ...(extra || {}) }), {
    headers: API_JSON_HEADERS
  });
}

/** 会话有效期（秒），由「设置」页控制，默认 24 小时 */
function sessionSeconds() {
  const hours = Number(appState.SESSION_HOURS);
  const safe = Number.isFinite(hours) && hours > 0 ? hours : 24;
  return Math.round(safe * 3600);
}

function jsonError(error, status = 400) {
  const message = (error && (error.userMessage || error.message)) || '操作失败';
  return new Response(JSON.stringify({ error: message, field: error && error.field }), {
    status,
    headers: API_JSON_HEADERS
  });
}

/* ---------------- 运行设置（KV config:settings） ---------------- */

export async function handleSettingsApi(request) {
  const token = getCookie(request, 'admin_token');
  const payload = await verifyAuthToken(token, 'admin');

  if (!payload) {
    return new Response(JSON.stringify({ error: '需要管理员权限' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const kv = appState.env ? appState.env.DOMAIN_INFO : null;

  try {
    if (request.method === 'GET') {
      return new Response(JSON.stringify({
        settings: publicSettings(appState.settings, appState.env)
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    if (!kv) {
      return new Response(JSON.stringify({ error: 'KV 未绑定（DOMAIN_INFO），无法保存设置' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const data = await request.json();
    const action = String(data.action || 'save');

    if (action === 'clear-cache') {
      const count = await appState.cacheManager.clearAll();
      return jsonOk(`已清除 ${count} 条缓存`);
    }

    if (action !== 'save') return jsonError(new Error('无效的操作'), 400);

    let patch;
    try {
      patch = normalizeSettingsPatch(data.settings || data);
    } catch (error) {
      return jsonError(error, 400);
    }

    // 密码单独处理：留空表示不修改，非空则哈希后入库
    const raw = data.settings || data;
    const messages = [];

    if (raw.accessPassword) {
      try {
        patch.accessPassword = await makePasswordRecord(raw.accessPassword);
        messages.push('访问密码');
      } catch (error) {
        return jsonError(new Error('访问密码：' + error.message), 400);
      }
    }

    if (raw.adminPassword) {
      try {
        patch.adminPassword = await makePasswordRecord(raw.adminPassword);
        messages.push('管理员密码');
      } catch (error) {
        return jsonError(new Error('管理员密码：' + error.message), 400);
      }
    }

    // 密码改了要保证 256-bit 高熵 token 签名密钥存在（修复旧版 makeId 仅 32-bit 熵的提权隐患）；
    // 若库里躺着旧版 8 位十六进制短密钥，也一并升级为 256-bit 密钥。
    // 角色隔离与改密失效已由 auth.js 的 getTokenSecret 混入密码哈希指纹兜底。
    const currentSecret = String((appState.settings && appState.settings.tokenSecret) || '');
    const isWeakLegacySecret = /^ts_[0-9a-f]{8}$/i.test(currentSecret);
    if ((patch.accessPassword || patch.adminPassword) && !patch.tokenSecret && (!currentSecret || isWeakLegacySecret)) {
      patch.tokenSecret = makeSecret(32, 'ts');
    }

    const saved = await saveSettings(kv, patch);
    appState.settings = saved;

    // 立刻把新设置灌进当前 isolate，避免"保存成功但页面还是旧值"
    const { explicit } = await loadSettingsWithMeta(kv);
    applySettings(saved, appState.env, explicit);
    appState.whoisService = null;

    if (messages.length) {
      messages.push('已更新，相关会话会在下次登录时生效');
    }

    return jsonOk(
      messages.length ? messages.join('、') + ' 已更新' : '设置已保存',
      { settings: publicSettings(saved, appState.env) }
    );
  } catch (error) {
    console.error('设置保存错误:', error);
    return jsonError(error, error.status || 500);
  }
}

/* ---------------- DNSHE 凭证（KV config:dnshe） ---------------- */

export async function handleDnsheApi(request) {
  const token = getCookie(request, 'admin_token');
  const payload = await verifyAuthToken(token, 'admin');

  if (!payload) {
    return new Response(JSON.stringify({ error: '需要管理员权限' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const kv = appState.env ? appState.env.DOMAIN_INFO : null;

  try {
    if (request.method === 'GET') {
      const list = await loadDnsheCredentials(kv);
      return new Response(JSON.stringify({
        credentials: list.map(publicCredential),
        enabled: list.filter(item => item.enabled !== false).length,
        total: list.length
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    if (!kv) {
      return new Response(JSON.stringify({ error: 'KV 未绑定（DOMAIN_INFO），无法保存凭证' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const data = await request.json();
    let action;
    try {
      action = validateAction(data.action, ['add', 'update', 'remove', 'toggle', 'test']);
    } catch (error) {
      return jsonError(error, 400);
    }

    const afterChange = async (message, extra) => {
      const list = await loadDnsheCredentials(kv);
      // 凭证变了，查询器要重建，否则还在用旧 Key
      appState.dnsheCredentials = list.filter(item => item.enabled !== false);
      appState.whoisService = null;
      // 旧缓存里多半是上一次 401 的兜底值，一并作废
      const purged = await invalidateDnsheCache();
      return jsonOk(message, {
        ...extra,
        purged,
        credentials: list.map(publicCredential),
        enabled: appState.dnsheCredentials.length,
        total: list.length
      });
    };

    switch (action) {
      case 'add': {
        const created = await upsertDnsheCredential(kv, data);
        return afterChange(`已添加凭证 ${created.label}`);
      }
      case 'update': {
        const updated = await upsertDnsheCredential(kv, data, data.id);
        return afterChange(`已更新凭证 ${updated.label}`);
      }
      case 'remove': {
        await removeDnsheCredential(kv, data.id);
        return afterChange('凭证已删除');
      }
      case 'toggle': {
        const enabled = await toggleDnsheCredential(kv, data.id);
        return afterChange('凭证已' + (enabled ? '启用' : '停用'), { enabledState: enabled });
      }
      case 'test': {
        const result = await probeDnsheCredential(kv, data.id);
        return jsonOk(result.ok ? '凭证可用' : '凭证不可用', { result });
      }
      default:
        return jsonError(new Error('无效的操作'), 400);
    }
  } catch (error) {
    console.error('DNSHE 凭证错误:', error);
    return jsonError(error, error.status || 400);
  }
}

/**
 * 探测 DNSHE 凭证是否可用。
 *
 * 用 whois 端点查一个大概率不存在的域名：返回 registered:false 说明认证通过，
 * 401/403 才是凭证问题。这样既能验证凭证，又不需要真的拥有某个域名。
 */
/**
 * 清掉所有 DNSHE 域名的 WHOIS 缓存。
 *
 * 凭证一改就得清：之前的缓存里躺着的正是"401 认证失败 → 回退注册表"那条结果，
 * 不清的话用户改完 Key 刷新页面还是同一句报错，会以为改动没生效。
 * 返回清掉的条数，方便在响应里如实告诉用户。
 */
async function invalidateDnsheCache() {
  const cache = appState.cacheManager;
  if (!cache || typeof cache.clearWhere !== 'function') return 0;

  const manager = appState.freeDomainManager;
  const entries = manager ? manager.listAll() : DEFAULT_SUFFIXES;
  const suffixes = entries
    .filter(entry => entry && entry.lookup && entry.lookup.type === 'dnshe')
    .map(entry => entry.suffix);

  if (!suffixes.length) return 0;

  return cache.clearWhere(domain => suffixes.some(s => domain === s || domain.endsWith('.' + s)));
}

async function probeDnsheCredential(kv, id) {
  const list = await loadDnsheCredentials(kv);
  const credential = list.find(item => item.id === id);
  if (!credential) throw new Error('凭证不存在，可能已被删除');

  const probe = new FreeDomainLookup({
    dnsheCredentials: [{ key: credential.key, secret: credential.secret }],
    timeout: 8000
  });

  const result = await probe.lookup('dsmc-probe.us.ci', {
    type: 'dnshe',
    endpoint: LOOKUP_ENDPOINTS.dnshe
  });

  if (result && result.authFailed) {
    return { ok: false, error: result.error };
  }
  if (result && result.error && !result.registered) {
    // 网络类错误不算凭证无效，但也要如实告诉用户
    return { ok: false, error: result.error };
  }
  return { ok: true, error: null };
}

/* ---------------- 通知（KV config:notify） ---------------- */

export async function handleNotifyApi(request) {
  const token = getCookie(request, 'admin_token');
  const payload = await verifyAuthToken(token, 'admin');

  if (!payload) {
    return new Response(JSON.stringify({ error: '需要管理员权限' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const kv = appState.env ? appState.env.DOMAIN_INFO : null;

  try {
    if (request.method === 'GET') {
      const config = await loadNotifyConfig(kv);
      const state = await loadNotifyState(kv);
      return new Response(JSON.stringify({
        config: publicNotifyConfig(config),
        state,
        // 渠道类型与字段定义下发到前端，新增渠道不用改 UI 代码
        types: channelMetas()
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    if (!kv) {
      return new Response(JSON.stringify({ error: 'KV 未绑定（DOMAIN_INFO），无法保存通知配置' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const data = await request.json();
    let action;
    try {
      action = validateAction(data.action, [
        'save-rules', 'channel-add', 'channel-update', 'channel-remove',
        'channel-toggle', 'test', 'send-now'
      ]);
    } catch (error) {
      return jsonError(error, 400);
    }

    const payloadOfConfig = async (message) => {
      const config = await loadNotifyConfig(kv);
      appState.notifyConfig = config;
      return jsonOk(message, {
        config: publicNotifyConfig(config),
        state: await loadNotifyState(kv)
      });
    };

    switch (action) {
      case 'save-rules': {
        await saveNotifyRules(kv, {
          enabled: data.enabled,
          daysBefore: data.daysBefore,
          includeExpired: data.includeExpired,
          timezoneOffset: data.timezoneOffset
        });
        return payloadOfConfig('通知设置已保存');
      }

      case 'channel-add': {
        const created = await upsertChannel(kv, data, null);
        return payloadOfConfig(`已添加渠道 ${created.label}`);
      }

      case 'channel-update': {
        const updated = await upsertChannel(kv, data, data.id);
        return payloadOfConfig(`已更新渠道 ${updated.label}`);
      }

      case 'channel-remove': {
        await removeChannel(kv, data.id);
        return payloadOfConfig('渠道已删除');
      }

      case 'channel-toggle': {
        const enabled = await toggleChannel(kv, data.id);
        return payloadOfConfig('渠道已' + (enabled ? '启用' : '停用'));
      }

      case 'test': {
        const result = await testChannel(kv, data.id);
        appState.notifyConfig = await loadNotifyConfig(kv);
        return jsonOk(result.ok ? '测试消息已发送' : '发送失败', {
          result,
          state: await loadNotifyState(kv)
        });
      }

      case 'send-now': {
        const domains = await collectDomainsForDigest({ maxLive: 12 });
        const result = await runDigest({ kv, domains, force: true });
        return jsonOk(
          result.skipped ? ('未发送：' + result.reason) : `已发送 ${result.sent} 个渠道，${result.count} 个域名`,
          { result, state: await loadNotifyState(kv) }
        );
      }

      default:
        return jsonError(new Error('无效的操作'), 400);
    }
  } catch (error) {
    console.error('通知配置错误:', error);
    return jsonError(error, error.status || 400);
  }
}


// 自定义域名管理API

const JSON_HEADERS = API_JSON_HEADERS;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

/**
 * 新增自定义域名时立刻查一次 WHOIS。
 *
 * forceRefresh 是必须的：缓存里可能躺着一条早前的失败记录（比如 DNSHE 凭证
 * 还没配好时查过一次），不跳过缓存的话用户刚加完就看到"查不到"，
 * 会以为功能坏了。失败结果只缓存 5 分钟，但 5 分钟也够让人困惑。
 */
async function lookupNewCustomDomain(domain) {
  try {
    const info = await getWhoisService().query(domain, { forceRefresh: true });
    return info || {};
  } catch (error) {
    logger.warn('新增域名查询失败', { domain, error: error.message });
    return { whoisError: error.message };
  }
}

export async function handleCustomDomainsApi(request) {
  // 验证管理员权限 - 使用安全token验证
  const token = getCookie(request, 'admin_token');
  const payload = await verifyAuthToken(token, 'admin');

  if (!payload) {
    return new Response(JSON.stringify({ error: '需要管理员权限' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    await appState.customDomainManager.loadFromKV();

    if (request.method === 'GET') {
      // 获取所有自定义域名
      const domains = appState.customDomainManager.getAllDomains();
      return new Response(JSON.stringify({ domains }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (request.method === 'POST') {
      const data = await request.json();

      // 验证action参数
      let action, domain;
      try {
        action = validateAction(data.action, ['add', 'update', 'remove']);
        domain = validateDomain(data.domain);
      } catch (error) {
        if (error instanceof ValidationError) {
          return new Response(JSON.stringify({
            error: error.userMessage,
            field: error.field
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        throw error;
      }

      const { info } = data;

      switch (action) {
        case 'add': {
          // 已存在就别再走一遍查询：查询有成本（DNSHE 按 IP 限速），
          // 而且 addDomain 抛的是通用 Error，会变成 500
          if (appState.customDomainManager.getDomain(domain)) {
            return jsonResponse({ error: '域名已在列表中，可直接编辑它', field: 'domain' }, 409);
          }

          // 新流程：用户只填域名，剩下交给 WHOIS。查到就写库，查不到再让他补
          const live = await lookupNewCustomDomain(domain);
          // 免费域名列表里的域名，注册商（其实是服务商）在注册表里就有。
          // 平台自切的命名空间（wi.fs.kg、xxx.loc.cc）往往查不到注册商，
          // 只靠查询结果会一路兜成 'Unknown'，页面上就是「注册商 Unknown」
          // 配一个真实的到期日 —— 用户看到的第一反应是"这功能坏了"
          const freeInfo = appState.freeDomainManager.getInfo(domain);
          const merged = mergeCustomDomainRecord({}, live, freeInfo);
          const ok = merged.lookupStatus === 'ok';

          const record = await appState.customDomainManager.addDomain(domain, {
            notes: info && info.notes,
            registrar: merged.registrar,
            registrationDate: merged.registrationDate,
            expirationDate: merged.expirationDate,
            nameServers: merged.nameServers,
            dataSource: merged.dataSource,
            isPermanent: merged.isPermanent,
            lookupStatus: ok ? 'ok' : 'missing',
            lookupError: merged.lookupError
          });

          return jsonResponse({
            success: true,
            domain,
            // 前端据此决定：直接提示成功，还是紧接着弹出补填表单
            needsManual: !ok,
            record: {
              notes: record.notes,
              registrar: record.registrar,
              registrationDate: record.registrationDate,
              expirationDate: record.expirationDate,
              isPermanent: record.isPermanent,
              dataSource: record.dataSource,
              lookupStatus: record.lookupStatus,
              lookupError: record.lookupError
            },
            message: ok
              ? `已添加 ${domain}，到期日期 ${merged.expirationDate}`
              : `已添加 ${domain}，但没查到到期信息`
          });
        }

        case 'update': {
          // 检查域名是否存在于自定义域名管理器中
          const existingDomain = appState.customDomainManager.getDomain(domain);

          // 只有真的改了「注册商 / 注册日期 / 到期日期」才关闭 WHOIS 自动更新。
          // 以前只要走一次编辑就冻结，改个备注也会让到期日从此不再自动跟进，
          // 而弹窗还在提示"将关闭自动更新"——用户只能靠「标记已续费」绕开
          const dateFields = ['registrar', 'registrationDate', 'expirationDate'];
          const touched = dateFields.some(key => {
            if (!info || info[key] === undefined) return false;
            const next = knownValue(info[key]) || 'Unknown';
            const prev = knownValue(existingDomain && existingDomain[key]) || 'Unknown';
            return next !== prev;
          });

          const patch = { ...info };
          if (touched) {
            patch.autoUpdateWhois = false; // 手动编辑后禁用自动WHOIS更新
            patch.lastManualEdit = new Date().toISOString();
            patch.lookupStatus = hasUsableExpiry(patch) ? 'manual' : 'missing';
          } else if (existingDomain) {
            // 没动日期就保持原来的自动更新开关，别悄悄改掉
            patch.autoUpdateWhois = existingDomain.autoUpdateWhois;
          }

          if (existingDomain) {
            await appState.customDomainManager.updateDomain(domain, patch);
          } else {
            // 域名不存在，创建新的自定义域名记录
            await appState.customDomainManager.addDomain(domain, {
              ...patch,
              status: (info && info.status) || 'Active',
              notes: (info && info.notes) || '手动添加的域名信息修正',
              autoUpdateWhois: false, // 手动编辑的域名不自动更新
              lastManualEdit: new Date().toISOString(),
              lookupStatus: hasUsableExpiry(patch) ? 'manual' : 'missing'
            });
          }

          return jsonResponse({
            success: true,
            autoUpdateWhois: patch.autoUpdateWhois !== false,
            message: touched ? '域名更新成功，已关闭自动更新' : '域名更新成功'
          });
        }

        case 'remove':
          await appState.customDomainManager.removeDomain(domain);
          return jsonResponse({ success: true, message: '域名删除成功' });

        default:
          return jsonResponse({ error: '无效的操作' }, 400);
      }
    }

    return new Response('Method Not Allowed', { status: 405 });
  } catch (error) {
    console.error('自定义域名管理错误:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/* ---------------- 免费域名白名单（KV 动态配置） ---------------- */

const SUFFIX_PATTERN = /^[a-z0-9-]+(\.[a-z0-9-]+)*$/;
const RENEW_VALUES = ['permanent', 'auto', 'manual'];
// 查询类型白名单从解析器表派生，不在这里另抄一份 ——
// 两处维护必然漂移：新加一个类型忘了改这里，用户配了也存不进去，
// 报错还写着"只能是这几个"，看着像他自己填错了
const LOOKUP_TYPES = FreeDomainLookup.supportedTypes;

/**
 * 校验并规范化前端提交的后缀配置。
 * 白名单直接决定"哪些域名不再查 WHOIS"，格式错误会让匹配表被垃圾数据污染，
 * 所以这里对后缀、续期模式、查询类型都做严格校验。
 * 导出是为了让单测能直接覆盖校验规则，不必伪造整个请求上下文。
 */
export function normalizeSuffixPayload(data) {
  const suffix = String(data.suffix || data.domain || '')
    .trim().toLowerCase().replace(/^\.+|\.+$/g, '');

  if (!suffix || suffix.length < 2 || suffix.length > 253 || !SUFFIX_PATTERN.test(suffix)) {
    throw new ValidationError('后缀格式不正确，示例：is-a.dev', 'suffix');
  }

  const renew = data.renew === undefined || data.renew === ''
    ? 'auto'
    : String(data.renew).toLowerCase();
  if (!RENEW_VALUES.includes(renew)) {
    throw new ValidationError('续期模式只能是 permanent / auto / manual', 'renew');
  }

  const entry = {
    suffix,
    renew,
    registrar: String(data.registrar || '').trim() || 'Unknown',
    provider: String(data.provider || '').trim() || String(data.registrar || '').trim() || suffix,
    note: String(data.note || '').trim(),
    category: data.category === 'public' ? 'public' : 'free'
  };

  // 查询配置：不填 = 只使用元数据兜底
  const lookupType = String(data.lookupType || '').trim().toLowerCase();
  const endpoint = String(data.endpoint || '').trim();
  if (lookupType) {
    if (!LOOKUP_TYPES.includes(lookupType)) {
      throw new ValidationError('查询方式只能是 ' + LOOKUP_TYPES.join(' / '), 'lookupType');
    }
    if (!endpoint) {
      throw new ValidationError('选择查询方式后必须填写端点', 'endpoint');
    }
    if (lookupType === 'whois') {
      validateWhoisTcpEndpoint(endpoint, 'endpoint');
    }
    // HTTP 类端点必须是 http(s) 公网绝对地址，且用 {domain} 占位 ——
    // 少了占位符，所有域名都会查到同一个固定地址上
    if (lookupType !== 'whois') {
      if (!/^https?:\/\/[^\s]+$/i.test(endpoint)) {
        throw new ValidationError('HTTP 端点必须是以 http:// 或 https:// 开头的完整地址', 'endpoint');
      }
      if (!endpoint.includes('{domain}')) {
        throw new ValidationError('HTTP 端点要用 {domain} 占位，例如 https://rdap.example.org/domain/{domain}', 'endpoint');
      }
      validateExternalHttpUrl(endpoint, 'endpoint');
    }
    entry.lookup = { type: lookupType, endpoint };
  }

  return entry;
}

function freeDomainListPayload() {
  const manager = appState.freeDomainManager;
  return {
    entries: manager ? manager.listAll() : [],
    total: manager ? manager.size : 0
  };
}

export async function handleFreeDomainsApi(request) {
  const token = getCookie(request, 'admin_token');
  const payload = await verifyAuthToken(token, 'admin');

  if (!payload) {
    return new Response(JSON.stringify({ error: '需要管理员权限' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const kv = appState.env ? appState.env.DOMAIN_INFO : null;

  try {
    if (request.method === 'GET') {
      return new Response(JSON.stringify(freeDomainListPayload()), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    const data = await request.json();
    let action;
    try {
      action = validateAction(data.action, ['add', 'update', 'remove', 'restore']);
    } catch (error) {
      if (error instanceof ValidationError) {
        return new Response(JSON.stringify({ error: error.userMessage, field: error.field }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      throw error;
    }

    if (!kv) {
      return new Response(JSON.stringify({
        error: 'KV 未绑定（DOMAIN_INFO），无法保存白名单配置'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let entry;
    if (action !== 'restore') {
      try {
        entry = normalizeSuffixPayload(data);
      } catch (error) {
        if (error instanceof ValidationError) {
          return new Response(JSON.stringify({ error: error.userMessage, field: error.field }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        throw error;
      }
    }

    const suffix = action === 'restore'
      ? String(data.suffix || '').trim().toLowerCase()
      : entry.suffix;

    if (!suffix) {
      return new Response(JSON.stringify({ error: '缺少 suffix 参数' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    await updateFreeDomainEntries(kv, entries => {
      if (action === 'restore') return dropEntry(entries, suffix);
      if (action === 'remove') {
        // 内置/环境变量条目不能真的删掉，只能写一条 disabled 覆盖标记；
        // KV 层优先级最高，于是它就"消失"了，但仍能在管理页面恢复
        return upsertEntry(entries, { suffix, disabled: true });
      }
      return upsertEntry(entries, { ...entry, disabled: false });
    });

    // saveFreeDomainEntries 已经把新配置写进内存缓存，这里直接重建管理器即可。
    // 同时清掉 whoisService 单例，避免它继续持有旧的白名单引用。
    const kvEntries = await loadFreeDomainEntries(kv);
    appState.freeDomainManager = new FreeDomainManager({
      overrides: appState.env ? appState.env.FREE_DOMAIN_SUFFIXES : undefined,
      kvEntries
    });
    appState.whoisService = null;

    const messages = {
      add: `已添加 ${suffix}`,
      update: `已更新 ${suffix}`,
      remove: `已停用 ${suffix}`,
      restore: `已恢复 ${suffix} 的默认配置`
    };

    return new Response(JSON.stringify({
      success: true,
      message: messages[action],
      ...freeDomainListPayload()
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('免费域名配置错误:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/* ------------------------------------------------------------------ *
 * 页面渲染的公共部分：条件请求 + 后台补全
 * ------------------------------------------------------------------ */

/** FNV-1a，够快也够散，只用来给 HTML 生成 ETag */
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16) + '-' + str.length.toString(16);
}

/**
 * 页面响应：ETag + 304。
 *
 * 之前用 Cache-Control: no-store，浏览器每次导航都得把整页（几十万字符）重新
 * 下载一遍。页面内容完全由数据决定，数据没变时 HTML 也没变，用 ETag 做条件
 * 请求就能让"数据没变"的访问只回几十字节。
 *
 * 用 no-cache 而不是 no-store：允许浏览器留副本，但每次使用前必须回来验证。
 */
export function htmlResponse(request, html, options = {}) {
  const etag = '"' + hashString(html) + '"';
  // 公开页（米表）不带任何用户相关状态，可以让 CDN 缓存一分钟；后台与访客页
  // 必须 private + Vary: Cookie，否则不同账号会拿到别人的页面
  const isPublic = options.public === true;
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': isPublic ? 'public, max-age=60, stale-while-revalidate=300' : 'private, no-cache, must-revalidate',
    'ETag': etag,
    ...SECURITY_HEADERS,
    ...(isPublic ? {} : { Vary: 'Cookie' })
  };

  const inm = request && request.headers ? request.headers.get('if-none-match') : null;
  if (inm && inm.split(',').some(tag => tag.trim() === etag)) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(html, { status: 200, headers });
}

/**
 * 本次渲染有域名没查完时，把剩下的交给 ctx.waitUntil 继续。
 *
 * 为什么不直接在请求里查完：DNSHE 公共接口按 2 秒一个排队，几十个域名就是
 * 一分多钟，浏览器早就超时了。先渲染已知的，剩下的后台慢慢补，用户下次刷新
 * 就能看到完整数据。
 */
function scheduleBackgroundFill(ctx, pending) {
  if (!pending || !ctx || typeof ctx.waitUntil !== 'function') return;

  ctx.waitUntil((async () => {
    try {
      const zones = await fetchCloudflareDomainsInfo();
      const result = await fetchDomainInfo(zones, { budgetMs: CONFIG.PAGE_BACKGROUND_BUDGET });
      logger.info('后台补全域名信息完成', { total: zones.length, pending: result.pending });
    } catch (error) {
      logger.warn('后台补全域名信息失败', { error: error.message });
    }
  })());
}

export async function handleFrontend(request, env, ctx) {
  try {
    // 如果设置了访问密码,验证token
    // 注意要同时判断明文（环境变量）和哈希（KV 设置），只判断前者会让
    // 「在设置页设了密码」的部署变成完全公开
    const authEnabled = Boolean(appState.ACCESS_PASSWORD || appState.ACCESS_PASSWORD_HASH);

    const token = getCookie(request, 'access_token');
    const payload = await verifyAuthToken(token, 'access');
    const loggedIn = Boolean(payload);

    // 未登录的访客不该看到内部面板，而是公开米表 —— 首页就是这个站点的门面。
    // 只要米表开着就去米表，**有访问密码也一样**：米表本来就对所有人开放，
    // 密码保护的是面板。早先只在「无密码」时跳转，导致设过密码的部署永远进不了米表。
    // 已登录的人仍然直接进面板 —— 站主自己点首页不该被踢回展示页。
    if (!loggedIn) {
      const kv = appState.env ? appState.env.DOMAIN_INFO : null;
      const market = appState.marketConfig || await loadMarketConfig(kv);
      // 跳转不带缓存：以前出过「改了跳转规则、浏览器还按老结果跳」的情况，
      // 一个 no-store 省掉一整轮「是不是没部署成功」的排查
      const go = to => new Response(null, {
        status: 302,
        headers: { Location: to, 'Cache-Control': 'no-store' }
      });
      if (market.enabled || !authEnabled) {
        // 用重定向而不是直接渲染：/market 是一个独立的公开地址，可以直接分享出去，
        // 两种入口渲染同一份页面，不会出现"首页和米表长得不一样"的分叉
        return go(new URL(request.url).origin + '/market');
      }
      return go(`${new URL(request.url).origin}/login`);
    }

    const startedAt = Date.now();
    const domains = await fetchCloudflareDomainsInfo();
    const { domains: domainsWithInfo, pending } = await fetchDomainInfo(domains, {
      budgetMs: CONFIG.PAGE_LOOKUP_BUDGET
    });

    scheduleBackgroundFill(ctx, pending);

    logger.info('前台页面渲染完成', {
      domains: domainsWithInfo.length,
      pending,
      ms: Date.now() - startedAt
    });

    // 概览页要展示精选域名，访客也得看得到 —— 米表内容本来就对所有人公开，
    // 这里给访客的同样是归一化后的条目，没有额外字段。
    const market = appState.marketConfig || await loadMarketConfig(appState.env ? appState.env.DOMAIN_INFO : null);

    return htmlResponse(request, generateHTML(domainsWithInfo, false, { pending, market }));
  } catch (error) {
    console.error('前台页面异常:', error);
    return new Response('页面加载失败，请稍后重试', {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS }
    });
  }
}

/* ---------------- 米表（公开页 + 管理接口） ---------------- */

/**
 * 页脚「免费域名」一排的数据源。
 * 从注册表生成而不是从 KV 读：服务商官网是事实，不是配置。
 * 用户在「免费域名」页加一条后缀时，只要 provider 名对得上，页脚就自动多一个链接，
 * 不需要他再去「米表 → 友情链接」里手工抄一遍。
 */
function marketProviders() {
  const manager = appState.freeDomainManager;
  return manager ? manager.providerLinks() : [];
}

/**
 * 公开的米表页。**不做任何鉴权**，所以这里的每一个字段都要有明确来源：
 * 域名、注册日、到期日来自域名数据，其余（价格/卖点/分类/备注）来自
 * market-store 的归一化结果。注册商、账户、备注、巡检结论一律不进页面。
 */
export async function handleMarket(request, env, ctx) {
  try {
    const kv = appState.env ? appState.env.DOMAIN_INFO : null;
    const config = appState.marketConfig || await loadMarketConfig(kv);

    const friends = withBuiltinFriends(config.friends);

    if (!config.enabled || !config.entries.length) {
      return htmlResponse(request, marketEmptyHtml({
        project: PROJECT,
        version: CONFIG.VERSION,
        reason: config.enabled ? '米表里还没有添加域名' : '本站暂未开放域名出售',
        // 空页也要带友链：这一页是直接分享出去的落地页，页脚空着会显得没做完
        friends,
        providers: marketProviders()
      }), { public: true });
    }

    // 零同步外网请求：直接按米表白名单从本地 KV（custom_domains + whois 缓存）拼出日期，
    // 缺失项在 ctx.waitUntil 里后台补查，彻底解决首页因上游超时阻塞数十秒的问题
    const items = await resolveMarketItems(config.entries, ctx);

    return htmlResponse(request, marketHtml({
      project: PROJECT,
      version: CONFIG.VERSION,
      config: { ...config, friends },
      items,
      providers: marketProviders()
    }), { public: true });
  } catch (error) {
    console.error('米表页面异常:', error);
    return new Response('页面加载失败，请稍后重试', {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS }
    });
  }
}

/** 米表配置读写：只有管理员能碰 */
export async function handleMarketApi(request) {
  const token = getCookie(request, 'admin_token');
  const payload = await verifyAuthToken(token, 'admin');

  if (!payload) {
    return new Response(JSON.stringify({ error: '需要管理员权限' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const kv = appState.env ? appState.env.DOMAIN_INFO : null;

  try {
    if (request.method === 'GET') {
      const config = await loadMarketConfig(kv);
      return new Response(JSON.stringify({ config }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    if (!kv) {
      return jsonError(new Error('KV 未绑定（DOMAIN_INFO），无法保存米表配置'), 400);
    }

    const body = await request.json();
    const config = await saveMarketConfig(kv, body && body.config ? body.config : body);
    appState.marketConfig = config;

    // 主动失效公开米表的 Workers 边缘缓存，让后台保存立即对访客可见
    try {
      if (typeof caches !== 'undefined' && caches.default) {
        const origin = new URL(request.url).origin;
        await caches.default.delete(new Request(origin + '/market', { method: 'GET' }));
      }
    } catch {
      // 忽略边缘缓存清理失败
    }

    const audit = getAuditLogger(appState.env);
    if (audit) {
      await audit.log(AUDIT_EVENTS.MARKET_UPDATED, {
        enabled: config.enabled,
        entries: config.entries.length
      }, request);
    }

    return jsonOk('米表已保存', { config });
  } catch (error) {
    return jsonError(error, 400);
  }
}

export async function handleAdmin(request, env, ctx) {
  try {
    // 验证管理员token
    const token = getCookie(request, 'admin_token');
    const payload = await verifyAuthToken(token, 'admin');

    if (!payload) {
      return Response.redirect(`${new URL(request.url).origin}/admin-login`, 302);
    }

    const startedAt = Date.now();
    const domains = await fetchCloudflareDomainsInfo();
    const { domains: domainsWithInfo, pending } = await fetchDomainInfo(domains, {
      budgetMs: CONFIG.PAGE_LOOKUP_BUDGET
    });

    scheduleBackgroundFill(ctx, pending);

    logger.info('管理页渲染完成', {
      domains: domainsWithInfo.length,
      pending,
      ms: Date.now() - startedAt
    });

    const market = await loadMarketConfig(env ? env.DOMAIN_INFO : null);

    return htmlResponse(request, generateHTML(domainsWithInfo, true, { pending, market }));
  } catch (error) {
    console.error('管理页面异常:', error);
    return new Response('管理页面加载失败，请稍后重试', {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS }
    });
  }
}

export async function handleLogin(request, env) {
  const locale = getLocale(request);
  const ip = getClientIp(request);
  const limiter = getRateLimiter(env);
  const logger = getAuditLogger(env);

  try {
    if (limiter) {
      const isLocked = await limiter.isLockedOut(ip);
      if (isLocked) {
        return loginPageResponse(generateLoginHTML(t(locale, 'login.title'), "/login", t(locale, 'login.locked')), 429);
      }
    }

    if (request.method === "POST") {
      if (limiter) {
        // 仅在 POST 提交密码时扣减尝试配额，避免 GET 打开/刷新登录页误耗尽次数
        const rateCheck = await limiter.checkLoginLimit(ip);
        if (!rateCheck.allowed) {
          return loginPageResponse(
            generateLoginHTML(t(locale, 'login.title'), "/login", t(locale, 'login.rateLimited', { seconds: rateCheck.retryAfter })),
            429,
            { "Retry-After": String(rateCheck.retryAfter) }
          );
        }
      }

      const formData = await request.formData();
      const password = formData.get("password");

      console.log("前台登录尝试");

      if (await verifyAccessPassword(password)) {
        console.log("前台登录成功");

        if (limiter) await limiter.clearFailedLogins(ip);
        if (logger) await logger.log(AUDIT_EVENTS.LOGIN_SUCCESS, {}, request);

        const maxAge = sessionSeconds();
        const token = await createAuthToken('access', maxAge);
        const isHttps = request.url.startsWith('https://');

        return new Response("Login successful", {
          status: 302,
          headers: {
            "Location": "/",
            "Set-Cookie": createCookieHeader('access_token', token, maxAge, isHttps),
            ...SECURITY_HEADERS
          }
        });
      } else {
        console.log("前台登录失败：密码错误");

        if (limiter) await limiter.recordFailedLogin(ip);
        if (logger) await logger.log(AUDIT_EVENTS.LOGIN_FAILED, { reason: 'invalid_password' }, request);

        return loginPageResponse(generateLoginHTML(t(locale, 'login.title'), "/login", t(locale, 'login.error')), 401);
      }
    }

    return loginPageResponse(generateLoginHTML(t(locale, 'login.title'), "/login"));
  } catch (error) {
    console.error('登录处理异常:', error);
    return createErrorResponse(new ApiError(ERROR_CODES.INTERNAL_ERROR, '登录处理失败，请稍后重试', 500));
  }
}

export async function handleAdminLogin(request, env) {
  const locale = getLocale(request);
  const ip = getClientIp(request);
  const limiter = getRateLimiter(env);
  const logger = getAuditLogger(env);

  try {
    console.log("处理管理员登录请求");

    if (limiter) {
      const isLocked = await limiter.isLockedOut(`admin:${ip}`);
      if (isLocked) {
        return loginPageResponse(generateLoginHTML(t(locale, 'admin.title'), "/admin-login", t(locale, 'login.locked')), 429);
      }
    }

    if (request.method === "POST") {
      if (limiter) {
        const rateCheck = await limiter.checkLimit(`admin:${ip}`, 3, RATE_LIMIT_CONFIG.LOGIN_WINDOW_MS);
        if (!rateCheck.allowed) {
          return loginPageResponse(
            generateLoginHTML(t(locale, 'admin.title'), "/admin-login", t(locale, 'login.rateLimited', { seconds: rateCheck.retryAfter })),
            429,
            { "Retry-After": String(rateCheck.retryAfter) }
          );
        }
      }

      console.log("处理POST登录表单");
      const formData = await request.formData();
      const password = formData.get("password");

      console.log("验证管理员密码");

      if (await verifyAdminPassword(password)) {
        console.log("管理员登录成功");

        if (limiter) await limiter.clearFailedLogins(`admin:${ip}`);
        if (logger) await logger.log(AUDIT_EVENTS.ADMIN_LOGIN_SUCCESS, {}, request);

        const maxAge = sessionSeconds();
        const token = await createAuthToken('admin', maxAge);
        const isHttps = request.url.startsWith('https://');

        return new Response("Admin login successful", {
          status: 302,
          headers: {
            "Location": "/admin",
            "Set-Cookie": createCookieHeader('admin_token', token, maxAge, isHttps),
            ...SECURITY_HEADERS
          }
        });
      } else {
        console.log("管理员登录失败：密码错误");

        if (limiter) await limiter.recordFailedLogin(`admin:${ip}`);
        if (logger) await logger.log(AUDIT_EVENTS.ADMIN_LOGIN_FAILED, { reason: 'invalid_password' }, request);

        return loginPageResponse(generateLoginHTML(t(locale, 'admin.title'), "/admin-login", t(locale, 'admin.error')), 401);
      }
    }

    return loginPageResponse(generateLoginHTML(t(locale, 'admin.title'), "/admin-login"));
  } catch (error) {
    console.error('管理员登录异常:', error);
    return createErrorResponse(new ApiError(ERROR_CODES.INTERNAL_ERROR, '管理员登录处理失败，请稍后重试', 500));
  }
}

/**
 * 退出前台登录。
 *
 * 用 GET 而不是 POST：退出是个幂等的"清状态"操作，做成链接才能在
 * 没有 JS 的情况下也能用。Cookie 是 SameSite=Strict，跨站请求根本带不上，
 * 所以不怕被人用一张图片把你登出。
 */
export async function handleLogout(request) {
  const isHttps = request.url.startsWith('https://');
  const logger = getAuditLogger(appState.env);

  try {
    if (logger) await logger.log(AUDIT_EVENTS.LOGOUT, {}, request);
  } catch (error) {
    console.error('退出登录审计写入失败:', error);
  }

  return new Response(null, {
    status: 302,
    headers: {
      'Location': '/login',
      'Set-Cookie': createClearCookieHeader('access_token', isHttps),
      'Cache-Control': 'no-store'
    }
  });
}

/**
 * 退出管理员登录。
 *
 * 连 access_token 一起清：管理员会话能看到全部账户与凭证，在共用设备上
 * 只清 admin_token 会留下一个还能读域名的前台会话，等于没退干净。
 */
export async function handleAdminLogout(request) {
  const isHttps = request.url.startsWith('https://');
  const logger = getAuditLogger(appState.env);

  try {
    if (logger) await logger.log(AUDIT_EVENTS.ADMIN_LOGOUT, {}, request);
  } catch (error) {
    console.error('退出登录审计写入失败:', error);
  }

  const headers = new Headers({
    'Location': '/admin-login',
    'Cache-Control': 'no-store'
  });
  headers.append('Set-Cookie', createClearCookieHeader('admin_token', isHttps));
  headers.append('Set-Cookie', createClearCookieHeader('access_token', isHttps));

  return new Response(null, { status: 302, headers });
}

export async function handleAuditLogs(request, env) {
  try {
    const adminToken = getCookie(request, 'admin_token');
    const isAdmin = await verifyAuthToken(adminToken, 'admin');

    if (!isAdmin) {
      return createErrorResponse(new ApiError(ERROR_CODES.AUTH_FAILED, 'Admin authentication required', 401));
    }

    const logger = getAuditLogger(env);
    if (!logger) {
      return createErrorResponse(new ApiError(ERROR_CODES.CONFIG_ERROR, 'Audit logging not configured', 500));
    }

    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit') || '100', 10);
    const offset = parseInt(url.searchParams.get('offset') || '0', 10);

    const logs = await logger.getLogs(Math.min(limit, 500), offset);

    return createSuccessResponse({
      logs: logs,
      pagination: {
        limit: limit,
        offset: offset,
        hasMore: logs.length === limit
      }
    });
  } catch (error) {
    console.error('获取审计日志异常:', error);
    return createErrorResponse(new ApiError(ERROR_CODES.INTERNAL_ERROR, error.message, 500));
  }
}

export async function handleWhoisRequest(request, domain) {
  try {
    // 访客也能点域名页的「刷新 WHOIS」，所以不要求 admin —— 但必须登录。
    const session = await requireAnySession(request);
    if (!session) {
      return new Response(JSON.stringify({
        error: true,
        message: '需要登录'
      }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 速率限制检查，防止借抽屉接口刷爆上游 WHOIS 配额与 KV 写额度
    const ip = getClientIp(request);
    const limiter = getRateLimiter(appState.env);
    if (limiter) {
      const { allowed, retryAfter } = await limiter.checkApiLimit(ip);
      if (!allowed) {
        return new Response(JSON.stringify({
          error: true,
          message: '请求过于频繁，请稍后重试'
        }), {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(retryAfter || 60)
          }
        });
      }
    }

    // 严格校验域名格式，拦截路径遍历与上游代理参数注入
    let validDomain;
    try {
      validDomain = validateDomain(domain);
    } catch (error) {
      if (error instanceof ValidationError) {
        return new Response(JSON.stringify({
          error: true,
          message: error.userMessage,
          field: error.field
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      throw error;
    }

    const isAdminSession = session === 'admin';
    console.log('处理WHOIS请求: ' + validDomain + ' (' + session + ')');

    const service = getWhoisService();
    let whoisInfo;
    let sync = { saved: false, reason: 'readonly' };
    let rawData = null;

    if (isAdminSession) {
      // 管理员点「刷新 WHOIS」：强制穿透缓存，并将有效实时结果同步写回自定义域名记录
      whoisInfo = await service.query(validDomain, { forceRefresh: true });
      sync = await syncCustomDomainFromLookup(validDomain, whoisInfo, { explicit: true });

      if (!appState.freeDomainManager.isFree(validDomain) && CONFIG.WHOIS_PROXY) {
        try {
          const response = await fetch(`${CONFIG.WHOIS_PROXY}/api/lookup?query=${encodeURIComponent(validDomain)}`, {
            method: 'GET',
            headers: {
              'Accept': 'application/json',
              'User-Agent': `DSMC/${CONFIG.VERSION}`,
            },
            signal: AbortSignal.timeout(CONFIG.TIMEOUT)
          });

          if (response.ok) {
            const data = await response.json();
            rawData = data.result?.rawWhoisContent || data.rawData || data.raw_data;
          }
        } catch (error) {
          console.warn('获取原始WHOIS数据失败: ' + validDomain, error.message);
        }
      }
    } else {
      // 只读访客：仅允许对本站纳管域名在缓存缺失时补查，非纳管域名仅读缓存，且绝不改写 KV 自定义域名记录
      await appState.customDomainManager.loadFromKV();
      let managed = Boolean(appState.customDomainManager.getDomain(validDomain));
      if (!managed) {
        const zones = await fetchCloudflareDomainsInfo();
        managed = zones.some(z => String(z && z.name || '').toLowerCase() === validDomain);
      }
      whoisInfo = await service.query(validDomain, {
        forceRefresh: false,
        cacheOnly: !managed
      });
    }

    return new Response(JSON.stringify({
      error: false,
      // 回显实际查询的域名：用户核对数据时最容易搞混的就是"这条是谁的"
      queriedDomain: validDomain,
      data: whoisInfo,
      rawData: rawData,
      // 抽屉里也要知道这次到底有没有写进库，否则"已更新"的提示会骗人
      saved: sync.saved,
      savedNote: isAdminSession ? syncNote(validDomain, sync) : `域名 ${validDomain} 已查询（只读模式）`,
      problem: isAdminSession ? SYNC_PROBLEMS.has(sync.reason) : false
    }), {
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('WHOIS请求处理异常: ' + domain, error);
    return new Response(JSON.stringify({
      error: true,
      message: `获取WHOIS数据失败: ${error.message}`
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
export async function handleApiUpdate(request) {
  try {
    console.log("处理API更新请求");

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "只支持POST请求" }), {
        status: 405,
        headers: { "Content-Type": "application/json" }
      });
    }

    // 验证管理员权限 - 使用安全token验证
    const token = getCookie(request, 'admin_token');
    const payload = await verifyAuthToken(token, 'admin');

    if (!payload) {
      return new Response(JSON.stringify({ error: "未授权访问" }), {
        status: 401,
        headers: { "Content-Type": "application/json" }
      });
    }

    const data = await request.json();
    const { action, domain, force } = data;

    if (!action) {
      return new Response(JSON.stringify({ error: "缺少action参数" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    let result = {};

    switch (action) {
      case "refresh":
        result = await handleRefreshAction(domain, force);
        break;
      case "clear-cache":
        result = await handleClearCacheAction(domain);
        break;
      case "test-apis":
        result = await handleTestApisAction();
        break;
      case "get-stats":
        result = await handleGetStatsAction();
        break;
      default:
        return new Response(JSON.stringify({ error: "不支持的action" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
    }

    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" }
    });

  } catch (error) {
    if (error instanceof ValidationError) {
      return jsonError(error, 400);
    }
    console.error("API更新处理异常:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: API_JSON_HEADERS
    });
  }
}

export async function handleRefreshAction(domain, force) {
  if (domain) {
    domain = validateDomain(domain);
    console.log('刷新单个域名: ' + domain + ' (强制: ' + force + ')');

    // 刷新就是刷新，不顺手续期。
    // 以前免费域名在这里先把到期日 +1 年再返回，点一次「刷新 WHOIS」就等于
    // 悄悄改了数据，也让「标记已续费」变成唯一能改日期的入口——两件事被搅在一起。
    // 续期请走 /api/custom-domains 的 update（前端「标记已续费」）。
    const service = getWhoisService();
    const info = await service.query(domain, { forceRefresh: Boolean(force) });

    // 查到真数据就落库，抽屉里刷出来的结果下次打开还在。
    // 这里是用户点了「刷新」，传 explicit 让冻结的自定义域名也能被覆盖
    const sync = await syncCustomDomainFromLookup(domain, info, { explicit: true });
    // 没写回时留一条日志：这类问题在页面上只表现为「刷新了但没变」，
    // 没有日志就只能靠猜是缓存、是冻结、还是第三方没返回
    if (!sync.saved && sync.reason !== 'not-custom') {
      logger.info('刷新未写回自定义域名', { domain, reason: sync.reason, dataSource: info && info.dataSource });
    }

    return {
      success: true,
      // 前端据此决定提示的颜色：没问题就是绿的，没写成要说清楚原因
      saved: sync.saved,
      problem: SYNC_PROBLEMS.has(sync.reason),
      message: syncNote(domain, sync),
      data: info
    };
  } else {
    console.log("刷新所有域名");
    // 强制刷新时绕过 Zone 列表缓存，否则刚在 Cloudflare 加的域名要等两分钟
    const domains = await fetchCloudflareDomainsInfo({ force: Boolean(force) });

    if (force) {
      await appState.cacheManager.clearAll();
      console.log("已清除所有缓存");
    }

    const updated = await fetchDomainInfo(domains, { budgetMs: CONFIG.PAGE_BACKGROUND_BUDGET });
    return {
      success: true,
      message: updated.pending
        ? `已更新 ${updated.domains.length - updated.pending} 个域名，${updated.pending} 个未查完（稍后刷新继续补）`
        : `已更新 ${updated.domains.length} 个域名信息`,
      count: updated.domains.length,
      pending: updated.pending,
      force: force
    };
  }
}

export async function handleClearCacheAction(domain) {
  if (domain) {
    domain = validateDomain(domain);
    await appState.cacheManager.delete(domain);
    return {
      success: true,
      message: `域名 ${domain} 缓存已清除`
    };
  } else {
    const count = await appState.cacheManager.clearAll();
    return {
      success: true,
      message: `所有缓存已清除，共 ${count} 个项目`
    };
  }
}

export async function handleTestApisAction() {
  console.log("🧪 测试API密钥状态");
  const results = await appState.apiKeyManager.testAll();

  return {
    success: true,
    message: "API密钥测试完成",
    results: results.map(item => ({
      username: item.username,
      status: item.ok ? '正常' : '异常',
      error: item.error,
      active: item.active,
      errorCount: item.errorCount
    }))
  };
}

export async function handleGetStatsAction() {
  console.log("获取系统统计信息");

  const domains = await fetchCloudflareDomainsInfo();
  const activeKeys = appState.apiKeyManager.getActiveKeys();

  // 获取缓存统计
  let cacheList = { keys: [] };
  if (appState.env && appState.env.DOMAIN_INFO) {
    cacheList = await appState.env.DOMAIN_INFO.list({ prefix: 'whois_' });
  } else {
    console.error('❌ DOMAIN_INFO KV命名空间未初始化');
  }

  return {
    success: true,
    stats: {
      totalDomains: domains.length,
      activeApiKeys: activeKeys.length,
      totalApiKeys: appState.apiKeyManager.keys.length,
      cachedDomains: cacheList.keys.length,
      version: CONFIG.VERSION,
      lastUpdate: new Date().toISOString()
    }
  };
}
