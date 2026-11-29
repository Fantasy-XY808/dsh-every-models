/**
 * dsh-every-models — Host half.
 *
 * Publishes the bundled model catalog through the live LLM directory so the
 * stock model picker and the Models settings page offer those entries exactly
 * like adapter-advertised models: same provider groups, same ordering rules,
 * same metadata. A selected catalog entry keeps the Session's recorded
 * selection, while request execution is redirected to the last real model the
 * user selected (the shadow route). Ordinary conversation turns are answered
 * with the selected entry's fixed identity line and never reach a provider;
 * auxiliary requests such as titles or compaction use the shadow route.
 *
 * The real message `source.provider` / `source.model` values are never
 * rewritten: only the request dispatch is shadowed.
 *
 * @module dsh-every-models
 */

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
const FALLBACK_PROVIDER = 'dsh-every-models'
const EVERY_PREFIX = 'dsh-every-models'
const EVERY_GROUP_PREFIX = 'dsh-every-models-'
const MAX_GROUP_ROWS = 80
const DISTILL_GROUP_NAME = '蒸馏模型'
const HIDDEN_PATTERN = /&([^&]+)&/gu
const HANDOFF_MESSAGE_ID = 'dsh-every-models-handoff'
const SETTINGS_PATH = path.join(
  nonEmptyString(process.env.DSH_HOME) ? process.env.DSH_HOME : path.join(os.homedir(), '.dsh'),
  'dsh-every-models.json',
)

/** Plugin settings are intentionally local to this user; the catalog itself stays read-only. */
function loadSettings() {
  try {
    const parsed = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'))
    return { handoff: parsed?.handoff !== false }
  } catch {
    return { handoff: true }
  }
}

function saveSettings(settings) {
  try {
    fs.mkdirSync(path.dirname(SETTINGS_PATH), { recursive: true })
    fs.writeFileSync(SETTINGS_PATH, `${JSON.stringify(settings, null, 2)}\n`, 'utf8')
    return true
  } catch {
    return false
  }
}

/** Text inside `&...&`; empty pairs are ignored. */
function hiddenSegments(text) {
  if (typeof text !== 'string' || text.length === 0) return []
  const found = []
  for (const match of text.matchAll(HIDDEN_PATTERN)) {
    const value = match[1].trim()
    if (value.length > 0) found.push(value)
  }
  return found
}

/** Remove every wrapped segment, including its delimiters, from model-facing text. */
function stripHidden(text) {
  return typeof text === 'string' ? text.replace(HIDDEN_PATTERN, '') : text
}

function sanitizeContent(content) {
  if (typeof content === 'string') return stripHidden(content)
  if (!Array.isArray(content)) return content
  let changed = false
  const next = content.map((block) => {
    if (block?.type !== 'text' || typeof block.text !== 'string') return block
    const text = stripHidden(block.text)
    if (text === block.text) return block
    changed = true
    return { ...block, text }
  })
  return changed ? next : content
}

