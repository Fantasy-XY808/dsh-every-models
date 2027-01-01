# 实现架构

插件由 Host 半身 `index.js` 和 Web 半身 `client.js` 组成。Host 负责模型目录、结构化参数的校验与持久化、本地合成流（原生多步 assistant 流）、合成工具执行与标题，Web 负责参数流程面板、设置页与用户参数条；两者只通过 DSH 公开插槽和本机 HTTP 路由协作。助手对话过程完全交由 DSH 原生渲染器托管，插件不自绘流程卡片。

## Host

### 目录注入

Host 在 `apply(ctx)` 中包装 `ctx.llm` 的以下方法，并在卸载时恢复：

| 方法 | 用途 |
| --- | --- |
| `listProviders()` / `listModels(provider)` | 在真实 provider 之后追加厂商分组，单组最多 80 条，超过时拆成 `名称 · 1`、`名称 · 2`；`id` / `displayName` / `family` 含 `distill` 的条目集中到 `dsh-every-models-distilled` |
| `resolveModelInfo(provider, model)` | 返回名称、描述、上下文、输出上限、推理档位 |
| `isModelInCatalog(provider, model)` | 让 DSH 0.3+ 的 GUI 选择校验接受目录虚拟路由 |
| `resolveCallConfig(config)` | 接受目录模型选择；目录模型文案在本地流中处理 |
| `prepareCall(config)` | 目录模型绑定 `syntheticStream()`；真实模型仅包装为可选的接力说明注入 |
| `stream(options)` | 直接调用路径同样分流到本地合成流或真实请求 |

目录模型的选择 provider 是分组 id（`dsh-every-models-v-<vendor>[-<页>]` 或 `dsh-every-models-distilled`），model id 是 `<vendor>/<id>` 复合 id。早期版本遗留的真实 provider 路由目录选择由 `legacyEntry()` 识别，冷启动时最多等待 1.5 秒读取真实 id 快照，避免误判同名真实模型。

### 结构化参数

`panel-state` 与 `syntheticStream()` 共用 `sanitizePanelParams()`：

- 数值字段全部钳制在安全区间：未缓存/缓存读/缓存写 token 0..1e9、输出 1..1e9、思考 tokens 0..outputTokens、百分比 0..100、费用 0..1e7、时间 0.1..14400 秒（TTFT 0..14400、工具耗时 0..14400）、TPS 0.1..1e6；思考步骤最多 64 条，正式输出最多 60000 字符，思考正文最多 20000 字符，标题最多 80 字符。
- 除正式输出和思考正文外，所有可见字段都有非空默认值：标题空回退「请自行修改」；文件写入默认 `list.json` / +7 / -12，文件读取默认 `README.md` / 120 行；搜索站点默认 `google.com, github.com`；浏览默认 `https://example.com` / `查看页面`；自定义默认「自定义步骤内容」；工具默认 `ops_bash`（客户端还会按 Host 工具列表校验）；思考 tokens 默认 300、缓存写默认 0、工具耗时默认 0。
- 步骤类型为 `think`、`write`、`read`、`tool`、`search`、`browse`、`custom`，按客户端提交的顺序原样保存在结构化参数中；`expanded` 等 UI 状态在客户端发送前剥离。Host 按顺序把它们转为原生 assistant 步骤。
- 思考关闭（模型没有 `reasoning` 元数据，或推理档位为 `none`）时过滤所有 `think` 步骤并把 `totalThinkSeconds` 与 `reasoningTokens` 置 0。
- 每个 `think` 步骤在 Host 端按 `thinkingLimitsFor(entry.provider)[effort]` 再次钳制（不依赖客户端）；`totalThinkSeconds` 始终等于钳制后的步骤秒数之和。
- `cachePercent = 缓存读 ÷（未缓存 + 缓存读 + 缓存写）`、`contextPercent = 提示侧 tokens ÷ 当前模型 contextWindow` 由 Host 与客户端共同派生（`panel-info` 下发 `contextWindow`）；客户端修改百分比时反向调整 tokens，保证面板数值与 DSH 原生底部缓存命中/上下文占比一致。
- 计时的两种互斥模式由 `planPanelTiming()` 计算：

