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
![models](https://img.shields.io/badge/models-1697-6ee7b7?labelColor=101a2e)
![vendors](https://img.shields.io/badge/vendors-75-a78bfa?labelColor=101a2e)
![inference](https://img.shields.io/badge/inference-0-red?labelColor=101a2e)
![cost](https://img.shields.io/badge/cost-free-f472b6?labelColor=101a2e)

</div>

> **Plain words: every entry is fake.** Pick GPT-6, Claude Fable, whoever you like; ask anything and it answers with a straight face: "I am GPT-6 Astra, by OpenAI". Fully local, zero cost, pure flex.

A curated public model catalog for **DeepSeek Harness** (DSH), living in the model picker and in <kbd>Settings</kbd> → <kbd>Models</kbd>: vendor groups, reasoning efforts, and a selection flow identical to real models — answered by a local reply stream instead of the historical model.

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
| Vendor groups | OpenAI, Anthropic, Google, Meta, DeepSeek, Qwen, Mistral, Kimi, GLM, Grok and 65 more vendors |
| Large-vendor paging | Vendors over 80 rows are split into `OpenAI · 1`, `OpenAI · 2`, so opening a page renders only that page |
| Distilled models | Real distilled models are moved out of vendor groups into a final **Distilled models** group, sorted A–Z |
| Full catalog search | The **All models** entry in the model-menu root offers server-side search and 60-row asynchronous paging |
| Reasoning efforts | Conversational models expose Low / Medium / High; flagship models add **Max / Ultra** |
| Settings catalog | An **All models** card at the bottom of **Settings → Models** shows vendor-grouped metadata |
| Local replies | Catalog selections never run inference; each family gets a different canned identity response |
| Hidden text | Text wrapped in `&...&` is hidden in sent user messages and can be revealed from the right-click menu; it never reaches a real model's context |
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

Real account/API models keep their stock groups and order. After them the plugin appends: vendor-named groups (vendors over 80 rows are paged as `OpenAI · 1`, `OpenAI · 2`), a final **Distilled models** group, and an **All models** search entry at the model-menu root. Themes that redraw the menu, such as `dsh-claude-style`, do not show the search entry — browse the vendor groups there.

Selecting a catalog entry shows its name and reasoning effort in the model seat; click the effort to switch between Low / Medium / High / Max / Ultra.

### Hidden text

Wrap text in `&...&` when you do not want it shown:

```text
&1+1=2&Hello, what is 1+1?
```

The sent message shows only "Hello, what is 1+1?"; the wrapped segment stays collapsed. Right-click the user message and choose **Show hidden text** to reveal it, then choose **Hide hidden text** to collapse it again. The wrapped text and the `&` markers never enter a real model's context. With a catalog model selected, the model replies with the hidden content of the last user message, so the example above answers "1+1=2".

### Fictional-model handoff

After switching from a fictional model back to a real model, the real model receives a short handoff note naming the fictional models behind earlier replies, so it does not mistake their self-introductions for its own identity. The history itself is always kept. Turn the note off with **Fictional-model handoff** in the **All models** card under **Settings → Models**.

### Settings

The **All models** card at the bottom of **Settings → Models** shows ID, release date, context window, output limit, parameters, input modalities, and reasoning efforts per vendor group, with name/ID/vendor search and on-demand group rendering. The handoff toggle sits at the top of the card; its state is stored locally in `~/.dsh/dsh-every-models.json`.

## ▍How it works

- **Fully local**: with a catalog entry selected, ordinary turns, titles, and compaction are synthesized locally — no inference requests, no cost; wording varies by family and era;
- **Real models untouched**: switching back to a real account/API model restores the stock request path; hidden segments are stripped before dispatch, and the handoff note appears only when the toggle is on and the history really contains fictional replies;
- **DeepSeek balance**: the catalog's DeepSeek group maps to the account source through the optional `dsh-usage-state`; vendors without a configured source show "Not configured";
- **No traces**: no `source.provider` / `source.model` rewrite; the only local state is the handoff toggle in `~/.dsh/dsh-every-models.json`, and disabling the plugin removes the catalog groups and settings card.

No telemetry and no external requests; the only network interaction is DSH's own model-directory read. Full privacy notes: [docs/PRIVACY.md](docs/PRIVACY.md). Implementation details (lazy loading, 80-row pages, on-demand rendering): [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

<div align="center">
<img src="docs/preview.svg" alt="Architecture" width="82%">
</div>

## ▍Coverage

- Closed APIs, open weights, instruct/chat/base, code, math, reasoning, multimodal, embedding/rerank, speech/image/video;
- 2026 flagships include GPT-6.2 Astra / Sol, GPT-6.1 Terra, GPT-6 Cyber, Claude Fable 5.2 / Mythos 5.2, Gemini 4 Argon / Carbon / Hydrogen / Neon, Qwen4-Max, GLM-5.4, and Kimi K3.1 Pro Prime;
- Public sources; parameters, context sizes, and dates are best-effort. Schema and maintenance: [docs/CATALOG.md](docs/CATALOG.md).

## ▍FAQ

<details>
<summary><b>Why does a catalog model only introduce itself?</b></summary>

By design: catalog selections answer locally to avoid contacting historical or default models; wording varies by family and era.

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

No. A usage plugin may display a local estimate, but no provider inference request is made.

</details>

<details>
<summary><b>Does hidden text reach a real model?</b></summary>

No. Every `&...&` segment is stripped before a real-model request is dispatched. A fictional model instead reads the hidden content from the last user message and answers it directly. The original text stays in the chat log so the right-click reveal still works.

</details>

<details>
<summary><b>What remains after uninstalling?</b></summary>

At most one local settings file, `~/.dsh/dsh-every-models.json` (the handoff toggle); delete it if you want a clean slate. Disabling removes the groups and the settings card and restores the stock directory.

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
