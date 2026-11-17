# DSMC v2.11.0 变更说明

> 两件事：把「查不到」和「没得查」在界面上分开，接入 S.eus 的 5 个后缀。

## 一、起因

用户给了一份公共 whois 查询站的设计描述（1322 个后缀、四条通道）。逐条对照后
判断：**那份后缀表我们不需要**，因为 DSMC 管的是自己名下的几十个域名，后缀表
只为识别续期语义，铺到 1322 条对到期告警没有任何增益。

但里面有两条判断逻辑值得抄：

1. 「没有接口」不能拿空结果冒充「未注册」
2. 「注册局没记录」和「平台没记录」是两件事

我们原来只有 `whoisError` 一个异常出口，上述三种情况全部挤在「查询异常」里。

## 二、probeState：四类结论

新增字段 `probeState`，由 `WhoisService` 在查询结束时产出：

| 值 | 含义 | 界面上该做什么 |
|---|---|---|
| `ok` | 查到了（有到期日最好，只有注册商也算） | 正常展示 |
| `unregistered` | 注册局/平台明确说没有这条记录 | 手工核对，域名可能已经掉了 |
| `unsupported` | 这个后缀没有机器可读接口 | 手工填，别等了 |
| `error` | 网络、超时、认证、上游故障 | 重试 |

**为什么不复用 `lookupStatus`**：那个字段表达的是"这条记录从哪来"
（`ok` 已写入 / `manual` 手工填 / `missing` 待补），是持久化在 KV 里的状态；
`probeState` 描述的是"这一次查询查得怎么样"，是缓存里的瞬时结论。混用会让
"手工填过的域名"永远显示成"手工"，哪怕刚才查成功过。

### 错误归类靠特征匹配

`errorStateOf(message)` 把错误文本归成 `unsupported` 或 `error`。这是启发式，
但比不区分强：

```js
const UNSUPPORTED_HINTS = [
  /unsupported/i, /not supported/i, /no whois/i,
  /不支持的查询类型/, /没有接口/, /不支持出站 TCP/,
  /WHOIS proxy not configured/i
];
```

`WHOIS proxy not configured` 归 `unsupported` 而不是 `error`：没配代理是
"没得查"，正确动作是去配置页，不是点重试。

## 三、状态机顺序（这轮最容易写错的地方）

`statusOf()` 里新增两条分支，位置是算过的：

```
1. whoisError 且 probeState ≠ unsupported  → 查询异常
2. registryAlert                            → 已暂停 / 赎回期
3. dnsLost                                  → 解析丢失
4. probeState === 'unregistered'            → 注册局无记录   ← 新增
5. isPermanent                              → 永久
6. pending                                  → 查询中
7. probeState === 'unsupported' 且无真实到期日 → 无接口      ← 新增
8. expirationDate === 'Auto-Renewal'        → 自动续期
9. setup / unknown / 到期判定
```

三个位置选择的理由：

**第 1 条要显式排掉 `unsupported`。** 两个状态都会带 `whoisError`（代理没配时
就是一句 `WHOIS proxy not configured`），不排掉就会被笼统的"查询异常"吃掉，
新增的分支永远走不到。

**第 4 条排在永久/自动续期之前。** 平台回 `nomatch` 时我们仍会回退到注册表
元数据，`renew: 'auto'` 的域名于是显示成「自动续期」。对一个已经不在注册局的
域名来说，这是个会让人安心错方向的假象。

**第 7 条排在 `pending` 之后、`auto` 之前，且要求"无真实到期日"。** 条件里
必须含 `Auto-Renewal` —— 那是元数据兜底字符串，不是日期，对一个"根本没接口"
的后缀它没有信息量。同时不能无条件触发：手工填过到期日的域名，查不到不代表
状态未知，三天后到期仍然要先说。

### 到期列跟着改

`expLabel()` / 抽屉的 `expText` 对 `unregistered` / `no-interface` 返回 `—`，
否则会出现「徽标说注册局无记录、到期列说自动续期」的矛盾。

## 四、S.eus 接入

BYOS（bring your own suffix）平台：用户把自己持有的域名接进来当可注册的
二级后缀用，所以它的目录**是活的**。当前在册五个：

```
bg5.net  fs.kg  is-a.si  nastu.net  us.mw
```

接口 `https://s.eus/api/whois?domain={domain}`，JSON 响应，用 `state` 区分：

| state | 含义 | 映射 |
|---|---|---|
| `found` | 有记录，`fields` 是 `{k, v}` 数组 | `registered: true` |
| `nomatch` | 后缀在目录里，但名字没人注册 | `registered: false` |
| `unsupported` | 后缀根本不在目录里 | `unsupported: true` |

**`unsupported` 单独成一类**，这是整个接入里最关键的一点。混成
`registered: false` 会把一个在用的域名说成空号 —— 它说不支持，只说明
"这事不归它管"。

### 解析上的两个细节

