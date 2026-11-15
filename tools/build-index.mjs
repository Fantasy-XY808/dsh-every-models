#!/usr/bin/env node
/** Rebuild data/index.json from data/models/*.json. */
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/u, '$1')), '..')
const dir = path.join(root, 'data', 'models')
const providers = []
let total = 0
for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.json')).sort()) {
  const parsed = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))
  const models = Array.isArray(parsed) ? parsed : parsed.models
  if (!Array.isArray(models)) throw new Error(`${file}: no models array`)
  const slug = file.slice(0, -5)
  const name = typeof parsed.name === 'string' && parsed.name.trim().length > 0 ? parsed.name : slug
  providers.push({ slug, name, file: `models/${file}`, count: models.length })
  total += models.length
}
fs.writeFileSync(path.join(root, 'data', 'index.json'), `${JSON.stringify({ providers }, null, 2)}\n`)
console.log(`${providers.length} providers / ${total} models`)
