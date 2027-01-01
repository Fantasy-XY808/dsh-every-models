# Changelog

All notable changes to this project are documented here.

## 2.0.13 — 2027-01-01

### Final compact layout and security margin audit

- Tightened both parameter surfaces again: top strip uses `minmax(64px,1fr)` (gap 5px) and a 64px max-width total-think field; thinking-step chips use 3px×6px padding, 3px gaps, 26px inputs, compact widths (small 44px, file 86px, wide 118px, sites 136px, tool trigger 118px) and 22px remove/expand buttons, while the title field keeps its two-column span.
- Security/bounds audit: added `readJsonFileLimited()` for settings (64 KB) and messages/cost ledger/last-params (4 MB) so oversized or non-regular files are ignored instead of parsed; loadLastUsedParams now caps steps at 64, formal output at 60,000 chars, whitelists meta fields, and clamps persisted updatedAt to now; last-params route continues to enforce auth, method checks, 1 MB body cap, model validation, sanitized params, timestamp ordering and atomic 0600 writes.
- Refreshed locale/zh.json and locale/en.json metadata descriptions to match the current 14-parameter panel, local API stats, and global last-used inheritance.
- Refreshed storefront screenshots (`docs/screenshots/1.png`–`3.png`) and synced `screenshots.json`, README/README.en/DETAIL screenshot sections, promotional banners, architecture preview, and package description with the current 14-parameter panel, sent-message parameter bar, native process rendering, and local API-driven stats.
- Corrected persistence lists in README/README.en/DETAIL to include the global `~/.dsh/dsh-every-models-last-params.json` snapshot alongside settings, message params, and the cost ledger.
- Added tests for last-params route registration, method rejection, >1 MB body rejection leaving stored snapshot unchanged, and updated CSS boundary assertions; Host 180 checks and Client 217 checks pass.

## 2.0.12 — 2027-01-01

### Layout, global last-used params, and display-only acceleration

- Parameter strip layout: grid tracks shrink from `minmax(78px,1fr)` to `minmax(68px,1fr)`; the total-think field uses the compact label 「总思考 / Think」 and a 68px max width (narrower input), while the title field spans two grid columns (`grid-column: span 2`) for a longer title input.
- Last-used params are now Host-global rather than workspace-local: new `GET/POST /api/dsh-every-models/last-params` persists the edited panel snapshot in `~/.dsh/dsh-every-models-last-params.json` (0600, atomic), shared across all workspaces/sessions; `panel-info` exposes `lastParams`. Every edit posts both local cache (`dsh-every-models:panel:last-used`, with `updatedAt`) and Host; stale updates are rejected by timestamp, and new conversations choose the newer of Host/local snapshots. Default-params conversations still never overwrite it.
- Acceleration is now display-only for output: the token decode window always stays `baseOutputSeconds = outputTokens / displayed TPS`, so native footer `decodeTokens/decodeMs`, panel/snapshot output speed, and duration never include the accelerated part. `accelerateTps` only raises visible text speed (`visibleTps = max(displayTps, accelerateTps)`) inside the nominal window; the thinking-threshold cutoff remains. Updated settings/tooltip/docs wording and Host tests (100 t/s case native footer measured 100.0, not 100000).
- Tests: Host 176 checks (new last-params file/API/panel-info/stale/invalid tests, display-only acceleration timing/native TPS tests); Client 217 checks (layout CSS/label assertions, Host-global last-params POST + newer snapshot inheritance)."

## 2.0.11 — 2027-01-01

### New conversation parameter mode

