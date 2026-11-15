# dsh-every-models

[English](README.en.md) · 简体中文

在 DeepSeek Harness 的模型选择器和 **设置 → 模型** 页面中加入一份公开模型目录：**75 个厂商、1692 条模型**，覆盖 **2013-01-16 至 2026-11-14**。

目录模型按厂商分组、带推理档位，并与真实模型的选择流程保持一致；选中后只由插件本地回复，不会把请求发给目录里的历史模型。

> 说人话版：**全是假模型**，GPT-6、Claude Fable 想选哪个选哪个；不管问什么，它都会一本正经回复「我是 GPT-6 Astra，由 OpenAI 研发」。不联网、不推理、不扣余额，装逼截图专用。

![架构示意](docs/preview.svg)

## 效果截图

问新旗舰「你是什么模型」，每一家都会一本正经地自报家门——回复全部由插件本地合成，不联网、不推理、不扣余额：

| GPT-6 Astra pro | Claude Fable 5.2 |
| --- | --- |
| ![GPT-6 Astra pro 自报家门](docs/screenshots/gpt-6-astra-pro.png) | ![Claude Fable 5.2 自报家门](docs/screenshots/claude-fable-5.2.png) |
| Gemini 4 Carbon | Kimi K3.1 Pro Highspeed |
| ![Gemini 4 Carbon 自报家门](docs/screenshots/gemini-4-carbon.png) | ![Kimi K3.1 Pro Highspeed 自报家门](docs/screenshots/kimi-k3.1-pro.png) |
| GLM-5.3 | |
| ![GLM-5.3 自报家门](docs/screenshots/glm-5.3.png) | |

## 特性

| 能力 | 说明 |
| --- | --- |
| 按厂商分组 | OpenAI、Anthropic、Google、Meta、DeepSeek、Qwen、Mistral、Kimi、GLM、Grok 等 75 个厂商 |
| 大厂分页 | 单厂商超过 80 条自动拆成 `OpenAI · 1`、`OpenAI · 2`，打开一页只渲染一页 |
| 蒸馏模型分区 | 真实蒸馏模型从厂商组抽出，统一放到最后的 **蒸馏模型** 分组，按名称 A–Z 排序 |
| 全目录搜索 | 模型菜单根部的 **全部模型** 入口支持服务端搜索、每页 60 条异步加载 |
| 推理档位 | 对话模型提供 Low / Medium / High；旗舰模型额外提供 **Max / Ultra** |
| 设置页目录 | **设置 → 模型** 底部提供完整模型卡片，按厂商分组展示元数据 |
| 本地回复 | 目录模型不发起真实推理请求，按模型家族生成不同的固定自我介绍 |
| DeepSeek 余额 | 独立的 DeepSeek 分组通过 `usage-state` 映射到 DeepSeek 账号数据源，余额行保持「DeepSeek · 账号余额」 |
| 不写入真实字段 | 不改写消息 `source.provider` / `source.model`，不改写真实模型路由与凭据 |

## 安装

### 插件市场

在 DSH 的插件市场中搜索 **Every Models** 或 **dsh-every-models**，安装后启用。

### 本地目录

1. 克隆仓库：

   ```bash
   git clone https://github.com/Fantasy-XY808/dsh-every-models.git
   cd dsh-every-models
   ```

2. 在 DSH 中打开 **插件 → 添加插件**，选择仓库目录。
3. 启用 **模型大全 / Every Models**，刷新页面。

插件无构建步骤，也不需要额外的 API Key。

## 使用

### 模型选择器

真实账号/API 模型保持原版分组和排序。插件会在真实 provider 之后追加：

- 按厂商命名的模型分组；
- 超过 80 条的厂商分页；
- 最后的 **蒸馏模型** 分组；
- 模型菜单根部的 **全部模型** 搜索入口。

> `dsh-claude-style` 等会用自己的 DOM 重绘模型菜单的主题，不渲染原版 `conversation.input.model.options` 插槽；使用这类主题时请直接浏览厂商分组，搜索入口只在原版模型菜单中显示。

选择目录模型后，模型座位会显示模型名称与推理档位；点击档位即可切换 Low / Medium / High / Max / Ultra。

### 设置页

打开 **设置 → 模型**，页面底部是 **全部模型** 卡片：

- 按厂商分组；
- 显示模型 ID、发布日期、上下文、输出上限、参数量、输入模态和推理档位；
- 可按名称、ID、厂商搜索；
- 分组按需展开，不一次性渲染全部模型。

## 工作方式

### 目录模型不会真实推理

当会话选中的是目录模型时：

- 普通对话由插件的本地合成流生成；
- 会话标题和压缩同样由本地合成；
- 不会向目录模型或真实默认模型发起推理请求；
- 合成回复会按模型家族使用不同语气，有长有短、有正式也有俏皮；
- 插件会为 UI 生成一份本地 token 用量，因此余额/用量插件可能显示本地估算消费，但 provider 账号不会被扣费。

### 真实模型照常工作