- `fields` 里有些条目只有 `img` 没有 `v`（邮箱用 base64 SVG 图片防爬），
  只认非空 `v`，否则会把空字符串当值
- `Nameserver` 是重复 key 的多条记录，必须全收。只取第一条会漏掉备用 NS

### 实测数据

```
wi.fs.kg  注册 2026-10-29  到期 2029-10-29  三年期
```

**会过期，所以 `renew` 用 `auto` 不用 `permanent`。** 这条和 v2.10.0 的
Doma.in 是同一个判断：免费 ≠ 永久，要看实测到期日。

另外**apex 查询会 502**（查 `fs.kg` 本身），只能查 `xxx.fs.kg`。这不是我们的
问题，但要知道：apex 落在表里时查询会失败并回退元数据，不会崩。

## 五、Yunamo：识别但不挂查询

`loc.cc` 是 yunamo.com（开源在 `nodeloc/yunamo`）切给用户注册三级名的父域。
**没有可用的公开查询接口**，实测三条路都不通：

| 路径 | 结果 |
|---|---|
| `GET /whois/{domain}` | 200，但前端是 Vite SPA，服务端拿到的 HTML 没有数据 |
| `GET /whois/{domain}.json` | 把 `.json` 当成域名的一部分，回「Domain Not Found」 |
| `GET /api/domains/{domain}` | `{"error":"Unauthorized"}` |

所以只做识别、`renew: 'auto'`，让它在界面上显示「自动续期」。**不挂一个必然
失败或必然解析空的查询** —— 那种查询的代价不是"查不到"，而是每次刷新多一次
无谓的请求，并且把 `probeState` 打成 `error`，看起来像系统出了问题。

实测 `hello-world.loc.cc`：注册 2026-10-20、到期 2126-10-20（100 年期）。
2126 不触发永久判定（阈值 2900），会显示成"还有三万多天"——那是真实记录。
要显示得顺眼得给这个平台单独加"百年期"语义，本轮不做。

顺带补了 `furry.box`（FurryBox 自己的父域），它和那六个免费后缀一样是平台自切的
命名空间，接口现成。

## 六、顺带修掉的三个静默 bug

都是新增平台时暴露的，共同点是**不报错、只是结果不对**：

**1. `LIVE_SOURCES` 漏了 `seus`**
`custom-domain-sync.js` 用白名单判断"这次结果算不算真查到了"。漏一个平台的
后果是那个平台的数据永远写不进自定义域名记录，表现是"点了刷新，到期日还是
旧的"，而接口照样回 200、提示照样说"已更新"。

**2. 缓存陈旧检查会让 `unsupported` 每次都重查**
`cache.js` 有一段逻辑：免费域名缓存里还是 `Auto-Renewal` 占位、且没尝试过
实时查询时，主动失效重查一次。判断"尝试过"的条件是
`liveLookup` / `lookupError` / `lookupSkipped`，新加的 `probeState` 不在里面。

于是 `unsupported` 的域名每次读缓存都被判成"没试过"→ 失效 → 重查 →
必然失败 → 写入 → 下次再失效。**每次页面刷新都打一次注定失败的接口。**

**3. 查询类型白名单抄了两份**
`handlers.js` 里硬编码 `['rdap','dnshe','whois','whois-http']`，和
`free-domain-lookup.js` 的 `PARSERS` 是两份。新加 `seus` 时如果只改一处，
用户在管理页面配了也存不进去，报错还写着"只能是这几个"，看着像他自己填错。

改成从 `FreeDomainLookup.supportedTypes` 派生，一处维护。

## 七、这轮没做的

- **1322 个后缀的 IANA RDAP 表**：定位不同，我们是资产管理器不是查询站
- **直连 RDAP 作为代理的降级路径**：`CONFIG.WHOIS_PROXY` 挂了所有普通域名一起
  查不到，这是真实的单点。但需要引入 bootstrap 表（`data.iana.org/rdap/dns.json`）
  和一套后缀 → 基地址的缓存，改动量够单独一轮
- **「平台说没记录 → 查 DNS 兜底」**：`dns-check.js` 的四态现成的，但接进查询
  结论会改变语义（DNS 有应答 ≠ 注册局有记录），需要单独想清楚
- **Yunamo 的百年期展示**：2126 年到期会显示成"三万多天"，真实但难看

## 八、验证

- 单测：新增 `parseSeus` 6 条、`probeState` 6 条、`errorStateOf` 1 组、
  `statusOf` 新分支 4 条、投影 1 条；后缀总数断言 39 → 46，带查询的 35 → 41
- 真实接口：`wi.fs.kg` 查到 2026-10-29 / 2029-10-29 与两台 NS；
  `nope-does-not-exist-9f3a.fs.kg` 返回 `nomatch`；
  `example.com` 返回 `unsupported`；
  `hello-world.loc.cc` 的注册记录只能从页面看到（100 年期），接口不可用
