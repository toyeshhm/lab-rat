// Render the banners, stats card and diagrams to ../images/.
// cd ~/dev/toyo-design && PATH=/opt/homebrew/bin:$PATH lockf -k ~/.cache/autopilot/heavy.lock node <this file>
import { createRequire } from 'module'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
const require = createRequire('/Users/medikonda/dev/toyo-design/package.json')
const { chromium } = require('playwright')
const here = dirname(fileURLToPath(import.meta.url)), out = join(here, '..', 'images')

const BANNERS = {
  'h-inspiration': 'Inspiration', 'h-what-it-does': 'What it does', 'h-how-we-built-it': 'How I built it',
  'h-challenges': 'Challenges', 'h-accomplishments': 'Accomplishments', 'h-learned': 'What I learned',
  'h-next': "What's next", 'h-tech-stack': 'Built with',
}
const jobs = [
  ...Object.entries(BANNERS).map(([name, title]) => ({ name, page: `banner.html#${encodeURIComponent(title)}`, w: 1600, h: 250 })),
  { name: 'stats', page: 'stats.html', w: 1600, h: 470 },
  { name: 'pipeline', page: 'pipeline.html', w: 1600, h: 610 },
  { name: 'architecture', page: 'architecture.html', w: 1600, h: 960 },
]
const only = process.argv.slice(2)
const b = await chromium.launch()
for (const j of jobs.filter((j) => only.length === 0 || only.includes(j.name))) {
  const p = await b.newPage({ viewport: { width: j.w, height: j.h } })
  await p.goto(`file://${join(here, j.page)}`)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(150)
  await p.screenshot({ path: join(out, `${j.name}.png`) })
  await p.close()
  console.log('wrote', j.name)
}
await b.close()
