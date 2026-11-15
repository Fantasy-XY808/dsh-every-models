# 模型大全 · Every Models

为 DeepSeek Harness 的模型选择器和 **设置 → 模型** 页面加入一份公开模型目录：**75 个厂商、1692 条模型**，覆盖 2013-01-16 至 2026-11-14。

目录模型按厂商分组，带推理档位；选择后由插件本地回复，不向历史模型或默认模型发推理请求。

## 你会得到什么

- **模型选择器**：真实账号/API 模型之后追加按厂商命名的目录分组，大厂商每 80 条一页；最后的 **蒸馏模型** 分组按名称 A–Z 排列。
- **全部模型搜索**：模型菜单根部的入口支持服务端搜索，每页 60 条异步加载。
- **推理档位**：对话模型提供 Low / Medium / High，旗舰模型额外提供 Max / Ultra。
- **设置页目录**：**设置 → 模型** 底部的卡片按厂商展示模型 ID、发布日期、上下文、输出上限、参数量、输入模态和推理档位。
- **DeepSeek 余额**：独立 DeepSeek 分组通过 `usage-state` 映射到 DeepSeek 账号数据源，余额行保持原样。
- **本地回复**：不同模型家族有不同固定话术，长度和语气不同；不会真实推理。

## 效果截图

问新旗舰「你是什么模型」，每一家都会一本正经地自报家门——回复全部由插件本地合成：

| GPT-6 Astra pro | Claude Fable 5.2 |
| --- | --- |
| ![GPT-6 Astra pro 自报家门](screenshots/gpt-6-astra-pro.png) | ![Claude Fable 5.2 自报家门](screenshots/claude-fable-5.2.png) |
| Gemini 4 Carbon | Kimi K3.1 Pro Highspeed |
| ![Gemini 4 Carbon 自报家门](screenshots/gemini-4-carbon.png) | ![Kimi K3.1 Pro Highspeed 自报家门](screenshots/kimi-k3.1-pro.png) |
| GLM-5.3 | |
| ![GLM-5.3 自报家门](screenshots/glm-5.3.png) | |

## 安装

在插件市场搜索 **Every Models** / **模型大全** 安装并启用即可。也可以从 GitHub 克隆后用 **插件 → 添加插件** 选择目录。

安装后刷新一次页面，打开模型选择器，在“更多模型”里查看厂商分组。

## 使用提示

- 在模型菜单中点击厂商分组进入模型列表；超过 80 条的厂商会显示 `OpenAI · 1`、`OpenAI · 2` 等分页。
- 在模型菜单根部点击 **全部模型**，可对完整目录做搜索和异步加载（原版模型菜单；部分重绘主题不显示该插槽，请直接浏览厂商分组）。
- 选中目录模型后，原版推理档位控件可用。
- 切回真实账号/API 模型后，恢复原生请求路径。

## 设计边界

- 目录模型只返回本地固定自我介绍，不回答具体问题；这是为了展示和选择体验，不用于真实推理。
- 插件不会向目录里的历史模型发请求；普通对话、标题、压缩都由本地合成。
- 插件会生成一份本地 token 用量，余额/用量插件可能显示估算消费；真实 provider 账号不扣费。
- 不改写真实消息 `source.provider` / `source.model`，不改写真实模型路由与凭据。
- 停用插件后，目录分组、搜索入口和设置卡片一并消失。

## 兼容性

- DSH `0.2.2-rc.x`；
- 适配原版模型选择器与 `dsh-claude-style` 等重绘模型菜单的主题；
- `dsh-usage-state` 为可选依赖；DeepSeek 分组已内置数据源映射，其他厂商没有余额源时显示“未配置”属正常现象。

## 数据

目录按厂商拆分在 `data/models/`，索引为 `data/index.json`。字段、命名和增量维护方式见仓库中的 [CATALOG.md](CATALOG.md)，实现说明见 [ARCHITECTURE.md](ARCHITECTURE.md)。

## 许可

MIT。