- Added the `newConversationParams` plugin setting (`default` | `last`, default `default`) across Host settings defaults/normalization/validation, Client settings normalization, the dedicated Settings page (native SegmentedControl 「默认参数 / 上次的参数」), README/PRIVACY/ARCHITECTURE docs and zh/en locale strings.
- Panel edits now maintain a `dsh-every-models:panel:last-used` snapshot in browser localStorage (version, formalTouched, params, meta) with UI-only `expanded` flags and display mode stripped. Opening existing sessions does not overwrite it; opening a default-params conversation does not overwrite it either.
- With session-scoped memory and no stored state for a new session: `last` seeds the panel from `last-used` (then applies current model/effort limits, derived percentages, and switches untouched formal output to the current model intro); `default` starts from normal defaults. Global memory scope keeps sharing its single global state as before.
- Persistence now tracks which storage bucket owns the current React panel state (`stateOwnerKeyRef`) and seeds a signature after initial adaptation, so switching sessions cannot write stale state into the new session bucket or falsely overwrite `last-used`.
- Tests: Host settings default/update/reject/restore for `newConversationParams`; Client tests cover last-used snapshot recording/stripping, default-mode fresh start without overwriting last-used, last-used inheritance of title/formal draft/steps, new-session bucket persistence, and Settings page toggling. Host 164 checks and Client 209 checks pass.

## 2.0.10 — 2027-01-01

### Acceleration now ends thinking at the threshold

- Fixed the 1000 s thinking case: acceleration used to wait out the whole configured thinking time and only speed up the final decode. With acceleration enabled and configured total think above the threshold, `syntheticStream()` now caps cumulative actual thinking wait at `accelerateThreshold` and ends remaining thinking immediately; this also works when the thought body and formal reply are both empty.
- The thinking budget is tracked per turn (`sessionId` + latest genuine user message rpcId/id) and accumulates across tool steps, so 0.3 s + 0.3 s thinking with a 0.1 s threshold waits only 0.1 s in total, emits every reasoning block in order, then finishes with the accelerated decode window. Tracking entries are deleted when the final step starts or the session is disposed and capped at 200 turns.
- Displayed values remain nominal: message snapshot, sent parameter bar, panel and cost ledger still show configured `totalThinkSeconds`, duration and TPS; only real waiting/decoding shortens. Settings description and tooltips updated to explain the behavior.
- Added Host tests: single 2 s think with empty thought/formal output and 0.05 s threshold finishes in ~60 ms with nominal snapshot 2 s / TPS 1 / duration 100.01 s; cumulative two-step 0.6 s thinking with 0.1 s threshold finishes in ~0.1 s while emitting both reasoning blocks. Host 160 checks pass.

## 2.0.9 — 2027-01-01

### Full parameter algorithm audit

- Cache % and context % are now real derived parameters instead of display-only numbers: Host `sanitizePanelParams()` and Client `derivePercentFields()` compute `cachePercent = cacheRead / (uncached + cacheRead + cacheWrite)` and `contextPercent = promptTokens / contextWindow` using the model context window exposed by `panel-info`. Editing token fields updates both percentages; editing cache % back-solves cache-read/uncached tokens at the same prompt total; editing context % scales all three prompt buckets proportionally. Defaults still show 80% cache and 6% context for the 60k-token / 1M-window example.
- Host now enforces the per-model/vendor single-thought ceiling in `sanitizePanelParams()`/`sanitizePanelStep()` (previously only Client clamped it), and derives `totalThinkSeconds` from the clamped steps. `resolveTurnPanel()`, message snapshots, and `panel-state` all pass the vendor/effort limit and context window.
- Whale-widget cost bridge now includes ledger records that match no whale event in daily totals, model totals, and 7-day totals, without double-counting matched events or overwriting the matched event.
- Audited remaining parameters: output/reasoning token clamping and reasoning-off zeroing, toolSeconds equal splitting, TTFT application, acceleration threshold/window, title fallback/rename, ledger cost/snapshot duration/TPS consistency, Unicode-safe text chunking, and profile-stats cost carrier math. Fixed the stale text-length timing comment.

### 1-second native hover explanations

- Added `withTooltip()` around the host `Primitives.Tooltip` (`delayMs: 1000`, portaled, maxWidth 280–300) for all 14 parameter labels, the 总思考/正式输出/用户消息 section labels, every step chip label (drag still works), and every sent-parameter Tag in the user-message parameter bar.
- Added Chinese and English tooltip descriptions explaining each parameter's algorithm, limits, and how it maps to DSH native stats; fallback hosts without `Tooltip` fall back to the native `title` attribute.

### Tests

