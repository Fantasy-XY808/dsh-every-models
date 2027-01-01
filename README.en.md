<div align="center">

<h1>EVERY MODELS</h1>

English · [简体中文](README.md)

<br>

<img src="docs/banner-en.svg" alt="Every Models — a fake-model catalog of every public model" width="100%">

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

> **Plain words: every entry is fake.** Pick GPT-6, Claude Fable, whoever you like; ask anything and it answers with a straight face: "I am GPT-6 Astra, by OpenAI". Fully local, zero cost, pure flex.

A curated public model catalog for **DeepSeek Harness** (DSH), living in the model picker and in a dedicated <kbd>Settings</kbd> → <kbd>Every Models</kbd> page: vendor groups, reasoning efforts, and a selection flow identical to real models — answered by a local reply stream instead of the historical model. With a plugin model selected, the composer becomes a **parameter-flow panel**: a set of native parameter controls, a thinking/steps flow, a single formal output, and your user message. Local scripts simulate realistic thinking, tool calls, token usage, cost, timing, and streaming. After sending, a 14-item native parameter bar appears above the user bubble and can be shown or hidden per message from its right-click menu; process steps, thinking blocks, read/write/tool cards, and footer stats are all rendered by DSH's native UI, with cost and token stats driven by local APIs.

## ▍Screenshots

Three screenshots show the complete flow — the sent-message parameter bar and its right-click menu, the native DSH process steps and model picker, and the parameter-flow composer. Every reply, step, stat, and cost figure is synthesized locally:

<div align="center">

<img src="docs/screenshots/1.png" alt="Sent user message with the 14-item parameter bar and a right-click menu to show or hide parameters" width="100%">

<img src="docs/screenshots/2.png" alt="Native DSH process steps and the model picker menu" width="49%"> <img src="docs/screenshots/3.png" alt="Parameter-flow panel with the compact parameter strip, thinking-step chips, formal output, and user message" width="49%">

<sub>① The 14-item parameter bar above a sent user message with the “Show parameters / Hide parameters” right-click menu; ② native DSH process steps (context injection, thinking, read, write, tool call) and the model picker; ③ the parameter-flow panel for a plugin model, with the compact parameter strip, thinking-step chips, formal output, and user message.</sub>

</div>

## ▍Features

| Capability | Detail |
| --- | --- |
| Vendor groups | OpenAI, Anthropic, Google, Meta, DeepSeek, Qwen, Mistral, Kimi, GLM, Grok and 69 more vendors |
| Large-vendor paging | Vendors over 80 rows are split into `OpenAI · 1`, `OpenAI · 2`, so opening a page renders only that page |
| Distilled models | Real distilled models are moved out of vendor groups into the final **蒸馏模型** (distilled models) group, sorted A–Z |
| Full catalog search | The **All models** entry in the model-menu root offers server-side search and 60-row asynchronous paging |
| Reasoning efforts | Conversational models expose Low / Medium / High; flagship models add **Max / Ultra** |
| Dedicated settings page | Adds the plugin's own **Every Models** entry to the DSH **Settings** navigation (not a footer under Models or the Plugins page): plugin settings plus the full model catalog, using stock settings cards and native Switch / SegmentedControl / Input / SearchField / Tag controls |
| Parameter-flow panel | With a plugin model selected, the composer becomes 14 native parameter inputs (DSH Input / Button / SegmentedControl / Menu): think time, uncached tokens, cache read, cache write, output, think tokens, cache %, context %, cost, duration, TTFT, TPS, tool time, and title. Nothing can be blank except the formal output and thought text |
| Process steps | **(+)** at the end of the thinking section adds thinking, file writes/reads, tool calls, searches, page visits, or custom steps before the formal output; drag step labels to reorder; up to 64 steps |
| Thinking limits | With thinking off, no thought step can be added and think time is 0; with thinking on, there is 1 thought by default and each thought is clamped to the vendor/effort ceiling |
| Two timing modes | Speed→time derives duration from TPS; time→speed derives real output TPS from duration; only one applies at a time |
| Acceleration | When actual thinking time reaches the threshold (default 10 s), remaining thinking wait ends immediately and only visible text appearance speeds up (acceleration value 1000 by default); the token decode window, native footer tok/s, panel/snapshot output speed, and duration stay nominal and never include the accelerated part; enabled by default with a heavy-performance warning |
| Display mode toggle | Right-click the composer to switch between the parameter panel and the normal input; parameters stay active. User message, title, and panel state stay in sync in both directions |
| Formal output | One formal output only; defaults to the model's introduction (updated on model switch until you edit it), may be empty, and supports Markdown |
| User message & param bar | User message is required; Enter sends. After sending, a right-aligned native DisclosureRow and 14 native tags show the effective parameters above the user bubble (expanded by default, click to collapse/expand). Right-click any sent message to show or hide its parameters individually; the Settings switch controls the default |
| Conversation switching | New or switched conversations read the current session model from DSH directly: a selected plugin model opens the parameter panel immediately without selecting it again; real models keep the stock composer |
| Native process rendering | The assistant process is fully hosted by DSH's own UI: the Host emits native reasoning blocks, native tool-call blocks, and locally synthesized tool/call + tool/result events. Group summaries, thinking blocks, write diffs, read/search/web cards, and bottom round/step/speed/usage stats all follow the stock renderer and theme; the plugin no longer draws a process card or fence |
| Legacy protocol removed | The old `&...&` hidden text and 13-field hidden protocol are gone: `&...&` typed in the normal input is plain text and real-model requests are no longer stripped |
| Fictional-model handoff | When you switch back to a real model, an optional note names the fictional models behind earlier replies; the history itself is always kept |
| DeepSeek balance | The separate DeepSeek group maps to the DeepSeek account source through `usage-state`, keeping the balance line |
| Data preserved | No message `source.provider` / `source.model` rewrite, no real routing or credential changes |

