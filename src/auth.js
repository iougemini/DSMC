// 认证工具模块 - HMAC-SHA256 签名 Token 与 Cookie

import { appState } from './app-state.js';

/**
 * 常量时间字符串比较 - 防止时序攻击
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function secureCompare(a, b) {
  if (!a || !b) return false;

  const aStr = String(a);
  const bStr = String(b);
  const maxLen = Math.max(aStr.length, bStr.length);

  let result = aStr.length ^ bStr.length;
  for (let i = 0; i < maxLen; i++) {
    const aChar = i < aStr.length ? aStr.charCodeAt(i) : 0;
    const bChar = i < bStr.length ? bStr.charCodeAt(i) : 0;
    result |= aChar ^ bChar;
  }
  return result === 0;
}

/**
 * 生成HMAC签名的认证token
 * @param {string} data - 要签名的数据
 * @param {string} secret - 密钥
 * @returns {Promise<string>} hex 编码的签名
 */
export async function generateHMAC(data, secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(data)
  );

  const hashArray = Array.from(new Uint8Array(signature));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * 获取 token 签名密钥
 * 1. 优先使用独立 TOKEN_SECRET, 未配置时回退到对应密码(向后兼容)
 * 2. 强制按角色域隔离(admin / access 互不通用), 并混入当前角色的密码指纹,
 *    确保访客无法跨角色伪造管理员 token, 且修改密码后对应角色的旧会话立即失效
 */
function getTokenSecret(type) {
  const role = type === 'admin' ? 'admin' : 'access';
  const base = appState.TOKEN_SECRET ||
    (role === 'admin' ? appState.ADMIN_PASSWORD : appState.ACCESS_PASSWORD);
  if (!base) return '';

  const credMaterial = role === 'admin'
    ? (appState.ADMIN_PASSWORD_HASH && appState.ADMIN_PASSWORD_HASH.hash
        ? String(appState.ADMIN_PASSWORD_HASH.hash)
        : String(appState.ADMIN_PASSWORD || ''))
    : (appState.ACCESS_PASSWORD_HASH && appState.ACCESS_PASSWORD_HASH.hash
        ? String(appState.ACCESS_PASSWORD_HASH.hash)
        : String(appState.ACCESS_PASSWORD || ''));

  return `dsmc-v2:${role}:${base}:${credMaterial}`;
}

/**
 * 创建带签名的认证token
 * @param {string} type - token类型 ('access' 或 'admin')
 * @param {number} expiresIn - 过期时间(秒),默认24小时
 * @returns {Promise<string>} 签名的token
 */
export async function createAuthToken(type, expiresIn = 86400) {
  const secret = getTokenSecret(type);
  if (!secret) {
    throw new Error('未配置认证密钥，无法签发 Token');
  }

  const payload = {
    type: type,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + expiresIn
  };

  const payloadStr = JSON.stringify(payload);
  const payloadB64 = btoa(payloadStr);

  const signature = await generateHMAC(payloadB64, secret);

  return `${payloadB64}.${signature}`;
}

/**
 * 验证认证token
 * @param {string} token - 待验证的token
 * @param {string} type - 预期的token类型
 * @returns {Promise<Object|null>} 解析的payload或null(验证失败)
 */
export async function verifyAuthToken(token, type) {
  if (!token || typeof token !== 'string') {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const [payloadB64, signature] = parts;

  try {
    const secret = getTokenSecret(type);
    if (!secret) {
      return null;
    }
    const expectedSignature = await generateHMAC(payloadB64, secret);

    if (!secureCompare(signature, expectedSignature)) {
      console.warn('⚠️ Token签名验证失败');
      return null;
    }

    const payloadStr = atob(payloadB64);
    const payload = JSON.parse(payloadStr);

    if (payload.type !== type) {
      console.warn(`⚠️ Token类型不匹配: 期望 ${type}, 实际 ${payload.type}`);
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      console.warn('⚠️ Token已过期');
      return null;
    }

    return payload;
  } catch (error) {
    console.error('❌ Token验证错误:', error.message);
    return null;
  }
}

/**
 * 从Cookie中提取token
 * @param {Request} request
 * @param {string} name - cookie名称
 * @returns {string|null}
 */
export function getCookie(request, name) {
  const cookie = request.headers.get("Cookie");
  if (!cookie || !name) return null;

  const escaped = String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match && match[1] ? match[1] : null;
}

/**
 * 生成设置Cookie的响应头
 * @param {string} name - cookie名称
 * @param {string} value - cookie值
 * @param {number} maxAge - 最大年龄(秒)
 * @param {boolean} secure - 是否仅HTTPS
 * @returns {string}
 */
export function createCookieHeader(name, value, maxAge = 86400, secure = false) {
  const parts = [
    `${name}=${value}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Strict',
    `Max-Age=${maxAge}`
  ];

  if (secure) {
    parts.push('Secure');
  }

  return parts.join('; ');
}

/**
 * 清除 cookie 用的 Set-Cookie 值。
 * 注意 Max-Age=0 之外还要把 value 置空：部分浏览器对"只改 Max-Age"的
 * 删除请求处理不一致，两者都写才可靠。
 */
export function createClearCookieHeader(name, secure = false) {
  const parts = [
    `${name}=`,
    'HttpOnly',
    'Path=/',
    'SameSite=Strict',
    'Max-Age=0'
  ];

  if (secure) {
    parts.push('Secure');
  }

  return parts.join('; ');
}