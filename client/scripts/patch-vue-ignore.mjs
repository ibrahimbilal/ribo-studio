import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('src/components/shadcn')

function patchContent(s) {
  if (!s.includes("from 'reka-ui'")) return s

  const patchGeneric = (source, token) => {
    const needle = `${token}<`
    const alreadyPatched = new RegExp(
      String.raw`${token}<\s*/\*\s*@vue-ignore\s*\*/`,
    )
    let out = ''
    let i = 0
    while (i < source.length) {
      const idx = source.indexOf(needle, i)
      if (idx === -1) {
        out += source.slice(i)
        break
      }
      out += source.slice(i, idx)
      const tail = source.slice(idx)
      if (alreadyPatched.test(tail)) {
        out += needle
        i = idx + needle.length
        continue
      }
      out += `${token}</* @vue-ignore */ `
      i = idx + needle.length
    }
    return out
  }

  // Only props: @vue-ignore on defineEmits breaks runtime emit registration (useForwardPropsEmits).
  return patchGeneric(s, 'defineProps')
}

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p)
    else if (ent.name.endsWith('.vue')) fix(p)
  }
}

function fix(file) {
  const orig = fs.readFileSync(file, 'utf8')
  const next = patchContent(orig)
  if (next !== orig) {
    fs.writeFileSync(file, next)
    console.log('patched', file)
  }
}

walk(root)