## ▍Install

### Plugin market

Search for **Every Models** or **dsh-every-models** in the DSH plugin market and install it.

### Local directory

```bash
git clone https://github.com/Fantasy-XY808/dsh-every-models.git
cd dsh-every-models
```

In DSH, open <kbd>Plugins</kbd> → <kbd>Add plugin</kbd>, choose the repository directory, enable **Every Models**, then refresh the page.

No build step and no extra API key are required.

## ▍Usage

### Model picker

Real account/API models keep their stock groups and order. After them the plugin appends the catalog groups:

- **Vendor groups**: one group per vendor, sorted A–Z by display name inside each group. A vendor over 80 rows is paged as `OpenAI · 1`, `OpenAI · 2`, and opening a page renders only that page. Entries whose `id`, display name, or `family` contains `distill` are moved to the final **蒸馏模型** (distilled models) group.
- **All models**: the entry at the root of the stock model menu. Open it and search the full catalog by model name, ID, or vendor; results load 60 rows at a time with **Load more** for the rest. Clicking a row switches the current session's model and best-effort saves it as the default selection. Themes that redraw the model menu, such as `dsh-claude-style`, do not show this entry — browse the vendor groups there.
- **Reasoning efforts**: after selecting a catalog entry, the model seat shows its name and reasoning effort (such as Low / Medium / High / Max / Ultra, depending on the entry). Click the effort to switch.

A selected catalog model only answers locally through the plugin; messages are never sent to that vendor or to a historical model.

### Parameter-flow panel

Selecting a catalog model turns the composer into the parameter-flow panel (the default display mode can be changed to the normal input in Settings). From top to bottom the panel contains:

1. **Parameter inputs**: 14 compact native inputs (total think seconds, uncached, cache read, cache write, output, think tokens, cache %, context %, cost, duration, TTFT, TPS, tool time, title) built with DSH Input and SegmentedControl, laid out in a tight auto-fit grid (two rows at normal composer width) instead of custom pills. Sensible defaults: 10 s thinking, 12000 uncached, 48000 cache read, 0 cache write, 1500 output, 300 think tokens, 80% cache, 6% context, ￥0.09 cost, duration computed as TTFT + output tokens / TPS, 0.8 s TTFT, 125 TPS, 0 s tool time, title “请自行修改”. Cache % and context % are derived from uncached/cache-read/cache-write tokens and the selected model context window, matching the native footer cache hit and context share; editing cache % back-solves cache-read/uncached tokens at the same prompt total, and editing context % scales all three prompt buckets proportionally. Numbers are clamped on input/blur; the title is never blank and falls back to “请自行修改”. Every parameter label, section label, step label, and sent parameter Tag shows a native DSH Tooltip explanation after hovering for 1 second.
2. **Thinking flow**: an ordered row of steps built with native Input, Button, and Menu controls, rendered as natural language, such as `思考了 10s`, `已写入文件 list.json +7 -12`, `已读取文件 README.md 120 行`, `已调用工具 ops_bash · npm test`, `搜索了 google.com, github.com`, `已浏览网页 https://example.com · 查看页面`, or `自定义步骤内容`. The **(+)** control at the end of the row, right before the formal output, adds steps.
3. **Formal output**: a single reply body. It starts with the current model's introduction; switching models replaces it with the new introduction until you edit it yourself, after which your text is kept. It may be empty and supports Markdown.
4. **User message**: what is sent to the AI; required (empty messages are not sent), `Enter` sends and `Shift+Enter` inserts a newline. It is synced both ways with the normal input.