- Host tests assert contextWindow in panel-info, Host-derived cache/context percentages, vendor think-step clamping, and clamped total think seconds. Client tests assert 1 s Tooltip wiring on 14 field labels + section labels + step labels + 14 sent tags, token↔percentage two-way derivation/restoration, and unmatched whale ledger cost merging. Host 154 checks and Client 196 checks pass.

## 2.0.8 — 2027-01-01

### Token-based decode timing now matches the native footer TPS

- Root cause of the 817 vs 496 tok/s report: 2.0.7 defined the output window from the formal reply text length, while DSH's native `ActivityPill` computes `tok/s = usage.outputTokens / decodeMs`. With 1,500 output tokens and a 2,475-character reply at ~817 t/s, the stream stayed open ~3 s and the footer showed `1500 / 3 ≈ 496 tok/s`.
- Restored token-based timing in both Host `planPanelTiming()` and Client `computePanelTiming()`: mode A `duration = TTFT + outputTokens / TPS`; mode B `TPS = outputTokens / max(0.1, duration − TTFT)`. The panel duration, sent message snapshot, cost ledger, and native footer now share one formula.
- The Host holds the final assistant stream open for `decodeSeconds = outputTokens / effectiveTps`, so native `decodeTokens / decodeMs` reports the configured TPS (817 test case measured 817.4 tok/s). Visible text streams inside `visibleSeconds = min(decodeSeconds, textLength / effectiveTps)`: long replies are compressed into the decode window (never slower than effectiveTps characters/s), while short replies appear quickly and then wait out the remaining token-based decode time.
- When the trailing wait exceeds 0.25 s, the final step appends an invisible empty text block after the finished reply so smooth-stream's paragraph batching flushes short replies immediately instead of hiding them until turn end; the empty block is ignored by reply-validity checks and joins to the same text for copy/export.
- Acceleration now shortens the real decode window to `outputTokens / accelerateTps` and uses `accelerateTps` as the visible text speed floor; displayed TPS, duration, snapshots, and ledger keep the nominal values.
- Audit fix: Host `sanitizePanelParams()` now derives `totalThinkSeconds` directly from the sum of `think` steps, the same value actually slept, compared against the acceleration threshold, saved in snapshots, and written to the cost ledger.

### Tests

- Host tests now assert the 817 tok/s × 1,500-token case against native `outputTokens / decodeMs` (817.4), fast visible rendering with a 1.5 s token-based window, trailing flush-block emission, mode A/B token formulas, acceleration nominal vs real timing, and total-think derivation; Client tests assert duration/TPS no longer drift with formal reply length and still derive 125 t/s for the default 1,500 tokens / 12 s mode-B case. Host 149 checks and Client 182 checks pass.

## 2.0.7 — 2027-01-01

### Output pacing follows the formal reply text

- Speed→time now computes `duration = TTFT + formal reply text length / TPS`, and time→speed derives `TPS = formal reply text length / max(0.1, duration − TTFT)` (empty formal replies still fall back to `outputTokens`). The Host streams the formal text at that same visible pace instead of spreading a short reply over `outputTokens / TPS`, so setting 1000 t/s makes a 100-character reply appear in about 0.1 s rather than ~1.5 s. The panel, sent-parameter snapshots, and actual stream timing all use the same calculation.
- Acceleration keeps its existing semantics: once `totalThinkSeconds` reaches or exceeds the configured threshold, visible streaming uses `accelerateTps` while displayed TPS/duration stay unchanged.
- Audit fixes: streamed chunks now split on Unicode code points (emoji/surrogate pairs are never torn across deltas); the whale-widget cost bridge matches ledger records with ledger billing tokens plus timestamp/model proximity and tolerances instead of a wide timestamp-only window; the profile-stats bridge consolidates each provider/day into one synthetic cost carrier slot so empty original-model slots cannot pollute the unpriced-models list.

### Effective cost reaches other display plugins through the local API

