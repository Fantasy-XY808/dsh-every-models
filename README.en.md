# dsh-every-models

English · [简体中文](README.md)

A curated public model catalog for **DeepSeek Harness** (DSH): **75 vendors, 1,692 models**, published between **2013-01-16 and 2026-11-14**.

Catalog entries live in the model picker and in **Settings → Models**. They keep the stock selection flow, expose reasoning efforts, and answer from a local reply stream instead of contacting the historical model.

> Plain words: **every entry is fake** — pick GPT-6 and, whatever you ask, it proudly answers "I am GPT-6 Astra, by OpenAI". Fully local, zero cost, pure flex.

![Architecture](docs/preview.svg)

## Screenshots

Ask any 2026 flagship "which model are you?" and it answers with a straight face — every reply is synthesized locally, with no network calls, no inference, and no billing:

| GPT-6 Astra pro | Claude Fable 5.2 |
| --- | --- |
| ![GPT-6 Astra pro self-introduction](docs/screenshots/gpt-6-astra-pro.png) | ![Claude Fable 5.2 self-introduction](docs/screenshots/claude-fable-5.2.png) |
| Gemini 4 Carbon | Kimi K3.1 Pro Highspeed |
| ![Gemini 4 Carbon self-introduction](docs/screenshots/gemini-4-carbon.png) | ![Kimi K3.1 Pro Highspeed self-introduction](docs/screenshots/kimi-k3.1-pro.png) |
| GLM-5.3 | |
| ![GLM-5.3 self-introduction](docs/screenshots/glm-5.3.png) | |

## Features

| Capability | Detail |
| --- | --- |
| Vendor groups | OpenAI, Anthropic, Google, Meta, DeepSeek, Qwen, Mistral, Kimi, GLM, Grok and 65 more vendors |
| Large-vendor paging | Vendors over 80 rows are split into `OpenAI · 1`, `OpenAI · 2`, so opening a page renders only that page |
| Distilled models | Real distilled models are moved out of vendor groups into a final **Distilled models** group, sorted A–Z |
| Full catalog search | The **All models** entry in the model-menu root offers server-side search and 60-row asynchronous paging |
| Reasoning efforts | Conversational models expose Low / Medium / High; flagship models add **Max / Ultra** |
| Settings catalog | An **All models** card at the bottom of **Settings → Models** shows vendor-grouped metadata |
| Local replies | Catalog selections never run inference; each family gets a different canned identity response |
| DeepSeek balance | The separate DeepSeek group maps to the DeepSeek account source through `usage-state`, keeping the balance line |
| Data preserved | No message `source.provider` / `source.model` rewrite, no real routing or credential changes |

## Install

### Plugin market

Search for **Every Models** or **dsh-every-models** in the DSH plugin market and install it.

### Local directory

```bash
git clone https://github.com/Fantasy-XY808/dsh-every-models.git
cd dsh-every-models
```

In DSH, open **Plugins → Add plugin**, choose the repository directory, enable **Every Models**, then refresh the page.

No build step and no extra API key are required.

## Usage

### Model picker

Real account/API models keep their stock groups and order. After them the plugin appends: vendor-named groups (vendors over 80 rows are paged as `OpenAI · 1`, `OpenAI · 2`), a final **Distilled models** group, and an **All models** search entry at the model-menu root. Themes that redraw the menu, such as `dsh-claude-style`, do not show the search entry — browse the vendor groups there.

Selecting a catalog entry shows its name and reasoning effort in the model seat; click the effort to switch between Low / Medium / High / Max / Ultra.

### Settings

The **All models** card at the bottom of **Settings → Models** shows ID, release date, context window, output limit, parameters, input modalities, and reasoning efforts per vendor group, with name/ID/vendor search and on-demand group rendering.

## How it works

- **Fully local**: with a catalog entry selected, ordinary turns, titles, and compaction are synthesized locally — no inference requests, no cost; wording varies by family and era;
- **Real models untouched**: switching back to a real account/API model restores the stock request path;
- **DeepSeek balance**: the catalog's DeepSeek group maps to the account source through the optional `dsh-usage-state`; vendors without a configured source show "Not configured";
- **No traces**: no `source.provider` / `source.model` rewrite, no persisted configuration, and disabling restores the stock directory.

No telemetry and no external requests; the only network interaction is DSH's own model-directory read. Full privacy notes: [docs/PRIVACY.md](docs/PRIVACY.md). Implementation details (lazy loading, 80-row pages, on-demand rendering): [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Coverage

- Closed APIs, open weights, instruct/chat/base, code, math, reasoning, multimodal, embedding/rerank, speech/image/video;
- 2026 flagships include GPT-6 Astra, GPT-6.1 Terra, GPT-6 Cyber, Claude Fable 5.2 / Mythos 5.2, Gemini 4 Carbon / Hydrogen, Qwen3.8-Max, GLM-5.3, and Kimi K3.1 Pro;
- Public sources; parameters, context sizes, and dates are best-effort. Schema and maintenance: [docs/CATALOG.md](docs/CATALOG.md).

## FAQ

**Why does a catalog model only introduce itself?**  
By design: catalog selections answer locally to avoid contacting historical or default models; wording varies by family and era.

**Why do some vendors show “Not configured”?**  
Balance sources belong to the optional `dsh-usage-state` plugin; DeepSeek is mapped out of the box, others show "Not configured" until configured.

**Why is a specific model missing?**  
The catalog is a curated public set, not a complete registry. Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

**Will it charge my account?**  
No. A usage plugin may display a local estimate, but no provider inference request is made.

**What remains after uninstalling?**  
Nothing persistent. Disabling it removes the groups and the settings card and restores the stock directory.

## License

[MIT](LICENSE)