Step details:

- **Thought**: optional seconds and thought text (the text appears as an expandable gray thinking block after sending). With thinking off (reasoning effort off or a model without reasoning tiers), thought steps cannot be added, existing ones are removed, and total think time is 0; with thinking on and no thought step, one default 10 s thought is added automatically.
- **Per-thought ceiling**: thought seconds are clamped to the model vendor's limit for the selected reasoning effort, with a notice when clamped; total think time is the sum of thought steps.
- **Write / read file**: file name, added/removed lines, and read lines are display-only and never touch the filesystem.
- **Tool call**: the native dropdown menu is read from the Host's live tool registry, including MCP tools contributed by plugins; it always has a value and prefers `ops_bash`.
- **Search / browse / custom**: display-only text; no network search or page visit happens.
- **Reorder and delete**: drag a step label to change its order; the native icon button on each step removes it.
- **Limit**: up to 64 steps; at the limit **(+)** is disabled with a notice.

Timing and acceleration (switchable from the panel header or Settings):

- **Speed→time**: edit TPS; duration is computed as `TTFT + output tokens / TPS` (read-only).
- **Time→speed**: edit duration; TPS is computed as `output tokens / max(0.1, duration − TTFT)` (read-only).
- **Native speed alignment**: the decode window lasts exactly `output tokens ÷ effective TPS`, so DSH's native footer (`usage.outputTokens ÷ decodeMs`) reports the same TPS as the panel. Visible text streams within `min(decode window, formal text characters ÷ effective TPS)`: long replies finish early inside the decode window, short replies appear quickly and then wait out the remaining token-based decode time. When that trailing wait exceeds 0.25 s, an invisible trailing text block is appended so paragraph-batching renderers such as smooth-stream flush the finished short reply immediately.
- **Acceleration**: once cumulative actual thinking wait in a turn reaches the threshold (default 10 s), remaining thinking wait ends immediately—even with an empty thought body and empty formal reply, setting 1000 s of thinking proceeds at the threshold instead of sleeping the full 1000 s. Acceleration only improves visible text appearance: the reply is revealed faster inside the nominal decode window at the acceleration value, while `decodeMs` still follows `output tokens ÷ displayed TPS`. Native footer tok/s, panel, sent parameter bar, snapshots, and cost ledger keep the configured output speed and duration and never count the accelerated part. The thinking budget is cumulative across tool steps; settings carry the warning “可能耗费大量性能”; enabled by default.

Simulated turn:

- Before sending, the panel POSTs structured parameters to the Host; the composer clears, then the turn really waits for total think time and TTFT before streaming the reply. Stop generation aborts it.
- The assistant process is no longer drawn by the plugin: the Host turns panel steps into native reasoning blocks and native tool-call steps, intercepts synthetic tool execution locally, and logs native `tool/call` / `tool/result` events (`write` with diff metadata, `read` with the file envelope and line metadata, `web_search` with sources, `web_fetch` with page info, and other steps under their real host tool name). DSH renders the grouped process summary, thinking blocks, write/read/search/web cards, and bottom stats itself, so every theme and widget style adapts natively.
- Above the sent user bubble, a right-aligned native parameter bar shows the 14 native tags expanded by default; click its header row to collapse/expand (collapsed summary: total think time, duration, TPS). The Settings switch controls the default. Right-click any sent message to open a native menu and choose **Show parameters / Hide parameters** for that message only; the choice is stored in browser localStorage and survives remounts, and hidden bars can be shown again from the same menu.
- Reported usage follows the panel's uncached input, cache read, cache write, output, and think tokens; `toolSeconds` is split into real local waits across tool steps and feeds the native tool-time metric. All values and costs are local simulations with no real inference or charge.

### Display mode and syncing

- Right-click the composer (panel or normal input) and choose **切换显示模式** to toggle between the parameter-flow panel and the normal input. Hiding the panel does not disable its parameters: the Host still uses the last synced state for the turn.
- The normal input shows the **user message**. Editing it updates the panel's user message, and editing the panel's user message updates the normal draft. Other panel parameters persist across display modes.
- If you clear the formal output manually, later turns keep it empty instead of restoring the introduction.
- The old `&...&` hidden text and 13-field protocol no longer exist: `&...&` typed in the normal input is ordinary text, sent and shown as-is, and real-model requests are not altered.
- The session title uses the panel's title field: while it is “请自行修改”, a title is derived from the user message; any other value pins the session title. Renaming the session manually clears that pin.