- Added a persistent effective-cost ledger (`~/.dsh/dsh-every-models-costs.json`, latest 2,000 records, mode `0600`) and `GET /api/dsh-every-models/cost-ledger`; every normal fake reply records its panel cost, tokens, provider/model, timing, and timestamp before usage is reported.
- Added a same-origin browser fetch bridge that reconciles the local responses of `dsh-profile-stats` and `dsh-whale-widget` with that ledger: profile-stats spend slots use a synthetic official price carrier while keeping token aggregates and real-provider slots untouched; whale-widget per-turn cost, usage records, daily/7-day totals, today usage, and balance today total follow the panel cost instead of being recalculated from token usage.
- Documented the new route, ledger file, and bridge in README/README.en, ARCHITECTURE, DETAIL, PRIVACY and this changelog.

### Tests

- Host tests now assert text-length pacing (100 chars at 1000 t/s ≈ 100 ms), mode B derivation from text length, and cost-ledger persistence/API records; Client tests cover the ledger-backed patches for whale-widget last-turn/usage/balance and profile-stats snapshots while verifying real provider slots stay untouched.

## 2.0.6 — 2027-01-01

### Dedicated DSH Settings page

- The plugin now registers its own `settings.section` entry (**模型大全 / Every Models**) in the DSH Settings dialog instead of adding a footer block under **Settings → Models**. Its navigation label follows the host locale and its icon uses the native sliders glyph.
- The new page follows the stock Settings page layout: page title and intro, a **Plugin settings** group with all native setting rows, and an **All models** group with the native search field and vendor-grouped catalog.

### Compact parameter panel

- Shrunk the composer parameter panel substantially: the 14 native inputs now lay out in an auto-fit grid (7 columns at normal composer width, two rows), use 28px compact controls, 11px labels/16px line height, and smaller gaps.
- Tightened step cards, step inputs, icon buttons, textareas, section spacing, and paddings while keeping the native Input / Button / SegmentedControl / Menu primitives and host-token styling.

### Tests

- Updated client slot and settings tests for the dedicated `settings.section`/`settings.section.icon` registrations and compact panel CSS.

## 2.0.5 — 2027-01-01

### Native settings and parameter panel

- The composer parameter panel now uses DSH's native `Input`, `Button`, `SegmentedControl`, `Menu`, and icon primitives instead of hand-drawn pills and faux selects. Parameter fields sit in a native labeled grid; step fields, the add-step menu, the tool picker, remove/expand buttons, and the input right-click menu all use stock controls and automatically follow the host theme.
- The **Settings → Models → All models** card now matches the stock settings section: native `Switch`, `SegmentedControl`, `Input`, `SearchField`, and `Tag` controls sit in stock settings cards/rows with native typography and hairline dividers, replacing the plugin's custom switches, segmented pills, search box, and boxed card styling.
- Fixed a native-primitive detection issue so forwardRef exports (`Input`, `Button`) are actually used instead of falling back to the plugin's local controls.

### Sent-message parameter visibility

- Right-clicking a sent fake-model message now opens a native context menu with **Show parameters / Hide parameters** for that message. The choice is stored per message (`dsh-every-models:sent-params-visibility:v1` in browser localStorage) and survives remounts; the Settings switch remains the default for messages without an override.
- Hidden parameter bars keep an invisible marker so the message can still be right-clicked to show them again without selecting the model again. Right-clicking selected text keeps DSH's native text-selection menu.

### Conversation switching fix

- The parameter panel now reads the effective model from DSH's shared `modelDirectories` directory store for the current session, falling back to the `modelSelection` projection. New conversations and conversations switched to while the panel is mounted therefore show the plugin parameter panel immediately for the selected plugin model without re-selecting it; switching to a conversation using a real model hides the panel.

### Tests and docs

- Added native-primitive mocks and tests covering native panel/settings controls, new-conversation and switched-conversation selection, per-message show/hide persistence, and context-menu selection state.

## 2.0.4 — 2026-12-27

### Native-hosted process flow

