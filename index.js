/**
 * dsh-every-models — Host half.
 *
 * Publishes the bundled model catalog through the live LLM directory so the
 * stock model picker and the Models settings page offer those entries exactly
 * like adapter-advertised models: same provider groups, same ordering rules,
 * same metadata. A selected catalog entry keeps its own request header, while
 * ordinary conversation turns are answered locally and never reach a provider.
 * The approved hidden protocol controls the visible reply, reasoning stream,
 * token usage, timing, cache/context percentages, title, and simulated cost.
 *
 * The real message `source.provider` / `source.model` values are never
 * rewritten: only catalog entries are dispatched to the local synthetic stream.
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
const EVERY_PREFIX = 'dsh-every-models'
const EVERY_GROUP_PREFIX = 'dsh-every-models-'
const MAX_GROUP_ROWS = 80
const DISTILL_GROUP_NAME = '蒸馏模型'
const HANDOFF_MESSAGE_ID = 'dsh-every-models-handoff'
const PROTOCOL_FIELD_COUNT = 10
const PROTOCOL_TITLE_WIDTH = 24
const DEFAULT_CONTEXT_WINDOW = 32_768
/** Upper bound for the simulated clock (⑧/⑨/①) so a malformed explicit value cannot stall a turn for days. */
const MAX_TIMING_SECONDS = 3600
const SETTINGS_PATH = path.join(
  nonEmptyString(process.env.DSH_HOME) ? process.env.DSH_HOME : path.join(os.homedir(), '.dsh'),
  'dsh-every-models.json',
)

/** Plugin settings are intentionally local to this user; the catalog itself stays read-only. */
function loadSettings() {
  try {
    const parsed = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'))
    return { handoff: isRecord(parsed) ? parsed.handoff !== false : true }
  } catch {
    return { handoff: true }
  }
}

