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

![version](https://img.shields.io/badge/version-2.0.13-38bdf8?labelColor=101a2e)
![models](https://img.shields.io/badge/models-1775-6ee7b7?labelColor=101a2e)
![vendors](https://img.shields.io/badge/vendors-84-a78bfa?labelColor=101a2e)
![inference](https://img.shields.io/badge/inference-0-red?labelColor=101a2e)
![cost](https://img.shields.io/badge/cost-free-f472b6?labelColor=101a2e)

</div>

> **说人话版：全是假模型。** GPT-6、Claude Fable 想选哪个选哪个；不管问什么，它都会一本正经回复「我是 GPT-6 Astra，由 OpenAI 研发」。不联网、不推理、不扣余额，装逼截图专用。

在 DeepSeek Harness 的模型选择器与 <kbd>设置</kbd> → <kbd>模型大全</kbd> 独立设置页加入一份公开模型目录：目录模型按厂商分组、带推理档位，与真实模型的选择流程一致；选中后由插件本地回复，不把请求发给目录里的历史模型。选中插件内模型时，输入框会直接变成**参数流程面板**：一组原生参数输入控件 + 总思考步骤流程 + 正式输出 + 用户消息，用本地脚本模拟出真实的思考、工具调用、token 用量、费用、计时与流式输出效果。发送后，用户气泡上方会显示本次生效的 14 项原生参数条，并可右键单独显示或隐藏；过程步骤、思考块、读写/工具卡片和底部统计全部交给 DSH 原生 UI 渲染，费用与 token 统计通过本地 API 驱动。

## ▍效果截图

三张截图展示完整使用流程——发送后的用户参数条与右键菜单、由 DSH 原生 UI 渲染的过程步骤与模型选择，以及输入区的参数流程面板。所有回复、步骤、统计与费用均由本地脚本合成：

<div align="center">

<img src="docs/screenshots/1.png" alt="已发送消息上方的 14 项参数条，右键菜单可选择显示参数或隐藏参数" width="100%">

<img src="docs/screenshots/2.png" alt="DSH 原生渲染的过程步骤与模型选择菜单" width="49%"> <img src="docs/screenshots/3.png" alt="参数流程面板：紧凑参数条、总思考步骤、正式输出与用户消息" width="49%">

<sub>① 已发送消息上方的 14 项参数条与「显示参数 / 隐藏参数」右键菜单；② DSH 原生过程步骤（上下文注入、思考、读取、写入、工具调用）与模型选择；③ 选中插件模型后的「参数流程」面板，含紧凑参数条、思考步骤 chips、正式输出与用户消息。</sub>

</div>

## ▍特性

| 能力 | 说明 |
| --- | --- |
| 按厂商分组 | OpenAI、Anthropic、Google、Meta、DeepSeek、Qwen、Mistral、Kimi、GLM、Grok 等 84 个厂商 |
| 大厂分页 | 单厂商超过 80 条自动拆成 `OpenAI · 1`、`OpenAI · 2`，打开一页只渲染一页 |
| 蒸馏模型分区 | 真实蒸馏模型从厂商组抽出，统一放到最后的 **蒸馏模型** 分组，按名称 A–Z 排序 |
| 全目录搜索 | 模型菜单根部的 **全部模型** 入口支持服务端搜索、每页 60 条异步加载 |
| 推理档位 | 对话模型提供 Low / Medium / High；旗舰模型额外提供 **Max / Ultra** |
| 独立设置页 | 在 DSH **设置** 导航中新增本插件自己的 **模型大全** 页面（不是塞进「模型」页底部或插件页）：包含插件设置与全部模型目录；开关、分段选择、输入框与搜索框均使用 DSH 原生控件 |
| 参数流程面板 | 选中本插件模型后，输入框变为 14 项原生参数输入控件（DSH 原生 Input / Button / SegmentedControl / Menu）：总思考秒数、未缓存、缓存读、缓存写、输出、思考 tokens、缓存%、上下文%、费用、用时、TTFT、TPS、工具耗时、标题；除正式输出与思考正文外任何项不会空白 |
| 流程步骤 | 总思考大段末尾的 **(+)** 可在正式输出前添加思考、写入文件、读取文件、调用工具、搜索、浏览网页、自定义步骤；按住步骤字符可拖动排序，最多 64 项 |
| 思考上限 | 思考关闭时不能添加思考项且总思考归零；开启时默认 1 条思考，单条秒数按模型厂商与推理档位自动钳制 |
| 计时双模式 | 速度→时长：按 TPS 自动算用时；时长→速度：按用时反算真实输出 TPS；两种模式互斥 |
| 超时加速 | 总思考实际耗时达到阈值（默认 10 秒）后立即结束剩余思考等待，并只加快正文显示速度（加速值默认 1000）；令牌解码窗口与原生底部 tok/s、面板/快照的输出速度、用时都保持配置值，不会把加速部分算进显示输出速度；默认开启，标注可能耗费大量性能 |
| 显示模式切换 | 右键输入框可在参数面板与普通输入框之间切换；参数保留并继续生效；普通输入框与面板的用户消息、标题等双向同步 |
| 正式输出 | 只有一段正式输出，默认填入模型介绍话术（切换模型且未手动修改时自动更新），允许留空；支持 Markdown |
| 用户消息与参数条 | 用户消息必填，Enter 发送；发送后用户气泡上方右对齐显示本次生效的原生 DisclosureRow 折叠行与 14 项原生 Tag（默认展开，点击可折叠/展开）。右键任意已发送消息可选择单独显示/隐藏该条参数，设置页开关控制默认值 |
| 会话切换 | 新对话或切换对话时直接读取 DSH 当前会话的模型选择：选中的是插件模型就立即显示参数面板，无需再选一次；真实模型保持原生输入框 |
| 原生过程渲染 | 助手过程完全交由 DSH 原生 UI 托管：Host 按步骤输出原生 reasoning 块、原生 tool-call 与本地合成的 tool/call、tool/result 事件，过程分组摘要、思考块、写入 diff、读取/搜索/浏览卡片、底部轮/步/速度/用量统计全部随宿主样式自动适配；插件不再自绘流程卡片或围栏 |
| 旧协议移除 | 旧的 `&...&` 隐藏文本与 13 字段隐藏协议已彻底移除：普通输入框里手写只是普通文字，真实模型请求也不再剥离 |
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

真实账号/API 模型保持原版分组和排序。插件在它们之后追加目录分组：

- **厂商分组**：每个厂商一组，组内按显示名称 A–Z 排序；单厂商超过 80 条时自动分页为 `OpenAI · 1`、`OpenAI · 2`，打开哪一页就只渲染哪一页；`id`、显示名称或 `family` 含 `distill` 的条目会抽到最后的 **蒸馏模型** 分组。
- **全部模型**：原版模型菜单根部的入口。点开后可以输入模型名称、ID 或厂商搜索完整目录，结果每次加载 60 条，点 **加载更多** 继续；点击某一行会切换当前会话的模型，并尽量同步为默认选择。使用 `dsh-claude-style` 等重绘模型菜单的主题时该入口不显示，请直接浏览厂商分组。
- **推理档位**：选中目录模型后，模型座位显示名称与推理档位（如 Low / Medium / High / Max / Ultra，以该模型实际提供的档位为准），点击即可切换。

选中的目录模型只由插件本地应答，不会把消息发给对应厂商或历史模型。

### 参数流程面板

选中本插件的模型后，输入框会切换为参数流程面板（默认显示模式可在设置页改为普通输入框）。面板从上到下依次是：

1. **顶部参数输入区**：14 项紧凑的原生输入控件（总思考秒数、未缓存、缓存读、缓存写、输出、思考 tokens、缓存%、上下文%、费用、用时、TTFT、TPS、工具耗时、标题），使用 DSH 原生 Input 与 SegmentedControl，自动网格排布成紧凑的两行，不再是自绘胶囊。默认值示例：总思考 10s、未缓存 12000、缓存读 48000、缓存写 0、输出 1500、思考 tokens 300、缓存 80%、上下文 6%、费用 0.09￥、用时按输出 tokens ÷ TPS + TTFT 实时计算、TTFT 0.8s、TPS 125、工具耗时 0s、标题「请自行修改」。缓存% 与上下文% 由未缓存/缓存读/缓存写 tokens 和当前模型上下文窗口自动派生，并与原生底部缓存命中、上下文占比同口径；修改缓存% 会在提示侧总 tokens 不变的前提下反推缓存读/未缓存 tokens，修改上下文% 会等比缩放三项提示 tokens。数字在输入或失焦时自动钳制；标题不会空白，留空会回退为「请自行修改」。全部参数标签、区块标签、步骤标签以及已发送消息的参数 Tag 在鼠标悬浮 1 秒后由 DSH 原生 Tooltip 显示说明。
2. **总思考流程条**：使用 DSH 原生 Input、Button 与 Menu 展示可排序的步骤。每个步骤用一段自然语言样式呈现，例如 `思考了 10s`、`已写入文件 list.json +7 -12`、`已读取文件 README.md 120 行`、`已调用工具 ops_bash · npm test`、`搜索了 google.com, github.com`、`已浏览网页 https://example.com · 查看页面`、`自定义步骤内容`。工具栏末尾、正式输出之前的 **(+)** 用来添加步骤。
3. **正式输出文本**：正文只有一段，默认填入当前模型的介绍话术；切换模型且未手动改过正文时自动换成新模型的介绍话术，手动改过后保留你的内容；允许留空，支持 Markdown。
4. **用户消息**：发给 AI 的内容，必填（空消息不会发送），`Enter` 发送、`Shift+Enter` 换行；与普通输入框的输入内容双向同步。

步骤细节：

- **思考**：可填秒数和可选思考正文（正文显示为发送后可展开的灰色思考块）。思考关闭（关闭推理或模型无推理档位）时不能添加思考步骤，已有的思考步骤会被过滤，总思考显示 0；开启思考且没有思考步骤时会自动补 1 条默认 10 秒思考。
- **单条上限**：每条思考秒数受模型厂商和推理档位限制，超过上限自动钳制并提示；总思考秒数由各条思考相加得到。
- **写入 / 读取文件**：这里的文件名、增删行数、读取行数仅用于显示，不会真的读写文件。
- **调用工具**：原生下拉菜单来自 Host 实际可用的工具注册表（包括插件提供的 MCP 工具）；至少有一项，默认优先 `ops_bash`。
- **搜索 / 浏览网页 / 自定义**：只作为流程展示文本，不会联网搜索或访问网页。
- **排序与删除**：按住步骤标签文字可拖动调整顺序；每项右侧的原生图标按钮删除。
- **上限**：最多 64 个步骤，达到上限后 **(+)** 禁用并提示。

计时与加速（可在面板顶部或设置页切换）：

- **速度→时长**：你编辑 TPS，用时根据 `TTFT + 输出 tokens / TPS` 自动计算（用时只读）。
- **时长→速度**：你编辑用时，TPS 根据 `输出 tokens / max(0.1, 用时 − TTFT)` 反算（TPS 只读）。
- **真实速度对齐**：解码窗口严格按 `输出 tokens ÷ 生效 TPS` 计时；DSH 底部原生 `tok/s`（`usage.outputTokens ÷ decodeMs`）会与面板 TPS 一致。可见正文按 `min(解码窗口, 正式输出文本字符数 ÷ 生效 TPS)` 提前流完：长文压缩在解码窗口内快速出现，短文先快速显示完再补足 token 解码等待；等待超过 0.25 秒时追加一个不可见的尾部 text 块，让 smooth-stream 等按段批量显示的插件立即刷出短文。
- **超时加速**：启用后，一整轮里实际思考等待累计达到阈值（默认 10 秒）就立即结束剩余思考等待——即使思考正文和正式输出为空、总思考填了 1000 秒，也会在阈值到达后继续流程，而不是真的等满 1000 秒。加速只改善正文显示快慢：可见正文在名义解码窗口内按加速值提前显示，但 `decodeMs` 仍按 `输出 tokens ÷ 显示 TPS` 计时，因此原生底部 `tok/s`、面板、消息参数条、快照和费用账本显示的输出速度与用时都不变，不会把后面加速的部分算进输出速度。思考预算跨工具步骤累计；设置页标注「可能耗费大量性能」，默认开启。

伪造输出与真实等待：

- 发送前面板会把结构化参数 POST 给 Host；发送后输入框清空，并按设定真实等待总思考时间，再等待 TTFT，随后流式输出回复。点停止生成可以中断。
- 助手消息不再由插件绘制过程卡：Host 把总思考大段里的项按顺序输出为原生 reasoning 块与原生 tool-call 步骤，并在本地拦截合成工具执行、写入原生 `tool/call` / `tool/result` 事件（`write` 带 diff 元数据、`read` 带文件信封与行号、`web_search` 带来源、`web_fetch` 带页面信息、其他工具沿用宿主真实工具名）。DSH 自动渲染折叠过程摘要、思考块、写入/读取/搜索/浏览卡片与底部统计，任何主题或控件样式都会原生适配。
- 发送后的用户消息上方右对齐显示原生参数条：默认展开 14 项原生 Tag，点击标题行可折叠/展开（折叠摘要含总思考、用时与 TPS）；在设置页可关闭默认显示。右键任意已发送消息可打开原生菜单，单独选择 **显示参数 / 隐藏参数**，该条的选择保存在浏览器本地存储中，刷新或重新挂载后仍生效；隐藏后仍可再次右键显示。
- 本轮上报的 usage 使用面板里的未缓存输入、缓存读、缓存写、输出与思考 tokens；`toolSeconds` 会平摊为各工具步骤的真实本地耗时并进入原生工具耗时统计。所有数值与费用都只是本地模拟，不产生真实推理或扣费。

### 切换显示模式与同步

- 在输入框（参数面板或普通输入框）上点击右键，选择 **切换显示模式**，即可在「参数流程面板」与「普通输入框」之间切换；隐藏参数面板不会让参数失效，Host 侧仍按最后一次同步的参数生成这一轮。
- 普通输入框里显示/编辑的文本就是**用户消息**：在普通输入框改了内容，面板的「用户消息」同步更新；在面板里改了「用户消息」，普通输入框草稿也会同步更新。标题等其余参数属于面板状态，在两种显示模式间保留。
- 手动清空面板里的正式输出并在会话中发送后，后续也会保持清空，不会被模型介绍话术覆盖。
- 旧的 `&...&` 隐藏文本和 13 字段隐藏协议不再存在：普通输入框里手写的 `&...&` 只是普通文字，原样发送和显示，真实模型请求也不会剥离它。
- 会话标题使用面板里的「标题」字段：值为「请自行修改」时按用户消息自动生成标题，改为其它内容后会固定为自定义标题；手动在会话里重命名会清除固定覆盖。

### 假模型接力

从目录模型切回真实账号/API 模型后，真实模型默认会在下一次普通请求里收到一段简短的 developer 接力说明，点名当前历史中哪些助手的回复来自哪些虚构模型，提醒它保持真实身份、不要把假模型的自报家门当成自己的。要点：

- 只统计在目录模型选中期间生成的助手消息，并且这些消息必须仍在本次请求的历史里；没有假模型回复（或已不在历史中）时不会插入。
- 说明只加在本次真实模型请求里（位于开头连续 system 消息之后），不写回会话历史，也不携带参数面板内容。
- 标题、压缩等辅助请求不插入；切回或继续使用假模型也不会插入。
- 不想加这段说明时，在 DSH **设置 → 模型大全** 里关掉 **假模型对话接力**，默认是打开的。

### 设置页

DSH **设置 → 模型大全** 是插件自己的独立设置页面，展示插件设置与完整目录：

- 顶部显示当前模型数与厂商数；下方是原生设置卡片（原生 Switch、SegmentedControl、Input、SearchField 与 Tag 控件，随宿主主题适配）：
  - **假模型对话接力** 开关（默认开启）。
  - **默认显示已发送参数** 开关（默认开启）：控制用户气泡上方参数条的默认状态；关闭后默认隐藏，仍可右键单条消息单独显示或隐藏。
  - **参数面板默认显示模式**：参数流程面板 / 普通输入框（默认参数流程面板）。
  - **参数记忆范围**：仅当前会话 / 所有会话（默认仅当前会话）；决定面板参数保存在当前会话的本地存储，还是跨会话共用一份。
  - **新对话参数**：默认参数 / 上次的参数（默认默认参数）；按会话记忆时，开新对话并选中插件模型后使用默认值，或继承上一次使用过的参数（含步骤与正式输出草稿）。上次参数快照在编辑面板时写入 Host 全局文件 `~/.dsh/dsh-every-models-last-params.json`（通过本地 API 读取/保存，跨工作区、跨会话共用，不按工作区隔离）并同步缓存到浏览器 `dsh-every-models:panel:last-used`，两者取更新时间较新的一份；不含仅界面用的折叠标记与显示模式；默认参数对话不会覆盖它；全局记忆始终共享同一组参数。
  - **时间计算模式**：速度 → 时长 / 时长 → 速度（默认速度 → 时长）。
  - **超时加速**：开关（默认开启）、阈值秒数（默认 10 秒）、加速输出速度 t/s（默认 1000），并标注「可能耗费大量性能」。
- 设置保存在本机 `~/.dsh/dsh-every-models.json`（设置了 `DSH_HOME` 时为 `$DSH_HOME/dsh-every-models.json`），采用原子写入，文件权限 `0600`。
- 搜索框按名称、ID 或 `family` 过滤；有搜索词时自动展开所有匹配的厂商分组，没有搜索词时默认展开第一组，其余点击厂商名展开。
- 每条模型显示显示名称、模型 ID、描述，以及发布日期、上下文、输出上限、参数量、输入模态和推理档位等标签。

模型库搜索入口（模型菜单根部的 **全部模型**）和 DSH **设置 → 模型大全** 页面是两处不同的界面：前者用来切换当前会话的模型，后者用来查看元数据和管理插件设置。

## ▍工作方式

- **全本地**：选中目录模型后，普通对话、标题、压缩都由插件本地合成，不发推理请求、不产生费用；面板参数决定思考步骤、是否真实等待、正式输出与原生过程步骤。不同家族/年代使用不同介绍话术。所有逻辑均为本地脚本与本地 HTTP API，不联网、不调用任何 AI/模型 API；工具列表只读取本机 Host 工具注册表。
- **结构化参数与费用生效链路**：浏览器与 Host 通过 `GET /panel-info`、`POST /panel-state`、`GET /message-params`、`GET /cost-ledger` 等本机路由交换参数；Host 在 `~/.dsh/dsh-every-models-messages.json`（权限 `0600`）保存最近 300 条用户消息的顶部参数快照，在 `~/.dsh/dsh-every-models-costs.json` 保存最近 2000 条本轮生效费用/用量记录。浏览器端的费用显示桥会通过同源 `GET /cost-ledger` 读取该账本，校正本机 `dsh-profile-stats` 的「花费」与 `dsh-whale-widget` 的每轮消耗/今日已用/用量记录展示，使它们显示面板里的费用参数而不是按 token 重算。每条消息的单独显示/隐藏状态只保存在浏览器本地存储 `dsh-every-models:sent-params-visibility:v1`。
- **真实模型不受影响**：切回真实账号/API 模型即恢复 DSH 原生请求路径，插件不接管真实路由；普通输入框里原来的 `&...&` 文本不再被处理。接力说明只在开关打开且历史里确有假模型回复时按本次请求插入。
- **DeepSeek 余额**：目录的 DeepSeek 分组通过可选的 `dsh-usage-state` 映射到账号数据源，余额行照常显示；其他厂商未配置余额源时显示“未配置”属正常。
- **无痕**：不改写消息 `source.provider` / `source.model`，不写新的 Session 事件类型。本地持久化只有 `~/.dsh/dsh-every-models.json`（设置）、`~/.dsh/dsh-every-models-messages.json`（顶部参数快照）、`~/.dsh/dsh-every-models-costs.json`（生效费用账本）和 `~/.dsh/dsh-every-models-last-params.json`（全局上次参数）；面板参数与正式输出草稿保存在浏览器本地存储（按会话或全局，取决于记忆范围设置），插件不另存用户消息正文副本。停用插件后目录分组、**全部模型** 入口、参数面板与 **模型大全** 设置页入口消失。

无遥测、无统计上报、无外部请求；仅有的网络交互是 DSH 自身的模型目录读取，完整隐私说明见 [docs/PRIVACY.md](docs/PRIVACY.md)，实现细节（懒加载、80 条/页、按需渲染等）见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

<div align="center">
<img src="docs/preview.svg" alt="架构示意" width="82%">
</div>

## ▍目录范围

- 当前目录收录 **84 个厂商、1775 条模型**，覆盖 2013-01-16 至 2026-12-26；
- 覆盖闭源 API、开放权重、指令/chat/base、代码、数学、推理、多模态、嵌入/重排、语音/图像/视频模型；
- 2026 旗舰包括 GPT-6.3 Astra / GPT-Ada、Claude Opus 5.6 / Sonnet 5.6、Claude Fable 5.2 / Mythos 5.2、Gemini Helium / Titanium、Gemini 4 Argon / Carbon / Hydrogen / Neon、Kimi K3.2 Flash / K3.1 Pro Prime、Qwen4-Max / Qwen4-35B-A3B、MiniMax M4、Mistral 5 Flash / Nano、GLM-5.4 等；
- 数据来自公开资料，参数、上下文和发布日期是尽量准确的整理值；字段、格式与维护方式见 [docs/CATALOG.md](docs/CATALOG.md)。

## ▍常见问题

<details>
<summary><b>为什么选目录模型后回复总是自我介绍？</b></summary>

目录模型只做本地合成，不真实推理，避免向历史模型或默认模型发请求。正式输出默认是模型介绍话术，可以在参数流程面板的「正式输出文本」中改成任意内容；不同家族/年代默认话术不同。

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

不会。余额或用量插件可能显示本地合成的 token 用量与估算费用，但不会发出真实推理请求，真实账号不产生扣费。

</details>

<details>
<summary><b>隐藏文本会发给真实模型吗？</b></summary>

旧版隐藏文本与隐藏协议已经彻底移除。普通输入框和面板里写的 `&...&` 只是普通文字，会原样发送给真实模型或假模型，不再被隐藏、展开或解析。

</details>

<details>
<summary><b>为什么发送后要等一会儿才有回复？</b></summary>

面板里的「总思考秒数」（等于所有思考步骤时长之和，也是加速阈值与快照的唯一口径）和「TTFT」是真实的本地等待时间，用来模拟真实模型的思考与首 token 延迟；输出阶段先按 TPS（或根据用时反算出的速度）确定 token 解码窗口 `输出 tokens ÷ TPS`，正式正文会不慢于该速度尽早流完，而流会保持到解码窗口结束，因此原生底部 `tok/s`、面板 TPS、用时与发送后的参数快照完全同源。超时加速只提前结束超阈值思考并加快正文显示，不缩短解码窗口、不改变显示的输出速度；点停止生成可随时中断。这只是本地模拟节奏，不会真的调用模型。

</details>

<details>
<summary><b>卸载后会留下什么？</b></summary>

插件不另存聊天正文；会留下四个本地文件：`~/.dsh/dsh-every-models.json`（插件设置）、`~/.dsh/dsh-every-models-messages.json`（最近 300 条用户消息的顶部参数快照）、`~/.dsh/dsh-every-models-costs.json`（最近 2000 条生效费用/用量记录）和 `~/.dsh/dsh-every-models-last-params.json`（跨工作区的上次参数快照），删掉即可。聊天历史属于 DSH 本身，不受插件卸载影响。停用后目录分组、搜索入口、参数面板与设置卡片消失，真实模型恢复原版目录。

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