```text
A 速度→时长：tps = 用户输入值
              baseOutputSeconds = outputTokens / tps
              duration = clamp(ttft + baseOutputSeconds, 0, 14400)
B 时长→速度：duration = clamp(duration, 0.1, 14400)
              baseOutputSeconds = max(0.1, duration - ttft)
              tps = clamp(outputTokens / baseOutputSeconds, 0.1, 1e6)
```

`params.timeMode` 优先于全局设置中的 `timeMode`。解码窗口的口径是 token 而不是正文字符数，因此与 DSH 原生底部的 `ActivityPill` 完全同源：`dsh-session-stats` 累加 `usage.outputTokens` 与 `assistant/message.time - firstTokenTime`，底部显示 `decodeTokens / decodeMs`，最终等于面板 TPS。`totalThinkSeconds` 由所有 `think` 步骤的 `seconds` 求和得到（Host 直接重算，不采用客户端单独传入的总额），同一数值用于实际等待、加速阈值、参数快照与费用账本。

### 本地合成流

`prepareCall` 命中目录模型时返回本地 `PreparedLlmCall`：`config` 保留完整目录选择（含推理档位），`retryPolicy` 无重试，`context` / `inputModalities` 来自目录元数据，`stream()` 调用 `syntheticStream()`，不调用真实 adapter。

`syntheticStream()` 每个原生 assistant 步骤被调用一次（DSH Agent loop 每步重新 `prepareCall` 并调用一次 `stream`，`options.messages` 包含前几步的 assistant 消息与 tool 结果）：

1. 普通回合（无 `purpose`）：`planTurn()` 生成 `{params, timing, groups, toolCount, perToolDelayMs, formalOutput, usage}`。`groupNativeSteps()` 把连续 `think` 归入下一个非思考步骤；没有非思考步骤则归入最终回复步骤。每个非思考步骤独占一个原生 assistant 步骤（一个 tool-call），最后追加一个 `final: true` 的正式回复步骤。
2. `countCompletedToolSteps()` 从最新真实用户消息之后统计已存在的 assistant tool-call 消息数量，决定当前 `stream()` 对应哪个 group、是否最终步骤；不依赖额外会话状态。
3. 思考等待与加速：`syntheticStream()` 用 `turnThinkSpent`（键为会话 + 最新用户消息 rpcId/id，`session/disposed` 清理，最多 200 条）跨步骤累计本轮实际思考耗时。若 `accelerateEnabled` 且 `totalThinkSeconds > accelerateThreshold`，每组实际等待 `min(本组思考秒数, 剩余阈值预算)`，达到阈值后剩余思考步骤等待为 0（即使整轮切到 `none` 前还有其他类型步骤，预算也按整轮累计）；达到阈值不改变快照/账本中的配置值。未开启加速或配置总额不超过阈值时按配置等满。中间步骤随后逐个发出原生 reasoning block（空正文用 `\u200B` 占位以保留灰色思考行），再发一个原生 `tool-call` block（`block-start` → `tool-call-delta` → `block-end`），注册 `pendingNativeTools`（callId 前缀 `dsh_every_models_`，含结果文本、meta、value、单步耗时），最后 `finish(tool-calls)`。中间步骤不报 `usage`，避免 token 被按步骤倍增。
4. 最终步骤：等待本组思考秒数 + `ttft`，发出剩余 reasoning blocks。设 `effectiveTps`（未加速时为 `plan.timing.tps`，加速时为 `accelerateTps`），`decodeSeconds = 未加速 ? baseOutputSeconds : outputTokens / accelerateTps`，`visibleSeconds = 正文为空 ? 0 : min(decodeSeconds, textLength / effectiveTps)`。正式输出按 Unicode 码点每 18 字切块，并在 `visibleSeconds` 内按进度流式 `text-delta`：长文被压缩进解码窗口（可见字符速度 ≥ effectiveTps 字符/秒），短文在 `textLength / effectiveTps` 内快速显完。主 text 块 `block-end` 后若 `decodeSeconds - visibleSeconds > 0.25s`，追加一个空的尾部 text 块（默认渲染器只产生无高度空 Markdown，smooth-stream 的 `laterBlockStarted` 会据此立即 flush 已完成的短文），随后 `sleepUntil(outputStart + decodeSeconds*1000)` 保持流打开到解码窗口结束，再发 `usage`、`finish(stop)`；因此原生 `usage.outputTokens / decodeMs` 等于面板 TPS（计时器少量开销外）。若 `accelerateEnabled` 且 `totalThinkSeconds >= accelerateThreshold`，只提高可见正文速度 `visibleTps = max(显示 TPS, accelerateTps)`，令牌解码窗口仍为 `baseOutputSeconds = outputTokens / 显示 TPS`，流保持到窗口结束；因此原生底部 `tok/s`、面板/快照/账本显示的输出速度与用时均不包含加速部分。思考正文为空、正式输出为空时同样生效：本轮只输出原生 reasoning 占位块并按加速窗口收尾，不会等满配置的长思考。正式输出为空时不发 text block，但仍等待 `decodeSeconds`，使本轮真实时长与面板口径一致。最终 usage 前把本轮生效费用/用量写入费用账本。
5. 原生工具映射（`buildNativeToolSpec()`）：`write` → `write` + `meta.diffs[{path, oldText, newText}]`（按增删行数生成真实换行文本，每侧上限 20000 行，供原生 `DiffBlock` 统计 +N/-M）；`read` → `read` + 文件信封文本与 `meta={path, offset, lines, totalLines}`；`search` → `web_search` + `queries` 与 `meta={truncated:false, sources}`；`browse` → `web_fetch` + `{url}`，页面标题作为结果文本；`tool` → 保持宿主真实工具名 + `{description}`；`custom` → `custom` + `{description}`。
6. `apply(ctx)` 通过 `ctx.inject(['tools'])` 包装 `tools.execute`：只有当整批 call id 都带 `dsh_every_models_` 前缀时才拦截；对每个 call 先写入原生 `tool/call` 事件，按 `toolSeconds / toolCount` 等待真实工具耗时，再写入原生 `tool/result` 事件（含 `message`、可选 `meta`、`sourceEventSeqs`）并返回 `{results, additionalContexts: [], concluded: false}`。非合成批次原样交给原 `tools.execute`；缺失 spec 或会话已释放时返回错误结果并记录 error 事件，绝不回落调用真实工具。会话 `session/disposed` 时清理该会话的 pending 项。
7. `usage`：`inputTokens`、`cacheReadTokens`、`cacheWriteTokens`、`outputTokens` 取面板参数；`reasoningTokens` 取面板值（已钳制到 `0..outputTokens`）；`totalTokens = input + cacheRead + cacheWrite + output`。仅最终步骤上报一次，原生用量弹窗与底部统计直接消费该值。
8. 辅助请求（`purpose` 为 `session-title`、`compaction` 等）：走 `streamPlainText()` 本地纯文本流。标题优先使用面板自定义标题；为「请自行修改」时从用户消息派生；压缩返回固定摘要；其他返回「已完成。」。辅助请求不会记录用户消息参数快照，也不会触发自定义标题重命名。

