// 输入验证工具函数

import { ValidationError } from './errors.js';

/**
 * 验证域名格式
 */
export function validateDomain(domain) {
  if (!domain || typeof domain !== 'string') {
    throw new ValidationError('域名不能为空', 'domain');
  }

  domain = domain.trim().toLowerCase();

  if (domain.length === 0) {
    throw new ValidationError('域名不能为空', 'domain');
  }

  if (domain.length > 253) {
    throw new ValidationError('域名长度不能超过253字符', 'domain');
  }

  const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

  if (!domainRegex.test(domain)) {
    throw new ValidationError('域名格式无效,请输入有效的域名(例如: example.com)', 'domain');
  }

  const parts = domain.split('.');
  if (parts.length < 2) {
    throw new ValidationError('域名必须包含至少一个点(例如: example.com)', 'domain');
  }

  for (const part of parts) {
    if (part.length === 0 || part.length > 63) {
      throw new ValidationError('域名各部分长度必须在1-63字符之间', 'domain');
    }
  }

  // 防止危险输入 (注意: 不包括斜杠,因为域名本身不应包含斜杠)
  if (/[<>\"\'\/\x00-\x1f\x7f]/.test(domain)) {
    throw new ValidationError('域名包含非法字符', 'domain');
  }

  // 防止路径遍历 (检查连续的点)
  if (/\.\./.test(domain)) {
    throw new ValidationError('域名包含非法字符(路径遍历尝试)', 'domain');
  }

  return domain;
}

/**
 * 验证API密钥格式
 */
export function validateApiKey(apiKey) {
  if (!apiKey || typeof apiKey !== 'string') {
    throw new ValidationError('API密钥不能为空', 'apiKey');
  }

  apiKey = apiKey.trim();

  if (apiKey.length < 20 || apiKey.length > 200) {
    throw new ValidationError('API密钥长度无效', 'apiKey');
  }

  if (/[\x00-\x1f\x7f<>\"\'\\]/.test(apiKey)) {
    throw new ValidationError('API密钥包含非法字符', 'apiKey');
  }

  return apiKey;
}

/**
 * 验证action参数
 */
export function validateAction(action, allowedActions) {
  if (!action || typeof action !== 'string') {
    throw new ValidationError('操作类型不能为空', 'action');
  }

  action = action.trim().toLowerCase();

  if (!allowedActions.includes(action)) {
    throw new ValidationError(
      `无效的操作类型。允许: ${allowedActions.join(', ')}`,
      'action'
    );
  }

  return action;
}

/**
 * 判断主机名是否为环回、私网、链路本地或云元数据地址（防 SSRF）
 */
export function isPrivateOrLocalHost(hostname) {
  const raw = String(hostname || '').trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!raw) return true;

  if (
    raw === 'localhost' ||
    raw.endsWith('.localhost') ||
    raw.endsWith('.internal') ||
    raw === '0.0.0.0' ||
    raw === '::' ||
    raw === '::1'
  ) {
    return true;
  }

  // IPv6 环回 / 唯一本地 (fc00::/7) / 链路本地 (fe80::/10) / IPv4 映射地址
  if (raw.includes(':')) {
    if (/^(fe[89ab][0-9a-f]:|fc[0-9a-f]{2}:|fd[0-9a-f]{2}:)/i.test(raw)) return true;
    const mapped = raw.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
    if (mapped) return isPrivateOrLocalHost(mapped[1]);
    return false;
  }

  // 纯数字或十六进制/八进制 IP 变形一律拦截（合法公网域名 TLD 不会是纯数字）
  if (/^(0x[0-9a-f]+|\d+)$/i.test(raw)) return true;

  const ipv4 = raw.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const parts = ipv4.slice(1).map(Number);
    if (parts.some(n => n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }

  return false;
}

/**
 * 校验外部 HTTP(S) 地址：协议合法、不含账密、不指向内网或环回地址
 */
export function validateExternalHttpUrl(rawUrl, field = 'url') {
  const text = String(rawUrl || '').trim();
  if (!/^https?:\/\/[^\s]+$/i.test(text)) {
    throw new ValidationError('HTTP 端点必须是 http(s):// 开头的完整地址', field);
  }

  // 若包含 {domain} 占位符，先替换成合法示例域名做 URL 结构校验
  const sample = text.replace(/\{domain\}/g, 'example.com');
  let parsed;
  try {
    parsed = new URL(sample);
  } catch {
    throw new ValidationError('HTTP 端点必须是 http(s):// 开头的完整地址', field);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ValidationError('HTTP 端点必须是 http(s):// 开头的完整地址', field);
  }
  if (parsed.username || parsed.password) {
    throw new ValidationError('URL 中不允许包含用户名或密码', field);
  }
  if (isPrivateOrLocalHost(parsed.hostname)) {
    throw new ValidationError('不允许使用内网、环回或元数据地址', field);
  }

  return text;
}

/**
 * 校验 WHOIS/TCP 端点：host 或 host:port，禁止私网主机与危险特权端口
 */
export function validateWhoisTcpEndpoint(endpoint, field = 'endpoint') {
  const text = String(endpoint || '').trim();
  const m = text.match(/^([a-z0-9.-]+)(?::(\d{1,5}))?$/i);
  if (!m) {
    throw new ValidationError('WHOIS/TCP 端点格式应为 host 或 host:port', field);
  }

  const host = m[1].toLowerCase();
  if (isPrivateOrLocalHost(host) || /\.\./.test(host) || host.startsWith('-') || host.endsWith('-')) {
    throw new ValidationError('WHOIS/TCP 端点主机名无效或不允许指向内网地址', field);
  }

  if (m[2] !== undefined) {
    const port = Number(m[2]);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new ValidationError('WHOIS/TCP 端口必须在 1–65535 之间', field);
    }
    if (port !== 43 && port < 1024) {
      throw new ValidationError('WHOIS/TCP 仅允许标准 43 端口或 1024 以上非特权端口', field);
    }
  }

  return text;
}