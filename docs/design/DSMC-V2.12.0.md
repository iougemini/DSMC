# DSMC v2.12.0 变更说明

> 一个「注册商显示 Unknown」的小毛病，牵出三处真问题：错数字冒充正常数据、
> 旧缓存不肯退场、回写又把补好的值擦掉。顺带把服务商官网做成页脚的一排。

## 一、起因

用户加了一条 S.eus 的域名 `wi.fs.kg`，截图里是这样：

- 注册商：**Unknown**
- 数据来源：WHOIS 代理
- 名称服务器：**未获取**
- 到期日：**2029-10-25**

前三条看着像"没配好"，最后一条看着像"正常"。事实是四条都不对 ——
直接问 S.eus 的接口，真实值是：

```
Registrar:            SEUS Community
Creation Date:        2026-10-29
Registry Expiry Date: 2029-10-29
Nameserver:           a.ns.fs5.net / b.ns.fs5.net
```

到期日差了 4 天。这不是笔误，是**查错了对象**。

## 二、根因：平台自切的命名空间查的是父域

`fs.kg` 是 S.eus 用 BYOS 接进来的父域，用户注册的是 `xxx.fs.kg`。
在 `.kg` 注册局的视角里，只有 `fs.kg` 这一条记录，没有 `wi.fs.kg`。

用户加这个域名的时候，`fs.kg` 还不在我们的后缀表里（S.eus 是 v2.11.0 才接的），
于是走了通用 WHOIS 代理那条路。代理把查询转给 `.kg` 的注册局，拿回来的是
**父域 `fs.kg` 的记录**：

- 注册商：注册局对父域没写 → `Unknown`
- 名称服务器：子域名当然没有 → 空
- 到期日：父域的 2029-10-25

三缺一，看起来像"接口不好使"；那个错数字看起来像"接口好使"。**后者更危险** ——
`Unknown` 会让人去查，一个正常的日期不会。域名真到期时告警会按父域的日期响，
而不是按它自己的。

## 三、修法：注册商不依赖查询

免费域名列表里的「注册商」其实是**服务商**，这个事实在注册表里，不在 WHOIS 里。
所以不需要"查得更准"，而是**根本不查**：

```js
mergeCustomDomainRecord(local, live, freeInfo)
//   registrar: pick(live.registrar, local.registrar, freeInfo.registrar)
```

优先级是算过的：

| 位置 | 理由 |
|---|---|
| `live.registrar` | 真查到了就用真的（Doma.in 的 RDAP 会返回真实注册商） |
| `local.registrar` | 用户手工改过，以他的为准 —— 他可能登记的是别的东西 |
| `freeInfo.registrar` | 兜底。免费域名一定有服务商，这一层永远有值 |

三条路径都要传这一层，漏一处就是静默失败：

1. **添加**（`handlers.js` 的 `case 'add'`）—— 决定写进 KV 的值
2. **渲染**（`state.js` 的 `resolveCustom`）—— 修好已经在库里的旧记录
3. **回写**（`services/custom-domain-sync.js`）—— 否则点一次「刷新」把补好的值又擦成 `Unknown`

第 3 条最容易漏：它看起来只是"保存一下"，但它走的是另一份合并调用。

## 四、旧缓存：一个域名在进表之前就被查过

修好合并规则还不够。`wi.fs.kg` 那条代理结果已经在缓存里躺着了（TTL 7 天），
`resolveCustom` 读缓存拿到它，`live.expirationDate` 是 2029-10-25，
优先级最高，照样覆盖掉正确值。

所以要在**读缓存时**就认出来：

```js
isStaleProxyEntry(domain, cached) {
  if (!cached || cached.dataSource !== 'whois-proxy') return false;
  if (!this.freeDomains) return false;
  return Boolean(this.freeDomains.getInfo(domain));
}
```

判据只有一条：**缓存来源是代理，而这条后缀现在归免费域名表管**。

为什么这条不会变成"每次刷新都打接口"：重查后写回的是 `seus` / `rdap` / `dnshe`
/ `registry`，都不满足 `dataSource === 'whois-proxy'`。一次性失效，自愈。

这也是 `CACHE_VERSION` 不动的原因 —— 升版本号会打掉全库缓存，而真正需要重查的
只是"后缀表长大了"的那几条。

## 五、页脚：服务商官网自动成排

原来友情链接是用户手填的，最多 8 条。免费域名服务商有 11 家，让用户抄一遍
不合理，而且加新后缀时他不会记得回来补。

改成从注册表生成：

```js
providerLinks() {
  // 按 Map 插入顺序（= 内置表的书写顺序），不走字母序 ——
  // 字母序会把 DNSHE、DigitalPlat 排到 pp.ua 后面，看着像随手堆的
}
```

几个决定：

- **键是 provider 不是后缀**。Doma.in 一家 13 个后缀，按后缀列会重复 13 次
- **官网地址是数据不是配置**。写错比不写更糟，所以每一条都是打开确认过的，
  不是按名字拼的
- **条目可以自带 `homepage`**。服务商换域名时在 KV 里改一行就生效，不用发版
- **与手工友链按 URL 去重**，友链优先。用户看不出这是重复的，两条一模一样的链接
  只会显得没做完

布局上分两排而不是挤一排：8 条友链 + 11 条服务商 = 19 个链接，一行放不下。
两排共用 `.site-friendbar` 外框，**边线只画一次** —— 各自画会挤出一条双线，
看着像两个不相干的区块。

## 六、没做的

- **没有改 `CACHE_VERSION`**。理由见第四节。
- **没有自动发现 S.eus 的新后缀**。BYOS 平台的目录是活的，静态表迟早会漏；
  现在只在查询返回 `unsupported` 时才说明"目录变了"。
- **没有给 FurryBox 补 `net.fly`**。它的官网写着"Start with .net.fly or .xwx.me"，
  而我们表里是另外 7 个。这个后缀该不该收，需要先确认查询端点对它有响应，
  不能按官网文案直接加 —— 加了也是查不到，反而制造一个新的「查询异常」。
- **没有改 Doma.in 的 `category`**。它的定价页写 $5/年，一度以为表里标「免费」
  是错的；实际它挂在烧饼论坛下，用论坛币兑换 voucher 充值余额，对社区用户是零成本。
  所以 `category: 'free'`（免费注册但会到期）是对的，`renew` 也保持 `auto`。
  这一条已经写进代码注释，免得下次又有人看到定价页去改。

## 七、验证

```bash
npm run check   # 单测 → 冒烟 → 打包
```

新增用例：

- `test/domain-merge.test.js`：注册表兜底 5 条（含"用户手工值优先"与"实时值优先"）
- `test/free-domain.test.js`：`providerLinks` 6 条（去重、无漏配、绝对地址、禁用、覆盖）
- `test/free-domain-whois.test.js`：旧缓存失效 4 条（重查 / 不重查 / 普通域名 / forceRefresh）
- `test/ui-client.test.js`：页脚两排 4 条（无友链也渲染、顺序、去重、伪协议）
