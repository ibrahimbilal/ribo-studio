import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('src/components/shadcn')

function patchFile(file) {
  let s = fs.readFileSync(file, 'utf8')
  const match = s.match(/import\s+\{([^}]+)\}\s+from\s+'@hugeicons\/vue'/)
  if (!match) return

  const names = match[1]
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean)
    .filter((n) => n !== 'HugeiconsIcon')
  if (names.length === 0) return

  const dataImports = names.map((n) => `${n} as ${n}Data`).join(', ')
  const constLines = names.map((n) => `const ${n} = createHugeicon(${n}Data)`).join('\n')

  const replacement = `import { ${dataImports} } from '@hugeicons/core-free-icons'\nimport { createHugeicon } from '@/lib/hugeiconsShim'\n\n${constLines}`

  s = s.replace(match[0], replacement)
  fs.writeFileSync(file, s)
  console.log('fixed', path.relative(process.cwd(), file), names.join(', '))
}

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p)
    else if (ent.name.endsWith('.vue')) patchFile(p)
  }
}

walk(root)