import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../src/components/shadcn')

function fix(file) {
  const orig = fs.readFileSync(file, 'utf8')
  const next = orig.replace(
    /defineEmits((?:\/\* @vue-ignore \*\/\s*)+)</g,
    'defineEmits<',
  )
  if (next !== orig) {
    fs.writeFileSync(file, next)
    console.log('fixed emits', path.relative(process.cwd(), file))
  }
}

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p)
    else if (ent.name.endsWith('.vue')) fix(p)
  }
}

walk(root)