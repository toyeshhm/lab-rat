import { useRef } from 'react'
import { PHONE, C, bottle, digits, lamp, rat, run, sheet, stage, text3, tub } from '../art/lab'
import { chart } from '../art/paper'
import { useScene } from '../art/useScene'
import type { Person } from '../model'

const PX = 4

// The person picker: look 3's whole engraved hand on chart paper, pinned over a rack with one cage per person.
// A hairline leaves the band for each person and drops into their cage.
export function Home({ people, current, onOpen }: { people: Person[]; current: string; onOpen: (label: string) => void }) {
  const bg = useRef<HTMLCanvasElement>(null), paper = useRef<HTMLElement>(null), chartC = useRef<HTMLCanvasElement>(null)
  const fan = useRef<SVGSVGElement>(null), logo = useRef<HTMLAnchorElement>(null), cagesEl = useRef<HTMLDivElement>(null)

  useScene(async () => {
    const canvas = bg.current, paperEl = paper.current, fanEl = fan.current, chartEl = chartC.current, logoEl = logo.current, list = cagesEl.current
    if (!canvas || !paperEl || !fanEl || !chartEl || !logoEl || !list) return () => undefined
    const s = stage(canvas, PX), W = s.w, H = s.h, narrow = matchMedia(PHONE).matches
    const pb = paperEl.getBoundingClientRect()
    const P = { x: Math.round(pb.left / PX), y: Math.round(pb.top / PX), w: Math.round(pb.width / PX), h: Math.round(pb.height / PX) }
    // the whole hand from look 3's strip render (band at 165-245, fingers to 660)
    const k = narrow ? 0.5 : 1
    await chart(chartEl, '/art/strip-bare.png', { sx: 0, sy: 0, sw: 760, sh: 260, dx: 0, dy: narrow ? 8 : 24, k })
    const band = { x: 185 * k, y: (205 + (narrow ? 16 : 24)) * k }

    // the rack under the paper: one shelf with a cage per person (shelves of nine on a phone)
    const n = people.length, per = narrow ? Math.ceil(n / 3) : n
    const slot = Math.min(narrow ? 13 : 19, Math.floor((W - (narrow ? 4 : 32)) / Math.max(1, per))), cw = slot - (narrow ? 1 : 2), chh = narrow ? 30 : 56
    const x0 = Math.round((W - (per * slot - (slot - cw))) / 2), y0 = P.y + P.h + (narrow ? 8 : 12), rowH = chh + 8
    const spots = people.map((p, i) => ({
      ...p, i, x: x0 + (i % per) * slot, y: y0 + Math.floor(i / per) * rowH,
      heat: p.cards.length === 0 ? 0 : p.nights >= 10 ? 2 : p.nights >= 7 ? 1 : 0,
    }))
    const rows = Math.ceil(n / per)

    // one hairline per person: out of the band, under the hand, down to the paper's foot over that person's cage,
    // 4 px ink for the last 16 px, then a pixel line into the room
    fanEl.setAttribute('viewBox', `0 0 ${pb.width} ${pb.height}`)
    fanEl.innerHTML = narrow ? '' : spots.map((p) => {
      const ox = band.x + p.i * 3, ex = (p.x + cw / 2) * PX - pb.left + 2, dig = pb.height - 16, red = p.label === current
      const ink = red ? '#b8344e' : '#161412'
      return `<path d="M${ox} ${band.y}C${ox} ${band.y + 110} ${ex} ${dig - 90} ${ex} ${dig}" fill="none" stroke="${ink}" stroke-width="${red ? 2.4 : 1.4}"/><rect x="${ex - 2}" y="${dig}" width="4" height="16" fill="${ink}" shape-rendering="crispEdges"/>`
    }).join('')
    list.querySelectorAll<HTMLButtonElement>('.cagebtn').forEach((b, i) => {
      const p = spots[i]
      if (!p) return
      Object.assign(b.style, { left: `${p.x * PX}px`, top: `${p.y * PX}px`, width: `${cw * PX}px`, height: `${chh * PX}px` })
    })

    const lb = logoEl.getBoundingClientRect(), lg = { x: lb.left / PX, y: lb.top / PX, w: lb.width / PX, h: lb.height / PX }
    const me = spots.find((p) => p.label === current)
    const lampX = Math.round(W / 2), lampY = narrow ? 12 : 16
    const wire = (p: (typeof spots)[number], on: boolean) => (p === me ? (on ? C.bone : C.ember) : [C.rust, C.lamp, C.ember][p.heat] ?? C.rust)

    return run((t) => {
      const step = Math.floor(t * 12)
      s.buf.fill(C.void)
      s.glow(lampX, y0 + 20, narrow ? 80 : 210, [C.void, C.oxblood, C.oxblood, C.rust])
      s.rect(P.x + 2, P.y + P.h, P.w - 2, 2, C.oxblood) // the chart's shadow on the wall
      s.rect(lampX - 1, 0, 2, lampY - 8, C.rust)
      lamp(s, lampX, lampY, narrow ? 1 : 1.4)
      const rl = x0 - 4, rr = x0 + (per - 1) * slot + cw + 4
      s.rect(rl - 2, y0 - 4, 2, H, C.rust); s.rect(rr, y0 - 4, 2, H, C.rust)
      for (let r = 0; r < rows; r++) { const y = y0 + r * rowH + chh; s.rect(rl - 2, y, rr - rl + 4, 4, C.oxblood); s.rect(rl - 2, y, rr - rl + 4, 1, C.rust) }
      for (const p of spots) {
        const dx = p.x + Math.floor(cw / 2), c = wire(p, step % 12 < 9)
        if (!narrow) { s.rect(dx, P.y + P.h, 1, p.y - P.y - P.h, c); s.rect(dx - 1, p.y - 1, 3, 1, c === C.rust ? C.rust : C.ember) }
        tub(s, p.x, p.y, cw, chh, { heat: p.heat, seed: p.nights * 7 + p.x })
        if (!narrow) bottle(s, p.x + cw - 5, p.y - 1, 10, 3)
        rat(s, p.x + cw / 2, p.y + chh - 4, { k: narrow ? 0.4 : 0.7, pose: 'sleep', step: step + p.x, flip: p.i % 2 === 1, dim: p.heat === 0 })
        const cx = p.x + 1, cy = p.y + (narrow ? 4 : 8), lit = p.heat > 0
        if (!narrow) {
          sheet(s, cx, cy, 15, 19, lit ? C.bone : C.rust, lit ? C.ember : C.lamp, C.void)
          text3(s, p.label, cx + 2, cy + 3, lit ? C.rust : C.bone)
          digits(s, String(p.nights), cx + 2, cy + 10, 1, lit ? C.lamp : C.bone)
        } else { text3(s, p.label.slice(1), cx, cy, lit ? C.bone : C.rust); text3(s, String(p.nights), cx, cy + 7, lit ? C.ember : C.rust) }
        if (p === me && step % 12 < 9) {
          const a = p.x - 2, b = p.y - 3, c2 = p.x + cw + 1, d = p.y + chh + 2
          for (const [qx, qy, ddx, ddy] of [[a, b, 1, 1], [c2, b, -1, 1], [a, d, 1, -1], [c2, d, -1, -1]] as const) {
            s.rect(Math.min(qx, qx + ddx * 3), qy, 4, 1, C.bone); s.rect(qx, Math.min(qy, qy + ddy * 3), 1, 4, C.bone)
          }
        }
      }
      rat(s, lg.x + lg.w / 2 + 2, lg.y + lg.h - 2, { k: narrow ? 0.7 : 1, pose: 'sleep', step })
      s.show()
    })
  }, [people, current])

  return (
    <div className="screen home">
      <canvas className="px bg" ref={bg} aria-hidden="true" />
      <header className="topbar">
        <a className="logo" ref={logo} href="#/" aria-label="Lab Rat: all cages" aria-current="page" />
        <nav aria-label="Screens"><a href="#/room">Room</a></nav>
      </header>
      <main>
        <section className="paper" ref={paper} aria-label="An engraving of a hand wearing the band, its green light lit; one trace runs from the band to each person's cage">
          <canvas ref={chartC} aria-hidden="true" />
          <svg ref={fan} aria-hidden="true" />
          <div className="say">
            <h1>Lab <span>Rat</span></h1>
            <p>Lab Rat finds the experiments already hiding in your nights.</p>
            <p className="disclaimer">Band differences, not causes. Not medical advice.</p>
          </div>
        </section>
        <div ref={cagesEl} role="list" aria-label={`${people.length} people, nights in so far`}>
          {people.map((p) => (
            <button key={p.label} className="cagebtn" role="listitem" type="button" disabled={p.cards.length === 0}
              aria-label={p.cards.length === 0 ? `${p.label}, ${p.nights} nights, too few to split yet` : `${p.label}, ${p.nights} nights`}
              onClick={() => onOpen(p.label)} />
          ))}
        </div>
      </main>
    </div>
  )
}
