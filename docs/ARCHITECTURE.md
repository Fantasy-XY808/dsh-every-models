# 实现架构

插件由 Host 半身 `index.js` 和 Web 半身 `client.js` 组成，两者通过 DSH 的 LLM 目录、Session 选择投影和两个本地 HTTP 路由协作。

## Host

### 目录注入

Host 在 `apply(ctx)` 中包装 `ctx.llm` 的以下方法：

| 方法 | 用途 |
| --- | --- |
| `listProviders()` | 在真实 provider 之后追加厂商分组 |
| `listModels(provider)` | 返回某个厂商分组当前页的模型 |
| `resolveModelInfo(provider, model)` | 返回名称、描述、上下文、输出上限、推理档位 |
| `resolveCallConfig(config)` | 接受目录模型的选择并返回可用配置 |
| `prepareCall(config)` | 为目录模型绑定本地合成流 |
| `stream(options)` | 直接调用路径同样落到本地合成流 |

包装使用实例属性替换，并在插件卸载时恢复原方法；不注册真实 adapter、不修改 `ctx.llm` 的注册表数据结构。

### 分组

`groups()` 从 `data/models/*.json` 懒加载并生成：

- 每个厂商一个或多个分组，最多 80 条/组；
- 组 id 为 `dsh-every-models-v-<vendor>[-<page>]`；
- 组名是厂商名；超过一页时追加 `· 1`、`· 2`；
- 蒸馏模型统一进入 `dsh-every-models-distilled`，按名称排序；
- `routeByModel` 记录每个模型所属分组，供选择接口使用。

### 选择流程

两条入口共用同一套选择结果：

1. **原版选择器**：`session.selectModel({provider, model})` → `requireModel` 校验目录 → `resolveCallConfig` → `agent.model.select`。
2. **全部模型搜索**：客户端调用 `POST /api/dsh-every-models/select`，Host 校验目录条目后调用 `agent.model.select`，并可选保存默认选择。

两者最终都记录一个 `model/selection` 事件。目录模型的选择 provider 是分组 id，model id 是 `<vendor>/<id>` 复合 id。

### 本地合成流

`prepareCall` 命中目录模型时返回一个本地 `PreparedLlmCall`：

- `config` 读取影子真实选择或默认选择，仅用于写入请求头元数据，不用于 dispatch；
- `retryPolicy` 使用空策略；
- `context`、`inputModalities` 来自目录元数据；
- `stream()` 返回 `syntheticStream()`，不调用真实 adapter。

`syntheticStream()` 按模型家族、年代和 id 哈希选择不同的话术模板，生成 `block-start`、`text-delta`、`block-end`、`usage` 和 `finish`。普通对话、标题、压缩都走同一套本地生成，不发送网络请求。若最后一条用户消息含有 `&...&` 隐藏段，普通对话直接回复这些隐藏段，否则回退到固定身份话术。

### 隐藏文本

- 真实模型的 `prepareCall` 返回流和公开 `stream()` 入口都会经过 `sanitizeRequest()`；它只复制并改写 `role: 'user'` 消息里的文本块，去掉 `&...&` 包裹段和符号。
- 会话历史本身不改写，客户端仍能读到原文并展开。
- 标题、压缩等辅助请求同样剥离隐藏文本；假模型请求不剥离，因此可以读取隐藏内容。

### 假模型接力

- Host 监听 `session/event` 之外的会话状态：`fakeStates` 按 session id 扫描 `snapshotEvents()` 里的 `model/selection` 和 `assistant/message`。
- 目录选择之后的 assistant 消息 id 会被记为假消息；切回真实模型后，如果请求消息里出现这些 id，就在 system 消息之后插入一条 developer 接力说明。
- 说明只存在于本次请求，不写回会话；设置开关关闭、辅助 `purpose` 请求、或历史中没有假消息时不插入。

### 旧选择保护

早期版本曾把目录模型注入真实 provider 路由。Host 在启动时读取真实 provider 的 `listModels`，记录真实 id 集合：

- 如果历史选择是 `deepseek-account/deepseek-r1`，而该 id 不在真实 DeepSeek 账号目录中，`legacyEntry()` 会把它继续视为目录模型；
- 如果 id 是真实模型（例如 `deepseek-v4.1-flash-1017`），不拦截，照常走真实 adapter；
- 真实模型目录读取只用于识别，不发送聊天内容。

### 本地 HTTP 路由

| 路由 | 用途 |
| --- | --- |
| `GET /api/dsh-every-models/catalog` | 设置页完整目录；`?flat=1&q=&offset=&limit=` 返回搜索分页 |
| `POST /api/dsh-every-models/select` | 接收 `{sessionId, vendor, id}`，写入会话选择 |
| `GET/POST /api/dsh-every-models/settings` | 读取或保存接力开关，持久化到 `~/.dsh/dsh-every-models.json` |

路由通过 `ctx.inject(['webServer'], ...)` 可选挂载；没有 WebServer 的组合不会阻塞 Host 半身。

## Web

`client.js` 注册：

- `settings.models.footer`：设置页的 **全部模型** 卡片与接力开关；
- `conversation.input.model.options`：原版模型菜单根部的 **全部模型** 搜索入口（部分重绘主题不渲染该插槽，此时使用厂商分组）；
- `conversation.user.text.node`：注册 `&...&` 的 UserText 规则与渲染器；发送后的消息隐藏包裹段，输入框保留原文；
- `conversation.chat.text-interaction`：右键消息时的 **显示隐藏信息 / 隐藏隐藏信息** 动作。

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