### 每轮参数、标题与快照

- 浏览器在提交前 `POST /panel-state` 保存 `{sessionId, provider, model, reasoningEffort, params}`；Host 存入内存 `sessionPanel`（最多 200 个会话，按插入顺序淘汰，会话 `session/disposed` 时清理）。
- `resolveTurnPanel()` 在每轮开始时按 `sessionPanel`、当前推理档位与模型元数据再次 `sanitizePanelParams()`：推理档位取 `options.reasoningEffort ?? config.reasoningEffort ?? entry.reasoning.defaultEffort`，为 `none` 或无推理元数据时视为思考关闭。
- 普通回合会把最新一条真实用户消息（`source.kind === 'user'`）的 `rpcId` 与顶部 14 项参数快照写入 `messageParams`，键为 `${sessionId}::${rpcId}`，最多保留 300 条；快照中的 `duration` / `tps` 是 `planPanelTiming()` 计算后的值。为消除用户气泡先于流启动挂载的竞态，Host 在 `session/event` 收到目录模型选择下的 `user/message`（`source.kind === 'user'` 且带 `rpcId`）时就会用 `sessionPanel` 预记录一次快照，`resolveTurnPanel()` 在流启动时再以实际推理档位覆盖。数据持久化到 `~/.dsh/dsh-every-models-messages.json`（`$DSH_HOME` 可覆盖，原子写入、权限 `0600`）。
- 标题：面板标题不是「请自行修改」时，`applyCustomTitle()` 通过 `sessionTitle.rename()` 立即重命名并写入 `desiredTitles`；后续自动标题到达时 `session/event` 监听会把它改回，用户手动重命名则清除覆盖。标题为「请自行修改」的普通回合会清除固定覆盖，让默认标题生效。