### Fictional-model handoff

After you switch from a catalog model back to a real account/API model, the next ordinary real-model request receives a short developer handoff note by default. It names which fictional models produced the earlier assistant replies still present in the history and reminds the real model to keep its own identity rather than adopting the fictional self-introductions. Details:

- Only assistant messages produced while a catalog entry was selected are counted, and they must still be in the current request history; when there are no fictional replies (or they are no longer in the history), nothing is inserted.
- The note exists only in that real-model request (after any leading system messages), is never written back to history, and carries no panel parameters.
- Auxiliary requests such as titles and compaction do not receive it, and switching back to or staying on a fictional model never inserts it.
- To turn the note off, disable **Fictional-model handoff** under DSH **Settings → Every Models**. It is on by default.

### Settings

DSH **Settings → Every Models** is the plugin's dedicated settings page, showing plugin settings and the complete catalog:

- The header shows current model and vendor counts, followed by native settings cards (native Switch, SegmentedControl, Input, SearchField, and Tag controls that follow the host theme):
  - **Fictional-model handoff** toggle (on by default).
  - **Show sent parameters by default** toggle (on by default): controls the default state of the parameter bar above sent user bubbles; when off, any individual message can still be shown or hidden from its right-click menu.
  - **Default parameter-panel display mode**: parameter-flow panel / normal input (default parameter-flow panel).
  - **Parameter memory scope**: current session only / all sessions (default current session); controls whether panel state lives in per-session browser storage or one shared entry.
  - **New conversation parameters**: default parameters / last used parameters (default default parameters); with session-scoped memory, a new conversation with a plugin model starts from defaults or inherits the last used parameters (including steps and formal-output draft). The last-used snapshot is saved on every panel edit to the Host-global file `~/.dsh/dsh-every-models-last-params.json` (read/written via the local API, shared across workspaces and sessions with no workspace isolation) and cached in browser storage `dsh-every-models:panel:last-used`; the newer of the two is used. It strips UI-only expanded flags and display mode and is never overwritten by a default-params conversation; global memory always shares one set of parameters.
  - **Time calculation mode**: speed → time / time → speed (default speed → time).
  - **Acceleration**: toggle (on by default), threshold seconds (default 10), accelerated output speed in t/s (default 1000), with the warning “可能耗费大量性能”.
- Settings persist locally in `~/.dsh/dsh-every-models.json` (or `$DSH_HOME/dsh-every-models.json` when `DSH_HOME` is set), written atomically with mode `0600`.
- The search box filters by name, ID, or `family`. When a query is present, every matching vendor group expands automatically; without a query the first group is open by default and other groups expand when you click the vendor name.
- Each model row shows its display name, model ID, description, and chips for release date, context window, output limit, parameters, input modalities, and reasoning efforts.

The model-library search entry (**All models** at the root of the model menu) and the **Settings → Every Models** page are separate surfaces: the former switches the current session's model, while the latter shows metadata and manages plugin settings.

## ▍How it works

- **Fully local**: with a catalog entry selected, ordinary turns, titles, and compaction are synthesized locally — no inference requests, no cost. Panel parameters decide the steps, real waits, formal output, and native process steps; default wording varies by family and era. All logic is local scripts and local HTTP APIs: no internet access and no AI/model API calls; the tool list is read from the local Host tool registry.
- **Structured parameters and effective cost pipeline**: browser and Host exchange parameters through local routes such as `GET /panel-info`, `POST /panel-state`, `GET /message-params`, and `GET /cost-ledger`. The Host keeps the latest 300 user-message top-parameter snapshots in `~/.dsh/dsh-every-models-messages.json` (mode `0600`) for the user param bar and the latest 2,000 effective cost/usage records in `~/.dsh/dsh-every-models-costs.json`. A browser-side cost display bridge reads that ledger from the same-origin `GET /cost-ledger` route and reconciles the local responses of `dsh-profile-stats` (spend card) and `dsh-whale-widget` (per-turn cost, today usage, usage records), so they show the panel cost instead of recalculating from tokens. Per-message show/hide choices live only in browser localStorage under `dsh-every-models:sent-params-visibility:v1`.
- **Real models untouched**: switching back to a real account/API model restores the stock request path; old `&...&` spellings are not processed anymore. The handoff note is inserted per request only when the toggle is on and the history really contains fictional replies.
- **DeepSeek balance**: the catalog's DeepSeek group maps to the account source through the optional `dsh-usage-state`; vendors without a configured source show "Not configured".
- **No traces**: no `source.provider` / `source.model` rewrite and no new Session event types. Local persistence is limited to `~/.dsh/dsh-every-models.json` (settings), `~/.dsh/dsh-every-models-messages.json` (top-parameter snapshots), `~/.dsh/dsh-every-models-costs.json` (effective cost ledger), and `~/.dsh/dsh-every-models-last-params.json` (global last-used parameters); panel parameters and the formal-output draft live in browser local storage (per session or global, depending on memory scope), and the plugin keeps no extra copy of user message bodies. Disabling the plugin removes the catalog groups, the **All models** entry, the parameter panel, and the **Every Models** settings entry.

