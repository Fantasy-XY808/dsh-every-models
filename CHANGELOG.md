# Changelog

All notable changes to this project are documented here.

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