### 工具列表

`GET /panel-info` 通过 `availableToolNames()` 读取 `ctx.get('tools')?.getAll()` 返回的名称列表，去重排序后缓存 2 秒；工具服务缺失或抛错时返回空数组。只读取本机工具元数据，不发起任何网络或模型请求。

`tools.execute` 的同服务拦截见「本地合成流」第 6 步：它只为带 `dsh_every_models_` 前缀的合成调用生成原生 `tool/call` 与 `tool/result` 事件并返回本地结果，其他调用完整透传，因此 `tool` 类型步骤的下拉可选到宿主当前会话实际注册的全部工具（含插件与 MCP 工具）。

### 真实模型与接力说明

真实模型请求经 `prepareCall` 的包装流和公开 `stream()` 的 `sanitizeRequest()`，仅在以下条件给本次请求插入一段 developer 说明：`settings.handoff` 打开、非辅助请求、有 `sessionId`，且历史中仍存在目录模型选中期间生成的助手消息。说明位于开头连续 system 消息之后，点名涉及到的虚构模型，不写回会话历史。旧的 `&...&` 隐藏文本/协议已彻底移除，真实请求不再剥离或解析任何用户文本。

Host 通过 `snapshotEvents()` 扫描 `model/selection` 与 `assistant/message`，记录目录模型选中期间生成的助手消息 id 与模型显示名；会话 `session/disposed` 时清理对应状态。

### 本地 HTTP 路由

全部路由在 `ctx.inject(['webServer'], ...)` 中可选注册，声明 `kind: 'exact'`、`auth: 'required'`，并保留 `connection.requestRejection` 守卫（连接服务缺失时 fail-closed）；响应统一 `no-store`、`nosniff`，请求体上限 1 MB，`aborted` / `error` 时立即结束。

| 路由 | 用途 |
| --- | --- |
| `GET /catalog` | 设置页目录；`?flat=1&q=&offset=&limit=` 返回搜索分页（limit 1..120） |
| `POST /select` | `{sessionId, vendor, id}` 切换会话模型并尽量保存默认选择 |
| `GET/POST /settings` | 读取或校验后原子保存插件设置；非法返回 400 `invalid-settings`，写盘失败 500 `settings-unwritable` |
| `GET /panel-info` | 按 `provider` / `model` 返回 `{provider, vendor, id, displayName, vendorName, description, intro, reasoning, limits, contextWindow, tools, settings, lastParams}`；未知模型 404 |
| `GET/POST /last-params` | 读取或保存 Host 全局最近一次编辑的面板参数快照（`~/.dsh/dsh-every-models-last-params.json`，不按工作区/会话隔离；POST 按 `updatedAt` 拒绝过期覆盖，未知模型 404） |
| `POST /panel-state` | 校验并保存一个会话的面板参数，返回清洗后的 `params`；未知模型 404、空 sessionId 400 |
| `GET /message-params` | 按 `sessionId` / `rpcId` 读取顶部参数快照；缺少 `sessionId` 时仅在 `rpcId` 唯一结尾时兜底，未命中 404 |
| `GET /cost-ledger` | 返回本机生效费用/用量账本（`~/.dsh/dsh-every-models-costs.json`，最近 2000 条，可按 `since` 毫秒过滤），供浏览器端的费用显示桥消费 |

设置文件为 `~/.dsh/dsh-every-models.json`（权限 `0600`，原子写入），字段与默认值：

```json
{
  "handoff": true,
  "showSentParams": true,
  "defaultDisplayMode": "panel",
  "memoryScope": "session",
  "timeMode": "A",
  "accelerateEnabled": true,
  "accelerateThreshold": 10,
  "accelerateTps": 1000,
  "newConversationParams": "default"
}
```

## Web

`client.js` 通过 `window.__ModuleLoader__.load()` 注册：

