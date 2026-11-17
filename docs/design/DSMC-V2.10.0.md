# DSMC v2.10.0 变更说明

> 起因：用户给出两家免费域名平台的资料，要求加入免费域名列表并配好 whois 查询。
>
> - **Doma.in**：13 个扩展名，统一用 `https://rdap.cctld.com/`
> - **FurryBox**：6 个后缀，`whois.furry.box`，返回纯文本

## 一、先把两个接口摸清楚

资料里 Doma.in 只给了个基地址 `https://rdap.cctld.com/`，没给路径。直接访问会得到：

```json
{"errorCode":403,"description":["This host is an RDAP service and cannot be browsed directly.",
 "Query /domain/{name}, /nameserver/{name} or /entity/{handle}; see https://rdap.cctld.com/help."]}
```

`/help` 里写清了它服务的扩展名清单，正好和资料里的 13 个一致：

```
cc.ag, cc.je, cc.sk, cc.td, co.fo, co.ki, co.lu, com.fo, co.sk, co.td, edu.ax, wz.io, wz.org
```

所以端点是 `https://rdap.cctld.com/domain/{domain}`。响应是标准 RDAP，
`parseRdap` 不用改就能解析：

```
ldhName: wz.wz.org
event registration 2026-11-08T05:12:43Z
event expiration   2027-11-08T05:12:43Z
entity roles ['registrar'] vcard fn = 'doma.in'
```

**关键发现：到期日是 +1 年，不是永久。** 所以 `renew` 不能写 `permanent` ——
写了到期告警就永远沉默。这里跟 DigitalPlat 用同一套语义：`renew: 'auto'`，
查询成功时用真实到期日，查不到才回落到「自动续期」。

FurryBox 那边 `curl whois.furry.box/<domain>` 直接返回纯文本：

```
Domain Name:      z.site.tv
Registry:         FurryBox
Status:           active
Created:          2026-11-14 17:13:59 UTC
Expires:          2027-11-14 17:13:59 UTC
Name Servers:     ns1.furrydns.com
                  ns2.furrydns.com
                  (FurryBox default)
```

未注册时也是 **HTTP 200**，正文写 `Domain not registered.`：

```
% Query: nope-does-not-exist.site.tv
Domain not registered.
```

所以判断未注册只能看正文，不能看状态码。

## 二、新增查询类型 `whois-http`

现有的 `whois` 类型是 **TCP 43 端口**，走 `cloudflare:sockets`。FurryBox 是 HTTP，
两者不能混在一个类型里 —— 填错类型的结果是去连一个不存在的 43 端口，然后超时。

新类型只做两件事：

```js
const TEXT_TYPES = new Set(['whois-http']);

const PARSERS = {
  rdap: parseRdap,
  dnshe: parseDnshe,
  whois: parseWhoisText,
  'whois-http': parseWhoisText   // 复用同一套文本解析
};
```

在 `requestOnce` 里，拿到响应文本后分流：

```js
const text = await res.text();

if (TEXT_TYPES.has(spec.type)) {
  return parser(text, domain) || { error: `${tag} 响应无法解析` };
}
// 否则继续走 JSON.parse
```

不走这一步的话，纯文本会被 `JSON.parse` 拒掉，报出一句
「响应不是 JSON（可能被 WAF 拦截）」——**把接口本身没问题的情况说成被拦截了**，
排查方向直接跑偏。`Accept` 头也一并按类型切换，文本接口发 `text/plain`。

## 三、`parseWhoisText` 的三个坑

这套解析器原本是给 pp.ua 写的（`Key:Value`，冒号后无空格）。接 FurryBox 时暴露三处：

### 1. 多行 Name Servers 只收得到第一台

FurryBox 的 NS 只有第一行带 key，后面是缩进的裸主机名：

```
Name Servers:     ns1.furrydns.com
                  ns2.furrydns.com
                  (FurryBox default)
```

原来的循环「没有冒号就 `continue`」，于是第二台被丢掉，页面上看着像漏配了一台 NS。
现在记住上一行是不是 NS 段，续行里形如主机名的才收（`(FurryBox default)` 这种带括号的
自然被主机名正则挡掉）。

另外它用的是**复数** `Name Servers`，原来的判断只有单数 `Name Server` / `nameserver` /
`nserver`，复数会被当成普通字段存进 fields 里。

### 2. `Expires: never (permanent)` 不是日期

永久域名的到期日一栏写的是 `never (permanent)`，`toYmd` 解析失败 → `Unknown` →
页面显示「待设置」。**比显示错误日期更误导人**：用户会以为永久域名没配好。

换成 `9999-12-31` 这个哨兵值，和 DNSHE 的 `2999-12-31` 同一套约定，
下游 `isPermanentDate`（阈值 2900）就能认出是永久域名。

### 3. `Registry:` 没被当成注册商

FurryBox 没有 `Registrar:` 字段，写的是 `Registry: FurryBox`。不补进 pick 列表，
注册商一栏就是 `Unknown`，而 `resolveFreeDomain` 又只在 `live.registrar !== 'Unknown'`
时才覆盖元数据 —— 结果是查询成功了但注册商显示不出来。

## 四、写入时的端点校验

`normalizeSuffixPayload` 原来只校验 TCP 类型的 `host:port`，HTTP 类端点随手填什么都收。
补了两条：

```js
if (!/^https?:\/\/[^\s]+$/i.test(endpoint)) throw ...
if (!endpoint.includes('{domain}')) throw ...
```

第二条比第一条重要。少了 `{domain}` 占位，`replace('{domain}', ...)` 什么都不做，
**所有域名都会查到同一个固定地址上**。这种错配不会报错：接口返回 200，
解析也成功，只是每个域名都显示别人的到期日。这类"静默串数据"是最难查的一种。

## 五、验证

真实接口跑了一遍（2026-11-17）：

| 域名 | 结果 |
|---|---|
| `wz.wz.org` | 注册 2026-11-08 / 到期 2027-11-08，2 台 NS，registrar `doma.in` |
| `z.site.tv` | 注册 2026-11-14 / 到期 2027-11-14，2 台 NS，registrar `FurryBox` |
| `nic.owo.name` | `isPermanent: true`，到期日 `9999-12-31` |
| `nope-does-not-exist.site.tv` | `registered: false` |
| `demo.co.lu` | `registered: false` |

单测 606（新增 12 条）、冒烟 32、安全审计 38、打包全过。

新增的断言里，有几条是专门盯这次的坑：多行 NS 要收两台、复数 `Name Servers` 要认、
`never (permanent)` 要判成永久、纯文本响应不能走 JSON 分支、`Accept` 必须是 `text/plain`、
两个新平台的后缀不能抢走 `cn.mt` / `kz.ci` 的匹配。
