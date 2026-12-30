import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const baseUrl = process.argv[2] ?? 'http://127.0.0.1:5173'
const out = '/opt/cursor/artifacts/storyflow-left-panel-1440.png'
await mkdir('/opt/cursor/artifacts', { recursive: true })

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto(`${baseUrl}/storyflow`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
await page.waitForSelector('.studio-panel', { timeout: 60_000 })
await page.waitForTimeout(1500)
const panel = page.locator('.studio-panel').first()
await panel.screenshot({ path: out })
await browser.close()
console.log(out)