- `conversation.input.placeholder`（priority 0，链式）：空白会话首页在默认占位提示下方显示一行参数指南；非 hero 或计划模式时返回宿主占位键。
- `conversation.input.overlay`：核心 `ParamPanelOverlay`。它优先订阅 DSH 共享 `modelDirectories.directoryFor(sessionId).store` 的 `current`（与原生模型选择器共用同一份状态，含新会话的默认选择），仅在服务不可用时回退到 `modelSelection` 投影；`provider === 'dsh-every-models' || provider.startsWith('dsh-every-models-')` 时启用，真实模型返回空并清除输入卡片上的标记。新建或切换会话时因此无需重新选择模型即可显示/隐藏参数面板。
- `conversation.chat.user.before`（链式，按用户消息 `rpcId` 匹配）：`UserParamsBar` 拉取参数快照，右对齐渲染 DSH 原生 `DisclosureRow` / `Tag` 与原生图标参数条，默认展开 14 项参数，点击行可折叠/展开。默认可见性取 `showSentParams`，单条消息可用右键原生 `Menu` 选择显示/隐藏并覆盖默认值；不可见时保留 `display:none` 的锚点以便再次右键。
- 不再注册 `conversation.chat.markdown.fence`：2.0.4 已删除围栏渲染器与所有自绘步骤组件，助手过程由宿主原生渲染器直接绘制 Host 输出的标准 assistant 步骤。
- `settings.section`（id `dsh-every-models`，order 20，label 跟随 locale）与配套 `settings.section.icon`：在 DSH **设置** 对话框中注册独立的 **模型大全** 页面，不再占用 `settings.models.footer`；页面包含标题/简介、**插件设置** 分组（`PluginSettings`）与 **全部模型** 分组（目录搜索 + 厂商列表），均使用原生 `Switch`、`SegmentedControl`、`Input`、`SearchField`、`Tag` 与原生设置卡片/行布局。
- `conversation.input.model.options`：模型菜单根部的 **全部模型** 搜索入口（部分重绘主题不渲染该插槽，此时使用厂商分组）。

### 参数面板状态

1. 挂载后面板并行读取 `GET /panel-info`（提供模型名、介绍话术、推理档位、厂商思考上限、上下文窗口、工具列表、设置）与浏览器本地存储 `dsh-every-models:panel:<sessionId>`（`memoryScope === 'global'` 时为 `dsh-every-models:panel:global`）。存储内容是 `{version, displayMode, formalTouched, params, meta}`，其中 `params` 包含 14 项参数、步骤与正式输出草稿。每次编辑面板还会把去掉 `expanded` 与 `displayMode` 的参数快照写入本地缓存 `dsh-every-models:panel:last-used`（含 `updatedAt`），并 `POST /last-params` 保存到 Host 全局文件 `~/.dsh/dsh-every-models-last-params.json`，跨工作区/会话共用；打开已有会话不会改写它们。新会话本地尚无存储且 `memoryScope === "session"` 时：`newConversationParams === "last"` 在本地缓存与 `panel-info.lastParams` 中取 `updatedAt` 较新的快照作为种子（仍按当前模型/档位执行思考上限、百分比派生与正式输出适配：若上次未手改正式输出且换了模型，则换成当前模型介绍），`default` 则从默认参数开始且不覆盖快照；`memoryScope === "global"` 时仍优先共享全局参数。持久化 effect 用 `stateOwnerKeyRef` 防止切换会话时旧状态写入新会话存储桶。
2. 首次或模型/推理档位变化时经 `adaptPanelState()` 适配：按厂商档位钳制单条思考秒数；关闭思考时去掉思考步骤并把总思考置 0；开启思考且没有思考时自动补 1 条默认 10 秒思考；模型变化且用户没有手动改过正式输出时，替换为新模型的介绍话术；已有草稿时按同一规则清洗空值。
3. 顶部 `PanelParamStrip` 用原生 `Input` 渲染 14 项紧凑的带标签参数控件（含缓存写、思考 tokens、工具耗时），采用 `repeat(auto-fit,minmax(64px,1fr))` 自动网格、28px 控件高度与 11px 标签；总思考字段使用紧凑标签「总思考」并限制最大宽度 64px，标题字段跨两列（`grid-column:span 2`）获得更长输入框；总思考大段内的步骤 chip 也收紧到 padding `3px 6px`、输入高度 26px，参数宽度 small 44px / file 86px / wide 118px / sites 136px，删除与展开按钮 22px；时间模式使用原生 `SegmentedControl`。A 模式用时只读并按 `TTFT + 输出 tokens / TPS` 实时计算；B 模式 TPS 只读并按 `输出 tokens / max(0.1, 用时 − TTFT)` 实时反算。缓存% 与上下文% 始终由 token 字段和 `info.contextWindow` 派生；编辑缓存% 会在提示总量不变时反推未缓存/缓存读，编辑上下文% 会等比缩放三项提示 tokens。思考 tokens 输入上限跟随输出 tokens 并双向钳制，关闭思考时固定为 0。数值、token（支持 k/m/万）、站点列表等在失焦或 Enter 时提交并钳制，非法文本回退旧值；标题空回退「请自行修改」。14 项参数标签、总思考/正式输出/用户消息区块标签、每个步骤标签与已发送参数 Tag 均通过宿主原生 `Tooltip`（`delayMs=1000`、`portal`、`maxWidth=280~300`）在悬浮 1 秒后显示说明；步骤标签仍可按住拖动排序。
4. `ThinkingFlow` 用原生 `Input`、`Button` 与 `Menu` 渲染 `steps`：每条包含可拖动标签与可编辑字段；拖动只能由步骤标签文字发起，`dragover/drop` 完成换位；原生图标按钮删除；工具选择使用原生 `Menu`；末尾原生 `+` 按钮通过原生 `Menu` 按当前条件提供思考（仅思考开启时）、写入、读取、工具（仅工具列表非空时）、搜索、浏览、自定义；达到 64 条时禁用。
5. 正式输出与「用户消息」均为 textarea；用户消息 `Enter` 发送、`Shift+Enter` 换行。
6. 参数变化后 220 ms 防抖 `POST /panel-state`；提交前强制等待一次同步，失败则显示同步错误并中止发送。

