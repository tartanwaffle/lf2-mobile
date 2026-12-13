#!/usr/bin/env node
/**
 * Bundles all LF2_19 AMD data/AI/bg/UI/sound JS modules into a single
 * named-AMD bundle (www/LF2_19/lf2-data-bundle.js) so RequireJS resolves them
 * instantaneously in memory with zero lazy-load network stalls on mobile/web.
 */
const fs = require('fs')
const path = require('path')

const rootDir = path.resolve(__dirname, '../www/LF2_19')
const outFile = path.join(rootDir, 'lf2-data-bundle.js')

function collectJsFiles(dir, relPrefix = '') {
  let results = []
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  for (const ent of entries) {
    const full = path.join(dir, ent.name)
    const rel = relPrefix ? relPrefix + '/' + ent.name : ent.name
    if (ent.isDirectory()) {
      results = results.concat(collectJsFiles(full, rel))
    } else if (ent.isFile() && ent.name.endsWith('.js') && ent.name !== 'lf2-data-bundle.js') {
      results.push({ full, rel })
    }
  }
  return results
}

const files = collectJsFiles(rootDir).sort((a, b) => a.rel.localeCompare(b.rel))
const chunks = [
  '/* Auto-generated LF2_19 AMD data bundle for instant offline/mobile loading */\n'
]

let count = 0
for (const f of files) {
  const modId = 'LF2_19/' + f.rel.replace(/\.js$/, '')
  const src = fs.readFileSync(f.full, 'utf8')
  // Replace the first anonymous `define(` with `define('<modId>', `
  const replaced = src.replace(/\bdefine\s*\(\s*(?!['"])/, `define('${modId}', `)
  if (replaced === src) {
    console.warn('Skipped (not anonymous define):', f.rel)
    continue
  }
  chunks.push(`// === ${modId} ===\n${replaced}\n;\n`)
  count++
}

fs.writeFileSync(outFile, chunks.join('\n'), 'utf8')
console.log(`Bundled ${count} AMD modules into ${outFile} (${(fs.statSync(outFile).size / 1024).toFixed(1)} KB)`)
