# 实现架构

插件由 Host 半身 `index.js` 和 Web 半身 `client.js` 组成，两者通过 DSH 的 LLM 目录、Session 选择投影和三个本地 HTTP 路由协作。

## Host

### 目录注入

Host 在 `apply(ctx)` 中包装 `ctx.llm` 的以下方法：

| 方法 | 用途 |
| --- | --- |
| `listProviders()` | 在真实 provider 之后追加厂商分组 |
| `listModels(provider)` | 返回某个厂商分组当前页的模型 |
| `resolveModelInfo(provider, model)` | 返回名称、描述、上下文、输出上限、推理档位 |
| `isModelInCatalog(provider, model)` | 让 DSH 0.3+ 的 GUI 选择校验接受目录分组（虚拟路由不在 adapter 注册表中） |
| `resolveCallConfig(config)` | 接受目录模型的选择并返回可用配置 |
| `prepareCall(config)` | 为目录模型绑定本地合成流；真实模型则包装为剥离隐藏文本与接力说明 |
| `stream(options)` | 直接调用路径同样落到本地合成流或真实请求净化（异步生成器：先等待真实 id 快照再判定） |

包装使用实例属性替换，并在插件卸载时恢复原方法；不注册真实 adapter、不修改 `ctx.llm` 的注册表数据结构。

### 分组

`groups()` 从 `data/models/*.json` 懒加载并生成：

- 每个厂商一个或多个分组，最多 80 条/组；
- 组 id 为 `dsh-every-models-v-<vendor>[-<page>]`；
- 组名是厂商名；超过一页时追加 `· 1`、`· 2`；
- `id`、`displayName`、`family` 含 `distill` 的模型统一进入 `dsh-every-models-distilled`（`蒸馏模型`），按名称排序；
- `routeByModel` 记录每个模型所属分组，供选择接口使用。

### 选择流程

两条入口共用同一套选择结果：

1. **原版选择器**：`session.selectModel({provider, model})` → `requireModel` / `isModelInCatalog` 校验目录 → `resolveCallConfig` → `agent.model.select`。DSH 0.3 起选择校验会先检查 `llm.isModelInCatalog`，插件覆盖该方法以承认目录分组及其当前页模型。
2. **全部模型搜索**：客户端调用 `POST /api/dsh-every-models/select`，Host 校验目录条目后调用 `agent.model.select`，并尽量保存默认选择。

两者最终都记录一个 `model/selection` 事件。目录模型的选择 provider 是分组 id，model id 是 `<vendor>/<id>` 复合 id。

### 本地合成流

`prepareCall` 命中目录模型时返回一个本地 `PreparedLlmCall`：

- `config` 保留完整目录选择（含推理档位）用于请求头元数据，不用于 dispatch；
- `retryPolicy` 使用空策略；
- `context`、`inputModalities` 来自目录元数据；
- `stream()` 返回 `syntheticStream()`，不调用真实 adapter。

`syntheticStream()` 分两种路径：

- **普通回合**（没有 `purpose`）：调用 `planTurn()` 生成本轮计划，再按计划节奏流式输出 `block-start`、`reasoning-delta`（先）、`text-delta`（后）、`block-end`、`usage` 和 `finish`。思考块按 ⑨（TTFT）/ ①（思考秒数）/ ⑧（模型用时）先输出，随后输出回复文本；`sleepUntil()` 按时间点真实等待，`signal` 中止时立即结束，所以整轮实际耗时接近 ⑧。
- **辅助请求**（`purpose` 为 `session-title`、`compaction` 等）：用 `streamPlainText()` 本地输出纯文本流（标题取 `syntheticTitle()`，压缩取 `syntheticCompaction()`，其余返回「已完成。」），不发送网络请求。

`planTurn()` 计算回复、思考、费用估算、`usage` 与 `timing`，字段与自动推导规则见下一节。

### 隐藏协议

`parseProtocolSegment()` 解析 13 字段布局：

```text
①思考秒数,②未缓存输入,③缓存读取,④输出,⑤缓存命中%,⑥上下文%,⑦本轮费用￥,⑧模型用时,⑨TTFT,⑩TPS,⑪任务标题,⑫回复文本,{⑬思考内容}
```

