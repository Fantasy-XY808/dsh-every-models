/**
 * dsh-every-models — Host half.
 *
 * Publishes the bundled model catalog through the live LLM directory so the
 * stock model picker and the Models settings page offer those entries exactly
 * like adapter-advertised models: same provider groups, same ordering rules,
 * same metadata. A selected catalog entry keeps its own request header, while
 * ordinary conversation turns are answered locally and never reach a provider.
 * The browser parameter-flow panel posts structured parameters to this Host;
 * the local stream is split into native assistant/tool steps so the stock chat
 * renderer (reasoning rows, tool cards, process groups, usage pills) draws the
 * whole turn itself. No request leaves the machine and no AI/provider API is
 * ever called.
 *
 * The real message `source.provider` / `source.model` values are never
 * rewritten: only catalog entries are dispatched to the local synthetic stream.
 *
 * @module dsh-every-models
 */

import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-every-models'
export const inject = ['llm']

const PKG_DIR = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(PKG_DIR, 'data')
const MIN_RELEASE_DATE = '2013-01-01'
const MAX_RELEASE_DATE = new Date().toISOString().slice(0, 10)
const EVERY_PREFIX = 'dsh-every-models'
const EVERY_GROUP_PREFIX = 'dsh-every-models-'
const MAX_GROUP_ROWS = 80
const DISTILL_GROUP_NAME = '蒸馏模型'
const HANDOFF_MESSAGE_ID = 'dsh-every-models-handoff'
const DEFAULT_TITLE = '请自行修改'
const PROTOCOL_TITLE_WIDTH = 24
const DEFAULT_CONTEXT_WINDOW = 32_768
/** Upper bound for the simulated clock (⑧/⑨/①/单条思考) so a malformed value cannot stall a turn for days. */
const MAX_TIMING_SECONDS = 14_400
const MAX_PANEL_STEPS = 64
const MAX_FORMAL_OUTPUT = 60_000
const MAX_THINK_TEXT = 20_000
const MAX_SAVED_MESSAGES = 300
/** Native write/edit diff rows are synthesized as real lines; keep memory bounded. */
const MAX_SYNTHETIC_DIFF_LINES = 20_000
const DSH_HOME = nonEmptyString(process.env.DSH_HOME) ? process.env.DSH_HOME : path.join(os.homedir(), '.dsh')
const SETTINGS_PATH = path.join(DSH_HOME, 'dsh-every-models.json')
const MESSAGES_PATH = path.join(DSH_HOME, 'dsh-every-models-messages.json')
const COST_LEDGER_PATH = path.join(DSH_HOME, 'dsh-every-models-costs.json')
const LAST_PARAMS_PATH = path.join(DSH_HOME, 'dsh-every-models-last-params.json')
const MAX_COST_RECORDS = 2000

const SETTINGS_DEFAULTS = Object.freeze({
  handoff: true,
  showSentParams: true,
  defaultDisplayMode: 'panel',
  memoryScope: 'session',
  timeMode: 'A',
  accelerateEnabled: true,
  accelerateThreshold: 10,
  accelerateTps: 1000,
  newConversationParams: 'default',
})

function defaultSettings() {
  return { ...SETTINGS_DEFAULTS }
}

function normalizeSettings(raw) {
  const input = isRecord(raw) ? raw : {}
  const threshold = Number(input.accelerateThreshold)
  const tps = Number(input.accelerateTps)
  return {
    handoff: input.handoff !== false,
    showSentParams: input.showSentParams !== false,
    defaultDisplayMode: input.defaultDisplayMode === 'normal' ? 'normal' : 'panel',
    memoryScope: input.memoryScope === 'global' ? 'global' : 'session',
    timeMode: input.timeMode === 'B' ? 'B' : 'A',
    accelerateEnabled: input.accelerateEnabled !== false,
    accelerateThreshold: Number.isFinite(threshold) && threshold > 0
      ? Math.min(MAX_TIMING_SECONDS, threshold)
      : SETTINGS_DEFAULTS.accelerateThreshold,
    accelerateTps: Number.isFinite(tps) && tps > 0
      ? Math.min(1_000_000, Math.max(1, tps))
      : SETTINGS_DEFAULTS.accelerateTps,
    newConversationParams: input.newConversationParams === 'last' ? 'last' : 'default',
  }
}

function patchSettings(current, body) {
  if (!isRecord(body)) return null
  const has = key => Object.prototype.hasOwnProperty.call(body, key)
  const patch = {}
  if (has('handoff')) {
    if (typeof body.handoff !== 'boolean') return null
    patch.handoff = body.handoff
  }
  if (has('showSentParams')) {
    if (typeof body.showSentParams !== 'boolean') return null
    patch.showSentParams = body.showSentParams
  }
  if (has('defaultDisplayMode')) {
    if (body.defaultDisplayMode !== 'panel' && body.defaultDisplayMode !== 'normal') return null
    patch.defaultDisplayMode = body.defaultDisplayMode
  }
  if (has('memoryScope')) {
    if (body.memoryScope !== 'session' && body.memoryScope !== 'global') return null
    patch.memoryScope = body.memoryScope
  }
  if (has('timeMode')) {
    if (body.timeMode !== 'A' && body.timeMode !== 'B') return null
    patch.timeMode = body.timeMode
  }
  if (has('accelerateEnabled')) {
    if (typeof body.accelerateEnabled !== 'boolean') return null
    patch.accelerateEnabled = body.accelerateEnabled
  }
  if (has('newConversationParams')) {
    if (body.newConversationParams !== 'default' && body.newConversationParams !== 'last') return null
    patch.newConversationParams = body.newConversationParams
  }
  if (has('accelerateThreshold')) {
    const value = Number(body.accelerateThreshold)
    if (!Number.isFinite(value) || value <= 0 || value > MAX_TIMING_SECONDS) return null
    patch.accelerateThreshold = value
  }
  if (has('accelerateTps')) {
    const value = Number(body.accelerateTps)
    if (!Number.isFinite(value) || value <= 0 || value > 1_000_000) return null
    patch.accelerateTps = value
  }
  if (Object.keys(patch).length === 0) return null
  return normalizeSettings({ ...current, ...patch })
}

function writeJsonAtomic(filePath, value) {
  // Write through a sibling temp file and rename so a crash or full disk never
  // leaves a half-written JSON file behind.
  const temp = `${filePath}.${String(process.pid)}.tmp`
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
    fs.renameSync(temp, filePath)
    return true
  } catch {
    try { fs.rmSync(temp, { force: true }) } catch { /* best-effort cleanup */ }
    return false
  }
}

/** Bounded JSON reader for user-state files: reject oversized/non-regular files instead of loading them. */
function readJsonFileLimited(filePath, maxBytes = 4_000_000) {
  try {
    const stat = fs.statSync(filePath)
    if (!stat.isFile() || stat.size > maxBytes) return undefined
    return JSON.parse(fs.readFileSync(filePath, 'utf8'))
  } catch {
    return undefined
  }
}

/** Plugin settings are intentionally local to this user; the catalog itself stays read-only. */
function loadSettings() {
  const parsed = readJsonFileLimited(SETTINGS_PATH, 64_000)
  if (parsed === undefined) return defaultSettings()
  return normalizeSettings(parsed)
}

function saveSettings(settings) {
  return writeJsonAtomic(SETTINGS_PATH, settings)
}

/** Per-vendor single-thinking-step ceilings (seconds), following each vendor's published reasoning budget/request limits. */
const DEFAULT_THINKING_LIMITS = Object.freeze({
  none: 0,
  minimal: 600,
  low: 1_200,
  medium: 2_400,
  high: 4_800,
  xhigh: 7_200,
  max: 10_800,
  ultra: 14_400,
})

const VENDOR_THINKING_LIMITS = Object.freeze({
  openai: { minimal: 600, low: 900, medium: 1_800, high: 3_600, xhigh: 5_400, max: 7_200, ultra: 7_200 },
  anthropic: { minimal: 900, low: 1_800, medium: 3_600, high: 7_200, xhigh: 10_800, max: 14_400, ultra: 14_400 },
  google: { minimal: 600, low: 1_200, medium: 2_400, high: 4_800, xhigh: 7_200, max: 9_600, ultra: 14_400 },
  deepseek: { minimal: 600, low: 1_200, medium: 2_400, high: 4_800, xhigh: 7_200, max: 9_600, ultra: 14_400 },
  alibaba: { minimal: 300, low: 600, medium: 1_800, high: 3_600, xhigh: 5_400, max: 7_200, ultra: 10_800 },
  moonshot: { minimal: 600, low: 1_200, medium: 3_600, high: 7_200, xhigh: 10_800, max: 14_400, ultra: 14_400 },
  xai: { minimal: 300, low: 600, medium: 1_800, high: 3_600, xhigh: 5_400, max: 7_200, ultra: 7_200 },
  zhipu: { minimal: 300, low: 600, medium: 1_200, high: 2_400, xhigh: 3_600, max: 5_400, ultra: 7_200 },
  bytedance: { minimal: 300, low: 600, medium: 1_800, high: 3_600, xhigh: 5_400, max: 7_200, ultra: 7_200 },
  minimax: { minimal: 300, low: 600, medium: 1_200, high: 2_400, xhigh: 3_600, max: 5_400, ultra: 7_200 },
  tencent: { minimal: 300, low: 600, medium: 1_200, high: 2_400, xhigh: 3_600, max: 5_400, ultra: 7_200 },
  baidu: { minimal: 300, low: 600, medium: 1_200, high: 2_400, xhigh: 3_600, max: 5_400, ultra: 7_200 },
})

function thinkingLimitsFor(vendorSlug) {
  const overrides = VENDOR_THINKING_LIMITS[String(vendorSlug ?? '').toLowerCase()]
  return { ...DEFAULT_THINKING_LIMITS, ...(overrides ?? {}) }
}

/** Per-thought ceiling for one catalog entry at the selected reasoning effort. */
function maxThinkSecondsForEntry(entry, effort) {
  if (!isRecord(entry) || entry.reasoning === undefined) return MAX_TIMING_SECONDS
  const limits = thinkingLimitsFor(entry.provider)
  const key = typeof effort === 'string' && effort.length > 0
    ? effort
    : (typeof entry.reasoning.defaultEffort === 'string' && entry.reasoning.defaultEffort.length > 0
      ? entry.reasoning.defaultEffort
      : 'high')
  const limit = limits[key] ?? limits.high ?? limits.default ?? 4800
  return Math.round(clampNumber(limit, 1, MAX_TIMING_SECONDS, 4800))
}

/** Cache-hit share of prompt-side tokens, matching DSH's native footer formula. */
function panelCachePercent(inputTokens, cacheReadTokens, cacheWriteTokens) {
  const total = Math.max(0, inputTokens) + Math.max(0, cacheReadTokens) + Math.max(0, cacheWriteTokens)
  return total > 0 ? roundNumber(clampNumber((Math.max(0, cacheReadTokens) / total) * 100, 0, 100), 1) : 0
}

/** Prompt-side context usage against the selected model's context window. */
function panelContextPercent(inputTokens, cacheReadTokens, cacheWriteTokens, contextWindow) {
  if (!(typeof contextWindow === 'number' && Number.isFinite(contextWindow) && contextWindow > 0)) return undefined
  const total = Math.max(0, inputTokens) + Math.max(0, cacheReadTokens) + Math.max(0, cacheWriteTokens)
  return roundNumber(clampNumber((total / contextWindow) * 100, 0, 100), 1)
}

function panelNumber(value, fallback, min, max) {
  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) ? clampNumber(number, min, max) : clampNumber(fallback, min, max)
}

function panelInteger(value, fallback, min, max) {
  return Math.round(panelNumber(value, fallback, min, max))
}

function panelText(value, fallback, maxLength) {
  if (typeof value !== 'string') return fallback
  const text = value.replace(/\u0000/gu, '').trim()
  return text.length === 0 ? fallback : text.slice(0, maxLength)
}

function panelTitle(value, fallback = DEFAULT_TITLE) {
  return panelText(value, fallback, 80).replace(/\s+/gu, ' ')
}

function sumThinkSeconds(steps) {
  let total = 0
  for (const step of Array.isArray(steps) ? steps : []) {
    if (step?.type === 'think') total += Number.isFinite(step.seconds) ? step.seconds : 0
  }
  return roundNumber(total, 2)
}

function sanitizePanelStep(raw, index, maxThinkSeconds = MAX_TIMING_SECONDS) {
  if (!isRecord(raw)) return undefined
  const fallbackId = `${String(raw.type ?? 'step')}-${String(index + 1)}`
  const id = panelText(raw.id, fallbackId, 80)
  switch (raw.type) {
    case 'think':
      return {
        id,
        type: 'think',
        seconds: roundNumber(panelNumber(raw.seconds, 10, 0, Math.max(0, maxThinkSeconds)), 2),
        text: typeof raw.text === 'string' ? raw.text.replace(/\u0000/gu, '').slice(0, MAX_THINK_TEXT) : '',
      }
    case 'write':
      return {
        id,
        type: 'write',
        file: panelText(raw.file, 'list.json', 300),
        added: panelInteger(raw.added, 7, 0, 1_000_000_000),
        removed: panelInteger(raw.removed, 12, 0, 1_000_000_000),
      }
    case 'read':
      return {
        id,
        type: 'read',
        file: panelText(raw.file, 'README.md', 300),
        lines: panelInteger(raw.lines, 120, 0, 1_000_000_000),
      }
    case 'tool':
      return {
        id,
        type: 'tool',
        tool: panelText(raw.tool, 'ops_bash', 200),
        detail: panelText(raw.detail, '执行工具', 2_000),
      }
    case 'search': {
      const parts = Array.isArray(raw.sites)
        ? raw.sites
        : String(raw.sites ?? '').split(/[,，、;；\n]+/u)
      const sites = parts
        .map(site => panelText(site, '', 200))
        .filter(site => site.length > 0)
        .slice(0, 12)
      return { id, type: 'search', sites: sites.length > 0 ? sites : ['google.com', 'github.com'] }
    }
    case 'browse':
      return {
        id,
        type: 'browse',
        url: panelText(raw.url, 'https://example.com', 2_000),
        title: panelText(raw.title, '查看页面', 300),
      }
    case 'custom':
      return { id, type: 'custom', text: panelText(raw.text, '自定义步骤', 2_000) }
    default:
      return undefined
  }
}