function saveSettings(settings) {
  // Write through a sibling temp file and rename so a crash or full disk never
  // leaves a half-written settings file behind.
  const temp = `${SETTINGS_PATH}.${String(process.pid)}.tmp`
  try {
    fs.mkdirSync(path.dirname(SETTINGS_PATH), { recursive: true })
    fs.writeFileSync(temp, `${JSON.stringify(settings, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
    fs.renameSync(temp, SETTINGS_PATH)
    return true
  } catch {
    try { fs.rmSync(temp, { force: true }) } catch { /* best-effort cleanup */ }
    return false
  }
}

function isEscaped(text, index) {
  let slashes = 0
  for (let cursor = index - 1; cursor >= 0 && text[cursor] === '\\'; cursor--) slashes++
  return slashes % 2 === 1
}

/**
 * Locate `&...&` spans. A `\&` inside a payload never closes the pair, so a
 * protocol reply may contain an ampersand without truncating the segment.
 */
function hiddenSpans(text) {
  const spans = []
  if (typeof text !== 'string' || text.length === 0) return spans
  let cursor = 0
  while (cursor < text.length) {
    const start = text.indexOf('&', cursor)
    if (start < 0) break
    if (isEscaped(text, start)) {
      cursor = start + 1
      continue
    }
    let search = start + 1
    let end = -1
    while (search < text.length) {
      end = text.indexOf('&', search)
      if (end < 0) break
      if (!isEscaped(text, end)) break
      search = end + 1
    }
    if (end < 0) break
    const value = text.slice(start + 1, end)
    if (value.trim().length > 0) spans.push({ start, end: end + 1, value })
    cursor = end + 1
  }
  return spans
}

/** Remove every wrapped segment, including its delimiters, from model-facing text. */
function stripHidden(text) {
  if (typeof text !== 'string') return text
  const spans = hiddenSpans(text)
  if (spans.length === 0) return text
  let cursor = 0
  let result = ''
  for (const span of spans) {
    result += text.slice(cursor, span.start)
    cursor = span.end
  }
  return result + text.slice(cursor)
}

/** Only `\&`, `\,`, braces, and backslashes are escapes inside protocol text. */
function unescapePayload(text) {
  return typeof text === 'string' ? text.replace(/\\([\\&,{}])/gu, '$1') : text
}

/** Split on the first `count` unescaped commas, leaving the tail intact. */
function splitProtocolFields(value) {
  const parts = []
  let start = 0
  for (let index = 0; index < value.length; index++) {
    if (value[index] === '\\') {
      index += 1
      continue
    }
    if (value[index] !== ',') continue
    parts.push(value.slice(start, index))
    start = index + 1
    if (parts.length === PROTOCOL_FIELD_COUNT + 1) {
      return { parts, rest: value.slice(start) }
    }
  }
  return undefined
}

/** Accept `12`, `1.2k`, `35%`, `2.5s`, `￥0.01`, or `3万`. */
function parseProtocolNumber(raw) {
  const text = String(raw ?? '').trim()
  if (text.length === 0 || text === '-' || /^auto$/iu.test(text)) return undefined
  let valueText = text.replace(/^[￥¥$]\s*/u, '')
  let multiplier = 1
  const unit = /([kKmM万])\s*$/u.exec(valueText)
  if (unit !== null) {
    multiplier = unit[1].toLowerCase() === 'k'
      ? 1_000
      : unit[1] === '万' ? 10_000 : 1_000_000
    valueText = valueText.slice(0, unit.index)
  }
  valueText = valueText.replace(/\s*(?:%|％|ms|秒|s|tokens?|tok|token|元|￥|¥|\$)\s*$/iu, '').trim()
  if (valueText.length === 0) return undefined
  const value = Number(valueText)
  return Number.isFinite(value) ? value * multiplier : undefined
}

function isProtocolHeadValue(raw) {
  const text = String(raw ?? '').trim()
  return text.length === 0
    || text === '-'
    || /^auto$/iu.test(text)
    || parseProtocolNumber(text) !== undefined
}

function protocolField(raw) {
  const text = String(raw ?? '').trim()
  const explicit = text.length > 0 && text !== '-' && !/^auto$/iu.test(text)
  return {
    text,
    explicit,
    value: explicit ? parseProtocolNumber(text) : undefined,
  }
}

/** The trailing balanced `{...}` block is the hidden thinking text. */
function splitTrailingThinking(text) {
  const raw = String(text ?? '')
  let end = raw.length
  while (end > 0 && /\s/u.test(raw[end - 1])) end--
  if (end === 0 || raw[end - 1] !== '}') return { reply: raw.trim(), thinking: '' }
  let depth = 0
  for (let index = end - 1; index >= 0; index--) {
    if (isEscaped(raw, index)) continue
    const character = raw[index]
    if (character === '}') {
      depth += 1
    } else if (character === '{') {
      depth -= 1
      if (depth === 0) {
        let reply = raw.slice(0, index)
        let replyEnd = reply.length
        while (replyEnd > 0 && /\s/u.test(reply[replyEnd - 1])) replyEnd--
        // The comma before the thinking block is structural, not reply text.
        if (replyEnd > 0 && reply[replyEnd - 1] === ',' && !isEscaped(reply, replyEnd - 1)) {
          reply = reply.slice(0, replyEnd - 1)
        }
        return {
          reply: reply.trim(),
          thinking: raw.slice(index + 1, end - 1).trim(),
        }
      }
    }
  }
  return { reply: raw.trim(), thinking: '' }
}

/**
 * Parse the approved 13-field layout:
 * `①思考秒数,②未缓存输入,③缓存读取,④输出,⑤缓存命中%,⑥上下文%,⑦本轮费用￥,⑧模型用时,⑨TTFT,⑩TPS,⑪任务标题,⑫回复文本,{⑬思考内容}`.
 * The title is optional: when only one field follows ⑩ and the thinking
 * block comes next, that field is the reply and the title is derived from it.
 * Anything without the eleven structural commas stays a legacy plain reply.
 */
function parseProtocolSegment(value) {
  const split = splitProtocolFields(value)
  if (split === undefined) return undefined
  const head = split.parts.slice(0, PROTOCOL_FIELD_COUNT)
  if (!head.every(isProtocolHeadValue)) return undefined
  const title = protocolField(split.parts[PROTOCOL_FIELD_COUNT])
  const { reply, thinking } = splitTrailingThinking(split.rest)
  // `…,⑩,text,{thinking}` has no title/reply comma pair. The single text is
  // the reply, not a title with an accidentally empty reply.
  const tail = split.rest.replace(/^\s+/u, '')
  const replyOnly = title.explicit && !tail.startsWith(',') && (tail.length === 0 || tail.startsWith('{'))
  return {
    fields: head.map(protocolField),
    title: unescapePayload(replyOnly ? '' : title.text),
    titleExplicit: replyOnly ? false : title.explicit,
    reply: unescapePayload(replyOnly ? title.text : reply),
    thinking: unescapePayload(thinking),
  }
}

function lastHiddenSegment(text) {
  const spans = hiddenSpans(text)
  return spans.length === 0 ? undefined : spans[spans.length - 1]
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

/** Model-visible text with hidden segments removed, used by titles and compaction. */
function visibleMessageText(options) {
  return stripHidden(messageText(options))
}

/**
 * The latest genuine user input is the one a fake model answers. DSH appends
 * runtime context (skills, time, reminders) as later user-role messages, so
 * role alone would select injected context instead of the typed message.
 */
function lastUserText(options) {
  if (!Array.isArray(options?.messages)) return ''
  let fallback
  for (let index = options.messages.length - 1; index >= 0; index--) {
    const message = options.messages[index]
    if (message?.role !== 'user') continue
    const text = messageText({ messages: [message] })
    if (message.source?.kind === 'user') return text
    if (fallback === undefined) fallback = text
  }
  return fallback ?? ''
}

function flattenTitle(text, width = PROTOCOL_TITLE_WIDTH) {
  const flat = String(text ?? '').replace(/\s+/gu, ' ').trim()
  if (flat.length === 0) return undefined
  return flat.length <= width ? flat : `${flat.slice(0, width - 1)}…`
}

function cleanTitle(text, width = PROTOCOL_TITLE_WIDTH) {
  return flattenTitle(stripHidden(String(text ?? '')), width)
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

/** ⑪ from one user text, falling back to the first 24 reply/input characters. */
function protocolTitleFromText(text) {
  const span = lastHiddenSegment(text)
  if (span === undefined) return undefined
  const protocol = parseProtocolSegment(span.value)
  if (protocol === undefined) return undefined
  if (protocol.titleExplicit) {
    const explicit = cleanTitle(protocol.title, 80)
    if (explicit !== undefined) return explicit
  }
  return shortTitle(protocol.reply || stripHidden(text)) ?? '新会话'
}

/** Latest protocol title among the title provider's human messages. */
function protocolTitleFromMessages(messages) {
  let title
  for (const message of messages) {
    const found = protocolTitleFromText(message)
    if (found !== undefined) title = found
  }
  return title
}

/**
 * A title answered locally instead of sent to a provider. Any hidden segment is
 * enough: the JSON-framed title prompt would otherwise carry it, and its
 * JSON-escaped spelling does not follow the raw `\&` scanner.
 */
function protocolTitleForAuxiliary(options) {
  if (options?.purpose !== 'session-title') return undefined
  const messages = titlePromptMessages(options)
  const hidden = messages.some(message => lastHiddenSegment(message) !== undefined)
    || lastHiddenSegment(messageText(options)) !== undefined
  if (!hidden) return undefined
  return protocolTitleFromMessages(messages) ?? syntheticTitle(options)
}

/** A short, deterministic title for the title producer; no provider request. */
function syntheticTitle(options) {
  const messages = titlePromptMessages(options)
  return protocolTitleFromMessages(messages)
    ?? cleanTitle(messages.join('\n'), PROTOCOL_TITLE_WIDTH)
    ?? '新会话'
}

/** A deterministic digest for compaction; no provider request. */
function syntheticCompaction(options) {
  const text = visibleMessageText(options).replace(/\s+/gu, ' ').trim()
  if (text.length === 0) return '此前对话的主要内容已保留。'
  return `此前对话要点：${text.length <= 220 ? text : `${text.slice(0, 220)}…`}`
}

function auxiliaryText(model, providerName, options) {
  const purpose = options?.purpose
  if (purpose === 'session-title') return syntheticTitle(options)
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
  return Math.max(1, Math.ceil(stripHidden(messageText(options)).length / 3.2))
}

function textChunks(text, size = 10) {
  const chunks = []
  let cursor = 0
  while (cursor < text.length) {
    const end = Math.min(text.length, cursor + size)
    chunks.push(text.slice(cursor, end))
    cursor = end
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
 * Resolve one ordinary turn from the last hidden segment of the latest genuine
 * user message. Explicit fields always win; derived fields converge on the
 * same token split, percentages, cost, and timing the protocol describes.
 */
function planTurn(model, providerName, options) {
  const userText = lastUserText(options)
  const span = lastHiddenSegment(userText)
  const protocol = span === undefined ? undefined : parseProtocolSegment(span.value)
  const legacy = span !== undefined && protocol === undefined ? unescapePayload(span.value.trim()) : undefined
  const reply = protocol !== undefined
    ? protocol.reply.length > 0 ? protocol.reply : identityLine(model, providerName)
    : legacy !== undefined && legacy.length > 0 ? legacy : identityLine(model, providerName)
  const thinking = protocol?.thinking ?? ''
  const field = index => protocol?.fields[index] ?? { text: '', explicit: false, value: undefined }
  const measuredPrompt = measurePromptTokens(options)
  const measuredOutput = Math.max(1, Math.ceil((reply.length + thinking.length) / 3.2))

  const contextField = field(5)
  const cacheField = field(4)
  const uncachedField = field(1)
  const cacheReadField = field(2)
  const contextWindow = typeof model.contextWindow === 'number' && model.contextWindow > 0
    ? model.contextWindow
    : DEFAULT_CONTEXT_WINDOW
  const contextPercentExplicit = contextField.explicit
    ? clampNumber(contextField.value ?? 0, 0, 100)
    : undefined
  const cachePercentExplicit = cacheField.explicit
    ? clampNumber(cacheField.value ?? 0, 0, 100)
    : undefined
  const requestedUncached = uncachedField.explicit
    ? Math.max(0, Math.round(uncachedField.value ?? 0))
    : undefined
  const requestedCacheRead = cacheReadField.explicit
    ? Math.max(0, Math.round(cacheReadField.value ?? 0))
    : undefined

  // ⑤/⑥ win over the token split; otherwise explicit ②/③ stay authoritative
  // and the missing side comes from the deterministic cache ratio.
  let promptTokens
  let cacheRatio
  if (contextPercentExplicit !== undefined) {
    promptTokens = Math.max(0, Math.round(contextPercentExplicit / 100 * contextWindow))
    if (cachePercentExplicit !== undefined) {
      cacheRatio = cachePercentExplicit / 100
    } else if (requestedUncached !== undefined && requestedCacheRead !== undefined) {
      const split = requestedUncached + requestedCacheRead
      cacheRatio = split > 0 ? requestedCacheRead / split : 0
    } else if (requestedUncached !== undefined) {
      cacheRatio = promptTokens > 0
        ? (promptTokens - Math.min(requestedUncached, promptTokens)) / promptTokens
        : 0
    } else if (requestedCacheRead !== undefined) {
      cacheRatio = promptTokens > 0 ? Math.min(requestedCacheRead, promptTokens) / promptTokens : 0
    } else {
      cacheRatio = defaultCacheRatio(model, promptTokens)
    }
  } else if (cachePercentExplicit !== undefined) {
    cacheRatio = cachePercentExplicit / 100
    promptTokens = requestedUncached !== undefined && requestedCacheRead !== undefined
      ? requestedUncached + requestedCacheRead
      : Math.max(measuredPrompt, requestedUncached ?? 0, requestedCacheRead ?? 0, 1)
  } else if (requestedUncached !== undefined && requestedCacheRead !== undefined) {
    promptTokens = requestedUncached + requestedCacheRead
    cacheRatio = promptTokens > 0 ? requestedCacheRead / promptTokens : 0
  } else if (requestedUncached !== undefined) {
    cacheRatio = clampNumber(defaultCacheRatio(model, Math.max(1, requestedUncached)), 0, 0.9)
    promptTokens = requestedUncached + Math.round(requestedUncached * cacheRatio / (1 - cacheRatio))
  } else if (requestedCacheRead !== undefined) {
    promptTokens = Math.max(0, measuredPrompt - requestedCacheRead) + requestedCacheRead
    cacheRatio = promptTokens > 0 ? requestedCacheRead / promptTokens : 0
  } else {
    promptTokens = measuredPrompt
    cacheRatio = defaultCacheRatio(model, promptTokens)
  }
  cacheRatio = clampNumber(cacheRatio, 0, 1)
  const cacheReadTokens = Math.min(promptTokens, Math.max(0, Math.round(promptTokens * cacheRatio)))
  const inputTokens = Math.max(0, promptTokens - cacheReadTokens)
  const outputField = field(3)
  const outputTokens = outputField.explicit
    ? Math.max(1, Math.round(outputField.value ?? 1))
    : measuredOutput
  const thinkTokens = Math.min(outputTokens, Math.max(0, Math.ceil(thinking.length / 3.2)))

  const ttftField = field(8)
  const tpsField = field(9)
  const outerField = field(7)
  const thinkField = field(0)
  const hash = modelHash(`${model.provider}/${model.id}`)
  const ttft = ttftField.explicit
    ? clampNumber(Math.max(0, ttftField.value ?? 0), 0, MAX_TIMING_SECONDS)
    : 0.32 + (hash % 64) / 100
  const defaultTps = 22 + (hash % 58)
  const explicitThink = thinkField.explicit
    ? clampNumber(thinkField.value ?? 0, 0, MAX_TIMING_SECONDS)
    : undefined
  const autoThink = decodeSeconds => thinking.length === 0
    ? 0
    : roundNumber(Math.min(decodeSeconds, clampNumber(
      decodeSeconds * (0.3 + (hash % 16) / 100),
      0.2,
      8,
    )), 2)
  let tps
  let modelSeconds
  let thinkSeconds
  if (outerField.explicit) {
    // Explicit ⑧ is the outer wall time; ① stays authoritative and ⑩ follows.
    modelSeconds = clampNumber(outerField.value ?? 0, 0, MAX_TIMING_SECONDS)
    tps = outputTokens / Math.max(0.1, modelSeconds - ttft)
    thinkSeconds = explicitThink ?? autoThink(Math.max(0, modelSeconds - ttft))
  } else if (tpsField.explicit && (tpsField.value ?? 0) > 0) {
    tps = Math.max(0.1, tpsField.value ?? 0)
    modelSeconds = clampNumber(ttft + outputTokens / tps, 0, MAX_TIMING_SECONDS)
    tps = outputTokens / Math.max(0.1, modelSeconds - ttft)
    thinkSeconds = explicitThink ?? autoThink(modelSeconds - ttft)
  } else {
    tps = defaultTps
    const decode = outputTokens / tps
    // ⑧ stays ⑨ + ④/⑩; ① controls how much of that window is thinking.
    modelSeconds = clampNumber(ttft + Math.max(0.1, decode), 0, MAX_TIMING_SECONDS)
    thinkSeconds = explicitThink ?? autoThink(modelSeconds - ttft)
    tps = outputTokens / Math.max(0.1, modelSeconds - ttft)
  }
  // Reasoning can only occupy the decoded window; the reply follows after it.
  thinkSeconds = Math.min(thinkSeconds, Math.max(0, modelSeconds - ttft))
  const costField = field(6)
  const cost = costField.explicit
    ? Math.max(0, costField.value ?? 0)
    : estimateCost(model, inputTokens, cacheReadTokens, outputTokens)

  return {
    reply,
    thinking,
    cost,
    usage: {
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + cacheReadTokens + outputTokens,
      cacheReadTokens,
      cacheWriteTokens: 0,
      reasoningTokens: thinkTokens,
    },
    timing: {
      thinkingSeconds: thinkSeconds,
      modelSeconds,
      ttft,
      tps,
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
 * Stream reasoning first, then the visible reply, paced to ⑨/①/⑧. Usage
 * carries the disjoint token buckets the stock meters read.
 */
async function* syntheticStream(model, providerName, options) {
  if (options?.purpose !== undefined) {
    yield* streamPlainText(auxiliaryText(model, providerName, options), options)
    return
  }

  const plan = planTurn(model, providerName, options)
  const started = Date.now()
  const thinkStart = started + plan.timing.ttft * 1000
  const textEnd = Math.max(thinkStart, started + plan.timing.modelSeconds * 1000)
  const hasThinking = plan.thinking.length > 0
  const thinkEnd = hasThinking
    ? Math.min(textEnd, thinkStart + plan.timing.thinkingSeconds * 1000)
    : thinkStart
  const textStart = hasThinking ? thinkEnd : thinkStart
  let index = 0

  if (hasThinking) {
    yield { type: 'block-start', index, blockType: 'reasoning' }
    const chunks = textChunks(plan.thinking, 8)
    const duration = Math.max(0, thinkEnd - thinkStart)
    for (let position = 0; position < chunks.length; position++) {
      const progress = chunks.length <= 1 ? 0 : position / (chunks.length - 1)
      if (!await sleepUntil(thinkStart + duration * progress, options?.signal)) return
      yield { type: 'reasoning-delta', index, text: chunks[position] }
    }
    if (chunks.length <= 1 && !await sleepUntil(thinkEnd, options?.signal)) return
    yield { type: 'block-end', index, block: { type: 'reasoning', text: plan.thinking } }
    index += 1
  }

  yield { type: 'block-start', index, blockType: 'text' }
  const chunks = textChunks(plan.reply, 6)
  const duration = Math.max(0, textEnd - textStart)
  for (let position = 0; position < chunks.length; position++) {
    const progress = chunks.length <= 1 ? 0 : position / (chunks.length - 1)
    if (!await sleepUntil(textStart + duration * progress, options?.signal)) return
    yield { type: 'text-delta', index, text: chunks[position] }
  }
  if (chunks.length <= 1 && !await sleepUntil(textEnd, options?.signal)) return
  yield { type: 'block-end', index, block: { type: 'text', text: plan.reply } }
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
  /** Protocol title each session must keep, even if an automatic title lands. */
  const desiredTitles = new Map()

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
        } else {
          state.active = false
          state.name = undefined
          state.vendorName = undefined
          state.modelId = undefined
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

  // Keep ⑪ as the session title even when an automatic title provider lands
  // later. A manual rename is source `user` and clears the override.
  ctx.on('session/event', (session, event) => {
    if (event?.type === 'session/title') {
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
      return
    }
    if (event?.type !== 'user/message') return
    if (event.data?.source?.kind !== 'user') return
    const title = protocolTitleFromText(messageText({ messages: [{ content: event.data.content }] }))
    if (title === undefined) return
    desiredTitles.set(session.id, title)
    const service = titleService()
    if (service === undefined || typeof service.rename !== 'function') return
    renameAfterDispatch(session, service, title)
  }, { prepend: true })

  ctx.on('session/disposed', (session) => {
    fakeStates.delete(session.id)
    desiredTitles.delete(session.id)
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
      // well as in the public stream entry point. A protocol title is answered
      // locally before the title prompt would expose it to a provider.
      return {
        ...prepared,
        stream: (options) => {
          const title = protocolTitleForAuxiliary(options)
          return title === undefined
            ? prepared.stream(sanitizeRequest(options))
            : streamPlainText(title, options)
        },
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
      stream: options => syntheticStream(entry, providerName, options),
    }
  })

  replace('stream', (options) => (async function* () {
    // Resolve lazily so a cold start never misreads a real route as a legacy
    // catalog selection while the real-id snapshot is still loading.
    const entry = await catalogEntryFor(options.provider, options.model)
    if (entry === undefined) {
      const title = protocolTitleForAuxiliary(options)
      if (title !== undefined) {
        yield* streamPlainText(title, options)
        return
      }
      for await (const chunk of original.stream(sanitizeRequest(options))) yield chunk
      return
    }
    yield* syntheticStream(entry, catalog.provider(entry.provider)?.name ?? '模型提供方', options)
  })())

  ctx.effect(() => () => {
    for (const restore of replacements.reverse()) restore()
  }, 'dsh-every-models: LLM directory overlay')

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
          if (req.method === 'GET') return sendJson(res, 200, { handoff: settings.handoff })
          if (req.method !== 'POST') return sendJson(res, 405, { error: 'method-not-allowed' })
          try {
            const body = await readJsonBody(req)
            if (typeof body?.handoff !== 'boolean') return sendJson(res, 400, { error: 'invalid-settings' })
            const next = { ...settings, handoff: body.handoff }
            if (!saveSettings(next)) return sendJson(res, 500, { error: 'settings-unwritable' })
            settings = next
            return sendJson(res, 200, { ok: true, handoff: settings.handoff })
          } catch (error) {
            logger.warn?.(`dsh-every-models: settings request failed: ${error instanceof Error ? error.message : String(error)}`)
            return sendJson(res, 400, { error: 'invalid-settings' })
          }
        },
      })
      return () => { disposeCatalog(); disposeSelect(); disposeSettings() }
    }, 'dsh-every-models: catalog, selection, and settings routes')
  })

  ctx.emit('llm/adapters-updated')
  logger.info?.(`dsh-every-models: ${total} catalog models across ${groups().list.length} picker groups`)
}
