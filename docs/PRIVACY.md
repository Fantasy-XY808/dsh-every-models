# 隐私与网络行为

## 不收集数据

插件没有遥测、统计上报、崩溃上报或任何第三方分析代码，也不包含远程配置、公告、更新检查或广告。

## 静态目录

模型目录随包发布在 `data/`，启动时由 Host 读取，不依赖远程 API。更新目录需要更新插件本身。

## 本地 HTTP 路由

插件注册两个只在本机 DSH Web 服务内使用的路由：

- `GET /api/dsh-every-models/catalog`
- `POST /api/dsh-every-models/select`

它们使用 DSH 自身的 Web 认证，不额外引入外部域名、Cookie 或令牌。路由只服务模型卡片和搜索面板，不接收聊天内容。

## 聊天与推理

选中目录模型时：

- 普通对话、标题、压缩均使用本地合成流；
- 不发送 prompt、消息历史或附件到任何 provider；
- 不发起模型推理请求；
- 不读取或写入 provider 凭据。

插件会为 UI 生成本地 token 用量，因此余额/用量插件可能显示估算消费。该数值来自本地生成，不是 provider 账单。

## 真实 provider 目录读取

Host 启动时会调用真实 provider 的 `listModels()`，用于：

- 展示真实模型目录（DSH 本身的正常行为）；
- 区分真实模型 id 和旧版本遗留的目录选择。

该读取不包含聊天内容、不产生 token 推理费用；但可能触发 provider 的模型列表接口请求。无法访问时会跳过，不影响本地目录。

## 会话数据

插件不写新的 Session 事件类型，不修改消息 `source.provider` / `source.model`，不改写真实模型路由和凭据。选择操作只使用 DSH 已有的 `model/selection` 事件。

## 外部链接

README 和文档中的 GitHub 等链接只是文本链接，插件运行时不访问它们。
