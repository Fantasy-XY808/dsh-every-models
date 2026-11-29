<div align="center">

<h1>EVERY MODELS</h1>

[English](README.en.md) · 简体中文

<br>

<img src="docs/banner-zh.svg" alt="Every Models —— 全是假模型的全模型目录" width="100%">

[![stars](https://img.shields.io/github/stars/Fantasy-XY808/dsh-every-models?style=social)](https://github.com/Fantasy-XY808/dsh-every-models/stargazers)
[![forks](https://img.shields.io/github/forks/Fantasy-XY808/dsh-every-models?style=social)](https://github.com/Fantasy-XY808/dsh-every-models/forks)
[![issues](https://img.shields.io/github/issues/Fantasy-XY808/dsh-every-models?labelColor=101a2e)](https://github.com/Fantasy-XY808/dsh-every-models/issues)
[![downloads](https://img.shields.io/github/downloads/Fantasy-XY808/dsh-every-models/total?labelColor=101a2e&color=f59e0b)](https://github.com/Fantasy-XY808/dsh-every-models/releases)
[![license](https://img.shields.io/github/license/Fantasy-XY808/dsh-every-models?labelColor=101a2e&color=94a3b8)](LICENSE)

<br>

![version](https://img.shields.io/badge/version-1.9.0-38bdf8?labelColor=101a2e)
![models](https://img.shields.io/badge/models-1697-6ee7b7?labelColor=101a2e)
![vendors](https://img.shields.io/badge/vendors-75-a78bfa?labelColor=101a2e)
![inference](https://img.shields.io/badge/inference-0-red?labelColor=101a2e)
![cost](https://img.shields.io/badge/cost-free-f472b6?labelColor=101a2e)

</div>

> **说人话版：全是假模型。** GPT-6、Claude Fable 想选哪个选哪个；不管问什么，它都会一本正经回复「我是 GPT-6 Astra，由 OpenAI 研发」。不联网、不推理、不扣余额，装逼截图专用。

在 DeepSeek Harness 的模型选择器和 <kbd>设置</kbd> → <kbd>模型</kbd> 页面加入一份公开模型目录：目录模型按厂商分组、带推理档位，与真实模型的选择流程一致；选中后由插件本地回复，不把请求发给目录里的历史模型。

## ▍效果截图

问新旗舰「你是什么模型」，每一家都会一本正经地自报家门——回复全部由插件本地合成：

<div align="center">

<img src="docs/screenshots/gpt-6-astra-pro.png" alt="GPT-6 Astra Pro 自报家门" width="86%">

<img src="docs/screenshots/claude-fable-5.2.png" alt="Claude Fable 5.2 自报家门" width="49%"> <img src="docs/screenshots/gemini-4-carbon.png" alt="Gemini 4 Carbon 自报家门" width="49%">

<img src="docs/screenshots/kimi-k3.1-pro.png" alt="Kimi K3.1 Pro Highspeed 自报家门" width="49%"> <img src="docs/screenshots/glm-5.3.png" alt="GLM-5.3 自报家门" width="49%">

<sub>选择器里是真实 provider 之后的厂商分组；模型座位显示推理档位（Ultra）。</sub>

</div>

## ▍特性

| 能力 | 说明 |
| --- | --- |
| 按厂商分组 | OpenAI、Anthropic、Google、Meta、DeepSeek、Qwen、Mistral、Kimi、GLM、Grok 等 75 个厂商 |
| 大厂分页 | 单厂商超过 80 条自动拆成 `OpenAI · 1`、`OpenAI · 2`，打开一页只渲染一页 |
| 蒸馏模型分区 | 真实蒸馏模型从厂商组抽出，统一放到最后的 **蒸馏模型** 分组，按名称 A–Z 排序 |
| 全目录搜索 | 模型菜单根部的 **全部模型** 入口支持服务端搜索、每页 60 条异步加载 |
| 推理档位 | 对话模型提供 Low / Medium / High；旗舰模型额外提供 **Max / Ultra** |
| 设置页目录 | **设置 → 模型** 底部提供完整模型卡片，按厂商分组展示元数据 |
| 本地回复 | 目录模型不发起真实推理请求，按模型家族生成不同的固定自我介绍 |
| 隐藏文本 | 用 `&...&` 包裹的内容在发送后的用户消息里默认隐藏，右键消息可展开；包裹内容不进入真实模型上下文 |
| 假模型接力 | 从假模型切回真实模型时，可给真实模型附一段说明，点名此前回复来自哪些虚构模型；历史本身始终保留 |
| DeepSeek 余额 | 独立的 DeepSeek 分组通过 `usage-state` 映射到 DeepSeek 账号数据源，余额行保持「DeepSeek · 账号余额」 |
| 不写入真实字段 | 不改写消息 `source.provider` / `source.model`，不改写真实模型路由与凭据 |

## ▍安装

### 插件市场

在 DSH 的插件市场中搜索 **Every Models** 或 **dsh-every-models**，安装后启用。

### 本地目录

1. 克隆仓库：

   ```bash
   git clone https://github.com/Fantasy-XY808/dsh-every-models.git
   cd dsh-every-models
   ```

2. 在 DSH 中打开 <kbd>插件</kbd> → <kbd>添加插件</kbd>，选择仓库目录。
3. 启用 **模型大全 / Every Models**，刷新页面。

插件无构建步骤，也不需要额外的 API Key。

## ▍使用

### 模型选择器

真实账号/API 模型保持原版分组和排序。插件在真实 provider 之后追加：按厂商命名的分组（超过 80 条自动分页为 `OpenAI · 1`、`OpenAI · 2`）、最后的 **蒸馏模型** 分组、菜单根部的 **全部模型** 搜索入口。使用 `dsh-claude-style` 等重绘菜单的主题时搜索入口不显示，请直接浏览厂商分组。

选中目录模型后，模型座位显示名称与推理档位，点击即可切换 Low / Medium / High / Max / Ultra。

### 隐藏文本

在消息里用 `&...&` 包住不想显示的内容：

```text
&1+1=2&你好，1+1=多少？
```

发送后，聊天记录只显示「你好，1+1=多少？」，`&1+1=2&` 默认收起；右键这条用户消息，点 **显示隐藏信息** 可以展开，再点一次收起。包裹内容和 `&` 符号不会进入真实模型的上下文。选中假模型时，假模型会直接回复最后一条用户消息里的隐藏内容，例如上面的例子会回复「1+1=2」。

### 假模型接力

从假模型切回真实模型后，真实模型默认会收到一段简短的接力说明，点名此前哪些回复来自哪个虚构模型，避免它把假模型的自我介绍当成自己的身份。历史消息本身始终保留；不想加这段说明时，在 **设置 → 模型** 的 **全部模型** 卡片里关掉 **假模型对话接力** 即可。

### 设置页

**设置 → 模型** 底部的 **全部模型** 卡片按厂商分组展示模型 ID、发布日期、上下文、输出上限、参数量、输入模态和推理档位，支持按名称、ID、厂商搜索，分组按需展开。卡片顶部还有 **假模型对话接力** 开关，设置保存在本机 `~/.dsh/dsh-every-models.json`。

## ▍工作方式

- **全本地**：选中目录模型后，普通对话、标题、压缩都由插件本地合成，不发推理请求、不产生费用；不同家族/年代使用不同话术；
- **真实模型不受影响**：切回真实账号/API 模型即恢复 DSH 原生请求路径，插件不接管真实路由；隐藏文本会在请求前剥离，接力说明只在开关打开且历史里确有假模型回复时插入；
- **DeepSeek 余额**：目录的 DeepSeek 分组通过可选的 `dsh-usage-state` 映射到账号数据源，余额行照常显示；其他厂商未配置余额源时显示“未配置”属正常；
- **无痕**：不改写消息 `source.provider` / `source.model`；唯一的本地状态是 `~/.dsh/dsh-every-models.json` 里的接力开关，停用插件后目录分组与设置卡片消失。

无遥测、无统计上报、无外部请求；仅有的网络交互是 DSH 自身的模型目录读取，完整隐私说明见 [docs/PRIVACY.md](docs/PRIVACY.md)，实现细节（懒加载、80 条/页、按需渲染等）见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

<div align="center">
<img src="docs/preview.svg" alt="架构示意" width="82%">
</div>

## ▍目录范围

- 覆盖闭源 API、开放权重、指令/chat/base、代码、数学、推理、多模态、嵌入/重排、语音/图像/视频模型；
- 2026 旗舰包括 GPT-6.2 Astra / Sol、GPT-6.1 Terra、GPT-6 Cyber、Claude Fable 5.2 / Mythos 5.2、Gemini 4 Argon / Carbon / Hydrogen / Neon、Qwen4-Max、GLM-5.4、Kimi K3.1 Pro Prime 等；
- 数据来自公开资料，参数、上下文和发布日期是尽量准确的整理值；字段、格式与维护方式见 [docs/CATALOG.md](docs/CATALOG.md)。

## ▍常见问题

<details>
<summary><b>为什么选目录模型后回复总是自我介绍？</b></summary>

设计如此：目录模型只做本地固定话术，不真实推理，避免向历史模型或默认模型发请求；不同家族/年代模板不同，所以不是同一句话。

</details>

<details>
<summary><b>为什么某些厂商显示“未配置”？</b></summary>

余额数据源由可选的 `dsh-usage-state` 插件管理；DeepSeek 已内置映射，其余厂商未配置属正常。

</details>

<details>
<summary><b>为什么没有某个模型？</b></summary>

目录是人工整理的公开模型集合，不保证收录所有私有部署或未公开条目。欢迎按 [CONTRIBUTING.md](CONTRIBUTING.md) 提交补充。

</details>

<details>
<summary><b>会消耗我的真实余额吗？</b></summary>

不会。余额插件显示的是本地估算用量，真实账号不产生扣费。

</details>

<details>
<summary><b>隐藏文本会发给真实模型吗？</b></summary>

不会。真实模型请求发出前会剥离所有 `&...&` 包裹段；假模型则会读取最后一条用户消息里的隐藏内容并直接回复。聊天记录里的原文仍保留，方便右键展开。

</details>

<details>
<summary><b>卸载后会留下什么？</b></summary>

只可能留下一个本地设置文件 `~/.dsh/dsh-every-models.json`（接力开关），删掉即可；停用后目录分组与设置卡片消失，真实模型恢复原版目录。

</details>

## ▍Star 历史

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=Fantasy-XY808/dsh-every-models&type=Date&theme=dark" />
  <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=Fantasy-XY808/dsh-every-models&type=Date" />
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=Fantasy-XY808/dsh-every-models&type=Date" />
</picture>

</div>

## ▍许可证

[MIT](LICENSE)