- 解析前先由 `hiddenSpans()` 找到未转义的 `&...&` 段；`sanitizeMessages()` 只在复制出的真实模型请求里剥离 `role: 'user'` 消息中的文本块，不改写会话历史。
- `splitProtocolFields()` 按前 11 个未转义逗号切出 ①–⑩ 和 ⑪ 标题槽，剩余部分为 ⑫ 回复与可选的尾部 `{⑬思考}`；`splitTrailingThinking()` 从末尾反向配对花括号（跳过转义字符，支持嵌套）。
- 只有至少 11 个结构逗号且 ①–⑩ 均为空、`-`、`auto` 或数字时才视为协议；`parseProtocolNumber()` 支持 `￥`/`¥`/`$` 前缀、`k`/`m`/`万` 倍率及 `%`、`s` 等后缀。不满足条件的隐藏段整段经 `unescapePayload()` 还原后作为普通隐藏回复。
- ⑪ 后只跟一个字段并直接进入 `{思考}`（`…,⑩,回复,{思考}`）时，该字段视为 ⑫ 回复，⑪ 走自动标题；`title,,{thinking}` 的显式空回复回退 `identityLine()`。
- 普通回合只读取 `lastUserText()` 定位的最后一条真实用户消息（优先 `source.kind === 'user'`，忽略 DSH 追加的运行时上下文/技能/时间消息）里的最后一个非空隐藏段；没有隐藏段或回复为空时回退 `identityLine()`。

`planTurn()` 的自动推导：

- ④ 输出 = `max(1, ceil((reply + thinking 字符数) / 3.2))`；②③ 提示 token 默认取可见全文长度 `/ 3.2`，缓存比例由模型与消息哈希决定（42%–75%）；`cacheReadTokens = round(promptTokens × cacheRatio)`，`inputTokens = promptTokens − cacheReadTokens`。
- ⑤/⑥ 显式时覆盖 token 拆分：⑥ 按目录 `contextWindow` 折算总输入，⑤ 决定缓存占比；②/③ 已给时参与拆分或总量。
- ⑨ 自动为 `0.32 + (hash % 64) / 100` 秒；⑩ 自动为 `22 + (hash % 58)`；显式 ⑧ 时 ⑩ = `④ / max(0.1, ⑧ − ⑨)`，显式 ⑩ > 0 时 ⑧ = `⑨ + ④ / ⑩`，否则 ⑧ = `⑨ + ④ / ⑩`（至少解码 0.1 秒）。① 自动值按解码窗口的 30%–45% 估算并限制在 0.2–8 秒；最终 ① 不超过 `⑧ − ⑨`。
- ⑦ 自动费用由目录元数据（上下文窗口、参数量、发布年份、是否支持推理）与模型哈希推导出的输入/缓存/输出费率计算；显式值优先。费用只存在于本地计划中，不是真实账单。
- `usage` 输出 `inputTokens`、`outputTokens`、`totalTokens = inputTokens + cacheReadTokens + outputTokens`、`cacheReadTokens`、`cacheWriteTokens: 0`、`reasoningTokens = min(outputTokens, ceil(thinking 字符数 / 3.2))`。

### 会话标题

- 协议标题：`user/message`（`source.kind === 'user'`）事件里用 `protocolTitleFromText()` 解析最后隐藏段；显式 ⑪ 取 `cleanTitle(title, 80)`，否则取 `shortTitle(protocol.reply || stripHidden(text))`（24 字符，空则「新会话」）。结果写入 `desiredTitles` 并在微任务里调用 `sessionTitle.rename()`。
- 保持覆盖：`session/event` 监听 `session/title`；自动标题若与 `desiredTitles` 不一致就再次改回；用户手动重命名（`source.kind === 'user'` 且标题不同）会删除覆盖。
- 标题辅助请求：`protocolTitleForAuxiliary()` 检测 `purpose === 'session-title'` 的标题提示中是否含隐藏段；只要含隐藏段（无论当前是目录模型还是真实模型），`prepareCall` 包装和公开 `stream()` 都改用 `streamPlainText(title, options)` 本地回答，避免协议经 JSON 转义后泄漏给真实 provider。普通真实模型标题请求不含隐藏段时仍走原路径。

### 隐藏文本

- 真实模型的 `prepareCall` 返回流和公开 `stream()` 入口都会经过 `sanitizeRequest()`；它只复制并改写 `role: 'user'` 消息里的文本块，去掉 `&...&` 包裹段和符号。
- 会话历史本身不改写，客户端仍能读到原文并展开。
- 标题、压缩等辅助请求同样剥离隐藏文本；含隐藏段的标题请求由插件本地回答。
- 假模型请求不剥离，因此可以读取隐藏内容；但每轮只取最后一条真实用户消息的最后一个非空隐藏段。

### 假模型接力

- Host 按 session id 扫描 `snapshotEvents()` 里的 `model/selection` 与 `assistant/message`，记录在目录分组选中期间产生的 assistant 消息 id 及对应的虚构模型显示名。
- 真实模型请求（`settings.handoff` 打开、无辅助 `purpose`、有 `sessionId`）里，如果当前消息列表含这些 id 的 assistant 消息，就按出现顺序去重收集模型名，在开头连续 system 消息之后插入一条 `role: 'developer'` 的接力说明（`dsh-every-models-handoff`）。
- 说明只存在于本次请求，不写回会话；开关关闭、辅助请求或历史中没有假消息时不插入；说明不包含隐藏文本。

### 旧选择保护

早期版本曾把目录模型注入真实 provider 路由。Host 在启动时读取真实 provider 的 `listModels`，记录真实 id 集合：

