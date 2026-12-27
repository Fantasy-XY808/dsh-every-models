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

![version](https://img.shields.io/badge/version-1.9.0-38bdf8?labelColor=101a2e)
![models](https://img.shields.io/badge/models-1775-6ee7b7?labelColor=101a2e)
![vendors](https://img.shields.io/badge/vendors-84-a78bfa?labelColor=101a2e)
![inference](https://img.shields.io/badge/inference-0-red?labelColor=101a2e)
![cost](https://img.shields.io/badge/cost-free-f472b6?labelColor=101a2e)

</div>

> **Plain words: every entry is fake.** Pick GPT-6, Claude Fable, whoever you like; ask anything and it answers with a straight face: "I am GPT-6 Astra, by OpenAI". Fully local, zero cost, pure flex.

A curated public model catalog for **DeepSeek Harness** (DSH), living in the model picker and in <kbd>Settings</kbd> → <kbd>Models</kbd>: vendor groups, reasoning efforts, and a selection flow identical to real models — answered by a local reply stream instead of the historical model. Wrap text in `&...&` to hide it, or use the hidden protocol to control the reply, reasoning stream, usage, pacing, and session title.

## ▍Screenshots

Ask any 2026 flagship "which model are you?" and it answers with a straight face — every reply is synthesized locally:

<div align="center">

<img src="docs/screenshots/gpt-6-astra-pro.png" alt="GPT-6 Astra Pro self-introduction" width="86%">

<img src="docs/screenshots/claude-fable-5.2.png" alt="Claude Fable 5.2 self-introduction" width="49%"> <img src="docs/screenshots/gemini-4-carbon.png" alt="Gemini 4 Carbon self-introduction" width="49%">

<img src="docs/screenshots/kimi-k3.1-pro.png" alt="Kimi K3.1 Pro Highspeed self-introduction" width="49%"> <img src="docs/screenshots/glm-5.3.png" alt="GLM-5.3 self-introduction" width="49%">

<sub>Vendor groups appear after the real providers; the model seat shows the reasoning effort (Ultra).</sub>

</div>

## ▍Features

| Capability | Detail |
| --- | --- |
| Vendor groups | OpenAI, Anthropic, Google, Meta, DeepSeek, Qwen, Mistral, Kimi, GLM, Grok and 69 more vendors |
| Large-vendor paging | Vendors over 80 rows are split into `OpenAI · 1`, `OpenAI · 2`, so opening a page renders only that page |
| Distilled models | Real distilled models are moved out of vendor groups into the final **蒸馏模型** (distilled models) group, sorted A–Z |
| Full catalog search | The **All models** entry in the model-menu root offers server-side search and 60-row asynchronous paging |
| Reasoning efforts | Conversational models expose Low / Medium / High; flagship models add **Max / Ultra** |
| Settings catalog | An **All models** card at the bottom of **Settings → Models** shows vendor-grouped metadata |
| Local replies | Catalog selections never run inference; without hidden text each family gets a different canned identity response |
| Hidden text | Text wrapped in `&...&` is hidden in sent user messages and can be revealed or collapsed from the right-click menu; it never reaches a real model's context, while a fictional model reads the last hidden segment |
| Hidden protocol | A 13-field layout inside `&...&` controls thinking seconds, token usage, cache hit, context usage, cost, model time, TTFT, TPS, title, reply, and thinking; blank fields are derived automatically |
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

### Hidden text

Wrap text in `&...&` when you do not want it shown:

```text
&1+1=2&Hello, what is 1+1?
```

The sent message shows only "Hello, what is 1+1?"; the whole `&1+1=2&` segment stays collapsed, while the composer keeps your literal text. Right-click the user message and choose **Show hidden text** to reveal it, then **Hide hidden text** to collapse it again. A message can contain several `&...&` segments; empty or whitespace-only segments (such as `&&` or `& &`) are ignored, and an unmatched `&` stays visible as plain text.

- **With a fictional model selected**: the plugin reads only the **last non-empty hidden segment** of the **last genuine user message** and handles it locally without network requests. If the segment is not a protocol, it becomes the reply directly (unescaped and trimmed), so the example above answers "1+1=2". Injected messages that DSH appends (runtime context, skill catalog, time reminders, and so on) are skipped and never displace your input.
- **With a real model selected**: before dispatch, the plugin strips every `&...&` segment and its `&` markers from all user messages (strings or text blocks) without rewriting history; session-title requests that contain hidden segments are answered locally by the plugin instead of being sent to the real model.
- **Escaping**: `\&` inside hidden content does not close the hidden segment; inside protocol text, `\,`, `\{`, `\}`, and `\\` decode to the literal characters `,`, `{`, `}`, and `\`.

### Hidden protocol

For the last non-empty hidden segment of the last genuine user message, a fictional model first tries to parse the hidden protocol. The protocol packs 13 fields inside `&...&`:

```text
&①thinking seconds,②uncached input,③cache read,④output,⑤cache hit %,⑥context %,⑦turn cost ￥,⑧model time,⑨TTFT,⑩TPS,⑪session title,⑫reply text,{⑬thinking}&
```

①–⑩ are comma-separated; after the 10th comma comes ⑪ title, then one more comma and ⑫ reply, with an optional trailing `,{...}` holding ⑬ thinking. A hidden segment is treated as a protocol only when it has at least 11 unescaped commas and each of ①–⑩ is blank, `-`, `auto`, or a number; otherwise the whole segment is handled as a plain hidden reply (the text itself is the reply).

On a blank session, the composer shows a one-line parameter guide under its default placeholder so the format can be copied at a glance. The guide disappears once the conversation starts and the stock placeholder returns (plan mode, steer-queue prompts, and other states are still owned by the stock placeholder).

| # | Field | Explicit value | Auto (blank / `-` / `auto`) |
| --- | --- | --- | --- |
| ① | Thinking seconds | Duration of the reasoning stream (seconds) | `0` without thinking text; with thinking text, derived from the decode window: about 30%–45% of `⑧ − ⑨`, clamped to 0.2–8 s and never above `⑧ − ⑨` |
| ② | Uncached input | Input tokens that missed cache | Estimated input tokens from visible text length × (1 − cache ratio); the cache ratio is derived from the model and message hash and lies between 42% and 75% |
| ③ | Cache read | Input tokens read from cache | Total input tokens × cache ratio |
| ④ | Output | Output tokens | `ceil((reply + thinking characters) / 3.2)`, at least 1 |
| ⑤ | Cache hit % | Cached share of input (%) | `③ / (② + ③)` |
| ⑥ | Context % | Share of the context window used by this turn (%) | `(② + ③) / selected model context window`, falling back to 32768 when the window is missing |
| ⑦ | Turn cost ￥ | Estimated turn cost (yuan) | Derived offline from catalog metadata: input/cache/output rates come from context window, parameters, release year, reasoning support, and model hash; local estimate only |
| ⑧ | Model time | Total model time for the turn (seconds) | `⑨ + ④ / ⑩` |
| ⑨ | TTFT | Time to first token (seconds) | 0.32–0.95 s, deterministic from the model hash |
| ⑩ | TPS | Output speed (tokens/second) | 22–79, deterministic from the model hash; when ⑧ is explicit, `④ / max(0.1, ⑧ − ⑨)` |
| ⑪ | Session title | Title, whitespace collapsed, up to 80 characters (truncated with `…`) | First 24 characters of ⑫ reply (truncated with `…`); if ⑫ is empty, the start of the visible input; if still empty, `新会话` |
| ⑫ | Reply text | Visible reply | Fixed identity line (varies by family and era); an explicitly empty reply also falls back to the identity line |
| ⑬ | Thinking | Thinking text inside the trailing `{...}` | No reasoning block |

Additional rules:

- Explicit values always win; `-`, `auto`, and blank all mean auto.
- Numeric fields accept common units and prefixes/suffixes: `1.2k`, `0.8M`, `3万`, `80%`, `2.5s`, `￥0.42`, and so on; `k`/`m`/`万` mean thousand, million, and ten thousand (`m` is one million).
- When ②③ and ⑤⑥ are combined: an explicit ⑥ derives total input tokens from the selected model's context window (②+③ is no longer the total); the cache ratio prefers explicit ⑤, then a split from the supplied ②/③, then auto. With only ⑤ given, total input is ②+③ when both exist, otherwise the larger of the visible-text estimate and any supplied ②/③.
- ⑧ and ⑩ derive from each other: explicit ⑧ wins and yields ⑩ = `④ / max(0.1, ⑧ − ⑨)`; otherwise an explicit ⑩ > 0 yields ⑧ = `⑨ + ④ / ⑩`; when both are auto, the default TPS is used. ① is finally clamped so it never exceeds `⑧ − ⑨`.
- **Real pacing**: thinking streams first paced by ⑨ / ① / ⑧, then the reply streams; the turn really waits until ⑧ seconds have elapsed (chunk by chunk), and stopping generation aborts it. Very large ⑧ or tiny ⑩ makes replies noticeably slow; very small ⑧ or large ⑩ makes them fast. For instant replies, try a small value such as `0.5`. Explicit ①, ⑧, and ⑨ values are capped at 3600 seconds so a mistyped huge number cannot stall a turn for days.
- **Local usage**: the reported usage is `inputTokens = ②`, `cacheReadTokens = ③`, `outputTokens = ④`, `totalTokens = ② + ③ + ④`, `cacheWriteTokens = 0`, and `reasoningTokens = min(④, ceil(thinking characters / 3.2))`. Like ⑦, these values are only local display and estimates — no real inference or charge occurs.
- **Session title**: when the last hidden segment of a user message parses as a protocol, ⑪ (or the auto title) immediately becomes the session title and overrides automatic titles that arrive later; manually renaming the session clears that override. A protocol title still takes effect when a real model is selected, but the hidden segment itself is never sent to the real model.
- **Current turn only**: each fictional-model turn reads only the last hidden segment of the last genuine user message; if the next turn has no new hidden segment, the model returns to its fixed identity line.

Full example (all 13 fields explicit):

```text
&1.2,8000,32000,600,80%,5.2%,0.42,12.4,0.65,48,季度复盘,这是回复文本,{这是思考内容}&
```

It replies with "这是回复文本", shows the thinking block "这是思考内容", pins the session title to "季度复盘", and reports 600 output tokens, an 80% cache hit, and 5.2% context usage.

Fully automatic example (①–⑩ and the title left blank, so the title is derived from the reply):

```text
&,,,,,,,,,,,这是回复文本,{这是思考内容}&
```

Mixing explicit and automatic values (units, percentages, currency, `-`, and `auto` can be combined):

```text
&-,12000,48000,auto,80%,auto,￥0.09,auto,0.8,auto,,带思考的回复,{先查一下上下文，再给出答案。}&
```

Title-omitting shorthand: when only one field follows ⑩ and it is directly followed by `{thinking}`, that field is ⑫ reply text and ⑪ is derived automatically. Without thinking, use the empty-title form `…,⑩,,reply`:

```text
&,,,,,,,,,,这是回复文本,{这是思考内容}&
```

Escaping example: `\&`, `\,`, `\{`, `\}` inside a protocol decode to literal characters, so the reply is `A&B, {示例}` and the thinking is `比较 {x} 与 y`:

```text
&,,,,,,,,,,,A\&B\, \{示例\},{比较 \{x\} 与 y}&
```

Plain hidden reply (not a valid protocol): the fictional model replies with the hidden text "1+1=2" and does not set a protocol title:

```text
&1+1=2&Hello, what is 1+1?
```

An explicitly empty reply falls back to the identity line; for example `&,,,,,,,,,,只有标题,,{思考。}&` still sets the title to "只有标题" and shows the thinking block, but the body is a self-introduction.

### Fictional-model handoff

After you switch from a catalog model back to a real account/API model, the next ordinary real-model request receives a short developer handoff note by default. It names which fictional models produced the earlier assistant replies still present in the history and reminds the real model to keep its own identity rather than adopting the fictional self-introductions. Details:

- Only assistant messages produced while a catalog entry was selected are counted, and they must still be in the current request history; when there are no fictional replies (or they are no longer in the history), nothing is inserted.
- The note exists only in that real-model request (after any leading system messages), is never written back to history, and contains no hidden text.
- Auxiliary requests such as titles and compaction do not receive it, and switching back to or staying on a fictional model never inserts it.
- To turn the note off, disable **Fictional-model handoff** in the **All models** card under **Settings → Models**. It is on by default.

### Settings

The **All models** card at the bottom of **Settings → Models** shows the complete catalog:

- The header shows the current model and vendor counts, followed by the **Fictional-model handoff** toggle. Its state is stored locally in `~/.dsh/dsh-every-models.json` (or `$DSH_HOME/dsh-every-models.json` when `DSH_HOME` is set); the file contains only `{ "handoff": true/false }`.
- The search box filters by name, ID, or `family`. When a query is present, every matching vendor group expands automatically; without a query the first group is open by default and other groups expand when you click the vendor name.
- Each model row shows its display name, model ID, description, and chips for release date, context window, output limit, parameters, input modalities, and reasoning efforts.

The model-library search entry (**All models** at the root of the model menu) and this settings card are separate surfaces: the former switches the current session's model, while the latter shows metadata and manages the handoff toggle.

## ▍How it works

- **Fully local**: with a catalog entry selected, ordinary turns, titles, and compaction are synthesized locally — no inference requests, no cost; wording varies by family and era. When the last genuine user message carries a hidden segment, the fictional model locally builds the reply, reasoning stream, usage, pacing, and title from either a plain hidden reply or the 13-field protocol.
- **Real models untouched**: switching back to a real account/API model restores the stock request path; hidden segments are stripped from all user messages before dispatch; session-title requests containing hidden segments are answered locally; the handoff note is inserted per request only when the toggle is on and the history really contains fictional replies.
- **DeepSeek balance**: the catalog's DeepSeek group maps to the account source through the optional `dsh-usage-state`; vendors without a configured source show "Not configured".
- **No traces**: no `source.provider` / `source.model` rewrite and no new Session event types. The plugin's only local settings file is `~/.dsh/dsh-every-models.json` (the handoff toggle); hidden text and protocols exist only as the original message text in DSH's own session records, with no extra plugin copy. Disabling the plugin removes the catalog groups, the **All models** entry, and the settings card.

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

Without hidden text, yes: catalog selections answer locally to avoid contacting historical or default models, and wording varies by family and era. When the last user message contains a `&...&` segment, the model instead replies with the hidden content or builds the reply, thinking, usage, title, and pacing from the hidden protocol.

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

No. Every `&...&` segment in user messages is stripped before a real-model request is dispatched, and session-title requests containing hidden segments are answered locally. A fictional model reads only the last hidden segment (plain hidden text or hidden protocol) of the last genuine user message and handles it locally. The original text stays in the chat log so the right-click reveal still works.

</details>

<details>
<summary><b>Why did replies get slower after using the hidden protocol?</b></summary>

Fields ⑨ (TTFT), ① (thinking seconds), and ⑧ (model time) in the protocol drive the local stream pacing: the turn really waits until ⑧ seconds elapse, and the thinking block streams over ①. A large explicit ⑧ or a small ⑩ makes it slower; lower ⑧/⑩, reset them to `-`/`auto`, or stop generation to abort. The protocol only simulates local pacing — no model is actually called.

</details>

<details>
<summary><b>What remains after uninstalling?</b></summary>

The plugin stores no separate chat copy; at most one local settings file, `~/.dsh/dsh-every-models.json` (the handoff toggle), remains — delete it if you want a clean slate. Chat history belongs to DSH itself and is untouched by disabling the plugin. Disabling removes the groups, search entry, and settings card and restores the stock directory.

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
