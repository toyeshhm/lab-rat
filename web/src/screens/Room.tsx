import { useRef } from 'react'
import { PHONE, C, bottle, lamp, rat, run, stage, tub } from '../art/lab'
import { chart } from '../art/paper'
import { useScene } from '../art/useScene'
import type { RoomRow } from '../model'

const PX = 4
const expName = (r: RoomRow) => r.a_label
const SHORT: Record<string, string> = { 'resting heart rate in sleep': 'resting heart rate', 'HRV in sleep': 'HRV' }
const measure = (r: RoomRow) => SHORT[r.label] ?? r.label

// The room: each person compared with themselves, then pooled. The band comes back on a strip of chart paper and
// a hairline leaves it for each person, lit where that person points the same way as the room.
export function Room({ rows }: { rows: RoomRow[] }) {
  const bg = useRef<HTMLCanvasElement>(null), paper = useRef<HTMLElement>(null), chartC = useRef<HTMLCanvasElement>(null)
  const fan = useRef<SVGSVGElement>(null), logo = useRef<HTMLAnchorElement>(null), main = useRef<HTMLElement>(null)
  // the hero: the row where most people point the same way
  const hero = rows.reduce<RoomRow | undefined>((a, b) => (!a || b.same_direction / b.people > a.same_direction / a.people ? b : a), undefined)
  const rest = rows.filter((r) => r !== hero)
    .sort((a, b) => Number(expName(b) === expName(hero ?? b)) - Number(expName(a) === expName(hero ?? a)) || b.same_direction - a.same_direction)
    .slice(0, 4)
  const name = (r: RoomRow) => (hero && expName(r) === expName(hero) ? measure(r) : `${expName(r).replace(' break', '')} · ${measure(r)}`)

  useScene(async () => {
    const canvas = bg.current, paperEl = paper.current, fanEl = fan.current, chartEl = chartC.current, logoEl = logo.current, mainEl = main.current
    if (!canvas || !paperEl || !fanEl || !chartEl || !logoEl || !mainEl || !hero) return () => undefined
    const s = stage(canvas, PX), W = s.w, narrow = matchMedia(PHONE).matches
    const pb = paperEl.getBoundingClientRect()
    const P = { x: Math.round(pb.left / PX), y: Math.round(pb.top / PX), w: Math.round(pb.width / PX), h: Math.round(pb.height / PX) }
    // look 3's home render at 1:1, forearm and band, cut at the band; LED at (330, 232)
    const led = { x: 154, y: 228 }
    // on a phone the strip is wide and short, so it carries the whole hand instead
    if (narrow) await chart(chartEl, '/art/strip-bare.png', { sx: 0, sy: 0, sw: 760, sh: 260, dx: 0, dy: 16, k: 0.45 })
    else await chart(chartEl, '/art/home-bare.png', { sx: 176, sy: 80, sw: 216, sh: 290, dx: led.x - 154, dy: led.y - 152 })
    const bandEdge = 216, total = hero.people

    // the rack: shelves of cages, lit in order up to the hero row's count (the data has counts, not who)
    const per = Math.ceil(total / 2), slot = narrow ? Math.floor((W - 12) / per) : 23, cw = narrow ? slot - 1 : 20, chh = narrow ? 26 : 44
    const x0 = narrow ? 6 : P.x + P.w + 16, top = narrow ? P.y + P.h + 16 : 90
    const shelves = Math.ceil(total / per), Y = Array.from({ length: shelves }, (_, i) => top + i * (chh + (narrow ? 12 : 26)))
    const lit = hero.same_direction, dir = hero.gap < 0
    const cages = Array.from({ length: total }, (_, i) => ({ i, c: i % per, x: x0 + (i % per) * slot, y: Y[Math.floor(i / per)] ?? top, on: i < lit }))
    const lineY = (g: (typeof cages)[number]) => g.y - 4 - 2 * g.c
    fanEl.setAttribute('viewBox', `0 0 ${pb.width} ${pb.height}`)
    const dig = pb.width - 16, run0 = pb.width - 40
    fanEl.innerHTML = narrow ? '' : [...cages].sort((a, b) => lineY(a) - lineY(b)).map((g, k) => {
      const oy = led.y + 30 + (k - total / 2) * 2.5, ey = lineY(g) * PX - pb.top + 2
      return `<path d="M${bandEdge} ${oy.toFixed(1)}C${bandEdge + 50} ${oy.toFixed(1)} ${run0 - 60} ${ey} ${run0} ${ey}L${dig} ${ey}" fill="none" stroke="#161412" stroke-width="1.4"/><rect x="${dig}" y="${ey - 2}" width="16" height="4" fill="#161412" shape-rendering="crispEdges"/>`
    }).join('')

    // labels: the hero row's name, then one thin row of tiny cages per other result
    const gapY = narrow ? 52 : 32, stride = narrow ? 5 : 6
    const lx = narrow ? 16 : x0 * PX, ly0 = narrow ? (Y[shelves - 1] ?? top) * PX + chh * PX + 24 : 104
    mainEl.querySelectorAll('.lbl').forEach((el, i) => {
      const e = el as HTMLElement
      e.style.left = `${lx}px`; e.style.top = `${i === 0 ? ly0 : ly0 + 40 + (i - 1) * gapY}px`
    })
    // on a phone each row of tiny cages sits under its name; on a wide screen, beside it
    const thin = rest.map((r, i) => ({ r, x: Math.round(lx / PX) + (narrow ? 0 : 76), y: Math.round((ly0 + 40 + i * gapY + (narrow ? 22 : 0)) / PX) }))
    const lb = logoEl.getBoundingClientRect(), lg = { x: lb.left / PX, y: lb.top / PX, w: lb.width / PX, h: lb.height / PX }
    const lampX = x0 + Math.round((per * slot) / 2) + 40, Ytop = Y[0] ?? top, Ybot = Y[shelves - 1] ?? top

    return run((t) => {
      const step = Math.floor(t * 12), on = Math.max(0, Math.min(lit, step - 6))
      s.buf.fill(C.void)
      s.glow(lampX, Ytop + 30, 170, [C.void, C.oxblood, C.oxblood, C.rust])
      if (!narrow) s.rect(P.x + P.w, P.y + 2, 2, P.h, C.oxblood)
      lamp(s, lampX, 10, 1.2)
      const rl = x0 - 4, rr = x0 + (per - 1) * slot + cw + 4
      s.rect(rl - 2, Ytop - 24, 2, Ybot + chh + 28 - Ytop, C.rust); s.rect(rr, Ytop - 24, 2, Ybot + chh + 28 - Ytop, C.rust)
      for (const y of Y) { s.rect(rl - 2, y + chh, rr - rl + 4, 4, C.oxblood); s.rect(rl - 2, y + chh, rr - rl + 4, 1, C.rust) }
      for (const g of cages) {
        const glow = g.i < on, c = glow ? C.ember : C.rust, ly = lineY(g), dx = g.x + 4
        if (!narrow) { s.rect(P.x + P.w, ly, dx - P.x - P.w + 1, 1, c); s.rect(dx, ly, 1, g.y - ly, c); s.rect(dx - 1, g.y - 1, 3, 1, c) }
        tub(s, g.x, g.y, cw, chh, { heat: glow ? 2 : 0, seed: g.i * 13 + 5 })
        bottle(s, g.x + cw - 6, g.y - 1, narrow ? 8 : 12)
        if (glow) rat(s, g.x + cw / 2, g.y + chh - 4, { k: narrow ? 0.5 : 0.8, pose: 'run', step: step + g.i, flip: dir })
        else rat(s, g.x + cw / 2, g.y + chh - 4, { k: narrow ? 0.5 : 0.8, pose: 'sleep', step: step + g.i, flip: g.i % 2 === 0, dim: true })
      }
      // the other results: a tiny cage per person, lit where that person points the row's way
      for (const q of thin) for (let k = 0; k < q.r.people; k++) {
        const x = q.x + k * stride, y = q.y, yes = k < q.r.same_direction
        s.rect(x, y, 5, 1, yes ? C.ember : C.rust); s.rect(x, y + 1, 1, 4, C.rust); s.rect(x + 4, y + 1, 1, 4, C.rust)
        s.rect(x + 1, y + 1, 3, 4, yes ? C.lamp : C.oxblood); if (yes) s.rect(x + 1, y + 3, 3, 2, C.bone)
      }
      rat(s, lg.x + lg.w / 2 + 2, lg.y + lg.h - 2, { k: narrow ? 0.7 : 1, pose: 'sleep', step })
      s.show()
    })
  }, [rows])

  if (!hero) return <p className="loading">Not enough people for the room yet.</p>
  const verdictWord = hero.verdict === 'likely real' ? 'Likely real' : 'Not clear yet'
  return (
    <div className="screen room">
      <canvas className="px bg" ref={bg} aria-hidden="true" />
      <header className="topbar">
        <a className="logo" ref={logo} href="#/" aria-label="Lab Rat: all cages" />
      </header>
      <main ref={main}>
        <h1 aria-label={`${hero.headline}: ${hero.same_direction} of ${hero.people} people point the same way, ${hero.verdict}`}>
          {hero.same_direction} of {hero.people} point the same way
        </h1>
        <p className="verdict">{verdictWord}</p>
        <section className="paper" ref={paper} aria-label="The band on a wrist, engraved; a trace leaves it for each person">
          <canvas ref={chartC} aria-hidden="true" /><svg ref={fan} aria-hidden="true" />
        </section>
        <p className="disc">Band differences, not causes. Not medical advice.</p>
        <p className="lbl hero" aria-hidden="true">{expName(hero)} · {hero.label}</p>
        {rest.map((r) => (
          <p key={`${r.key}-${r.label}`} className="lbl" aria-label={`${r.headline}: ${r.same_direction} of ${r.people} people point the same way, ${r.verdict}`}>{name(r)}</p>
        ))}
      </main>
    </div>
  )
}