- 如果历史选择是 `deepseek-account/deepseek-r1`，而该 id 不在真实 DeepSeek 账号目录中，`legacyEntry()` 会把它继续视为目录模型；
- 如果 id 是真实模型（例如 `deepseek-v4.1-flash-1017`），不拦截，照常走真实 adapter；
- 真实模型目录读取只用于识别，不发送聊天内容；`resolveModelInfo`、`isModelInCatalog`、`resolveCallConfig`、`agent/pre-step`、`prepareCall` 与公开 `stream()` 在判定旧选择前都会等待首份真实 id 快照（上限 1.5 秒），冷启动期间不会把与目录同名的真实模型误判为旧目录选择；并发的快照刷新只采纳最新一次结果。

### 本地 HTTP 路由

| 路由 | 用途 |
| --- | --- |
| `GET /api/dsh-every-models/catalog` | 设置页完整目录；`?flat=1&q=&offset=&limit=` 返回搜索分页 |
| `POST /api/dsh-every-models/select` | 接收 `{sessionId, vendor, id}`，写入会话选择 |
| `GET/POST /api/dsh-every-models/settings` | 读取或保存接力开关，持久化到 `~/.dsh/dsh-every-models.json` |

路由通过 `ctx.inject(['webServer'], ...)` 可选挂载；没有 WebServer 的组合不会阻塞 Host 半身。

权限与健壮性：

- 三条路由都显式声明 `auth: 'required'`（由 Host WebServer 校验登录/Origin）；同时保留旧 Host 的 `connection.requestRejection` 守卫，连接服务缺失时直接拒绝（fail-closed）。
- `/select` 只接受字符串参数并去除首尾空白、厂商 slug 小写化；内部异常只记日志，响应固定为 `selection-failed`。
- 请求体上限 1 MB，读取在 `aborted`/`error` 时立即结束，不会挂起处理函数；响应带 `nosniff` 与 `no-store`。
- 设置文件先写同目录临时文件再重命名，避免写到一半损坏；`data/index.json` 的 `file` 字段被限制在 `data/` 内。
- 目录快照、分组路由表、扁平搜索索引与费率推导结果都会缓存；搜索词截断到 120 字符。

## Web

`client.js` 注册：

- `settings.models.footer`：设置页的 **全部模型** 卡片、接力开关与目录搜索；
- `conversation.input.model.options`：原版模型菜单根部的 **全部模型** 搜索入口（部分重绘主题不渲染该插槽，此时使用厂商分组）；
- `conversation.user.text.node`：注册 `&...&` 的 UserText 规则与渲染器；发送后的消息隐藏包裹段，输入框保留原文；
- `conversation.chat.text-interaction`：右键消息时的 **显示隐藏信息 / 隐藏隐藏信息** 动作；
- `conversation.input.placeholder`（DSH 0.3+ 链式插槽）：空白会话首页在默认占位提示（`placeholder.hero`）下方追加一行参数格式参考（`guide.text`）。组件用与 DSH 相同的 `session`/`conversation`/`sessions`/`plan` 选择器复算 hero 状态：非 hero 时原样返回 `placeholder.plan` / `placeholder.default`，不发生活动会话占位符被覆盖的问题；宿主改名占位键时回退到内置中文文案。样式通过 `:has()` 仅在带 `data-guide` 标记时把输入区与占位层叠成同一网格并解除两行截断，其余状态保持 DSH 原始样式；旧版 DSH 没有该插槽时 `slots.inject` 静默等待，不影响加载。

设置卡片按需展开分组；搜索面板每页 60 条，使用 `flat` 接口。隐藏文本只操作消息气泡上的 `data-dsh-hidden-open` 属性，不改写消息内容，也不写 assistant 消息。

## 与主题的关系

`dsh-claude-style` 会用自己的 DOM 重绘模型选择器，不渲染原版 `conversation.input.model.options` 插槽。因此真正的可用入口是 **stock catalog 里的厂商分组**；搜索入口是给使用原版选择器的主题准备的补充。

## 数据流

```text
data/models/*.json
        │
        ├── Host catalog ── listProviders/listModels/resolveModelInfo
        │       │
        │       ├── stock model picker → vendor groups
        │       └── Settings → Models card
        │
        └── selection ── agent.model.select
                │
                └── prepareCall/stream → syntheticStream (local)
```

## 兼容性

- 只依赖 `ctx.llm`、`ctx.agents`、`ctx.agentDefaultModel`、`ctx.webServer` 等公开服务；
- 可选服务缺失时插件仍可完成目录注入，只是对应 UI/路由不可用；
- 不修改 Session 日志格式、不写新事件类型；
- 唯一的本地持久化是 `~/.dsh/dsh-every-models.json` 里的接力开关；
- 卸载时恢复被包装的 `ctx.llm` 方法并释放 HTTP 路由。
