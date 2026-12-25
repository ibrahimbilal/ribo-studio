import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { extractStoryflowIconStrokePaths, parseStoryflowIconViewBox } from './storyflowIconSvg'

const REPO_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const ICONS_ROOT = path.join(REPO_ROOT, 'client/src/apps/storyflow-studio/assets/icons')

function listBuiltinIconSvgFiles(): string[] {
  const files: string[] = []
  for (const category of fs.readdirSync(ICONS_ROOT)) {
    const categoryDir = path.join(ICONS_ROOT, category)
    if (!fs.statSync(categoryDir).isDirectory()) continue
    for (const file of fs.readdirSync(categoryDir)) {
      if (file.endsWith('.svg')) files.push(path.join(categoryDir, file))
    }
  }
  return files.sort()
}

describe('storyflow builtin icon asset files', () => {
  it('loads every bundled .svg with a valid viewBox and stroke paths', () => {
    const files = listBuiltinIconSvgFiles()
    assert.ok(files.length >= 30)
    for (const filePath of files) {
      const markup = fs.readFileSync(filePath, 'utf8')
      assert.match(markup, /<svg\b/i)
      const [,, width, height] = parseStoryflowIconViewBox(markup)
      assert.ok(width > 0 && height > 0, filePath)
      const paths = extractStoryflowIconStrokePaths(markup)
      assert.ok(paths.length > 0, `expected stroke paths in ${filePath}`)
    }
  })
})