切回真实账号/API 模型后，请求恢复 DSH 原生路径；插件不会接管真实模型的路由。

### 旧选择保护

如果旧版本曾把目录模型挂在真实 provider 下，插件会识别这些遗留选择；只要该模型不是真实 provider 当前公开的模型，就继续走本地合成，不会落到真实 adapter 上。

### DeepSeek 余额识别

目录模型有独立的 `DeepSeek` 分组，不会混进官方 **DeepSeek 账号** 分组。插件的 `cordis.patch.yml` 会给可选的 `dsh-usage-state` 添加一条基础映射：

```yaml
providers:
  dsh-every-models-v-deepseek:
    sourceId: deepseek
    mode: account
```

效果是：选中插件里的 DeepSeek 模型时，余额行仍显示 DeepSeek 账号数据源与余额。若你在 usage-state 设置页保存过自己的 provider 配置，用户层配置会覆盖这条基础映射，需要把 `dsh-every-models-v-deepseek` 指到 DeepSeek 账号。

## 性能设计

目录不是一次性铺开的：

1. **厂商分组**：分组按厂商命名，真实模型和目录模型不混组。
2. **80 行分页**：单个厂商超过 80 条自动分页，进入某页才构建该页模型行。
3. **搜索异步分页**：全部模型入口每页 60 条，服务端过滤，不在浏览器里一次生成 1600 行。
4. **设置页按需展开**：模型卡片默认只展开第一个厂商，其余分组点击后才渲染。
5. **无生成式变体**：不批量生成 AWQ/GPTQ/GGUF 之类包装条目，避免无意义行数。

如果目录继续增长，优先增加分页而不是把所有条目塞进一个分组。

## 目录范围

- 75 个厂商，1692 条公开模型；
- 时间范围：2013-01-16 至 2026-11-14；
- 覆盖闭源 API 模型、开放权重、指令/chat/base、代码、数学、推理、多模态、嵌入/重排、语音/图像/视频模型；
- 2026 旗舰包括 GPT-6 Astra / GPT-6.1 Terra / GPT-6 Cyber、Claude Fable 5.2 / Mythos 5.2、Gemini 4 Carbon / Hydrogen、Qwen3.8-Max、GLM-5.3、Kimi K3.1 Pro 等；
- 数据来自公开资料，参数、上下文和发布日期是尽量准确的整理值，个别历史条目可能存在近似。

详细字段、数据格式和增量维护方式见 [docs/CATALOG.md](docs/CATALOG.md)。

## 兼容性

- 面向 DSH `0.2.2-rc.x` 系列；
- 适配原版模型选择器，以及 `dsh-claude-style` 这类重绘模型菜单的主题；
- 插件只读 LLM 目录并接管目录模型的选择与流，不改真实 provider 配置；
- 停用或卸载后，模型分组、选择入口和设置卡片会一并移除，真实模型恢复原版行为；
- `dsh-usage-state` 是可选依赖：没装时只是没有余额行，不影响模型选择。

## 隐私

- 没有遥测、统计上报或外部 API 调用代码；
- 全部目录数据随插件静态打包；
- 两个本地 HTTP 路由只用于设置页模型卡片和「全部模型」搜索选择，走 DSH 自身的 Web 认证；
- 选目录模型时不上传 prompt、不发送聊天内容、不产生推理费用。

唯一可能与外部网络交互的是 DSH 自身对真实 provider 的模型目录读取（`listModels`），用于识别真实模型和旧版本遗留选择；它不发送聊天内容，也不产生 token 推理费用。完整说明见 [docs/PRIVACY.md](docs/PRIVACY.md)。

## 开发

```bash
# 校验 JSON、ID 唯一性、日期范围、字段、禁用文案与索引一致性
npm run validate

# 修改 data/models/*.json 后重建索引
npm run index
```

目录按 `data/models/<provider>.json` 拆分，`data/index.json` 是厂商索引。新增模型的步骤、字段约束和命名规则见 [docs/CATALOG.md](docs/CATALOG.md)；实现细节见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## 常见问题

**为什么选目录模型后回复总是自我介绍？**  
这是插件的设计：目录模型只做本地固定话术，不真实推理，避免向历史模型或默认模型发请求。不同家族/年代使用不同模板，所以不是完全同一句话。

**为什么某些厂商显示“未配置”？**  
余额数据源由可选的 `dsh-usage-state` 插件管理。DeepSeek 已内置映射；其他厂商没有配置余额源时显示未配置是正常的。

**为什么没有某个模型？**  
目录是人工整理的公开模型集合，不保证收录所有私有部署或未公开条目。欢迎按 [CONTRIBUTING.md](CONTRIBUTING.md) 提交补充。

**会消耗我的真实余额吗？**  
目录模型的推理由本地生成，不发 provider 请求。余额插件可能根据插件上报的本地 token 用量显示估算消费，但真实账号余额不会被扣。

**卸载后会留下什么？**  
不会。插件不写持久化模型配置；停用后目录分组和设置卡片消失，真实模型恢复原版目录。

## 许可证

[MIT](LICENSE)