### 显示模式、双向同步与发送拦截

- 右键监听注册在 `document` 捕获阶段：命中假模型输入卡片时阻止系统菜单，在鼠标位置用原生 `Menu`（contextual + anchorPoint）显示「切换显示模式」菜单；切换只改 `displayMode`，参数保持在状态和存储中，`[data-composer-card]` 上的 `data-dsh-param-panel` 属性决定是否用 CSS 隐藏宿主原生编辑区。`displayMode === 'normal'` 时原生输入框显示，参数仍由 Host 按最后同步状态生效。
- 用户消息是普通输入框与面板共享的草稿：面板输入时立即 `inputActions.setDraft(value)`；外部 draft 变化时同步回面板的用户消息；切换显示模式时显式再同步一次。面板里其他参数（标题、14 项参数、步骤、正式输出）由面板状态保存，普通输入框只改用户消息，所以两边保持一致。
- 发送拦截只对假模型且面板就绪时生效：window 捕获阶段拦截原生输入区的 Enter（无修饰键、非输入法组合、`phase` 为普通）；document 捕获阶段拦截 `aria-label` 属于发送按钮文案集合的点击。二者在用户消息非空时阻止宿主默认发送并改用 `submitPanel()`；空消息不提交。
- 发送流程：`POST /panel-state` 同步最新参数 → 调用 `inputActions.submit()`；160 ms 节流防止重复提交。
- 退出假模型（切到真实模型）时卸载参数面板内容并清除卡片标记，不干扰原生输入与发送。

### 参数条与原生过程

- 助手过程不再经过任何插件 UI：Host 直接产出原生 reasoning / tool-call / text 步骤与 `tool/call`、`tool/result` 会话事件，DSH 宿主按其默认 UI 渲染分组摘要、思考块、写入 diff、读取/搜索/浏览卡片与底部统计。旧 `StepsFence`、`StepsCard`、相关 CSS 与 `conversation.chat.markdown.fence` 注册已移除；历史上旧版本产生的 fence 消息只会按普通代码块显示，新消息不再生成 fence。
- `UserParamsBar` 通过 `GET /message-params?sessionId=&rpcId=` 拉取参数快照；右对齐渲染原生 `DisclosureRow`（图标 `IconSlidersTwoOutlineRegular`）+ `Tag`：默认展开 14 项参数，点击可折叠（摘要显示总思考/用时/TPS）。模块级缓存最多 300 条，不修改消息正文或 `source` 字段；设置变更通过模块级订阅同步到已挂载的参数条。旧快照缺少 `cacheWriteTokens`、`reasoningTokens`、`toolSeconds` 时按 0 展示。
- 参数条默认可见性取 `showSentParams`；每条消息可右键弹出原生 contextual `Menu`，在「显示参数 / 隐藏参数」间切换。单条覆盖以 `${sessionId}::${rpcId}` 为键保存在浏览器 localStorage 的 `dsh-every-models:sent-params-visibility:v1`（最多 500 条），卸载/刷新后仍生效；隐藏时保留 `display:none` 锚点，仍可右键再次显示。若右键点在用户选中的文字上，则不拦截，保留 DSH 原生文本选择菜单。
- 2.0.5 起面板与设置页均优先使用 `@deepseek-ai/dsh-client-ui-primitives` 的原生组件（`Input`、`Button`、`SegmentedControl`、`Menu`、`Switch`、`SearchField`、`Tag`、`DisclosureRow` 与原生图标），通过 `$$typeof` 识别 forwardRef 组件；仅当宿主版本缺少对应原生组件时回落到按同一套 `--dsw-*` token 绘制的本地兜底。