- **Removed the plugin-drawn process card and `dsh-every-models-steps` fence renderer completely.** The Host no longer packs steps into one Markdown code fence, and the Client no longer registers `conversation.chat.markdown.fence` or ships the `StepsRow` / `StepsCard` / `StepsFence` UI. Process grouping, summary lines, collapsed/expanded rows, icons, diffs, read cards, web cards, usage dialogs, and bottom stats are now all drawn by DSH's own renderers.
- Each fake turn is emitted as ordinary native assistant steps: reasoning blocks for panel thoughts, real `tool-call` blocks for panel steps (finish `tool-calls`), and one final Markdown text block (finish `stop`). The Host intercepts synthetic `tools.execute` calls, logs native `tool/call` and `tool/result` session events, and returns local results without ever invoking a real tool or the network. Missing synthetic specs fail closed with an error instead of falling through to real tools.
- Native tool mapping: file writes emit `write` with `meta.diffs` so the stock diff card shows `+N -M`; reads emit `read` with the native file envelope and read metadata; searches emit `web_search` with native sources; page visits emit `web_fetch` (URL summary + page title/output); tool steps keep the real host tool name with `description`; custom steps use `custom`. Synthetic diff content is bounded to 20,000 lines per side.
- Timing now follows native metrics: reasoning is revealed after its real thinking wait, TTFT is applied on the final step, and output pacing runs even for an empty formal reply. Native step TPS therefore matches the panel's displayed TPS, total turn duration still covers thinking + tool time + TTFT + output, and acceleration still changes only the real pace. Intermediate tool steps report no usage so token totals are not multiplied.

### Additional native usage/stat parameters

- Parameter strip and sent-parameter bar now carry **14** native tags: added `cacheWriteTokens` (缓存写), `reasoningTokens` (思考 tokens), and `toolSeconds` (工具耗时).
- `reasoningTokens` is clamped to `0..outputTokens` and forced to `0` when thinking is off; reported `usage` includes `cacheWriteTokens`, `reasoningTokens`, and `totalTokens = input + cacheRead + cacheWrite + output`, feeding DSH's native turn-usage dialog and bottom stats.
- `toolSeconds` is split across panel tool steps as real local execution wait, so the native tool-time metric and turn duration reflect it.
- Reworked the Client panel state updater so reducing output tokens automatically clamps reasoning tokens; stale snapshots without the new fields default to `0`.

### Cleanup and tests

- Removed the now-unused fence payload parsing, custom step-card components, and legacy step-card CSS; kept only the parameter-panel chip styles and the native `DisclosureRow` sent-parameter bar.
- Updated Host/Client tests to simulate the multi-step Agent loop (per-step streams, synthetic tool execution, native event logging, missing-spec safety, session disposal cleanup, new params/clamping, mode B, and acceleration).

## 2.0.3 — 2026-12-27

- Fixed native step rows where the title and summary wrapped onto two lines (making every step twice as tall); the summary continues inline with the native separator dot, matching DSH's default 24px process rows.
- Restored the sent-parameter bar above user bubbles by default (as specified in the plan): it is right-aligned above the bubble, capped to the bubble column width, shows the 11 native tags by default, collapses/expands on click, and still follows the global **显示已发送参数** switch.
- Step titles now use the plan wording 「搜索」/「浏览」; process group summary still uses DSH's native top-three wording.

## 2.0.2 — 2026-12-27

### Match DSH's default chat process styling

- The process card now uses the same structure as DSH's default grouped process view: a native `DisclosureRow` group header with the native top-three category wording (for example 「已写入文件，已调用工具，已读取文件等」) and a collapse/expand toggle, followed by 4px-spaced native step rows. The group is expanded by default.
- Step rows now mirror native row defaults: regular-weight titles, native summary typography and inline separators, native icons per step kind (tool calls use the sparkle icon, web search uses the globe, page visits use the browse icon), and regular body font for file names instead of a custom monospace treatment.
- Sent parameters are hidden by default. `showSentParams` now defaults to `false`; when enabled in Settings, the bar sits right-aligned above the user bubble as a collapsed native disclosure row (summary: total think, duration, TPS) and expands on click to show the 11 native tags.
- Host and Client strict-normalize `showSentParams` so older settings files without the field start hidden.

## 2.0.1 — 2026-12-27

### Native DSH chat UI

