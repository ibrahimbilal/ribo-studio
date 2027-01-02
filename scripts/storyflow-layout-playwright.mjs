/**
 * StoryFlow desktop layout QA — panel heights at 1024 / 1440 / 1920.
 * Usage: node scripts/storyflow-layout-playwright.mjs [baseUrl]
 */
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'

const baseUrl = process.argv[2] ?? 'http://127.0.0.1:5173'
const widths = [1024, 1440, 1920]
const height = 900
const artifacts = '/opt/cursor/artifacts'

await mkdir(artifacts, { recursive: true })

const browser = await chromium.launch({ headless: true })
const results = []

for (const width of widths) {
  const page = await browser.newPage({ viewport: { width, height } })
  const logs = []
  page.on('console', (msg) => {
    if (msg.type() === 'warning' && /position/i.test(msg.text())) logs.push(msg.text())
  })
  await page.goto(`${baseUrl}/storyflow`, { waitUntil: 'domcontentloaded', timeout: 120_000 })
  await page.waitForSelector('.studio-stage', { state: 'visible', timeout: 60_000 })
  await page.waitForSelector('.settings-tabs-rail', { state: 'visible', timeout: 60_000 })
  await page.waitForTimeout(2000)

  const metrics = await page.evaluate(() => {
    const panels = [...document.querySelectorAll('.studio-panel')]
    const aside = panels[0]
    const inspector = panels.at(-1)
    const stage = document.querySelector('.studio-stage')
    const timeline = [...document.querySelectorAll('.border-t.border-line')].find(
      (el) => el.getBoundingClientRect().height > 0,
    )
    const rail = document.querySelector('.settings-tabs-rail')
    const panelScroll = aside?.querySelector('.overflow-y-auto')
    const inspectorScroll = inspector?.querySelector('.overflow-y-auto')
    return {
      asideH: aside?.getBoundingClientRect().height ?? 0,
      stageH: stage?.getBoundingClientRect().height ?? 0,
      railH: rail?.getBoundingClientRect().height ?? 0,
      timelineH: timeline?.getBoundingClientRect().height ?? 0,
      panelScrollH: panelScroll?.getBoundingClientRect().height ?? 0,
      inspectorH: inspector?.getBoundingClientRect().height ?? 0,
      inspectorScrollH: inspectorScroll?.getBoundingClientRect().height ?? 0,
    }
  })

  const shot = path.join(artifacts, `storyflow-layout-${width}.png`)
  await page.screenshot({ path: shot, fullPage: false })
  results.push({ width, metrics, shot, positionWarnings: logs })
  await page.close()
}

await browser.close()

let failed = false
for (const row of results) {
  const { width, metrics, shot, positionWarnings } = row
  const ok =
    metrics.asideH > 50 &&
    metrics.stageH > 50 &&
    metrics.inspectorH > 50 &&
    metrics.railH > 50 &&
    metrics.timelineH > 20 &&
    metrics.panelScrollH > 50 &&
    metrics.inspectorScrollH > 50
  if (!ok) failed = true
  console.log(JSON.stringify({ width, ok, metrics, shot, positionWarnings }, null, 2))
}

if (failed) process.exit(1)