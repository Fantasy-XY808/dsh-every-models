# 隐私与网络行为

## 不收集数据

插件没有遥测、统计上报、崩溃上报或任何第三方分析代码，也不包含远程配置、公告、更新检查或广告。

## 静态目录

模型目录随包发布在 `data/`，启动时由 Host 读取，不依赖远程 API。更新目录需要更新插件本身。

## 本地 HTTP 路由

插件注册七个只在本机 DSH Web 服务内使用的路由：

- `GET /api/dsh-every-models/catalog`
- `POST /api/dsh-every-models/select`
- `GET/POST /api/dsh-every-models/settings`
- `GET /api/dsh-every-models/panel-info`
- `POST /api/dsh-every-models/panel-state`
- `GET /api/dsh-every-models/message-params`
- `GET /api/dsh-every-models/cost-ledger`

全部路由声明 `auth: 'required'`，保留 `connection.requestRejection` 守卫（连接服务缺失时拒绝），使用 `no-store` 与 `nosniff`，请求体上限 1 MB。它们使用 DSH 自身的 Web 认证，不额外引入外部域名、Cookie 或令牌，用于模型卡片、搜索面板、参数面板、用户参数条、费用显示桥与插件设置。参数面板的正式输出、用户消息正文不会通过 `message-params` 返回；`panel-state` 只接收参数并在内存中保存。

## 本地文件与浏览器存储

- **插件设置**：`~/.dsh/dsh-every-models.json`（若设置了 `DSH_HOME`，则保存在其下），原子写入、权限 `0600`。内容为 `handoff`、`showSentParams`、`defaultDisplayMode`、`memoryScope`、`timeMode`、`accelerateEnabled`、`accelerateThreshold`、`accelerateTps`、`newConversationParams` 九个设置项。
- **用户消息顶部参数快照**：`~/.dsh/dsh-every-models-messages.json`，原子写入、权限 `0600`，最多保留 300 条，键为 `sessionId::rpcId`，内容为顶部 14 项参数（含标题、计算后的用时/TPS、时间模式）与时间戳，用于在用户气泡上方显示参数条。不包含用户消息正文或正式输出正文。
- **全局上次参数快照**：`~/.dsh/dsh-every-models-last-params.json`（若设置了 `DSH_HOME`，则保存在其下），原子写入、权限 `0600`，保存最近一次编辑面板的清洗后参数、步骤、正式输出草稿、标题、`formalTouched`、来源模型 key 与更新时间，供「新对话参数 = 上次的参数」跨工作区全局继承；该文件不按工作区或会话隔离。
- **生效费用账本**：`~/.dsh/dsh-every-models-costs.json`，原子写入、权限 `0600`，最多保留 2000 条；每条记录包含时间戳、会话 id、目录 provider/model、面板生效费用、token 用量、计算后的用时/TPS。该文件通过本机 `GET /cost-ledger` 提供给插件自身的费用显示桥，用于校正 `dsh-profile-stats` 与 `dsh-whale-widget` 的本地显示；不含正式输出正文或用户消息正文。
- **浏览器本地存储**：面板状态按会话或全局保存在 `dsh-every-models:panel:<sessionId>` / `dsh-every-models:panel:global`，包含 14 项参数、步骤、正式输出草稿、标题、显示模式与记忆范围；`dsh-every-models:panel:last-used` 保存编辑面板后的上次参数快照作为本地缓存（与 Host 全局快照按更新时间取较新一份，不含折叠状态与显示模式）；另有 `dsh-every-models:sent-params-visibility:v1` 保存每条已发送消息的参数显示/隐藏选择（键为 `sessionId::rpcId`，最多 500 条）。这些数据只存在于当前浏览器，不写入 Host 的会话记录。

所有本地状态文件读取都有边界保护：设置文件最大 64 KB、消息快照/费用账本/上次参数文件最大 4 MB，超出或非普通文件会按空状态处理；JSON 请求体上限 1 MB，超限返回 400 且不覆盖已保存状态。

卸载插件后可手动删除上述四个文件；浏览器本地存储可由用户清理站点数据移除。

## 聊天与推理

选中目录模型时：

- 普通对话、标题、压缩均使用本地合成流；
- 不发送 prompt、消息历史或附件到任何 provider；
- 不发起模型推理请求，不调用任何 AI/模型 API；
- 不读取或写入 provider 凭据；
- 工具下拉列表只读取本机 Host 工具注册表（`ctx.get('tools')?.getAll()`）中已有的工具名称，不联网，也不调用工具。

插件会为 UI 生成本地 token 用量与面板生效费用；浏览器端的费用显示桥会通过本机 `/cost-ledger` 账本校正 `dsh-profile-stats` 与 `dsh-whale-widget` 的本地费用展示。该数值来自本地生成，不是 provider 账单。

## 显示模式、旧协议与接力

- 旧的 `&...&` 隐藏文本与 13 字段隐藏协议已完全移除：普通输入框里手写 `&...&` 只是普通文字，原样发送和显示；向真实 provider 发请求前不再剥离或改写任何用户文本。
- 面板参数通过本机 `/panel-state` 提交，Host 在内存中保留每会话最新一份（最多 200 个会话）；目录模型下收到用户消息事件时预记录、普通回合再按实际推理档位覆盖顶部参数快照，写入本机 `dsh-every-models-messages.json`。原生过程步骤与正式输出随助手消息保存在 DSH 自己的会话记录中。
- 面板步骤里的搜索、浏览、读写文件只生成本地原生工具事件与展示元数据，不执行任何真实工具、网络请求或文件操作。
- 从假模型切回真实模型时，插件可在请求前插入一段 developer 说明，点名此前回复来自哪些虚构模型；该说明不写入会话历史，也不携带面板参数。开关关闭后不插入。

## 真实 provider 目录读取

Host 启动时会调用真实 provider 的 `listModels()`，用于：

- 展示真实模型目录（DSH 本身的正常行为）；
- 区分真实模型 id 和旧版本遗留的目录选择。

该读取不包含聊天内容、不产生 token 推理费用；但可能触发 provider 的模型列表接口请求。无法访问时会跳过，不影响本地目录。

## 会话数据

插件不写新的 Session 事件类型，不修改消息 `source.provider` / `source.model`，不改写真实模型路由和凭据。选择操作只使用 DSH 已有的 `model/selection` 事件；接力判断只读取会话事件里的 `model/selection` 和 `assistant/message`，不额外落盘会话正文。

## 外部链接

README 和文档中的 GitHub 等链接只是文本链接，插件运行时不访问它们。