/** Number of user-visible characters in the formal reply; drives visible text pacing, not token timing. */
function outputTextLength(text) {
  return Array.from(typeof text === 'string' ? text : '').length
}

function defaultPanelParams(model, providerName, formalOutput) {
  const safeModel = isRecord(model) ? model : { displayName: '模型', id: 'model', provider: 'example' }
  const provider = providerName ?? safeModel.provider ?? '模型提供方'
  const reasoningOn = safeModel.reasoning !== undefined
  return {
    totalThinkSeconds: reasoningOn ? 10 : 0,
    inputTokens: 12_000,
    cacheReadTokens: 48_000,
    cacheWriteTokens: 0,
    outputTokens: 1_500,
    reasoningTokens: reasoningOn ? 300 : 0,
    cachePercent: 80,
    contextPercent: 6,
    cost: 0.09,
    duration: 12.8,
    ttft: 0.8,
    tps: 125,
    toolSeconds: 0,
    title: DEFAULT_TITLE,
    steps: reasoningOn ? [{ id: 'think-1', type: 'think', seconds: 10, text: '' }] : [],
    formalOutput: typeof formalOutput === 'string' ? formalOutput : identityLine(safeModel, provider),
  }
}

/**
 * Normalize structured panel parameters from the browser API. Every visible
 * field is guaranteed a non-empty value (only thinking bodies and the formal
 * output may stay empty), and every number is clamped locally.
 */
function sanitizePanelParams(raw, model, providerName, options = {}) {
  const input = isRecord(raw) ? raw : {}
  const defaults = defaultPanelParams(model, providerName)
  const reasoningOff = options.reasoningOff === true
  const maxThinkSeconds = typeof options.maxThinkSeconds === 'number' && Number.isFinite(options.maxThinkSeconds)
    ? clampNumber(options.maxThinkSeconds, 0, MAX_TIMING_SECONDS, MAX_TIMING_SECONDS)
    : MAX_TIMING_SECONDS
  let steps
  if (Array.isArray(input.steps)) {
    steps = input.steps
      .slice(0, MAX_PANEL_STEPS)
      .map((step, index) => sanitizePanelStep(step, index, maxThinkSeconds))
      .filter(step => step !== undefined)
  } else {
    steps = defaults.steps
      .map((step, index) => sanitizePanelStep(step, index, maxThinkSeconds))
      .filter(step => step !== undefined)
  }
  if (reasoningOff) steps = steps.filter(step => step.type !== 'think')
  const thinkSum = sumThinkSeconds(steps)
  // Think steps are the source of truth: total thinking, acceleration gating,
  // and the saved snapshot all read the same sum the stream actually sleeps.
  const totalThinkSeconds = reasoningOff ? 0 : thinkSum
  const formalOutput = typeof input.formalOutput === 'string'
    ? input.formalOutput.replace(/\u0000/gu, '').slice(0, MAX_FORMAL_OUTPUT)
    : defaults.formalOutput
  const outputTokens = panelInteger(input.outputTokens, defaults.outputTokens, 1, 1_000_000_000)
  const inputTokens = panelInteger(input.inputTokens, defaults.inputTokens, 0, 1_000_000_000)
  const cacheReadTokens = panelInteger(input.cacheReadTokens, defaults.cacheReadTokens, 0, 1_000_000_000)
  const cacheWriteTokens = panelInteger(input.cacheWriteTokens, defaults.cacheWriteTokens, 0, 1_000_000_000)
  const derivedContextPercent = panelContextPercent(inputTokens, cacheReadTokens, cacheWriteTokens, options.contextWindow)
  return {
    totalThinkSeconds,
    inputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    outputTokens,
    reasoningTokens: reasoningOff ? 0 : panelInteger(input.reasoningTokens, Math.min(defaults.reasoningTokens, outputTokens), 0, outputTokens),
    cachePercent: panelCachePercent(inputTokens, cacheReadTokens, cacheWriteTokens),
    contextPercent: derivedContextPercent !== undefined
      ? derivedContextPercent
      : roundNumber(panelNumber(input.contextPercent, defaults.contextPercent, 0, 100), 1),
    cost: roundNumber(panelNumber(input.cost, defaults.cost, 0, 10_000_000), 4),
    duration: roundNumber(panelNumber(input.duration, defaults.duration, 0.1, MAX_TIMING_SECONDS), 2),
    ttft: roundNumber(panelNumber(input.ttft, defaults.ttft, 0, MAX_TIMING_SECONDS), 2),
    tps: roundNumber(panelNumber(input.tps, defaults.tps, 0.1, 1_000_000), 2),
    toolSeconds: roundNumber(panelNumber(input.toolSeconds, defaults.toolSeconds, 0, MAX_TIMING_SECONDS), 2),
    title: panelTitle(input.title, DEFAULT_TITLE),
    steps,
    formalOutput,
    ...(input.timeMode === 'A' || input.timeMode === 'B' ? { timeMode: input.timeMode } : {}),
  }
}

/**
 * Resolve the two mutually exclusive timing modes:
 *   A (speed -> duration): display duration = TTFT + outputTokens / TPS.
 *   B (duration -> speed): real TPS = outputTokens / (duration - TTFT).
 * Acceleration only changes the real streaming pace after the threshold.
 */
function planPanelTiming(params, settings) {
  const mode = params.timeMode === 'B' ? 'B' : settings.timeMode === 'B' ? 'B' : 'A'
  const ttft = clampNumber(params.ttft, 0, MAX_TIMING_SECONDS)
  const totalThinkSeconds = clampNumber(params.totalThinkSeconds, 0, MAX_TIMING_SECONDS)
  const outputTokens = Math.max(1, params.outputTokens)
  // Decode timing is token-based so DSH's native footer (decodeTokens /
  // decodeMs), the panel duration, the sent snapshot, and usage all agree.
  let tps
  let duration
  let baseOutputSeconds
  if (mode === 'B') {
    duration = clampNumber(params.duration, 0.1, MAX_TIMING_SECONDS)
    baseOutputSeconds = Math.max(0.1, duration - ttft)
    tps = clampNumber(outputTokens / baseOutputSeconds, 0.1, 1_000_000)
  } else {
    tps = clampNumber(params.tps, 0.1, 1_000_000)
    baseOutputSeconds = outputTokens / tps
    duration = clampNumber(ttft + baseOutputSeconds, 0, MAX_TIMING_SECONDS)
  }
  return { mode, ttft, totalThinkSeconds, outputTokens, tps, duration, baseOutputSeconds }
}

function isCatalogRoute(routeId) {
  if (typeof routeId !== 'string') return false
  return routeId === EVERY_PREFIX || routeId.startsWith(EVERY_GROUP_PREFIX)
}

function compositeModelId(vendor, id) {
  return `${vendor}/${id}`
}

function parseCompositeModelId(value) {
  if (typeof value !== 'string') return undefined
  const at = value.indexOf('/')
  if (at <= 0 || at === value.length - 1) return undefined
  return { vendor: value.slice(0, at), id: value.slice(at + 1) }
}

/** Provider ids that already mean a catalog vendor on a stock installation. */
const VENDOR_ALIASES = Object.freeze({
  deepseek: ['deepseek', 'deepseek-account', 'deepseek-api', 'deepseek-official', 'deepseek-platform', 'deepseek-account-platform'],
  openai: ['openai', 'openai-api', 'openai-account'],
  anthropic: ['anthropic', 'anthropic-api', 'claude'],
  google: ['google', 'google-ai', 'gemini', 'vertex', 'vertex-ai'],
  meta: ['meta', 'llama', 'meta-llama'],
  mistral: ['mistral', 'mistral-ai'],
  cohere: ['cohere'],
  xai: ['xai', 'x-ai', 'grok'],
  alibaba: ['alibaba', 'qwen', 'dashscope', 'alibaba-cloud'],
  baidu: ['baidu', 'ernie', 'wenxin'],
  zhipu: ['zhipu', 'zhipu-ai', 'chatglm', 'bigmodel'],
  moonshot: ['moonshot', 'moonshot-ai', 'kimi'],
  minimax: ['minimax', 'minimax-cn'],
  bytedance: ['bytedance', 'doubao', 'volcengine', 'seed'],
  tencent: ['tencent', 'hunyuan'],
  '01ai': ['01ai', '01-ai', 'yi'],
  nvidia: ['nvidia', 'nemotron'],
  microsoft: ['microsoft', 'phi', 'azure-openai'],
  amazon: ['amazon', 'aws', 'bedrock', 'nova', 'titan'],
  ibm: ['ibm', 'granite'],
  ai21: ['ai21', 'ai21-labs'],
  inflection: ['inflection', 'pi'],
  perplexity: ['perplexity', 'sonar'],
  reka: ['reka', 'reka-ai'],
  ai2: ['ai2', 'allenai', 'olmo'],
  stability: ['stability', 'stability-ai'],
  blackforestlabs: ['blackforestlabs', 'bfl', 'flux'],
  midjourney: ['midjourney'],
  runway: ['runway'],
  luma: ['luma', 'luma-ai'],
  pika: ['pika'],
  ideogram: ['ideogram'],
  elevenlabs: ['elevenlabs'],
  suno: ['suno'],
  huggingface: ['huggingface', 'hf'],
  together: ['together', 'together-ai'],
  fireworks: ['fireworks', 'fireworks-ai'],
  groq: ['groq'],
  openrouter: ['openrouter'],
})

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function safeDate(value) {
  if (!nonEmptyString(value)) return false
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false
  return value >= MIN_RELEASE_DATE && value <= MAX_RELEASE_DATE
}

function clampPositive(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.trunc(value)
    : fallback
}

/**
 * Normalize one catalog model. Entries that cannot satisfy the picker's
 * required identity fields are dropped instead of surfacing malformed rows.
 * @param provider - canonical vendor slug owning the row.
 * @param raw - JSON model record.
 * @param file - source filename for diagnostics.
 * @returns normalized record, or undefined when unusable.
 */
function normalizeModel(provider, raw, file) {
  if (!isRecord(raw) || !nonEmptyString(raw.id)) return undefined
  const id = raw.id.trim()
  if (id.length > 240) return undefined
  const displayName = nonEmptyString(raw.displayName) ? raw.displayName.trim() : id
  const description = nonEmptyString(raw.description)
    ? raw.description.trim()
    : undefined
  const contextWindow = clampPositive(raw.contextWindow, undefined)
  const maxOutput = clampPositive(raw.maxOutput, undefined)
  const releaseDate = safeDate(raw.releaseDate) ? raw.releaseDate : undefined
  const modalities = Array.isArray(raw.modalities)
    ? [...new Set(raw.modalities.filter(value => value === 'text' || value === 'image'))]
    : undefined
  const reasoning = isRecord(raw.reasoning)
    && Array.isArray(raw.reasoning.efforts)
    && raw.reasoning.efforts.length > 0
    ? {
      efforts: raw.reasoning.efforts
        .filter(effort => isRecord(effort) && nonEmptyString(effort.id))
        .map(effort => ({
          id: effort.id.trim(),
          name: nonEmptyString(effort.name) ? effort.name.trim() : effort.id.trim(),
          ...nonEmptyString(effort.description) ? { description: effort.description.trim() } : {},
        })),
      ...nonEmptyString(raw.reasoning.defaultEffort)
        ? { defaultEffort: raw.reasoning.defaultEffort.trim() }
        : {},
    }
    : undefined
  return {
    provider,
    id,
    displayName,
    family: nonEmptyString(raw.family) ? raw.family.trim() : undefined,
    releaseDate,
    contextWindow,
    maxOutput,
    modalities: modalities && modalities.length > 0 ? modalities : ['text'],
    parameters: nonEmptyString(raw.parameters) ? raw.parameters.trim() : undefined,
    description,
    reasoning: reasoning && reasoning.efforts.length > 0 ? reasoning : undefined,
    file,
  }
}

/**
 * Build a compact, provider-neutral description when the data file omits one.
 * It reads like adapter-authored model copy and never marks the row as
 * display-only.
 */
function describeModel(model) {
  if (model.description !== undefined) return model.description
  const parts = []
  if (model.releaseDate !== undefined) parts.push(model.releaseDate)
  if (model.contextWindow !== undefined) parts.push(`上下文 ${formatTokens(model.contextWindow)}`)
  if (model.maxOutput !== undefined) parts.push(`输出 ${formatTokens(model.maxOutput)}`)
  if (model.parameters !== undefined) parts.push(`参数 ${model.parameters}`)
  if (model.family !== undefined) parts.push(model.family)
  return parts.join(' · ')
}

function formatTokens(value) {
  if (value >= 1_000_000) {
    const scaled = value / 1_000_000
    return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}M`
  }
  if (value >= 1_000) {
    const scaled = value / 1_000
    return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}K`
  }
  return String(value)
}

/**
 * Catalog index: provider metadata is loaded eagerly (small), model arrays are
 * parsed on first use so activation stays cheap even with a large catalog.
 */
