#!/usr/bin/env node
/** Validate the bundled catalog and the provider index. */
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/u, '$1')), '..')
const dataDir = path.join(root, 'data')
const modelsDir = path.join(dataDir, 'models')
const MIN = '2013-01-01'
const MAX = new Date().toISOString().slice(0, 10)
const BANNED = ['仅展示', '不可用', '历史模型', '历史版本', '占位', '演示', 'Ghost', '不能推理', '不可推理']
const problems = []
let total = 0
const allIds = new Map()
const providers = new Map()

for (const file of fs.readdirSync(modelsDir).filter(name => name.endsWith('.json')).sort()) {
  const slug = file.slice(0, -5)
  let parsed
  try {
    parsed = JSON.parse(fs.readFileSync(path.join(modelsDir, file), 'utf8'))
  } catch (error) {
    problems.push(`${file}: invalid JSON: ${error.message}`)
    continue
  }
  const name = typeof parsed.name === 'string' ? parsed.name : slug
  const models = Array.isArray(parsed) ? parsed : parsed.models
  if (!Array.isArray(models)) {
    problems.push(`${file}: no models array`)
    continue
  }
  if (models.length === 0) problems.push(`${file}: empty catalog`)
  const ids = new Set()
  for (const [index, model] of models.entries()) {
    const where = `${file}[${index}]`
    if (typeof model?.id !== 'string' || model.id.trim() === '') { problems.push(`${where}: id missing`); continue }
    if (ids.has(model.id)) problems.push(`${where}: duplicate id ${model.id}`)
    ids.add(model.id)
    const globalId = `${slug}/${model.id}`
    if (allIds.has(globalId)) problems.push(`${where}: duplicate global id ${globalId}`)
    allIds.set(globalId, true)
    if (typeof model.displayName !== 'string' || model.displayName.trim() === '') problems.push(`${where}: displayName missing`)
    if (typeof model.family !== 'string' || model.family.trim() === '') problems.push(`${where}: family missing`)
    if (typeof model.releaseDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(model.releaseDate)) {
      problems.push(`${where}: releaseDate invalid`)
    } else if (model.releaseDate < MIN || model.releaseDate > MAX) {
      problems.push(`${where}: releaseDate out of range ${model.releaseDate}`)
    }
    for (const field of ['contextWindow', 'maxOutput']) {
      if (!Number.isInteger(model[field]) || model[field] <= 0) problems.push(`${where}: ${field} invalid`)
    }
    if (!Array.isArray(model.modalities) || model.modalities.length === 0
      || model.modalities.some(value => value !== 'text' && value !== 'image')) {
      problems.push(`${where}: modalities invalid`)
    }
    const text = [model.displayName, model.description, model.parameters, model.family].filter(Boolean).join(' ')
    for (const word of BANNED) if (text.includes(word)) problems.push(`${where}: banned wording ${word}`)
    if (model.reasoning !== undefined) {
      if (!Array.isArray(model.reasoning.efforts) || model.reasoning.efforts.length < 2) {
        problems.push(`${where}: reasoning ladder too short`)
      }
      if (typeof model.reasoning.defaultEffort !== 'string') problems.push(`${where}: reasoning default missing`)
      else if (!model.reasoning.efforts.some(effort => effort.id === model.reasoning.defaultEffort)) {
        problems.push(`${where}: reasoning default not in ladder`)
      }
    }
  }
  total += models.length
  providers.set(slug, { name, count: models.length })
}

let index
try { index = JSON.parse(fs.readFileSync(path.join(dataDir, 'index.json'), 'utf8')) } catch (error) {
  problems.push(`index.json invalid: ${error.message}`)
}
if (index !== undefined) {
  const rows = Array.isArray(index) ? index : index.providers
  if (!Array.isArray(rows)) problems.push('index.json has no providers')
  else {
    const indexed = new Set()
    for (const row of rows) {
      if (typeof row.slug !== 'string' || typeof row.file !== 'string') { problems.push('index row invalid'); continue }
      indexed.add(row.slug)
      if (!providers.has(row.slug)) problems.push(`index row ${row.slug} has no catalog file`)
      const fixture = providers.get(row.slug)
      if (fixture !== undefined && row.count !== undefined && row.count !== fixture.count) {
        problems.push(`index row ${row.slug} count ${row.count} != ${fixture.count}`)
      }
    }
    for (const slug of providers.keys()) if (!indexed.has(slug)) problems.push(`catalog ${slug} missing from index`)
  }
}

console.log(`${providers.size} providers / ${total} models`)
if (problems.length > 0) {
  console.error(`FAIL (${problems.length})`)
  for (const problem of problems.slice(0, 80)) console.error(`- ${problem}`)
  process.exitCode = 1
} else {
  console.log('OK')
}