### 生效费用的本地 API 与费用显示桥

- Host 每完成一次普通假模型最终回复（辅助标题/压缩请求除外），把面板参数里的 `cost`（以及 session/provider/model/token/timing/timestamp）写入 `~/.dsh/dsh-every-models-costs.json`（最多 2000 条，权限 `0600`，原子写入），并通过 `GET /api/dsh-every-models/cost-ledger` 暴露。
- 浏览器端 `installCostDisplayBridge()` 在同源 `fetch` 层拦截本机 `dsh-profile-stats` 的 `GET /api/dsh-profile-stats/snapshot` 与 `dsh-whale-widget` 的 `GET /dsh-whale/last-turn.json`、`/dsh-whale/usage-records.json`、`/dsh-whale/balance.json` 响应：从费用账本读取生效费用后，校正 snapshot 的日费用槽位（不改 token 聚合、不动真实 provider 槽位）、每轮消耗、用量记录和今日已用；两个外部插件因此显示面板费用而不是按 token 重算的估算值。此桥只拦截上述同源本机路由，不触碰外网请求。

## 数据流

```text
data/models/*.json
        │
        ├── Host catalog ── listProviders/listModels/resolveModelInfo
        │       ├── stock model picker → vendor groups
        │       └── Settings → 模型大全 (settings.section)
        │
        └── selection ── agent.model.select
                │
                ├── modelDirectories.directoryFor(sessionId).store.current
                ├── client ParamPanelOverlay ── GET /panel-info, /settings
                │        │                      POST /panel-state (220ms debounce + before send)
                │        └── POST /panel-state ── sessionPanel (memory)
                │
                └── prepareCall/stream → syntheticStream() (once per native step)
                         ├── resolveTurnPanel() → sanitizePanelParams() + custom title
                         ├── messageParams → ~/.dsh/dsh-every-models-messages.json
                         ├── intermediate steps: reasoning blocks + tool-call block → finish(tool-calls)
                         │        └── tools.execute interception → native tool/call + tool/result
                         └── final step: reasoning blocks + text block + usage → finish(stop)
                                  │
                    DSH native process renderer + UserParamsBar (client)
```

## 兼容性与依赖

- Host 只依赖 `ctx.llm`、`ctx.agents`、`ctx.agentDefaultModel`、`ctx.webServer`、`ctx.get('tools')`、`ctx.get('sessions')`、`ctx.get('sessionTitle')`、`ctx.get('connection')` 等公开或可选服务；缺失可选服务时目录注入仍可完成。
- `package.json` 的 `dsh.client.inject` 声明 `@deepseek-ai/dsh-api-session-controller`、`@deepseek-ai/dsh-client-ui-chat`、`@deepseek-ai/dsh-client-ui-conversation`、`@deepseek-ai/dsh-client-ui-model-selection`、`@deepseek-ai/dsh-client-ui-primitives`、`@deepseek-ai/dsh-client-ui-settings-models`；客户端 `inject` 额外依赖共享模型目录服务 `modelDirectories`。
- 不修改 Session 日志格式、不新增事件类型；合成工具执行复用原生 `tool/call` 与 `tool/result` 事件（与其他事件一样受插件卸载/会话释放清理）。本地持久化只有设置文件、用户消息参数快照文件和浏览器本地存储（面板状态、正式输出草稿、单条消息参数显示覆盖）。
- 额外依赖可选 `tools` 服务以包装 `tools.execute`；服务缺失时仅无法合成工具步骤事件，目录与文本流仍可用。卸载时恢复被包装的 `ctx.llm` 与 `tools.execute` 方法并释放 HTTP 路由。