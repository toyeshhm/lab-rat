// Screenshots of the running app (web :5173, API :8000 with the Sensor Bio key) into ../images/.
// cd ~/dev/toyo-design && PATH=/opt/homebrew/bin:$PATH lockf -k ~/.cache/autopilot/heavy.lock node <this file>
// A fresh browser context per shot, because habits are kept per person in localStorage.
import { createRequire } from 'module'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
const require = createRequire('/Users/medikonda/dev/toyo-design/package.json')
const { chromium } = require('playwright')
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'images')
const APP = 'http://localhost:5173'
const only = process.argv.slice(2)

const b = await chromium.launch()
async function page(hash) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const p = await ctx.newPage()
  await p.goto(`${APP}/${hash}`)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(1200)
  return p
}
// an element with some breathing room around it, on the page's own background
async function el(p, loc, name, pad = 24) {
  await loc.scrollIntoViewIfNeeded()
  // page coordinates, since the clip is taken on the full page
  const r = await loc.evaluate((e) => { const b = e.getBoundingClientRect(); return { x: b.x + scrollX, y: b.y + scrollY, width: b.width, height: b.height } })
  const doc = await p.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }))
  const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - pad)
  const clip = { x, y, width: Math.min(doc.w - x, r.width + 2 * pad), height: r.height + 2 * pad }
  await p.screenshot({ path: join(out, `${name}.jpg`), clip, fullPage: true, type: 'jpeg', quality: 90 })
  console.log('wrote', name)
}
const shots = {
  async landing() {
    const p = await page('#/')
    // down to the hero's bottom edge, however tall the headline makes it
    const h = await p.locator('section.hero').evaluate((e) => Math.ceil(e.getBoundingClientRect().bottom + 24))
    await p.screenshot({ path: join(out, 'landing.jpg'), clip: { x: 0, y: 0, width: 1440, height: h }, type: 'jpeg', quality: 90 })
    console.log('wrote landing')
  },
  async tiles() {
    const p = await page('#/app/P04')
    await el(p, p.locator('section[aria-labelledby="last-h"]'), 'tiles')
  },
  async findings() {
    const p = await page('#/app/P04')
    await el(p, p.locator('section[aria-labelledby="find-h"]'), 'findings')
  },
  async measures() {
    const p = await page('#/app/P04')
    const card = p.locator('li.finding').first()
    await card.locator('summary').click()
    await p.waitForTimeout(300)
    await el(p, card, 'all-measures')
  },
  async progress() {
    const p = await page('#/app/P04')
    const row = p.locator('li.habit', { hasText: 'Earlier bedtime' })
    await row.getByRole('button', { name: 'Progress' }).click()
    await p.waitForTimeout(600)
    await el(p, row, 'habit-progress')
  },
  async editor() {
    const p = await page('#/app/P04')
    await p.getByRole('button', { name: '+ New habit' }).click()
    await p.waitForTimeout(500)
    await p.screenshot({ path: join(out, 'habit-editor.jpg'), type: 'jpeg', quality: 90 })
    console.log('wrote habit-editor')
  },
  async sync() {
    const p = await page('#/app/P02')
    await el(p, p.locator('li.finding', { hasText: 'Late bedtimes' }), 'sync-before')
    await p.getByRole('button', { name: 'Sync from Sensor Bio' }).click()
    await p.locator('p.status', { hasText: /Pulled|No new|Couldn't/ }).waitFor({ timeout: 90_000 })
    await p.waitForTimeout(800)
    console.log('status:', await p.locator('p.status').textContent())
    await p.evaluate(() => scrollTo(0, 0))
    await p.screenshot({ path: join(out, 'sync-tiles.jpg'), clip: { x: 0, y: 0, width: 1440, height: 640 }, type: 'jpeg', quality: 90 })
    console.log('wrote sync-tiles')
    await el(p, p.locator('li.finding', { hasText: 'Late bedtimes' }), 'sync-after')
  },
}
for (const [name, fn] of Object.entries(shots)) if (only.length === 0 || only.includes(name)) await fn()
await b.close()