- The sent-parameter bar and the process card no longer draw their own pills, icons, card borders, or summary line. Both render with DSH's native `DisclosureRow` / `Tag` primitives and native icons from `@deepseek-ai/dsh-client-ui-primitives/client` (added to `dsh.client.inject`), inheriting stock chat typography, spacing, and design tokens.
- The sent-parameter bar above user bubbles is now a native disclosure row: click it to collapse/expand the 11 parameter tags; its collapsed summary shows total think time, duration, and TPS.
- Added an eighth setting `showSentParams` (default `true`): turning **显示已发送参数** off in Settings → Models hides every sent-parameter bar immediately without affecting message text or stored snapshots; turning it back on restores them. Host validates the boolean and persists it with the other settings.

## 2.0.0 — 2026-12-27

**Breaking: the old `&...&` hidden text and 13-field hidden protocol were removed completely.** `&...&` typed in the normal composer is now ordinary text, sent and displayed as-is; real-model requests are no longer stripped or rewritten, the right-click show/hide actions are gone, and protocol titles are no longer parsed from message text.

### Parameter-flow panel

- Selecting a catalog model now turns the composer into a structured **parameter-flow panel** with 11 editable pills: total think seconds, uncached tokens, cache-read tokens, output tokens, cache %, context %, cost, duration, TTFT, TPS, and title (defaults: 10 s, 12000, 48000, 1500, 80%, 6%, ￥0.09, 12.8 s, 0.8 s, 125 t/s, 「请自行修改」). Every visible item is guaranteed non-blank except the formal output and thought text; numbers clamp on input/blur; the title falls back to 「请自行修改」 when cleared.
- Added a total-thinking steps flow before the formal output: `(+)` adds thinking, file write (`list.json +7 -12`), file read (`README.md 120 行`), tool call (dropdown populated from the Host's live tool registry, including plugin/MCP tools; prefers `ops_bash`), search sites, browsed page, or custom steps. Step labels can be dragged to reorder; `×` deletes; up to 64 steps; blank required fields fill with defaults on both client and Host.
- Thinking rules: with reasoning off (effort `none` or a model without reasoning metadata) thought steps cannot be added/kept and total think time becomes 0; with reasoning on there is 1 default thought and per-thought seconds are clamped to the vendor/effort ceiling served by `/panel-info`.
- One formal output only (the old multi-request / split-output design is not shipped). It defaults to the selected model's introduction, updates on model switch until edited, can be cleared, and supports Markdown.
- Added required user message field inside the panel: `Enter` sends, `Shift+Enter` inserts a newline, empty messages are never sent. It shares the draft with the normal composer in both directions.
- Two mutually exclusive timing modes: **speed→time** (duration read-only, `TTFT + output / TPS`) and **time→speed** (TPS read-only, `output / max(0.1, duration − TTFT)`), switchable from the panel header or Settings.
- Out-of-time acceleration: after actual thinking wait exceeds the threshold (default 10 s), real streaming pace switches to the acceleration TPS (default 1000 t/s) while displayed TPS/duration stay unchanged. Enabled by default, configurable in Settings, marked 「可能耗费大量性能」.
- Right-click the composer to toggle **切换显示模式** between the parameter-flow panel and the normal input. Parameters stay stored and keep applying through the Host when the panel is hidden; the card attribute `data-dsh-param-panel` hides the stock editor via CSS only while the panel is shown.
- Panel and normal-composer sending is intercepted only for catalog models: Enter in the stock editor and clicks on the stock send button sync the latest parameters and send the panel's user message; empty messages are not submitted. Switching to a real model removes the panel and restores native behavior.
- Added a persisted process card rendered locally from a version-2 `dsh-every-models-steps` fence: type summary plus one icon row per step (thought row expands its gray thought text; write/read/tool/search/browse/custom rows show their fields), followed by the single formal reply. The stream emits the fence as the first token after real waiting, then paces the reply at the chosen timing; acceleration changes only the real pace. Usage reports the configured input/cache/output tokens and estimates reasoning tokens from thought text.
- Added a parameter bar above sent user bubbles (`conversation.chat.user.before`): Host records the effective top-11 snapshot per genuine user message's `rpcId` (computed duration/TPS) and exposes it through `GET /message-params`.

### Settings, API, and Host

- `/api/dsh-every-models/settings` now persists seven fields: `handoff`, `defaultDisplayMode` (`panel`/`normal`), `memoryScope` (`session`/`global`), `timeMode` (`A`/`B`), `accelerateEnabled`, `accelerateThreshold`, and `accelerateTps`; invalid patches return 400, atomic writes use mode `0600`. The Models settings card exposes every option with localized segmented buttons/number inputs and rollback on save failure.
- Added local routes `GET /panel-info`, `POST /panel-state`, and `GET /message-params` beside `/catalog`, `/select`, and `/settings`; all declare `auth: 'required'`, use the `connection.requestRejection` guard, `no-store`/`nosniff`, and the 1 MB body limit. `/panel-info` returns model intro, reasoning metadata, vendor/effort thinking ceilings, settings, and the deduplicated tool names from `ctx.get('tools')?.getAll()` (2 s cache). `/panel-state` re-sanitizes every field, enforces reasoning-off rules, and stores the latest payload per session in a 200-entry LRU. `/message-params` returns the persisted snapshot (300-entry LRU in `~/.dsh/dsh-every-models-messages.json`, mode `0600`).
- Panel title integration: a title other than 「请自行修改」 immediately renames the session through `sessionTitle.rename` and stays pinned against later automatic titles until a manual rename or reset to the default; auxiliary title/compaction streams reply locally (custom title, title derived from the prompt, or deterministic compaction digest) and never record user-message snapshots.
- Real-model handoff remains optional and only inserts the developer note naming fictional models behind earlier assistant replies; it no longer includes any hidden-text wording or stripping.
- Added `@deepseek-ai/dsh-client-ui-chat` to `dsh.client.inject` for the user-message hook and the Markdown fence renderer.
- Reworked the composer placeholder guide to describe the parameter panel and right-click display-mode toggle; it still inherits the stock placeholder's font, size, line height, and caption color and keeps the stock placeholder in non-hero/plan states.
- Catalog update: 1,775 models from 84 vendors (2013-01-16 through 2026-12-26). Added 24 mid/late-Dec 2026 entries: Claude Opus 5.6 and Claude Sonnet 5.6, GPT-Ada and OpenAI Sound, Kimi K3.2 Flash, Hy4.1 Flash and Hy Image 3.5, the four Voxtral 3.1 voice models, Nemotron-Labs Cascade-3, Drex Max v2.5, HappyShrimp 2.0, SenseNova Decision 4B, Sage-NCP-Preview-9B, Memor, and DeepSeek-V4.1-Flash-1214; five new vendors join the catalog: InclusionAI (`ling-3.3-flash`), Prime Intellect (`intellect-4`), Sakana AI (`fugu-max-v2`, `longtail-tts`), General Reasoning (`relic-y2k-20b-chat`), and vLLM Semantic Router (`mobius-1`).
- Model switching now loads fresh panel metadata without briefly adapting the previous model's response; untouched formal output follows the new model intro while manually edited output persists, and session/global memory scopes no longer copy panel state across storage buckets.
- Audit pass across permissions, performance, robustness, and UX: every local route declares `auth: 'required'` and refuses requests when the host connection service is missing; settings writes are atomic; body reads settle on abort; `/select` normalizes vendor/id and no longer echoes internal error text; catalog index entries are confined to the data directory and malformed provider files degrade to warnings instead of failing activation.
- Performance: catalog snapshot, picker-group lookup, flat search index, per-model rate derivation, and tool-name lookup are cached instead of rebuilt per request; timing fields are capped at 14400 seconds, panel steps at 64, formal output at 60000 characters, and the pacing timer no longer overflows on very large delays.
- Fixed a cold-start race where real models whose ids collide with a catalog id could be treated as legacy catalog selections before the real-id snapshot loaded; `resolveModelInfo`, `isModelInCatalog`, `resolveCallConfig`, `agent/pre-step`, and the public `stream()` wrapper now wait for the snapshot (bounded at 1.5 s) before classifying.
- Settings/catalog/library/panel error hints now use localized text with the raw detail in the tooltip, and the UI rolls back optimistic settings changes when saving fails.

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