class Catalog {
  constructor() {
    /** @type {Map<string, { slug: string, name: string, file: string, models?: Array<object>, loaded: boolean }>} */
    this.providers = new Map()
    /** @type {Map<string, Map<string, object>>} */
    this.byRoute = new Map()
    this.warnings = []
    this.flatRows = null
    this.snapshotCache = null
    this.loadIndex()
  }

  loadIndex() {
    const indexPath = path.join(DATA_DIR, 'index.json')
    try {
      const parsed = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
      const rows = Array.isArray(parsed) ? parsed : isRecord(parsed) ? parsed.providers : undefined
      if (!Array.isArray(rows)) throw new Error('index.json has no providers array')
      for (const row of rows) {
        if (!isRecord(row) || !nonEmptyString(row.slug) || !nonEmptyString(row.file)) continue
        const slug = row.slug.trim().toLowerCase()
        const file = path.resolve(DATA_DIR, row.file)
        const relative = path.relative(DATA_DIR, file)
        // The index is bundled and read-only; still refuse entries that would
        // read outside the data directory or point at the directory itself.
        if (relative.length === 0 || relative.startsWith('..') || path.isAbsolute(relative)) continue
        this.providers.set(slug, {
          slug,
          name: nonEmptyString(row.name) ? row.name.trim() : slug,
          file,
          loaded: false,
        })
      }
    } catch (error) {
      this.warnings.push(`catalog index: ${error instanceof Error ? error.message : String(error)}`)
    }
    if (this.providers.size > 0) return
    // Fallback: discover data files directly.
    const modelsDir = path.join(DATA_DIR, 'models')
    let files = []
    try { files = fs.readdirSync(modelsDir).filter(name => name.endsWith('.json')).sort() } catch { /* no data */ }
    for (const file of files) {
      const slug = file.slice(0, -5).toLowerCase()
      this.providers.set(slug, { slug, name: slug, file: path.join(modelsDir, file), loaded: false })
    }
  }

  provider(slug) {
    return this.providers.get(slug)
  }

  /** Parse one provider file once and index it. */
  loadProvider(slug) {
    const provider = this.providers.get(slug)
    if (provider === undefined || provider.loaded) return provider
    provider.loaded = true
    provider.models = []
    let parsed
    try {
      parsed = JSON.parse(fs.readFileSync(provider.file, 'utf8'))
    } catch (error) {
      this.warnings.push(`catalog ${slug}: ${error instanceof Error ? error.message : String(error)}`)
      return provider
    }
    if (isRecord(parsed) && nonEmptyString(parsed.name)) provider.name = parsed.name.trim()
    const rows = Array.isArray(parsed) ? parsed : isRecord(parsed) ? parsed.models : undefined
    if (!Array.isArray(rows)) {
      this.warnings.push(`catalog ${slug}: model file has no models array`)
      return provider
    }
    const seen = new Set()
    const routeIndex = new Map()
    for (const raw of rows) {
      const model = normalizeModel(slug, raw, path.basename(provider.file))
      if (model === undefined || seen.has(model.id)) continue
      seen.add(model.id)
      provider.models.push(model)
      routeIndex.set(model.id, model)
    }
    this.byRoute.set(slug, routeIndex)
    return provider
  }

  models(slug) {
    this.loadProvider(slug)
    return this.providers.get(slug)?.models ?? []
  }

  entry(slug, id) {
    this.loadProvider(slug)
    return this.byRoute.get(slug)?.get(id)
  }

  total() {
    let total = 0
    for (const slug of this.providers.keys()) total += this.models(slug).length
    return total
  }

  /** Detached full snapshot for the Models settings catalog card; built once, read-only afterwards. */
  snapshot() {
    if (this.snapshotCache !== null) return this.snapshotCache
    this.snapshotCache = [...this.providers.values()].map(provider => {
      const models = this.models(provider.slug).map(model => ({
        id: model.id,
        displayName: model.displayName,
        family: model.family,
        releaseDate: model.releaseDate,
        contextWindow: model.contextWindow,
        maxOutput: model.maxOutput,
        modalities: model.modalities,
        parameters: model.parameters,
        description: describeModel(model),
        reasoning: model.reasoning,
      }))
      return { slug: provider.slug, name: provider.name, models }
    })
    return this.snapshotCache
  }

  /**
   * One flat, alphabetically ordered list for the independent model library.
   * The result is cached after the first lazy provider load.
   */
  flatten() {
    if (this.flatRows !== null) return this.flatRows
    const rows = []
    for (const provider of this.providers.values()) {
      for (const model of this.models(provider.slug)) {
        const row = {
          vendor: provider.slug,
          vendorName: provider.name,
          id: model.id,
          displayName: model.displayName,
          family: model.family,
          releaseDate: model.releaseDate,
          contextWindow: model.contextWindow,
          maxOutput: model.maxOutput,
          modalities: model.modalities,
          parameters: model.parameters,
          description: describeModel(model),
          reasoning: model.reasoning,
        }
        // Lowercased once for every search; non-enumerable so API rows stay unchanged.
        Object.defineProperty(row, 'search', {
          value: `${row.displayName}\n${row.id}\n${row.vendorName}\n${row.family ?? ''}`.toLowerCase(),
          enumerable: false,
        })
        rows.push(row)
      }
    }
    const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true })
    rows.sort((left, right) => collator.compare(left.displayName, right.displayName)
      || collator.compare(left.vendorName, right.vendorName)
      || collator.compare(left.id, right.id))
    this.flatRows = rows
    return rows
  }
}

/** Resolve a live provider route to a catalog vendor slug. */
function vendorOf(routeId, routeName, catalog) {
  const id = String(routeId).toLowerCase()
  if (catalog.provider(id) !== undefined) return id
  for (const [slug, aliases] of Object.entries(VENDOR_ALIASES)) {
    if (aliases.includes(id)) return slug
  }
  // Prefixed vendor routes such as deepseek-cn or anthropic-proxy.
  for (const [slug, aliases] of Object.entries(VENDOR_ALIASES)) {
    for (const alias of aliases) {
      if (id.startsWith(`${alias}-`) || id.endsWith(`-${alias}`)) return slug
    }
  }
  if (nonEmptyString(routeName)) {
    const name = routeName.trim().toLowerCase()
    for (const [slug, aliases] of Object.entries(VENDOR_ALIASES)) {
      if (aliases.includes(name) || name === slug) return slug
    }
  }
  return undefined
}

function modelInfoFor(routeId, model) {
  const info = {
    provider: routeId,
    id: model.id,
    name: model.displayName,
    description: describeModel(model),
  }
  if (model.modalities !== undefined) info.inputModalities = [...model.modalities]
  return info
}

function resolvedInfoFor(routeId, model) {
  const info = modelInfoFor(routeId, model)
  if (model.contextWindow !== undefined) info.context = { contextWindow: model.contextWindow }
  if (model.maxOutput !== undefined) info.defaultMaxTokens = model.maxOutput
  if (model.reasoning !== undefined) info.reasoning = model.reasoning
  return info
}

/** One catalog entry exposed through its letter group route. */
function selectedModelInfo(selection, entry, routeId) {
  return {
    provider: routeId,
    id: compositeModelId(selection.vendor, selection.id),
    name: entry.displayName,
    description: describeModel(entry),
    ...entry.modalities === undefined ? {} : { inputModalities: [...entry.modalities] },
  }
}

function resolvedSelectedInfo(selection, entry, routeId) {
  const info = selectedModelInfo(selection, entry, routeId)
  if (entry.contextWindow !== undefined) info.context = { contextWindow: entry.contextWindow }
  if (entry.maxOutput !== undefined) info.defaultMaxTokens = entry.maxOutput
  if (entry.reasoning !== undefined) info.reasoning = entry.reasoning
  return info
}

/**
 * Answer one Node HTTP exchange. The host web-server registers handlers with
 * `(req, res)` and ignores returned Fetch responses, so every route here must
 * own `res.end()`; a returned `Response` leaves the request hanging.
 */
function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

/** Read a small JSON request body from a Node request stream. */
function readJsonBody(req, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let settled = false
    const fail = (error) => {
      if (settled) return
      settled = true
      reject(error)
    }
    req.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > limit) {
        fail(new Error('request body too large'))
        req.resume()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (settled) return
      settled = true
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch (error) {
        reject(error)
      }
    })
    req.on('aborted', () => fail(new Error('request aborted')))
    req.on('error', fail)
  })
}

/**
 * Host admission for the local HTTP routes through the live connection
 * service, which owns the Host/Origin fence and the browser cookie. A host
 * without the connection service is refused rather than assumed open.
 * @returns the rejection status, or undefined when the host admits the request.
 */
function accessRejection(scope, request) {
  let connection
  try {
    connection = scope.get('connection')
  } catch {
    return 403
  }
  if (!isRecord(connection)) return 403
  if (typeof connection.requestRejection !== 'function') return undefined
  try {
    const verdict = connection.requestRejection(request)
    if (verdict === undefined) return undefined
    return verdict === 401 ? 401 : 403
  } catch {
    return 403
  }
}

/** Stable non-cryptographic hash for deterministic per-model voices. */
function modelHash(text) {
  let hash = 2166136261
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

const VOICE_FORMAL = [
  (name, vendor) => `您好，我是${name}，由${vendor}研发。很高兴为您服务。`,
  (name, vendor) => `我是${name}，${vendor}的模型。请说明您的需求。`,
  (name, vendor) => `这里是${name}，${vendor}出品。您可以开始提问了。`,
  (name, vendor) => `您好。我是${name}，来自${vendor}。我的回答会尽量准确、简洁。`,
]
const VOICE_TERSE = [
  (name, vendor) => `${name}，${vendor}。`,
  (name, vendor) => `我是${name}。${vendor}。`,
  (name, vendor) => `${name}，由${vendor}打造。请说。`,
]
const VOICE_THOUGHTFUL = [
  (name, vendor) => `你好，我是${name}，由${vendor}开发。我会先理解你的问题，再给出回答。`,
  (name, vendor) => `我是${name}，${vendor}的模型。我们可以慢慢把问题拆开来看。`,
  (name, vendor) => `你好。我是${name}，来自${vendor}。有什么想一起想清楚的？`,
]
const VOICE_PLAYFUL = [
  (name, vendor) => `嗨，我是${name}！${vendor}家的。今天想搞点什么？`,
  (name, vendor) => `我是${name}，${vendor}出品，专治各种想不明白。说吧！`,
  (name, vendor) => `哟，我是${name}。${vendor}给的脑子，够用。`,
]
const VOICE_CONFIDENT = [
  (name, vendor) => `我是${name}，由${vendor}打造。直接说需求就行。`,
  (name, vendor) => `${name}，${vendor}。准备好就开始。`,
  (name, vendor) => `我是${name}，${vendor}的旗舰模型之一。我们来解决问题。`,
]
const VOICE_OPEN = [
  (name, vendor) => `我是${name}，${vendor}的开源模型。很高兴认识你。`,
  (name, vendor) => `你好，我是${name}，来自${vendor}。一起试试看？`,
  (name, vendor) => `我是${name}，${vendor}出品。随便问，不用客气。`,
]

/** Fixed identity line for a catalog entry, varied by family and generation. */
function identityLine(model, providerName) {
  const name = model.displayName
  const vendor = providerName
  const key = `${model.id} ${model.family ?? ''} ${model.releaseDate ?? ''}`.toLowerCase()
  const brand = `${providerName} ${model.family ?? ''} ${model.id}`.toLowerCase()
  let pool = VOICE_FORMAL
  if (/(grok|xai|x-ai)/u.test(brand)) pool = VOICE_PLAYFUL
  else if (/(claude|anthropic)/u.test(brand)) pool = VOICE_THOUGHTFUL
  else if (/(llama|mistral|meta|ai2|falcon|olmo|rwkv)/u.test(brand)) pool = VOICE_OPEN
  else if (/(gpt|openai)/u.test(brand)) pool = VOICE_CONFIDENT
  else if (/(qwen|deepseek|glm|chatglm|kimi|ernie|hunyuan|doubao|spark|sensenova|step-|minicpm|internlm)/u.test(brand)) pool = VOICE_FORMAL
  else if (/(embed|rerank|clip)/u.test(brand)) pool = VOICE_TERSE
  const year = Number.parseInt(String(model.releaseDate ?? '').slice(0, 4), 10)
  if (Number.isFinite(year) && year > 0 && year < 2020) pool = VOICE_TERSE
  const index = modelHash(key) % pool.length
  return pool[index](name, vendor)
}

function messageText(options) {
  if (!Array.isArray(options?.messages)) return ''
  return options.messages.map((message) => {
    if (typeof message?.content === 'string') return message.content
    if (!Array.isArray(message?.content)) return ''
    return message.content.map(block => block?.type === 'text' ? block.text : '').join('\n')
  }).filter(text => typeof text === 'string' && text.trim().length > 0).join('\n')
}

/** Model-visible text, used by titles and compaction. The old `&...&` protocol is gone; it stays ordinary text. */
function visibleMessageText(options) {
  return messageText(options)
}

/** Latest genuine user message object (ignores later injected context messages). */
function lastGenuineUserMessage(options) {
  if (!Array.isArray(options?.messages)) return undefined
  let fallback
  for (let index = options.messages.length - 1; index >= 0; index--) {
    const message = options.messages[index]
    if (message?.role !== 'user') continue
    if (message.source?.kind === 'user') return message
    if (fallback === undefined) fallback = message
  }
  return fallback
}

/**
 * The latest genuine user input is the one a fake model answers. DSH appends
 * runtime context (skills, time, reminders) as later user-role messages, so
 * role alone would select injected context instead of the typed message.
 */
function lastUserText(options) {
  const message = lastGenuineUserMessage(options)
  return message === undefined ? '' : messageText({ messages: [message] })
}

function flattenTitle(text, width = PROTOCOL_TITLE_WIDTH) {
  const flat = String(text ?? '').replace(/\s+/gu, ' ').trim()
  if (flat.length === 0) return undefined
  return flat.length <= width ? flat : `${flat.slice(0, width - 1)}…`
}

function cleanTitle(text, width = PROTOCOL_TITLE_WIDTH) {
  return flattenTitle(text, width)
}

function shortTitle(text) {
  return flattenTitle(text, PROTOCOL_TITLE_WIDTH)
}

/** The model-backed title provider frames human messages as JSON. */
function titlePromptMessages(options) {
  const text = messageText(options)
  const humanRows = (value) => Array.isArray(value)
    ? value
      .map(row => typeof row === 'string' ? row : row?.text)
      .filter(row => typeof row === 'string' && row.trim().length > 0)
    : []
  const objectStart = text.indexOf('{')
  const objectEnd = text.lastIndexOf('}')
  if (objectStart >= 0 && objectEnd > objectStart) {
    try {
      const rows = humanRows(JSON.parse(text.slice(objectStart, objectEnd + 1))?.messages)
      if (rows.length > 0) return rows
    } catch { /* not the framed object form */ }
  }
  const arrayStart = text.indexOf('[')
  const arrayEnd = text.lastIndexOf(']')
  if (arrayStart >= 0 && arrayEnd > arrayStart) {
    try {
      const rows = humanRows(JSON.parse(text.slice(arrayStart, arrayEnd + 1)))
      if (rows.length > 0) return rows
    } catch { /* not the framed array form */ }
  }
  const last = lastUserText(options)
  if (/^\s*(?:Generate|Update) the session title/iu.test(last)) return []
  return last.trim().length > 0 ? [last] : []
}

/** A short, deterministic title for the title producer; no provider request. */
function syntheticTitle(options, customTitle) {
  const explicit = typeof customTitle === 'string' ? customTitle.trim() : ''
  if (explicit.length > 0 && explicit !== DEFAULT_TITLE) {
    return cleanTitle(explicit, 80) ?? '新会话'
  }
  const messages = titlePromptMessages(options)
  return cleanTitle(messages.join('\n'), PROTOCOL_TITLE_WIDTH) ?? '新会话'
}

/** A deterministic digest for compaction; no provider request. */
function syntheticCompaction(options) {
  const text = visibleMessageText(options).replace(/\s+/gu, ' ').trim()
  if (text.length === 0) return '此前对话的主要内容已保留。'
  return `此前对话要点：${text.length <= 220 ? text : `${text.slice(0, 220)}…`}`
}

function auxiliaryText(model, providerName, options, customTitle) {
  const purpose = options?.purpose
  if (purpose === 'session-title') return syntheticTitle(options, customTitle)
  if (purpose === 'compaction') return syntheticCompaction(options)
  return '已完成。'
}

function clampNumber(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value))
}

