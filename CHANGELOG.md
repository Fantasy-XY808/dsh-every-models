# Changelog

All notable changes to this project are documented here.

## Unreleased

- Catalog update: 1,775 models from 84 vendors (2013-01-16 through 2026-12-26). Added 24 mid/late-Dec 2026 entries: Claude Opus 5.6 and Claude Sonnet 5.6, GPT-Ada and OpenAI Sound, Kimi K3.2 Flash, Hy4.1 Flash and Hy Image 3.5, the four Voxtral 3.1 voice models, Nemotron-Labs Cascade-3, Drex Max v2.5, HappyShrimp 2.0, SenseNova Decision 4B, Sage-NCP-Preview-9B, Memor, and DeepSeek-V4.1-Flash-1214; five new vendors join the catalog: InclusionAI (`ling-3.3-flash`), Prime Intellect (`intellect-4`), Sakana AI (`fugu-max-v2`, `longtail-tts`), General Reasoning (`relic-y2k-20b-chat`), and vLLM Semantic Router (`mobius-1`).
- Added a one-line parameter guide under the blank-session composer placeholder (`描述你想要构建的内容, / 调用指令, @ 文件或对话`), showing the full `&①思考秒,…,⑬思考&` reference format; it inherits the stock placeholder's font, size, line height, and caption color so both lines read as one block, hides itself in active sessions and plan mode, where the stock placeholder is kept (with readable fallbacks if a host renames the conversation locale keys).
- Audit pass across permissions, performance, robustness, and UX: every local route now declares `auth: 'required'` again and refuses requests when the host connection service is missing; settings writes are atomic; body reads settle on abort; `/select` normalizes vendor/id and no longer echoes internal error text; catalog index entries are confined to the data directory and malformed provider files degrade to warnings instead of failing activation.
- Performance: catalog snapshot, picker-group lookup, flat search index, and per-model rate derivation are cached instead of rebuilt per request; explicit timing fields (①/⑧/⑨) are capped at 3600 seconds and the pacing timer no longer overflows on very large delays.
- Fixed a cold-start race where real models whose ids collide with a catalog id could be treated as legacy catalog selections before the real-id snapshot loaded; `resolveModelInfo`, `isModelInCatalog`, `resolveCallConfig`, `agent/pre-step`, and the public `stream()` wrapper now wait for the snapshot (bounded at 1.5 s) before classifying.
- Settings/catalog/library error hints now use localized text with the raw detail in the tooltip.

- Added the 13-field hidden protocol inside `&...&`: fields ①–⑩ control thinking seconds, token usage, cache hit, context usage, simulated cost, model time, TTFT, and TPS; ⑪/⑫/⑬ control the session title, reply text, and thinking block. Explicit fields win, blank/`-`/`auto` values are derived deterministically, the stream is paced to ⑨/①/⑧, and protocol titles stay pinned until a manual rename.
- Hidden text escapes (`\&`, `\,`, `\{`, `\}`, `\\`), optional-title shorthand (`…,⑩,reply,{thinking}`), empty-reply fallback, and locally answered title prompts containing hidden segments.
- Catalog update: 1,751 models from 79 vendors (2013-01-16 through 2026-12-18). Added 54 late-Nov/Dec 2026 entries across 15 existing vendors and four new vendors: Thinking Machines (`inkling-2-mini`), Cloudflare (`clef-2`), Zyphra (`zaya1.5-8b-diffusion`), and Kling AI (`kling-4-5-preview`).
- Rewrote the Chinese and English README usage sections as complete tutorials (model picker, hidden text, hidden protocol, fictional-model handoff, settings) and synced counts, dates, and metadata.
- Fixed DSH 0.3+ model selection in the stock picker and `/model` popup: the LLM directory overlay now also overrides `isModelInCatalog`, so catalog entries pass the new validation before `model/selection` is recorded. Virtual catalog groups are not registered adapters, so DSH 0.3 previously rejected every pick with `session/model-unavailable`.

## 1.9.0 — 2026-11-29

- Added `&...&` hidden text: sent user messages hide wrapped segments, right-click reveals them, and real-model requests strip them before dispatch.
- Catalog models answer the hidden segments of the last user message directly.
- Added the fictional-model handoff: after switching back to a real model, an optional developer note names the fictional models behind earlier replies. The toggle lives in **Settings → Models** and persists to `~/.dsh/dsh-every-models.json`.
- Added `GET/POST /api/dsh-every-models/settings`; all routes keep `auth: 'required'` plus the legacy rejection guard.
- Catalog audit: 1,697 models. Added GPT-6.2 Sol / Astra Pro / Sol Pro, GPT-6 Rosalind, Gemini 4 Argon / Neon, GLM-5.4, Qwen4-Max, and Kimi K3.1 Pro Prime.
- Fixed GPT-6.2 Astra to its 2026-11-17 release, normalized Pro display names, corrected Gemini 4 dates and 1M context/output, repaired the Muse family context/output, and replaced the invented Timestral Large/Medium/Small/Tiny entries with the real 5M/28M/123M/209M sizes.
- Removed the nonexistent GPT-6 Terra and the bare GPT-6.1 / GPT-6.2 entries.

## 1.8.1 — 2026-11-22

- Require route admission for the two local HTTP routes (`auth: 'required'`).
- Backport the `connection.requestRejection` guard so routes stay closed on hosts that predate route admission.
- No catalog or conversation behavior changes.

## 1.8.0 — 2026-11-14

- Prepared the package for GitHub and plugin-market publication.
- Added bilingual README, architecture, catalog, privacy, contribution, and changelog documents.
- Added a generated provider index workflow (`npm run index`).
- Removed one-off data-generation scripts from the shipped repository.
- Added repository metadata, license declaration, and validation scripts.
- No catalog or runtime behavior changes from 1.7.0.

## 1.7.0 — 2026-11-14

- Moved DeepSeek catalog models into their own vendor group instead of the official account group.
- Added a `usage-state` mapping so the DeepSeek group still displays the account balance source.
- Added GLM-5.2, GLM-5.3, and GLM-5.3-Flash.
- Added Max / Ultra reasoning tiers for flagship models; flagship defaults use Max.
- Removed invented DeepSeek R2, V4.5, and VL3 entries.
- Added 2026 flagship entries: GPT-6 Astra/Terra/Cyber, Claude Fable 5.2/Mythos 5.2, Gemini 4 Carbon/Hydrogen, Qwen3.8-Max, and others.

## 1.6.0 — 2026-11-14

- Added reasoning ladders to conversational models.
- Merged catalog models into the DeepSeek account group for balance recognition (superseded by 1.7.0).
- Reduced catalog size by removing generated quantization variants.

## 1.5.0 — 2026-11-14

- Replaced first-letter groups with vendor groups and 80-row vendor pages.
- Added a separate distilled-model group.
- Removed 1,554 generated AWQ/GPTQ/GGUF entries.
- Added verified 2026 flagships and DeepMind research models.

## 1.0.0 — 2026-11-14

- Initial catalog, Host directory overlay, local reply stream, and Models settings card.
