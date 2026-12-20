import fs from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve('src')

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p)
    else if (/\.(vue|ts)$/.test(ent.name)) patch(p)
  }
}

function patch(file) {
  let s = fs.readFileSync(file, 'utf8')
  if (!s.includes('@lucide/vue')) return
  const next = s.replaceAll("from '@lucide/vue'", "from '@/lib/riboIcons'")
  if (next !== s) {
    fs.writeFileSync(file, next)
    console.log('migrated', path.relative(process.cwd(), file))
  }
}

walk(srcRoot)