No telemetry and no external requests; the only network interaction is DSH's own model-directory read. Full privacy notes: [docs/PRIVACY.md](docs/PRIVACY.md). Implementation details (lazy loading, 80-row pages, on-demand rendering): [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

<div align="center">
<img src="docs/preview.svg" alt="Architecture" width="82%">
</div>

## ▍Coverage

- The catalog currently bundles **1,775 models from 84 vendors**, covering 2013-01-16 through 2026-12-26;
- Closed APIs, open weights, instruct/chat/base, code, math, reasoning, multimodal, embedding/rerank, speech/image/video;
- 2026 flagships include GPT-6.3 Astra / GPT-Ada, Claude Opus 5.6 / Sonnet 5.6, Claude Fable 5.2 / Mythos 5.2, Gemini Helium / Titanium, Gemini 4 Argon / Carbon / Hydrogen / Neon, Kimi K3.2 Flash / K3.1 Pro Prime, Qwen4-Max / Qwen4-35B-A3B, MiniMax M4, Mistral 5 Flash / Nano, GLM-5.4, and more;
- Public sources; parameters, context sizes, and dates are best-effort. Schema and maintenance: [docs/CATALOG.md](docs/CATALOG.md).

## ▍FAQ

<details>
<summary><b>Why does a catalog model only introduce itself?</b></summary>

Catalog selections answer locally to avoid contacting historical or default models. The formal output starts as the model's introduction and can be replaced with anything in the parameter-flow panel's formal output field; different families and eras use different default wording.

</details>

<details>
<summary><b>Why do some vendors show “Not configured”?</b></summary>

Balance sources belong to the optional `dsh-usage-state` plugin; DeepSeek is mapped out of the box, others show "Not configured" until configured.

</details>

<details>
<summary><b>Why is a specific model missing?</b></summary>

The catalog is a curated public set, not a complete registry. Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

</details>

<details>
<summary><b>Will it charge my account?</b></summary>

No. Usage or balance plugins may display locally synthesized token counts and estimated cost, but no provider inference request is made.

</details>

<details>
<summary><b>Does hidden text reach a real model?</b></summary>

The old hidden text and hidden protocol have been removed completely. `&...&` typed in the normal input or panel is plain text, sent as-is to real or fictional models, and is never hidden, revealed, or parsed.

</details>

<details>
<summary><b>Why does a reply take a while to appear?</b></summary>

Total think seconds in the panel (the sum of all thinking steps, and the single source for the acceleration threshold and snapshots) and TTFT are real local waits that simulate thinking and time-to-first-token; output uses the token-based decode window `output tokens ÷ TPS` (derived from duration in time→speed mode), visible text finishes no slower than that pace, and the stream stays open to the end of the decode window so the native footer TPS, panel TPS, duration, and sent snapshots all agree. Lower the think time/duration, raise TPS, or enable acceleration to make long-thought replies appear sooner; stop generation aborts at any time. This only simulates local pacing and never calls a model.

</details>

<details>
<summary><b>What remains after uninstalling?</b></summary>

The plugin stores no separate copy of chat message bodies. Four local files remain: `~/.dsh/dsh-every-models.json` (plugin settings), `~/.dsh/dsh-every-models-messages.json` (top-parameter snapshots for the last 300 user messages), `~/.dsh/dsh-every-models-costs.json` (the last 2,000 effective cost/usage records), and `~/.dsh/dsh-every-models-last-params.json` (the global last-used parameter snapshot) — delete them for a clean slate. Chat history belongs to DSH itself and is untouched by disabling the plugin. Disabling removes the groups, search entry, parameter panel, and settings card and restores the stock directory.

</details>

## ▍Star History

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=Fantasy-XY808/dsh-every-models&type=Date&theme=dark" />
  <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=Fantasy-XY808/dsh-every-models&type=Date" />
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=Fantasy-XY808/dsh-every-models&type=Date" />
</picture>

</div>

## ▍License

[MIT](LICENSE)