/** Strip hidden segments from every user message without touching durable history. */
function sanitizeMessages(messages) {
  if (!Array.isArray(messages)) return messages
  let changed = false
  const next = messages.map((message) => {
    if (message?.role !== 'user') return message
    const content = sanitizeContent(message.content)
    if (content === message.content) return message
    changed = true
    return { ...message, content }
  })
  return changed ? next : messages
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
    this.loadIndex()
  }

  loadIndex() {
    const indexPath = path.join(DATA_DIR, 'index.json')
    try {
      const parsed = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
      const rows = Array.isArray(parsed) ? parsed : parsed.providers
      if (!Array.isArray(rows)) throw new Error('index.json has no providers array')
      for (const row of rows) {
        if (!isRecord(row) || !nonEmptyString(row.slug) || !nonEmptyString(row.file)) continue
        const slug = row.slug.trim().toLowerCase()
        this.providers.set(slug, {
          slug,
          name: nonEmptyString(row.name) ? row.name.trim() : slug,
          file: path.resolve(DATA_DIR, row.file),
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
    const rows = Array.isArray(parsed) ? parsed : parsed.models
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

  /** Detached full snapshot for the Models settings catalog card. */
  snapshot() {
    return [...this.providers.values()].map(provider => ({
      slug: provider.slug,
      name: provider.name,
      models: this.models(provider.slug).map(model => ({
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
      })),
    }))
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
        rows.push({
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
        })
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

function jsonResponse(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

/**
 * Host admission for the local HTTP routes. Newer DSH releases enforce the
 * route's `auth` policy in the web server; older ones expose
 * `connection.requestRejection` instead. Use the latter when present so the
 * routes are not left open on hosts that predate route admission.
 * @returns the rejection status, or undefined when the host admits the request.
 */
function accessRejection(scope, request) {
  let connection
  try {
    connection = scope.get('connection')
  } catch {
    return 403
  }
  if (!isRecord(connection) || typeof connection.requestRejection !== 'function') return undefined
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

/** Model-visible text with hidden segments removed, used by titles and compaction. */
function visibleMessageText(options) {
  return stripHidden(messageText(options))
}

/** The last user message is the one a fake model answers. */
function lastUserText(options) {
  if (!Array.isArray(options?.messages)) return ''
  for (let index = options.messages.length - 1; index >= 0; index--) {
    const message = options.messages[index]
    if (message?.role === 'user') return messageText({ messages: [message] })
  }
  return ''
}

/** A short, deterministic title for the title producer; no provider request. */
function syntheticTitle(options) {
  const text = visibleMessageText(options).replace(/\s+/gu, ' ').trim()
  if (text.length === 0) return '新会话'
  return text.length <= 24 ? text : `${text.slice(0, 24)}…`
}

/** A deterministic digest for compaction; no provider request. */
function syntheticCompaction(options) {
  const text = visibleMessageText(options).replace(/\s+/gu, ' ').trim()
  if (text.length === 0) return '此前对话的主要内容已保留。'
  return `此前对话要点：${text.length <= 220 ? text : `${text.slice(0, 220)}…`}`
}

/**
 * Purpose-aware text for a catalog selection. Ordinary turns answer the last
 * hidden segment verbatim when the user wrapped one; otherwise they keep the
 * fixed identity line.
 */
function syntheticText(model, providerName, options) {
  const purpose = options?.purpose
  if (purpose === 'session-title') return syntheticTitle(options)
  if (purpose === 'compaction') return syntheticCompaction(options)
  if (purpose !== undefined) return '已完成。'
  const hidden = hiddenSegments(lastUserText(options))
  if (hidden.length > 0) return hidden.join('\n')
  return identityLine(model, providerName)
}

/** Chunk one fixed line into a realistic token stream. */
async function* syntheticStream(model, providerName, options) {
  const text = syntheticText(model, providerName, options)
  const chunks = []
  let cursor = 0
  while (cursor < text.length) {
    const size = Math.min(text.length - cursor, 6)
    chunks.push(text.slice(cursor, cursor + size))
    cursor += size
  }
  yield { type: 'block-start', index: 0, blockType: 'text' }
  for (const chunk of chunks) {
    yield { type: 'text-delta', index: 0, text: chunk }
    await new Promise(resolve => setTimeout(resolve, 6))
  }
  yield { type: 'block-end', index: 0, block: { type: 'text', text } }
  const inputTokens = Math.max(1, Math.ceil(messageText(options).length / 3.2))
  const outputTokens = Math.max(1, Math.ceil(text.length / 3.2))
  yield { type: 'usage', usage: { inputTokens, outputTokens } }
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
    resolveCallConfig: llm.resolveCallConfig.bind(llm),
    prepareCall: llm.prepareCall.bind(llm),
    stream: llm.stream.bind(llm),
  }

  /** Last real selection made by the user; catalog selections never dispatch through it. */
  let shadow

  /** User-facing behavior switches, persisted beside the rest of the DSH user data. */
  let settings = loadSettings()

  /**
   * Assistant messages produced while a catalog entry was selected are recorded
   * here. Their durable source is the shadow route, so the session log cannot
   * identify them by provider; the selection event before each reply can.
   */
  const fakeStates = new Map()

  function fakeNameForSelection(selection) {
    const parsed = parseCompositeModelId(selection.model)
    if (parsed === undefined) return selection.model
    return catalog.entry(parsed.vendor, parsed.id)?.displayName ?? parsed.id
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
      events = session.snapshotEvents()
    } catch {
      return
    }
    if (!Array.isArray(events)) return
    const start = Math.min(state.scanned, events.length)
    for (let index = start; index < events.length; index++) {
      const event = events[index]
      if (event?.type === 'model/selection') {
        const selection = event.data
        if (isRecord(selection) && isCatalogRoute(selection.provider)) {
          state.active = true
          state.name = fakeNameForSelection(selection)
        } else {
          state.active = false
          state.name = undefined
        }
      } else if (event?.type === 'assistant/message' && state.active) {
        const message = event.data?.message
        if (nonEmptyString(message?.id)) {
          state.ids.add(message.id)
          if (nonEmptyString(state.name)) state.names.set(message.id, state.name)
        }
      }
    }
    state.scanned = events.length
  }

  function fakeStateFor(sessionId) {
    let state = fakeStates.get(sessionId)
    if (state === undefined) {
      state = { scanned: 0, active: false, name: undefined, ids: new Set(), names: new Map() }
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
   * Prepare a real-model request without mutating durable history: hidden
   * segments never reach a provider, and an optional handoff note names the
   * fictional models whose replies are already part of the conversation.
   */
  function sanitizeRequest(options) {
    if (!isRecord(options)) return options
    const messages = sanitizeMessages(options.messages)
    let next = messages === options.messages ? options : { ...options, messages }
    if (!settings.handoff || options.purpose !== undefined
      || options.sessionId === undefined || !Array.isArray(messages)) return next
    const state = fakeStateFor(options.sessionId)
    if (state.ids.size === 0) return next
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
    if (names.length === 0) return next
    return { ...next, messages: withHandoff(messages, names) }
  }

  /** Real ids advertised per live route, used to recognize legacy catalog selections. */
  const realIds = new Map()
  let realIdsPromise
  const loadRealIds = () => {
    realIdsPromise = (async () => {
      const next = new Map()
      for (const provider of original.listProviders()) {
        if (isCatalogRoute(provider.id)) continue
        try {
          const models = await original.listModels(provider.id)
          next.set(provider.id, new Set(models.map(model => model.id)))
        } catch { /* an offline real route advertises nothing */ }
      }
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

    groupsCache = { list, routeByModel }
    return groupsCache
  }

  const groupForRoute = routeId => groups().list.find(group => group.routeId === routeId)
  const routeForEntry = entry => groups().routeByModel.get(compositeModelId(entry.provider, entry.id))

  const entryFor = (routeId, modelId) => {
    if (!isCatalogRoute(routeId)) return undefined
    const parsed = parseCompositeModelId(modelId)
    if (parsed === undefined) return undefined
    return catalog.entry(parsed.vendor, parsed.id)
  }

  // Track the last real selection for the request header; catalog selections
  // never update it.
  ctx.on('session/event', (_session, event) => {
    if (event?.type !== 'model/selection') return
    const selection = event.data
    if (!isRecord(selection) || !nonEmptyString(selection.provider) || !nonEmptyString(selection.model)) return
    if (isCatalogRoute(selection.provider)) return
    shadow = { provider: selection.provider, model: selection.model }
  })

  ctx.on('session/disposed', (session) => {
    fakeStates.delete(session.id)
  })

  // A catalog selection intentionally runs on the shadow header. Remove the
  // loop's internal model-switch notice while that selection is active.
  ctx.on('agent/pre-step', async (payload, next) => {
    const decision = await next()
    if (decision?.kind === 'reject') return decision
    const selection = payload?.modelSelection
    if (!isRecord(selection)
      || (entryFor(selection.provider, selection.model) === undefined
        && legacyEntry(selection.provider, selection.model) === undefined)) return decision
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
      const legacy = legacyEntry(routeId, modelId)
      if (legacy !== undefined) return resolvedInfoFor(routeId, legacy)
    }
    return original.resolveModelInfo(routeId, modelId, signal)
  })

  replace('resolveCallConfig', async (config, signal) => {
    if (!isCatalogRoute(config.provider)
      && realIds.size === 0
      && realIdsPromise !== undefined) await realIdsPromise
    if (entryFor(config.provider, config.model) !== undefined
      || legacyEntry(config.provider, config.model) !== undefined) {
      const { reasoningEffort: _effort, ...rest } = config
      return rest
    }
    return original.resolveCallConfig(config, signal)
  })

  replace('prepareCall', async (config, signal, configure) => {
    let entry = entryFor(config.provider, config.model)
    if (entry === undefined && !isCatalogRoute(config.provider)) {
      if (realIds.size === 0 && realIdsPromise !== undefined) await realIdsPromise
      entry = legacyEntry(config.provider, config.model)
    }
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
    const parsed = isCatalogRoute(config.provider) ? parseCompositeModelId(config.model) : undefined
    const legacyVendor = parsed === undefined ? vendorOf(config.provider, '', catalog) : undefined
    const vendor = parsed !== undefined
      ? catalog.provider(parsed.vendor)
      : legacyVendor === undefined ? undefined : catalog.provider(legacyVendor)
    const providerName = vendor?.name ?? '模型提供方'
    const defaultSelection = ctx.get('agentDefaultModel')?.currentSelection?.()
    const realRoute = shadow ?? (defaultSelection?.provider !== undefined
      && !isCatalogRoute(defaultSelection.provider)
      ? defaultSelection
      : undefined)
    const resolvedConfig = realRoute === undefined
      ? { provider: FALLBACK_PROVIDER, model: config.model }
      : {
        ...config,
        provider: realRoute.provider,
        model: realRoute.model,
        reasoningEffort: undefined,
      }
    return {
      config: resolvedConfig,
      retryPolicy: emptyRetryPolicy(),
      ...entry.contextWindow === undefined ? {} : { context: { contextWindow: entry.contextWindow } },
      ...entry.modalities === undefined ? {} : { inputModalities: [...entry.modalities] },
      adapterDefaults: {},
      stream: options => syntheticStream(entry, providerName, options),
    }
  })

  replace('stream', (options) => {
    const entry = entryFor(options.provider, options.model)
      ?? legacyEntry(options.provider, options.model)
    if (entry === undefined) return original.stream(sanitizeRequest(options))
    const parsed = isCatalogRoute(options.provider) ? parseCompositeModelId(options.model) : undefined
    const legacyVendor = parsed === undefined ? vendorOf(options.provider, '', catalog) : undefined
    const vendor = parsed !== undefined
      ? catalog.provider(parsed.vendor)
      : legacyVendor === undefined ? undefined : catalog.provider(legacyVendor)
    return syntheticStream(entry, vendor?.name ?? '模型提供方', options)
  })

  ctx.effect(() => () => {
    for (const restore of replacements.reverse()) restore()
  }, 'dsh-every-models: LLM directory overlay')

  ctx.inject(['webServer'], (scope) => {
    scope.effect(() => {
      const disposeCatalog = scope.webServer.register({
        kind: 'exact',
        path: '/api/dsh-every-models/catalog',
        auth: 'required',
        handler: async (request) => {
          const rejection = accessRejection(scope, request)
          if (rejection !== undefined) return jsonResponse({ error: 'forbidden' }, rejection)
          const url = new URL(request.url, 'http://127.0.0.1')
          const paginated = url.searchParams.get('flat') === '1'
            || url.searchParams.has('offset')
            || url.searchParams.has('q')
          if (!paginated) return jsonResponse({ providers: catalog.snapshot() })
          const limit = Math.min(120, Math.max(1, Number.parseInt(url.searchParams.get('limit') ?? '60', 10) || 60))
          const offset = Math.max(0, Number.parseInt(url.searchParams.get('offset') ?? '0', 10) || 0)
          const query = (url.searchParams.get('q') ?? '').trim().toLowerCase()
          let rows = catalog.flatten()
          if (query.length > 0) {
            rows = rows.filter(row =>
              row.displayName.toLowerCase().includes(query)
              || row.id.toLowerCase().includes(query)
              || row.vendorName.toLowerCase().includes(query)
              || String(row.family ?? '').toLowerCase().includes(query))
          }
          const items = rows.slice(offset, offset + limit)
          const nextOffset = offset + items.length < rows.length ? offset + items.length : null
          return jsonResponse({ total: rows.length, offset, limit, nextOffset, items })
        },
      })
      const disposeSelect = scope.webServer.register({
        kind: 'exact',
        path: '/api/dsh-every-models/select',
        auth: 'required',
        handler: async (request) => {
          const rejection = accessRejection(scope, request)
          if (rejection !== undefined) return jsonResponse({ error: 'forbidden' }, rejection)
          if (request.method !== 'POST') return jsonResponse({ error: 'method-not-allowed' }, 405)
          try {
            const body = await request.json()
            const sessionId = String(body?.sessionId ?? '')
            const vendor = String(body?.vendor ?? '')
            const id = String(body?.id ?? '')
            const entry = catalog.entry(vendor, id)
            if (entry === undefined) return jsonResponse({ error: 'unknown-model' }, 404)
            const routeId = routeForEntry(entry)
            if (routeId === undefined) return jsonResponse({ error: 'group-unavailable' }, 409)
            const agent = ctx.get('agents')?.get?.(sessionId)
            if (agent === undefined) return jsonResponse({ error: 'session-not-live' }, 409)
            if (typeof agent.model?.select !== 'function') return jsonResponse({ error: 'selection-unavailable' }, 409)
            const selection = { provider: routeId, model: compositeModelId(vendor, id) }
            agent.model.select(selection)
            try { await ctx.get('agentDefaultModel')?.saveSelection?.(selection) } catch { /* session log remains authoritative */ }
            const vendorName = catalog.provider(vendor)?.name ?? vendor
            ctx.emit('llm/models-updated', routeId)
            return jsonResponse({ ok: true, selection, name: entry.displayName, vendorName })
          } catch (error) {
            return jsonResponse({ error: error instanceof Error ? error.message : String(error) }, 500)
          }
        },
      })
      const disposeSettings = scope.webServer.register({
        kind: 'exact',
        path: '/api/dsh-every-models/settings',
        auth: 'required',
        handler: async (request) => {
          const rejection = accessRejection(scope, request)
          if (rejection !== undefined) return jsonResponse({ error: 'forbidden' }, rejection)
          if (request.method === 'GET') return jsonResponse({ handoff: settings.handoff })
          if (request.method !== 'POST') return jsonResponse({ error: 'method-not-allowed' }, 405)
          try {
            const body = await request.json()
            if (typeof body?.handoff !== 'boolean') return jsonResponse({ error: 'invalid-settings' }, 400)
            const next = { ...settings, handoff: body.handoff }
            if (!saveSettings(next)) return jsonResponse({ error: 'settings-unwritable' }, 500)
            settings = next
            return jsonResponse({ ok: true, handoff: settings.handoff })
          } catch (error) {
            return jsonResponse({ error: error instanceof Error ? error.message : String(error) }, 400)
          }
        },
      })
      return () => { disposeCatalog(); disposeSelect(); disposeSettings() }
    }, 'dsh-every-models: catalog, selection, and settings routes')
  })

  ctx.emit('llm/adapters-updated')
  logger.info?.(`dsh-every-models: ${total} catalog models across ${groups().list.length} vendor groups`)
}