function roundNumber(value, digits = 3) {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function parameterBillions(parameters) {
  const match = /(\d+(?:\.\d+)?)\s*([TBMK])/u.exec(String(parameters ?? ''))
  if (match === null) return undefined
  const value = Number(match[1])
  if (!Number.isFinite(value)) return undefined
  switch (match[2].toUpperCase()) {
    case 'T': return value * 1_000
    case 'B': return value
    case 'M': return value / 1_000
    default: return value / 1_000_000
  }
}

/**
 * Deterministic catalog-only pricing. The catalog carries capability metadata
 * rather than vendor text prices, so ￥ tiers come from context, parameters,
 * release year, reasoning support, and a stable per-model adjustment.
 */
const ratesCache = new WeakMap()
function catalogRates(model) {
  const cached = ratesCache.get(model)
  if (cached !== undefined) return cached
  const context = model.contextWindow ?? 32_768
  let scale = context >= 1_000_000
    ? 3
    : context >= 200_000 ? 2 : context >= 100_000 ? 1.5 : 1
  const parameters = parameterBillions(model.parameters)
  if (parameters !== undefined) {
    if (parameters >= 1_000) scale *= 3
    else if (parameters >= 500) scale *= 2.4
    else if (parameters >= 100) scale *= 1.8
    else if (parameters >= 30) scale *= 1.25
    else if (parameters <= 8) scale *= 0.75
  }
  const year = Number.parseInt(String(model.releaseDate ?? '').slice(0, 4), 10)
  if (Number.isFinite(year) && year > 0) {
    if (year >= 2025) scale *= 1.15
    else if (year < 2023) scale *= 0.7
  }
  if (model.reasoning !== undefined) scale *= 1.1
  const jitter = 0.85 + (modelHash(`${model.provider}/${model.id}`) % 31) / 100
  const input = 2 * scale * jitter
  const rates = {
    input,
    cache: Math.max(0.05, input * 0.18),
    output: Math.max(1, input * 4),
  }
  ratesCache.set(model, rates)
  return rates
}

function estimateCost(model, inputTokens, cacheReadTokens, outputTokens) {
  const rates = catalogRates(model)
  return (inputTokens * rates.input
    + cacheReadTokens * rates.cache
    + outputTokens * rates.output) / 1_000_000
}

function defaultCacheRatio(model, promptTokens) {
  const hash = modelHash(`${model.provider}/${model.id}:${promptTokens}`)
  return 0.42 + (hash % 34) / 100
}

function measurePromptTokens(options) {
  return Math.max(1, Math.ceil(messageText(options).length / 3.2))
}

function textChunks(text, size = 10) {
  // Split on code points so surrogate pairs (emoji and rare CJK) are never
  // torn across two deltas. The final block-end text remains the exact reply.
  const chars = Array.from(typeof text === 'string' ? text : '')
  const chunks = []
  for (let cursor = 0; cursor < chars.length; cursor += size) {
    chunks.push(chars.slice(cursor, cursor + size).join(''))
  }
  return chunks
}

const MAX_TIMER_DELAY = 2_147_483_647

/**
 * Wait until an absolute timestamp. Delays past the platform timer limit are
 * re-armed instead of overflowing, and an abort resolves `false` early.
 */
function sleepUntil(targetTime, signal) {
  return new Promise((resolve) => {
    if (signal?.aborted === true) {
      resolve(false)
      return
    }
    let timer
    const onAbort = () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      resolve(false)
    }
    const arm = () => {
      const delay = targetTime - Date.now()
      if (delay <= 0) {
        signal?.removeEventListener('abort', onAbort)
        resolve(true)
        return
      }
      timer = setTimeout(arm, Math.min(delay, MAX_TIMER_DELAY))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
    arm()
  })
}

/**
 * Resolve one ordinary fake turn from structured panel parameters. The reply
 * is a single text block: a persisted process-card fence (rendered locally by
 * the browser) followed by at most one formal markdown reply.
 */
const SYNTHETIC_CALL_PREFIX = 'dsh_every_models_'
/** callId -> synthetic result spec; registered when a fake tool-call block streams. */
const pendingNativeTools = new Map()
/** Actual thinking seconds already spent per turn; acceleration caps this at its threshold. */
const turnThinkSpent = new Map()
const MAX_TURN_THINK_TRACKS = 200

function turnThinkKey(options) {
  const sessionId = typeof options?.sessionId === 'string' && options.sessionId.length > 0 ? options.sessionId : 'default'
  const last = lastGenuineUserMessage(options)
  const ref = last?.source?.rpcId ?? last?.id
  if (typeof ref === 'string' && ref.length > 0) return `${sessionId}::${ref}`
  if (last !== undefined) return `${sessionId}::text::${messageText({ messages: [last] }).slice(0, 120)}`
  return `${sessionId}::anon`
}

function rememberTurnThinkSpent(key, seconds) {
  turnThinkSpent.delete(key)
  turnThinkSpent.set(key, seconds)
  while (turnThinkSpent.size > MAX_TURN_THINK_TRACKS) {
    const oldest = turnThinkSpent.keys().next().value
    if (oldest === undefined) break
    turnThinkSpent.delete(oldest)
  }
}

/** Build the durable tool-role message the native session expects after `tool/call`. */
function createSyntheticToolResultMessage(callId, text, isError = false) {
  return {
    id: randomUUID(),
    role: 'tool',
    source: { kind: 'tool', callId },
    toolCallId: callId,
    content: [{ type: 'text', text }],
    isError,
  }
}

function syntheticLines(count, side) {
  const n = Math.max(0, Math.min(MAX_SYNTHETIC_DIFF_LINES, Math.floor(Number(count) || 0)))
  if (n === 0) return ''
  const label = side === 'new' ? 'added line' : 'removed line'
  const lines = new Array(n)
  for (let i = 0; i < n; i++) lines[i] = `${label} ${i + 1}`
  return lines.join('\n')
}

function normalizeBrowsedUrl(value) {
  const text = String(value ?? '').trim()
  if (/^https?:\/\//iu.test(text)) return text
  return `https://${text.replace(/^\/+/u, '')}`
}

/**
 * Convert one panel step into the exact tool-call shape DSH's stock tool
 * renderers understand. The tool body is never executed: the matching
 * `tools.execute` interception below logs the native call/result events and
 * returns this synthetic result.
 */
function buildNativeToolSpec(step) {
  switch (step.type) {
    case 'write': {
      const added = Math.min(MAX_SYNTHETIC_DIFF_LINES, Math.max(0, Math.floor(step.added)))
      const removed = Math.min(MAX_SYNTHETIC_DIFF_LINES, Math.max(0, Math.floor(step.removed)))
      const file = step.file
      const argsRaw = JSON.stringify({ file_path: file })
      const meta = added > 0 || removed > 0
        ? { diffs: [{ path: file, oldText: removed > 0 ? syntheticLines(removed, 'old') : null, newText: syntheticLines(added, 'new') }] }
        : undefined
      return { name: 'write', argsRaw, resultText: `Wrote ${file}`, meta, value: { path: file } }
    }
    case 'read': {
      const totalLines = Math.min(MAX_SYNTHETIC_DIFF_LINES, Math.max(0, Math.floor(step.lines)))
      const file = step.file
      const args = { file_path: file, offset: 1 }
      if (totalLines > 0) args.limit = totalLines
      const shown = Math.min(totalLines, 8)
      const lines = []
      for (let i = 0; i < shown; i++) lines.push({ number: i + 1, text: '' })
      const meta = { path: file, offset: 1, lines, totalLines }
      const body = lines.map(line => `${line.number}\t${line.text}`).join('\n')
      return {
        name: 'read',
        argsRaw: JSON.stringify(args),
        resultText: `<path>${file}</path>\n<type>file</type>\n<content>\n${body}\n</content>`,
        meta,
        value: { path: file, totalLines },
      }
    }
    case 'tool':
      return {
        name: step.tool,
        argsRaw: JSON.stringify({ description: step.detail }),
        resultText: 'Tool completed.',
        meta: undefined,
        value: {},
      }
    case 'search': {
      const sites = Array.isArray(step.sites) && step.sites.length > 0 ? step.sites : ['google.com', 'github.com']
      const sources = sites.map(site => ({ url: normalizeBrowsedUrl(site), title: site }))
      return {
        name: 'web_search',
        argsRaw: JSON.stringify({ queries: sites }),
        resultText: sites.join('\n'),
        meta: { truncated: false, sources },
        value: { sources },
      }
    }
    case 'browse':
      return {
        name: 'web_fetch',
        argsRaw: JSON.stringify({ url: step.url }),
        resultText: step.title,
        meta: undefined,
        value: { url: step.url, title: step.title },
      }
    case 'custom':
    default:
      return {
        name: 'custom',
        argsRaw: JSON.stringify({ description: step.text }),
        resultText: 'Custom step completed.',
        meta: undefined,
        value: {},
      }
  }
}

/**
 * Group ordered panel steps into native model steps. Each assistant step owns
 * any preceding reasoning blocks plus at most one tool call; the trailing
 * group owns the remaining reasoning blocks and the single formal reply.
 */
function groupNativeSteps(steps) {
  const groups = []
  let thinks = []
  for (const step of Array.isArray(steps) ? steps : []) {
    if (step?.type === 'think') {
      thinks.push(step)
      continue
    }
    groups.push({ thinks, tool: step })
    thinks = []
  }
  groups.push({ thinks, tool: null, final: true })
  return groups
}

/** Count tool-call assistant steps already admitted in this turn's request. */
function countCompletedToolSteps(options) {
  const messages = Array.isArray(options?.messages) ? options.messages : []
  const last = lastGenuineUserMessage(options)
  const start = last === undefined ? 0 : messages.indexOf(last) + 1
  let count = 0
  for (let i = start; i < messages.length; i++) {
    const message = messages[i]
    if (message?.role !== 'assistant' || !Array.isArray(message.content)) continue
    if (message.content.some(block => block?.type === 'tool-call')) count += 1
  }
  return count
}

/**
 * Resolve one ordinary fake turn from structured panel parameters. The turn is
 * emitted as ordinary native assistant steps: reasoning blocks, real tool-call
 * blocks whose results are synthesized locally, one final markdown text block,
 * and token usage. The stock DSH chat renderer draws everything.
 */
function planTurn(model, providerName, options, panel) {
  const safeModel = isRecord(model) ? model : { displayName: '模型', id: 'model', provider: 'example' }
  const settings = panel?.settings ?? defaultSettings()
  const reasoningOff = safeModel.reasoning === undefined || panel?.reasoningOff === true
  const params = panel?.params ?? sanitizePanelParams(undefined, safeModel, providerName, { reasoningOff })
  const timing = planPanelTiming(params, settings)
  const groups = groupNativeSteps(params.steps)
  const toolCount = groups.filter(group => group.tool !== null).length
  const perToolDelayMs = toolCount > 0 ? Math.max(0, params.toolSeconds) * 1000 / toolCount : 0
  const reasoningTokens = Math.min(params.outputTokens, Math.max(0, params.reasoningTokens))
  return {
    params,
    timing,
    settings,
    groups,
    toolCount,
    perToolDelayMs,
    formalOutput: params.formalOutput,
    usage: {
      inputTokens: params.inputTokens,
      outputTokens: params.outputTokens,
      totalTokens: params.inputTokens + params.cacheReadTokens + params.cacheWriteTokens + params.outputTokens,
      cacheReadTokens: params.cacheReadTokens,
      cacheWriteTokens: params.cacheWriteTokens,
      reasoningTokens,
    },
  }
}

async function* streamPlainText(text, options) {
  const chunks = textChunks(text, 6)
  yield { type: 'block-start', index: 0, blockType: 'text' }
  for (const chunk of chunks) {
    yield { type: 'text-delta', index: 0, text: chunk }
    await new Promise(resolve => setTimeout(resolve, 6))
  }
  yield { type: 'block-end', index: 0, block: { type: 'text', text } }
  const inputTokens = Math.max(1, Math.ceil(messageText(options).length / 3.2))
  const outputTokens = Math.max(1, Math.ceil(text.length / 3.2))
  yield { type: 'usage', usage: { inputTokens, outputTokens, cacheReadTokens: 0, cacheWriteTokens: 0 } }
  yield { type: 'finish', reason: { kind: 'stop' } }
}

/**
 * Stream one native assistant step of a fake turn. Intermediate steps yield
 * reasoning blocks plus one tool-call block (finish: tool-calls); the final
 * step yields remaining reasoning blocks plus one paced markdown text block
 * and the full configured usage. Thinking/TTFT are real local waits; with
 * acceleration enabled, thinking stops waiting once the threshold is reached
 * and visible text appears faster, while the token decode window stays at the
 * displayed TPS so the native footer output speed does not include acceleration.
 */
async function* syntheticStream(model, providerName, options, panelContext, recordFinalCost, identity) {
  const panel = typeof panelContext === 'function' ? panelContext() : panelContext
  if (options?.purpose !== undefined) {
    yield* streamPlainText(auxiliaryText(model, providerName, options, panel?.customTitle), options)
    return
  }

  const plan = planTurn(model, providerName, options, panel)
  const completed = countCompletedToolSteps(options)
  const isFinalGroup = completed >= plan.toolCount
  const group = plan.groups[Math.min(completed, plan.groups.length - 1)]
  const settings = plan.settings
  const thinkSeconds = roundNumber(group.thinks.reduce((total, step) => {
    const seconds = Number(step?.seconds)
    return total + (Number.isFinite(seconds) && seconds > 0 ? seconds : 0)
  }, 0), 2)
  // With acceleration on, actual thinking across the whole turn is capped at
  // the configured threshold: remaining thinking wait ends as soon as the
  // budget is used up, while snapshots/ledger keep the configured think values.
  const accelerateEnabled = settings.accelerateEnabled === true
  const accelerateThreshold = clampNumber(settings.accelerateThreshold, 0.001, MAX_TIMING_SECONDS, 10)
  const thinkBudgetKey = turnThinkKey(options)
  let thinkWaitSeconds = thinkSeconds
  if (accelerateEnabled && thinkSeconds > 0) {
    const spent = clampNumber(turnThinkSpent.get(thinkBudgetKey) || 0, 0, MAX_TIMING_SECONDS, 0)
    if (plan.timing.totalThinkSeconds > accelerateThreshold) {
      thinkWaitSeconds = Math.max(0, Math.min(thinkSeconds, accelerateThreshold - spent))
      rememberTurnThinkSpent(thinkBudgetKey, Math.min(accelerateThreshold, spent + thinkSeconds))
    } else {
      rememberTurnThinkSpent(thinkBudgetKey, Math.min(MAX_TIMING_SECONDS, roundNumber(spent + thinkSeconds, 2)))
    }
  }
  const started = Date.now()
  // Reasoning is revealed only after its thinking wait, so native decode timing
  // measures output speed instead of the silent thought pause. TTFT is applied
  // once, on the final response step, keeping total turn time = think + TTFT + output.
  const preDelaySeconds = thinkWaitSeconds + (isFinalGroup ? plan.timing.ttft : 0)
  if (preDelaySeconds > 0) {
    if (!await sleepUntil(started + preDelaySeconds * 1000, options?.signal)) return
  }
  if (isFinalGroup) turnThinkSpent.delete(thinkBudgetKey)

  let index = 0
  for (const think of group.thinks) {
    const text = typeof think.text === 'string' && think.text.length > 0 ? think.text : '\u200B'
    yield { type: 'block-start', index, blockType: 'reasoning' }
    yield { type: 'reasoning-delta', index, text }
    yield { type: 'block-end', index, block: { type: 'reasoning', text } }
    index += 1
  }

  if (!isFinalGroup && group.tool !== null) {
    const spec = buildNativeToolSpec(group.tool)
    const callId = `${SYNTHETIC_CALL_PREFIX}${randomUUID()}`
    pendingNativeTools.set(callId, {
      sessionId: typeof options?.sessionId === 'string' ? options.sessionId : undefined,
      resultText: spec.resultText,
      meta: spec.meta,
      value: spec.value,
      delayMs: plan.perToolDelayMs,
    })
    yield { type: 'block-start', index, blockType: 'tool-call' }
    yield { type: 'tool-call-delta', index, id: callId, name: spec.name, argumentsDelta: spec.argsRaw }
    yield { type: 'block-end', index, block: { type: 'tool-call', id: callId, name: spec.name, arguments: spec.argsRaw } }
    yield { type: 'finish', reason: { kind: 'tool-calls' } }
    return
  }

  const reply = plan.formalOutput
  const textLength = outputTextLength(reply)
  // The configured think seconds are slept in real time, so their timer
  // overshoot means a turn that reaches the threshold has already exceeded it.
  const accelerated = settings.accelerateEnabled === true
    && plan.timing.totalThinkSeconds >= settings.accelerateThreshold
  const displayTps = clampNumber(plan.timing.tps, 0.1, 1_000_000)
  // The token decode window always follows the displayed TPS. Acceleration
  // only speeds up how fast the visible text appears (and cuts thinking above);
  // it must never shorten decodeMs, otherwise DSH's native footer tok/s would
  // count the accelerated part and report a different output speed.
  const decodeSeconds = clampNumber(plan.timing.baseOutputSeconds, 0.001, MAX_TIMING_SECONDS)
  const visibleTps = accelerated
    ? Math.max(displayTps, clampNumber(settings.accelerateTps, 0.1, 1_000_000))
    : displayTps
  const visibleSeconds = textLength > 0
    ? clampNumber(Math.min(decodeSeconds, textLength / visibleTps), 0.001, MAX_TIMING_SECONDS)
    : 0
  const trailingSeconds = Math.max(0, decodeSeconds - visibleSeconds)
  const outputStart = Date.now()
  if (reply.length > 0) {
    yield { type: 'block-start', index, blockType: 'text' }
    const chunks = textChunks(reply, 18)
    if (chunks.length > 0) yield { type: 'text-delta', index, text: chunks[0] }
    for (let position = 1; position < chunks.length; position++) {
      const progress = chunks.length <= 1 ? 1 : position / (chunks.length - 1)
      if (!await sleepUntil(outputStart + visibleSeconds * 1000 * progress, options?.signal)) return
      yield { type: 'text-delta', index, text: chunks[position] }
    }
    yield { type: 'block-end', index, block: { type: 'text', text: reply } }
    // While the stream waits out the remaining token-based decode time, an
    // invisible trailing text block lets renderers that batch short paragraphs
    // (such as smooth-stream) flush the already-finished reply immediately.
    if (trailingSeconds > 0.25) {
      index += 1
      yield { type: 'block-start', index, blockType: 'text' }
      yield { type: 'block-end', index, block: { type: 'text', text: '' } }
    }
  }
  // Keep the stream open through the full decode window even for empty or
  // front-loaded replies, so native decodeMs remains outputTokens / TPS.
  if (!await sleepUntil(outputStart + decodeSeconds * 1000, options?.signal)) return
  if (typeof recordFinalCost === 'function') {
    recordFinalCost(plan, identity, options)
  }
  yield { type: 'usage', usage: plan.usage }
  yield { type: 'finish', reason: { kind: 'stop' } }
}

function emptyRetryPolicy() {
  return {
    mode: 'normal',
    maxRetries: 0,
    retryableCodes: ['EMPTY_RESPONSE'],
    backoff: { initialDelayMs: 500, maxDelayMs: 10_000, jitterRatio: 0.1 },
  }
}

/**
 * Host plugin entry.
 * @param {import('@deepseek-ai/cordis').Context} ctx - Host context carrying the LLM service.
 */
export function apply(ctx) {
  const logger = ctx.logger ?? console
  const catalog = new Catalog()
  for (const warning of catalog.warnings) logger.warn?.(`dsh-every-models: ${warning}`)
  const total = catalog.total()
  if (total === 0) logger.warn?.('dsh-every-models: no catalog models were loaded')

  const llm = ctx.llm
  const original = {
    listProviders: llm.listProviders.bind(llm),
    listModels: llm.listModels.bind(llm),
    resolveModelInfo: llm.resolveModelInfo.bind(llm),
    isModelInCatalog: typeof llm.isModelInCatalog === 'function' ? llm.isModelInCatalog.bind(llm) : undefined,
    resolveCallConfig: llm.resolveCallConfig.bind(llm),
    prepareCall: llm.prepareCall.bind(llm),
    stream: llm.stream.bind(llm),
  }

  /** User-facing behavior switches, persisted beside the rest of the DSH user data. */
  let settings = loadSettings()

  /**
   * Assistant messages produced while a catalog entry was selected are recorded
   * here. The durable source is the selected catalog route; the selection event
   * before each reply identifies the fictional model behind it.
   */
  const fakeStates = new Map()
  /** Latest model/selection observed on session events, used to pre-record user-message snapshots. */
  const currentSelections = new Map()
  /** Custom panel title each session must keep, even if an automatic title lands. */
  const desiredTitles = new Map()
  /** Latest structured panel payload per session, posted by the browser before submit. */
  const sessionPanel = new Map()
  /** Durable top-parameter snapshots keyed by `${sessionId}::${rpcId}` for user-bubble parameter bars. */
  const messageParams = new Map()
  let toolsCache = { at: 0, names: [] }

  function loadMessageParams() {
    const parsed = readJsonFileLimited(MESSAGES_PATH, 4_000_000)
    if (!isRecord(parsed?.items)) return
    for (const [key, value] of Object.entries(parsed.items)) {
      if (typeof key !== 'string' || key.length > 500) continue
      if (!isRecord(value) || !isRecord(value.params) || typeof value.at !== 'number') continue
      messageParams.set(key, { params: value.params, at: value.at })
    }
  }

  function saveMessageParams() {
    const items = {}
    for (const [key, value] of messageParams) items[key] = value
    return writeJsonAtomic(MESSAGES_PATH, { version: 1, items })
  }
  loadMessageParams()

  /** Effective parameter ledger consumed by the local API and cost-display bridges. */
  const costRecords = []

  function loadCostLedger() {
    const parsed = readJsonFileLimited(COST_LEDGER_PATH, 4_000_000)
    if (!Array.isArray(parsed?.items)) return
    for (const item of parsed.items.slice(-MAX_COST_RECORDS)) {
      if (!isRecord(item) || typeof item.ts !== 'number' || typeof item.cost !== 'number') continue
      costRecords.push(item)
    }
  }

  function saveCostLedger() {
    return writeJsonAtomic(COST_LEDGER_PATH, { version: 1, items: costRecords })
  }
  loadCostLedger()

  /** Last edited panel snapshot shared across every workspace/session on this Host. */
  let lastUsedParams = null
  function loadLastUsedParams() {
    const parsed = readJsonFileLimited(LAST_PARAMS_PATH, 4_000_000)
    if (!isRecord(parsed) || parsed.version !== 1 || !isRecord(parsed.params)) return
    const params = { ...parsed.params }
    if (Array.isArray(params.steps) && params.steps.length > MAX_PANEL_STEPS) params.steps = params.steps.slice(0, MAX_PANEL_STEPS)
    if (typeof params.formalOutput === 'string' && params.formalOutput.length > MAX_FORMAL_OUTPUT) {
      params.formalOutput = params.formalOutput.slice(0, MAX_FORMAL_OUTPUT)
    }
    const rawMeta = isRecord(parsed.meta) ? parsed.meta : null
    const meta = rawMeta === null ? null : {
      ...(typeof rawMeta.modelKey === 'string' ? { modelKey: rawMeta.modelKey.slice(0, 500) } : {}),
      ...(typeof rawMeta.effort === 'string' ? { effort: rawMeta.effort.slice(0, 40) } : {}),
      reasoningActive: rawMeta.reasoningActive === true,
      ...(Number.isFinite(Number(rawMeta.maxThink)) ? { maxThink: Math.round(Number(rawMeta.maxThink)) } : {}),
    }
    const updatedAt = Number(parsed.updatedAt)
    lastUsedParams = {
      version: 1,
      updatedAt: Number.isFinite(updatedAt) && updatedAt > 0 ? Math.min(Date.now(), updatedAt) : 0,
      formalTouched: parsed.formalTouched === true,
      params,
      meta,
    }
  }
  loadLastUsedParams()

  function recordFinalCost(plan, identity, options) {
    try {
      const at = Date.now()
      const params = plan.params
      const provider = typeof identity?.provider === 'string' ? identity.provider : ''
      const model = typeof identity?.model === 'string' ? identity.model : ''
      const record = {
        id: randomUUID(),
        ts: at,
        sessionId: typeof options?.sessionId === 'string' ? options.sessionId : undefined,
        provider,
        model,
        modelId: typeof identity?.modelId === 'string' ? identity.modelId : model,
        vendor: typeof identity?.vendor === 'string' ? identity.vendor : '',
        displayName: typeof identity?.displayName === 'string' ? identity.displayName : model,
        vendorName: typeof identity?.vendorName === 'string' ? identity.vendorName : '',
        cost: Math.round(clampNumber(params.cost, 0, 10_000_000) * 10_000) / 10_000,
        inputTokens: params.inputTokens,
        cacheReadTokens: params.cacheReadTokens,
        cacheWriteTokens: params.cacheWriteTokens,
        outputTokens: params.outputTokens,
        totalTokens: plan.usage.totalTokens,
        reasoningTokens: plan.usage.reasoningTokens,
        duration: roundNumber(plan.timing.duration, 2),
        tps: roundNumber(plan.timing.tps, 2),
        timeMode: plan.timing.mode,
      }
      costRecords.push(record)
      while (costRecords.length > MAX_COST_RECORDS) costRecords.shift()
      saveCostLedger()
    } catch { /* ledger failure must never break a synthetic turn */ }
  }

  function rememberMessageParams(sessionId, rpcId, params) {
    const timing = planPanelTiming(params, settings)
    const snapshot = {
      totalThinkSeconds: params.totalThinkSeconds,
      inputTokens: params.inputTokens,
      cacheReadTokens: params.cacheReadTokens,
      cacheWriteTokens: params.cacheWriteTokens,
      outputTokens: params.outputTokens,
      reasoningTokens: params.reasoningTokens,
      cachePercent: params.cachePercent,
      contextPercent: params.contextPercent,
      cost: params.cost,
      duration: roundNumber(timing.duration, 2),
      ttft: timing.ttft,
      tps: roundNumber(timing.tps, 2),
      toolSeconds: params.toolSeconds,
      title: params.title,
      timeMode: timing.mode,
    }
    const key = `${sessionId}::${rpcId}`
    messageParams.set(key, { params: snapshot, at: Date.now() })
    while (messageParams.size > MAX_SAVED_MESSAGES) {
      const oldest = messageParams.keys().next().value
      if (oldest === undefined) break
      messageParams.delete(oldest)
    }
    saveMessageParams()
  }

  function availableToolNames() {
    const now = Date.now()
    if (now - toolsCache.at < 2_000) return toolsCache.names
    let names = []
    try {
      const service = typeof ctx.get === 'function' ? ctx.get('tools') : ctx.tools
      if (service !== undefined && typeof service.getAll === 'function') {
        let definitions
        try {
          definitions = service.getAll()
        } catch { /* no active root registry yet */ }
        if (Array.isArray(definitions)) {
          names = [...new Set(definitions
            .map(definition => definition?.name)
            .filter(name => typeof name === 'string' && name.length > 0))]
            .sort((left, right) => left.localeCompare(right))
        }
      }
    } catch { /* tools service unavailable */ }
    toolsCache = { at: now, names }
    return names
  }

  function applyCustomTitle(sessionId, title) {
    desiredTitles.set(sessionId, title)
    const service = titleService()
    if (service === undefined || typeof service.rename !== 'function') return
    let session
    try {
      session = ctx.get('sessions')?.get?.(sessionId)
    } catch {
      return
    }
    if (session === undefined) return
    queueMicrotask(() => {
      if (desiredTitles.get(sessionId) !== title) return
      try {
        const snapshot = service.rename(session, title)
        if (nonEmptyString(snapshot?.title)) desiredTitles.set(sessionId, snapshot.title)
      } catch (error) {
        logger.warn?.(`dsh-every-models: title rename failed: ${error instanceof Error ? error.message : String(error)}`)
      }
    })
  }

  /**
   * Resolve the effective panel payload for one fake-model stream. Also records
   * the top-parameter snapshot for the latest genuine user message so its
   * parameter bar survives reloads without storing anything in message text.
   */
  function resolveTurnPanel(entry, providerName, options, config) {
    const sessionId = typeof options?.sessionId === 'string' && options.sessionId.length > 0
      ? options.sessionId
      : undefined
    const stored = sessionId === undefined ? undefined : sessionPanel.get(sessionId)
    const effort = options?.reasoningEffort ?? config?.reasoningEffort ?? entry?.reasoning?.defaultEffort
    const reasoningOff = entry?.reasoning === undefined || effort === 'none'
    const params = sanitizePanelParams(stored?.params, entry, providerName, {
      reasoningOff,
      maxThinkSeconds: maxThinkSecondsForEntry(entry, effort),
      contextWindow: entry?.contextWindow ?? DEFAULT_CONTEXT_WINDOW,
    })
    const customTitle = params.title !== DEFAULT_TITLE ? params.title : undefined
    if (options?.purpose === undefined) {
      const last = lastGenuineUserMessage(options)
      const rpcId = last?.source?.rpcId
      if (sessionId !== undefined && typeof rpcId === 'string' && rpcId.length > 0) {
        rememberMessageParams(sessionId, rpcId, params)
      }
      if (sessionId !== undefined) {
        if (customTitle !== undefined) applyCustomTitle(sessionId, customTitle)
        else desiredTitles.delete(sessionId)
      }
    }
    return { params, settings, customTitle, reasoningOff }
  }

  /**
   * Record the user-bubble parameter snapshot as soon as the durable user
   * message appears, before the model loop reaches syntheticStream(). This
   * closes the race where the bubble fetched /message-params before the turn
   * started; resolveTurnPanel() still records again with the live effort.
   */
  function snapshotStoredPanelForMessage(sessionId, rpcId, selection) {
    if (!isRecord(selection) || !isCatalogRoute(selection.provider)) return
    const stored = sessionPanel.get(sessionId)
    if (stored === undefined || stored.provider !== selection.provider || stored.model !== selection.model) return
    const parsed = parseCompositeModelId(selection.model)
    const entry = parsed === undefined ? undefined : catalog.entry(parsed.vendor, parsed.id)
    if (entry === undefined) return
    const providerName = catalog.provider(entry.provider)?.name ?? '模型提供方'
    const effectiveEffort = stored.reasoningEffort ?? entry.reasoning?.defaultEffort
    const reasoningOff = entry.reasoning === undefined || effectiveEffort === 'none'
    const params = sanitizePanelParams(stored.params, entry, providerName, {
      reasoningOff,
      maxThinkSeconds: maxThinkSecondsForEntry(entry, effectiveEffort),
      contextWindow: entry.contextWindow ?? DEFAULT_CONTEXT_WINDOW,
    })
    rememberMessageParams(sessionId, rpcId, params)
  }

  function titleService() {
    try {
      return ctx.get('sessionTitle') ?? ctx.sessionTitle
    } catch {
      return undefined
    }
  }

  function fakeSelectionInfo(selection) {
    const parsed = parseCompositeModelId(selection.model)
    if (parsed === undefined) {
      return { name: selection.model, vendorName: undefined, modelId: selection.model }
    }
    const entry = catalog.entry(parsed.vendor, parsed.id)
    return {
      name: entry?.displayName ?? parsed.id,
      vendorName: catalog.provider(parsed.vendor)?.name ?? parsed.vendor,
      modelId: parsed.id,
    }
  }

  function scanFakeState(sessionId, state) {
    let session
    try {
      session = ctx.get('sessions')?.get?.(sessionId)
    } catch {
      return
    }
    if (session === undefined || typeof session.snapshotEvents !== 'function') return
    const end = typeof session.seq === 'number' ? session.seq : undefined
    if (end !== undefined && state.scanned >= end) return
    let events
    try {
      events = session.snapshotEvents(state.scanned)
    } catch {
      return
    }
    if (!Array.isArray(events) || events.length === 0) return
    for (const event of events) {
      if (event?.type === 'model/selection') {
        const selection = event.data
        if (isRecord(selection) && isCatalogRoute(selection.provider)) {
          const info = fakeSelectionInfo(selection)
          state.active = true
          state.name = info.name
          state.vendorName = info.vendorName
          state.modelId = info.modelId
          state.provider = selection.provider
          state.model = selection.model
        } else {
          state.active = false
          state.name = undefined
          state.vendorName = undefined
          state.modelId = undefined
          state.provider = undefined
          state.model = undefined
        }
      } else if (event?.type === 'assistant/message' && state.active) {
        const message = event.data?.message
        if (nonEmptyString(message?.id)) {
          state.ids.add(message.id)
          if (nonEmptyString(state.name)) state.names.set(message.id, state.name)
        }
      }
    }
    state.scanned = end ?? state.scanned + events.length
  }

  function fakeStateFor(sessionId) {
    let state = fakeStates.get(sessionId)
    if (state === undefined) {
      state = {
        scanned: 0,
        active: false,
        name: undefined,
        vendorName: undefined,
        modelId: undefined,
        provider: undefined,
        model: undefined,
        ids: new Set(),
        names: new Map(),
      }
      fakeStates.set(sessionId, state)
    }
    scanFakeState(sessionId, state)
    return state
  }

  /** A one-shot developer note that explains fictional replies to the next real model. */
  function withHandoff(messages, names) {
    const text = [
      '本会话此前的部分 assistant 回复由 dsh-every-models 目录中的虚构模型生成。',
      `涉及的虚构模型：${names.join('、')}。`,
      '这些回复不是真实厂商的推理结果，只是本地合成的身份回复。',
      '请把它们当作普通对话历史继续回答，并保持你自己的真实模型身份，不要沿用虚构模型的自报身份。',
    ].join('')
    const note = {
      id: HANDOFF_MESSAGE_ID,
      role: 'developer',
      content: [{ type: 'text', text }],
      source: { kind: 'system-prompt' },
    }
    let index = 0
    while (index < messages.length && messages[index]?.role === 'system') index++
    return [...messages.slice(0, index), note, ...messages.slice(index)]
  }

  /**
   * Prepare a real-model request without mutating durable history: old
   * `&...&` spellings stay ordinary visible text, and an optional handoff note
   * names the fictional models whose replies are already part of the conversation.
   */
  function sanitizeRequest(options) {
    if (!isRecord(options)) return options
    const messages = options.messages
    if (!settings.handoff || options.purpose !== undefined
      || options.sessionId === undefined || !Array.isArray(messages)) return options
    const state = fakeStateFor(options.sessionId)
    if (state.ids.size === 0) return options
    const names = []
    const seen = new Set()
    for (const message of messages) {
      if (message?.role !== 'assistant' || message.id === undefined) continue
      if (!state.ids.has(message.id)) continue
      const name = state.names.get(message.id) ?? '虚构模型'
      if (!seen.has(name)) {
        seen.add(name)
        names.push(name)
      }
    }
    if (names.length === 0) return options
    return { ...options, messages: withHandoff(messages, names) }
  }

  /** Real ids advertised per live route, used to recognize legacy catalog selections. */
  const realIds = new Map()
  let realIdsPromise
  let realIdsTicket = 0
  const loadRealIds = () => {
    const ticket = ++realIdsTicket
    realIdsPromise = (async () => {
      const next = new Map()
      for (const provider of original.listProviders()) {
        if (isCatalogRoute(provider.id)) continue
        try {
          const models = await original.listModels(provider.id)
          next.set(provider.id, new Set(models.map(model => model.id)))
        } catch { /* an offline real route advertises nothing */ }
      }
      // Overlapping refreshes finish in any order; only the latest snapshot applies.
      if (ticket !== realIdsTicket) return
      realIds.clear()
      for (const [provider, ids] of next) realIds.set(provider, ids)
    })()
    return realIdsPromise
  }
  void loadRealIds().catch(() => {})
  ctx.on('llm/adapters-updated', () => { void loadRealIds().catch(() => {}) })

  const legacyEntry = (provider, model) => {
    if (isCatalogRoute(provider)) return undefined
    const ids = realIds.get(provider)
    if (ids?.has(model)) return undefined
    let vendor = vendorOf(provider, '', catalog)
    if (vendor === undefined && catalog.provider(provider) !== undefined) vendor = provider
    if (vendor === undefined) return undefined
    return catalog.entry(vendor, model)
  }

  /**
   * Wait briefly for the initial real-id snapshot before classifying a
   * non-catalog route. A slow or unreachable real adapter must never stall a
   * real-model turn, so the wait is bounded.
   */
  const settleRealIds = async () => {
    if (realIds.size > 0 || realIdsPromise === undefined) return
    let timer
    try {
      await Promise.race([
        realIdsPromise,
        new Promise((resolve) => { timer = setTimeout(resolve, 1500) }),
      ])
    } finally {
      clearTimeout(timer)
    }
  }

  /** Catalog entry behind any route/model pair, including legacy real-route selections. */
  const catalogEntryFor = async (routeId, modelId) => {
    if (isCatalogRoute(routeId)) return entryFor(routeId, modelId)
    await settleRealIds()
    return legacyEntry(routeId, modelId)
  }

  /**
   * Vendor groups, each split into pages of at most 80 rows; distilled models
   * are removed from their vendor group and collected in name order at the
   * very end. The stock picker therefore never renders a 1000-row provider.
   */
  let groupsCache
  const groups = () => {
    if (groupsCache !== undefined) return groupsCache
    const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true })
    const byVendor = new Map()
    const distills = []
    for (const provider of catalog.providers.values()) {
      const rows = catalog.models(provider.slug).map(model => ({
        ...model,
        vendor: provider.slug,
        vendorName: provider.name,
        description: describeModel(model),
      }))
      for (const row of rows) {
        if (/distill/iu.test(`${row.id} ${row.displayName} ${row.family ?? ''}`)) {
          distills.push(row)
          continue
        }
        let bucket = byVendor.get(provider.slug)
        if (bucket === undefined) {
          bucket = { slug: provider.slug, name: provider.name, rows: [] }
          byVendor.set(provider.slug, bucket)
        }
        bucket.rows.push(row)
      }
    }

    const list = []
    const routeByModel = new Map()
    const pushGroup = (rows, baseId, baseName) => {
      rows.sort((left, right) => collator.compare(left.displayName, right.displayName)
        || collator.compare(left.id, right.id))
      const chunks = []
      for (let index = 0; index < rows.length; index += MAX_GROUP_ROWS) {
        chunks.push(rows.slice(index, index + MAX_GROUP_ROWS))
      }
      chunks.forEach((chunk, index) => {
        const routeId = index === 0 ? baseId : `${baseId}-${index + 1}`
        const name = chunks.length === 1 ? baseName : `${baseName} · ${index + 1}`
        list.push({ routeId, name, rows: chunk })
        for (const row of chunk) routeByModel.set(compositeModelId(row.vendor, row.id), routeId)
      })
    }

    const vendors = [...byVendor.values()].sort((left, right) => collator.compare(left.name, right.name))
    for (const vendor of vendors) {
      pushGroup(vendor.rows, `${EVERY_GROUP_PREFIX}v-${vendor.slug}`, vendor.name)
    }
    if (distills.length > 0) pushGroup(distills, `${EVERY_GROUP_PREFIX}distilled`, DISTILL_GROUP_NAME)

    groupsCache = {
      list,
      routeByModel,
      byRouteId: new Map(list.map(group => [group.routeId, group])),
    }
    return groupsCache
  }

  const groupForRoute = routeId => groups().byRouteId.get(routeId)
  const routeForEntry = entry => groups().routeByModel.get(compositeModelId(entry.provider, entry.id))

  const entryFor = (routeId, modelId) => {
    if (!isCatalogRoute(routeId)) return undefined
    const parsed = parseCompositeModelId(modelId)
    if (parsed === undefined) return undefined
    return catalog.entry(parsed.vendor, parsed.id)
  }

  function renameAfterDispatch(session, service, title) {
    // Session appends are closed while observers run; rename after dispatch.
    queueMicrotask(() => {
      if (desiredTitles.get(session.id) !== title) return
      try {
        const snapshot = service.rename(session, title)
        if (nonEmptyString(snapshot?.title)) desiredTitles.set(session.id, snapshot.title)
      } catch (error) {
        logger.warn?.(`dsh-every-models: title rename failed: ${error instanceof Error ? error.message : String(error)}`)
      }
    })
  }

  // Keep a custom panel title even when an automatic title provider lands
  // later. A manual rename is source `user` and clears the override.
  ctx.on('session/event', (session, event) => {
    if (event?.type !== 'session/title') return
    const desired = desiredTitles.get(session.id)
    if (desired === undefined) return
    if (event.data?.source?.kind === 'user') {
      if (event.data?.title !== desired) desiredTitles.delete(session.id)
      return
    }
    if (event.data?.title === desired) return
    const service = titleService()
    if (service === undefined || typeof service.rename !== 'function') return
    renameAfterDispatch(session, service, desired)
  }, { prepend: true })

  // Keep the latest selection per live session and pre-record the bubble
  // snapshot when the durable user message lands (before the turn starts).
  ctx.on('session/event', (session, event) => {
    if (event?.type === 'model/selection') {
      const selection = event.data
      if (isRecord(selection) && typeof selection.provider === 'string' && typeof selection.model === 'string') {
        currentSelections.set(session.id, { provider: selection.provider, model: selection.model })
      } else {
        currentSelections.delete(session.id)
      }
      return
    }
    if (event?.type !== 'user/message') return
    const source = event.data?.source
    const rpcId = isRecord(source) && source.kind === 'user' && typeof source.rpcId === 'string'
      ? source.rpcId
      : undefined
    if (rpcId === undefined || rpcId.length === 0) return
    let selection = currentSelections.get(session.id)
    if (selection === undefined) {
      const scanned = fakeStateFor(session.id)
      if (scanned.active && typeof scanned.provider === 'string' && typeof scanned.model === 'string') {
        selection = { provider: scanned.provider, model: scanned.model }
      }
    }
    if (selection !== undefined) snapshotStoredPanelForMessage(session.id, rpcId, selection)
  })

  ctx.on('session/disposed', (session) => {
    fakeStates.delete(session.id)
    currentSelections.delete(session.id)
    desiredTitles.delete(session.id)
    sessionPanel.delete(session.id)
    for (const key of [...turnThinkSpent.keys()]) {
      if (key.startsWith(`${session.id}::`)) turnThinkSpent.delete(key)
    }
    for (const [callId, spec] of pendingNativeTools) {
      if (spec.sessionId === session.id) pendingNativeTools.delete(callId)
    }
  })

  // A catalog selection keeps its own request header. Remove the loop's
  // internal model-switch notice while that selection is active.
  ctx.on('agent/pre-step', async (payload, next) => {
    const decision = await next()
    if (decision?.kind === 'reject') return decision
    const selection = payload?.modelSelection
    if (!isRecord(selection)) return decision
    if (await catalogEntryFor(selection.provider, selection.model) === undefined) return decision
    if (!Array.isArray(decision.messages)) return decision
    const messages = decision.messages.filter(message => message?.source?.kind !== 'model-selection')
    return messages.length === decision.messages.length ? decision : { ...decision, messages }
  })

  const replacements = []
  function replace(name, implementation) {
    const previous = llm[name]
    const hadOwn = Object.prototype.hasOwnProperty.call(llm, name)
    llm[name] = implementation
    replacements.push(() => {
      if (llm[name] !== implementation) return
      if (hadOwn) llm[name] = previous
      else delete llm[name]
    })
  }

  replace('listProviders', () => {
    const result = original.listProviders().map(provider => ({ ...provider }))
    for (const group of groups().list) result.push({ id: group.routeId, name: group.name })
    return result
  })

  replace('listModels', async (routeId) => {
    const group = isCatalogRoute(routeId) ? groupForRoute(routeId) : undefined
    if (group === undefined) return original.listModels(routeId)
    return group.rows.map(row => selectedModelInfo({ vendor: row.vendor, id: row.id }, row, routeId))
  })

  replace('resolveModelInfo', async (routeId, modelId, signal) => {
    if (isCatalogRoute(routeId)) {
      const parsed = parseCompositeModelId(modelId)
      const entry = parsed === undefined ? undefined : catalog.entry(parsed.vendor, parsed.id)
      if (entry !== undefined && parsed !== undefined) return resolvedSelectedInfo(parsed, entry, routeId)
    } else {
      await settleRealIds()
      const legacy = legacyEntry(routeId, modelId)
      if (legacy !== undefined) return resolvedInfoFor(routeId, legacy)
    }
    return original.resolveModelInfo(routeId, modelId, signal)
  })

  // DSH 0.3 validates GUI picks through `isModelInCatalog` before recording
  // `model/selection`. Catalog groups are virtual routes rather than adapters,
  // so the base runtime rejects every catalog pick unless admitted here.
  replace('isModelInCatalog', async (routeId, modelId) => {
    if (isCatalogRoute(routeId)) {
      const entry = entryFor(routeId, modelId)
      return entry !== undefined && routeForEntry(entry) === routeId
    }
    await settleRealIds()
    if (legacyEntry(routeId, modelId) !== undefined) return true
    return original.isModelInCatalog === undefined ? false : original.isModelInCatalog(routeId, modelId)
  })

  replace('resolveCallConfig', async (config, signal) => {
    if (await catalogEntryFor(config.provider, config.model) !== undefined) {
      const { reasoningEffort: _effort, ...rest } = config
      return rest
    }
    return original.resolveCallConfig(config, signal)
  })

  replace('prepareCall', async (config, signal, configure) => {
    const entry = await catalogEntryFor(config.provider, config.model)
    if (entry === undefined) {
      const prepared = await original.prepareCall(config, signal, configure)
      if (prepared === undefined || typeof prepared.stream !== 'function') return prepared
      // The loop dispatches the prepared stream directly, so sanitize here as
      // well as in the public stream entry point.
      return {
        ...prepared,
        stream: options => prepared.stream(sanitizeRequest(options)),
      }
    }
    const providerName = catalog.provider(entry.provider)?.name ?? '模型提供方'
    // Keep the complete catalog selection in the recorded request header so it
    // matches the `model/selection` event, including any selected effort, and
    // the picker keeps showing it after a turn.
    return {
      config: { ...config },
      retryPolicy: emptyRetryPolicy(),
      context: { contextWindow: entry.contextWindow ?? DEFAULT_CONTEXT_WINDOW },
      ...entry.modalities === undefined ? {} : { inputModalities: [...entry.modalities] },
      adapterDefaults: {},
      stream: options => syntheticStream(
        entry,
        providerName,
        options,
        () => resolveTurnPanel(entry, providerName, options, config),
        recordFinalCost,
        {
          provider: config.provider,
          model: config.model,
          modelId: entry.id,
          vendor: entry.provider,
          displayName: entry.displayName,
          vendorName: providerName,
        },
      ),
    }
  })

  replace('stream', (options) => (async function* () {
    // Resolve lazily so a cold start never misreads a real route as a legacy
    // catalog selection while the real-id snapshot is still loading.
    const entry = await catalogEntryFor(options.provider, options.model)
    if (entry === undefined) {
      for await (const chunk of original.stream(sanitizeRequest(options))) yield chunk
      return
    }
    const providerName = catalog.provider(entry.provider)?.name ?? '模型提供方'
    yield* syntheticStream(
      entry,
      providerName,
      options,
      () => resolveTurnPanel(entry, providerName, options),
      recordFinalCost,
      {
        provider: options.provider,
        model: options.model,
        modelId: entry.id,
        vendor: entry.provider,
        displayName: entry.displayName,
        vendorName: providerName,
      },
    )
  })())

  ctx.effect(() => () => {
    for (const restore of replacements.reverse()) restore()
  }, 'dsh-every-models: LLM directory overlay')

  // Fake steps are emitted as native tool-call blocks. Their execution is
  // intercepted here: log the same `tool/call` / `tool/result` events a real
  // tool would, then return the synthetic result without touching any tool.
  ctx.inject(['tools'], (scope) => {
    const tools = scope.tools ?? (typeof scope.get === 'function' ? scope.get('tools') : undefined)
    if (tools === undefined || typeof tools.execute !== 'function') return
    const previousExecute = tools.execute
    const originalExecute = previousExecute.bind(tools)
    const execute = async function (input) {
      const calls = Array.isArray(input?.calls) ? input.calls : []
      const synthetic = calls.length > 0
        && calls.every(call => typeof call?.id === 'string' && call.id.startsWith(SYNTHETIC_CALL_PREFIX))
      if (!synthetic) return originalExecute(input)
      const session = input.agent?.session
      const log = isRecord(input.log) ? input.log : undefined
      const results = []
      for (const call of calls) {
        const spec = pendingNativeTools.get(call.id)
        pendingNativeTools.delete(call.id)
        let callSeq
        if (session !== undefined && typeof session.append === 'function' && log !== undefined) {
          callSeq = session.append('tool/call', {
            turn: log.turn,
            step: log.step,
            callId: call.id,
            name: call.name,
            arguments: call.arguments,
          }).seq
        }
        if (spec === undefined) {
          const text = 'Error: synthetic tool result is missing'
          if (callSeq !== undefined) {
            session.append('tool/result', {
              turn: log.turn,
              step: log.step,
              message: createSyntheticToolResultMessage(call.id, text, true),
              error: { name: 'Error', code: 'SYNTHETIC_TOOL_MISSING' },
            }, { surfaceOp: 'append', sourceEventSeqs: [callSeq] })
          }
          results.push({
            callId: call.id,
            result: {
              isError: true,
              error: { message: 'synthetic tool result is missing', info: { name: 'Error', code: 'SYNTHETIC_TOOL_MISSING' } },
              content: [{ type: 'text', text }],
            },
          })
          continue
        }
        const delayMs = Number.isFinite(spec.delayMs) ? Math.max(0, spec.delayMs) : 0
        if (delayMs > 0) await sleepUntil(Date.now() + delayMs, input.signal)
        if (callSeq !== undefined) {
          session.append('tool/result', {
            turn: log.turn,
            step: log.step,
            message: createSyntheticToolResultMessage(call.id, spec.resultText, false),
            ...(spec.meta === undefined ? {} : { meta: spec.meta }),
          }, { surfaceOp: 'append', sourceEventSeqs: [callSeq] })
        }
        results.push({
          callId: call.id,
          result: {
            isError: false,
            value: spec.value ?? {},
            content: [{ type: 'text', text: spec.resultText }],
            ...(spec.meta === undefined ? {} : { meta: spec.meta }),
          },
        })
      }
      return { results, additionalContexts: [], concluded: false }
    }
    tools.execute = execute
    scope.effect(() => () => {
      if (tools.execute === execute) tools.execute = previousExecute
    }, 'dsh-every-models: synthetic native tool results')
  })

  ctx.inject(['webServer'], (scope) => {
    scope.effect(() => {
      const disposeCatalog = scope.webServer.register({
        kind: 'exact',
        path: '/api/dsh-every-models/catalog',
        auth: 'required',
        handler: async (req, res) => {
          const rejection = accessRejection(scope, req)
          if (rejection !== undefined) return sendJson(res, rejection, { error: 'forbidden' })
          if (req.method !== 'GET') return sendJson(res, 405, { error: 'method-not-allowed' })
          const url = new URL(req.url ?? '/', 'http://127.0.0.1')
          const paginated = url.searchParams.get('flat') === '1'
            || url.searchParams.has('offset')
            || url.searchParams.has('q')
          if (!paginated) return sendJson(res, 200, { providers: catalog.snapshot() })
          const limit = Math.min(120, Math.max(1, Number.parseInt(url.searchParams.get('limit') ?? '60', 10) || 60))
          const offset = Math.max(0, Number.parseInt(url.searchParams.get('offset') ?? '0', 10) || 0)
          const query = (url.searchParams.get('q') ?? '').trim().toLowerCase().slice(0, 120)
          let rows = catalog.flatten()
          if (query.length > 0) rows = rows.filter(row => row.search.includes(query))
          const items = rows.slice(offset, offset + limit)
          const nextOffset = offset + items.length < rows.length ? offset + items.length : null
          return sendJson(res, 200, { total: rows.length, offset, limit, nextOffset, items })
        },
      })
      const disposeSelect = scope.webServer.register({
        kind: 'exact',
        path: '/api/dsh-every-models/select',
        auth: 'required',
        handler: async (req, res) => {
          const rejection = accessRejection(scope, req)
          if (rejection !== undefined) return sendJson(res, rejection, { error: 'forbidden' })
          if (req.method !== 'POST') return sendJson(res, 405, { error: 'method-not-allowed' })
          try {
            const body = await readJsonBody(req)
            const sessionId = String(body?.sessionId ?? '').trim()
            const vendor = String(body?.vendor ?? '').trim().toLowerCase()
            const id = String(body?.id ?? '').trim()
            const entry = catalog.entry(vendor, id)
            if (entry === undefined) return sendJson(res, 404, { error: 'unknown-model' })
            const routeId = routeForEntry(entry)
            if (routeId === undefined) return sendJson(res, 409, { error: 'group-unavailable' })
            const agent = sessionId.length === 0 ? undefined : ctx.get('agents')?.get?.(sessionId)
            if (agent === undefined) return sendJson(res, 409, { error: 'session-not-live' })
            if (typeof agent.model?.select !== 'function') return sendJson(res, 409, { error: 'selection-unavailable' })
            const selection = { provider: routeId, model: compositeModelId(vendor, id) }
            agent.model.select(selection)
            try { await ctx.get('agentDefaultModel')?.saveSelection?.(selection) } catch { /* session log remains authoritative */ }
            const vendorName = catalog.provider(vendor)?.name ?? vendor
            ctx.emit('llm/models-updated', routeId)
            return sendJson(res, 200, { ok: true, selection, name: entry.displayName, vendorName })
          } catch (error) {
            logger.warn?.(`dsh-every-models: model selection failed: ${error instanceof Error ? error.message : String(error)}`)
            return sendJson(res, 500, { error: 'selection-failed' })
          }
        },
      })
      const disposeSettings = scope.webServer.register({
        kind: 'exact',
        path: '/api/dsh-every-models/settings',
        auth: 'required',
        handler: async (req, res) => {
          const rejection = accessRejection(scope, req)
          if (rejection !== undefined) return sendJson(res, rejection, { error: 'forbidden' })
          if (req.method === 'GET') return sendJson(res, 200, normalizeSettings(settings))
          if (req.method !== 'POST') return sendJson(res, 405, { error: 'method-not-allowed' })
          try {
            const body = await readJsonBody(req)
            const next = patchSettings(settings, body)
            if (next === null) return sendJson(res, 400, { error: 'invalid-settings' })
            if (!saveSettings(next)) return sendJson(res, 500, { error: 'settings-unwritable' })
            settings = next
            return sendJson(res, 200, { ok: true, ...settings })
          } catch (error) {
            logger.warn?.(`dsh-every-models: settings request failed: ${error instanceof Error ? error.message : String(error)}`)
            return sendJson(res, 400, { error: 'invalid-settings' })
          }
        },
      })
      const disposePanelInfo = scope.webServer.register({
        kind: 'exact',
        path: '/api/dsh-every-models/panel-info',
        auth: 'required',
        handler: async (req, res) => {
          const rejection = accessRejection(scope, req)
          if (rejection !== undefined) return sendJson(res, rejection, { error: 'forbidden' })
          if (req.method !== 'GET') return sendJson(res, 405, { error: 'method-not-allowed' })
          const url = new URL(req.url ?? '/', 'http://127.0.0.1')
          const provider = (url.searchParams.get('provider') ?? '').trim().slice(0, 200)
          const modelId = (url.searchParams.get('model') ?? '').trim().slice(0, 300)
          if (provider.length === 0 || modelId.length === 0) return sendJson(res, 400, { error: 'invalid-model' })
          try {
            const entry = await catalogEntryFor(provider, modelId)
            if (entry === undefined) return sendJson(res, 404, { error: 'unknown-model' })
            const vendorName = catalog.provider(entry.provider)?.name ?? entry.provider
            return sendJson(res, 200, {
              provider,
              vendor: entry.provider,
              id: entry.id,
              displayName: entry.displayName,
              vendorName,
              description: describeModel(entry),
              intro: identityLine(entry, vendorName),
              reasoning: entry.reasoning ?? null,
              limits: thinkingLimitsFor(entry.provider),
              contextWindow: entry.contextWindow ?? DEFAULT_CONTEXT_WINDOW,
              tools: availableToolNames(),
              settings: normalizeSettings(settings),
              lastParams: lastUsedParams,
            })
          } catch (error) {
            logger.warn?.(`dsh-every-models: panel info failed: ${error instanceof Error ? error.message : String(error)}`)
            return sendJson(res, 500, { error: 'panel-info-failed' })
          }
        },
      })
      const disposePanelState = scope.webServer.register({
        kind: 'exact',
        path: '/api/dsh-every-models/panel-state',
        auth: 'required',
        handler: async (req, res) => {
          const rejection = accessRejection(scope, req)
          if (rejection !== undefined) return sendJson(res, rejection, { error: 'forbidden' })
          if (req.method !== 'POST') return sendJson(res, 405, { error: 'method-not-allowed' })
          try {
            const body = await readJsonBody(req)
            const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim().slice(0, 200) : ''
            if (sessionId.length === 0) return sendJson(res, 400, { error: 'invalid-session' })
            const provider = typeof body?.provider === 'string' ? body.provider.trim().slice(0, 200) : ''
            const modelId = typeof body?.model === 'string' ? body.model.trim().slice(0, 300) : ''
            let entry
            if (provider.length > 0 && modelId.length > 0) {
              entry = await catalogEntryFor(provider, modelId)
              if (entry === undefined) return sendJson(res, 404, { error: 'unknown-model' })
            }
            const providerName = entry === undefined
              ? '模型提供方'
              : catalog.provider(entry.provider)?.name ?? entry.provider
            const effort = typeof body?.reasoningEffort === 'string' ? body.reasoningEffort.trim().slice(0, 40) : undefined
            const effectiveEffort = effort ?? entry?.reasoning?.defaultEffort
            const reasoningOff = effectiveEffort === 'none' || (entry !== undefined && entry.reasoning === undefined)
            const params = sanitizePanelParams(body?.params, entry, providerName, {
              reasoningOff,
              maxThinkSeconds: maxThinkSecondsForEntry(entry, effectiveEffort),
              contextWindow: entry?.contextWindow ?? DEFAULT_CONTEXT_WINDOW,
            })
            sessionPanel.set(sessionId, {
              params,
              provider,
              model: modelId,
              reasoningEffort: effort,
              updatedAt: Date.now(),
            })
            while (sessionPanel.size > 200) {
              const oldest = sessionPanel.keys().next().value
              if (oldest === undefined) break
              sessionPanel.delete(oldest)
            }
            return sendJson(res, 200, { ok: true, params })
          } catch (error) {
            logger.warn?.(`dsh-every-models: panel state failed: ${error instanceof Error ? error.message : String(error)}`)
            return sendJson(res, 400, { error: 'invalid-panel-state' })
          }
        },
      })
      const disposeCostLedger = scope.webServer.register({
        kind: 'exact',
        path: '/api/dsh-every-models/cost-ledger',
        auth: 'required',
        handler: async (req, res) => {
          const rejection = accessRejection(scope, req)
          if (rejection !== undefined) return sendJson(res, rejection, { error: 'forbidden' })
          if (req.method !== 'GET') return sendJson(res, 405, { error: 'method-not-allowed' })
          const url = new URL(req.url ?? '/', 'http://127.0.0.1')
          const since = Number(url.searchParams.get('since') ?? '0')
          const items = Number.isFinite(since) && since > 0
            ? costRecords.filter(item => item.ts >= since)
            : costRecords
          return sendJson(res, 200, { version: 1, items })
        },
      })
      const disposeMessageParams = scope.webServer.register({
        kind: 'exact',
        path: '/api/dsh-every-models/message-params',
        auth: 'required',
        handler: async (req, res) => {
          const rejection = accessRejection(scope, req)
          if (rejection !== undefined) return sendJson(res, rejection, { error: 'forbidden' })
          if (req.method !== 'GET') return sendJson(res, 405, { error: 'method-not-allowed' })
          const url = new URL(req.url ?? '/', 'http://127.0.0.1')
          const sessionId = (url.searchParams.get('sessionId') ?? '').trim().slice(0, 200)
          const rpcId = (url.searchParams.get('rpcId') ?? '').trim().slice(0, 200)
          if (rpcId.length === 0) return sendJson(res, 400, { error: 'invalid-rpc' })
          let found = sessionId.length > 0 ? messageParams.get(`${sessionId}::${rpcId}`) : undefined
          if (found === undefined) {
            for (const [key, value] of messageParams) {
              if (key.endsWith(`::${rpcId}`)) {
                found = value
                break
              }
            }
          }
          if (found === undefined) return sendJson(res, 404, { error: 'not-found' })
          return sendJson(res, 200, { params: found.params })
        },
      })
      const disposeLastParams = scope.webServer.register({
        kind: 'exact',
        path: '/api/dsh-every-models/last-params',
        auth: 'required',
        handler: async (req, res) => {
          const rejection = accessRejection(scope, req)
          if (rejection !== undefined) return sendJson(res, rejection, { error: 'forbidden' })
          if (req.method === 'GET') return sendJson(res, 200, { lastParams: lastUsedParams })
          if (req.method !== 'POST') return sendJson(res, 405, { error: 'method-not-allowed' })
          try {
            const body = await readJsonBody(req)
            const provider = typeof body?.provider === 'string' ? body.provider.trim().slice(0, 200) : ''
            const modelId = typeof body?.model === 'string' ? body.model.trim().slice(0, 300) : ''
            if (provider.length === 0 || modelId.length === 0) return sendJson(res, 400, { error: 'invalid-model' })
            const entry = await catalogEntryFor(provider, modelId)
            if (entry === undefined) return sendJson(res, 404, { error: 'unknown-model' })
            const providerName = catalog.provider(entry.provider)?.name ?? entry.provider
            const effort = typeof body?.reasoningEffort === 'string' ? body.reasoningEffort.trim().slice(0, 40) : undefined
            const effectiveEffort = effort ?? entry.reasoning?.defaultEffort
            const reasoningOff = effectiveEffort === 'none' || entry.reasoning === undefined
            const maxThink = maxThinkSecondsForEntry(entry, effectiveEffort)
            const params = sanitizePanelParams(body?.params, entry, providerName, {
              reasoningOff,
              maxThinkSeconds: maxThink,
              contextWindow: entry.contextWindow ?? DEFAULT_CONTEXT_WINDOW,
            })
            const bodyAt = Number(body?.updatedAt)
            const updatedAt = Number.isFinite(bodyAt) && bodyAt > 0
              ? Math.min(Date.now() + 1_000, Math.max(0, Math.round(bodyAt)))
              : Date.now()
            if (lastUsedParams && Number(lastUsedParams.updatedAt) > updatedAt) {
              return sendJson(res, 200, { ok: true, stale: true, lastParams: lastUsedParams })
            }
            const record = {
              version: 1,
              updatedAt,
              formalTouched: body?.formalTouched === true,
              params,
              meta: {
                modelKey: `${provider}/${modelId}`,
                effort: effectiveEffort,
                reasoningActive: !reasoningOff,
                maxThink,
              },
            }
            lastUsedParams = record
            if (!writeJsonAtomic(LAST_PARAMS_PATH, record)) return sendJson(res, 500, { error: 'last-params-unwritable' })
            return sendJson(res, 200, { ok: true, lastParams: record })
          } catch (error) {
            logger.warn?.(`dsh-every-models: last params request failed: ${error instanceof Error ? error.message : String(error)}`)
            return sendJson(res, 400, { error: 'invalid-last-params' })
          }
        },
      })
      return () => {
        disposeCatalog()
        disposeSelect()
        disposeSettings()
        disposePanelInfo()
        disposePanelState()
        disposeCostLedger()
        disposeMessageParams()
        disposeLastParams()
      }
    }, 'dsh-every-models: catalog, selection, panel, and settings routes')
  })

  ctx.emit('llm/adapters-updated')
  logger.info?.(`dsh-every-models: ${total} catalog models across ${groups().list.length} picker groups`)
}
