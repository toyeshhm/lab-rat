import { useEffect, useMemo, useRef, useState } from 'react'
import { PHONE, C, FROZEN, GREEN, STILL, boxOf, digits, digitsW, lamp, loadImage, pellet, rat, rng, run, sheet, stage, wheel } from '../art/lab'
import type { Stage } from '../art/lab'
import { chart } from '../art/paper'
import { useScene } from '../art/useScene'
import * as burst from '../vendor/pixelfx/src/fx/pickups/collect-burst.js'
import { fmt, lead, ordered, shortVerdict, sideWord, signed, unitLabel } from '../model'
import type { Card, Person, Refresh, Row } from '../model'

const PX = 4
type Phase = 'idle' | 'pull' | 'flip' | 'done'
// the live pull, on the page clock: when the button was pressed, when the answer came, what it said
type Pull = { at: number; landAt: number | null; settled: boolean }

// the beat on the trace (look 3's trace.js): a sharp peak and a small second bump
const beat = (u: number) => Math.exp(-(((u - 0.12) / 0.05) ** 2)) + 0.42 * Math.exp(-(((u - 0.36) / 0.09) ** 2))

// One person's cage at night. The lead result is the cage card (look 3's engraved hand on chart paper) and the
// nights below it, one pellet column per night on one scale; the other two results sit top right as small pairs.
export function Cage({ person }: { person: Person }) {
  const cards = useMemo(() => ordered(person.cards), [person])
  const [mainKey, setMainKey] = useState(cards[0]?.key ?? '')
  const [live, setLive] = useState<Refresh | null>(null)
  const [status, setStatus] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [open, setOpen] = useState(false)
  const pull = useRef<Pull | null>(FROZEN !== null ? { at: 0, landAt: 0.3, settled: true } : null)
  const liveRef = useRef<Refresh | null>(null)
  // one page clock for the screen's life, so a pull survives the scene being rebuilt (resize, another card)
  const [born] = useState(() => performance.now())
  const clock = () => (performance.now() - born) / 1000
  const refs = {
    bg: useRef<HTMLCanvasElement>(null), cage: useRef<HTMLElement>(null), card: useRef<HTMLElement>(null), clipc: useRef<HTMLCanvasElement>(null),
    clips: useRef<SVGSVGElement>(null), cols: useRef<HTMLDivElement>(null), unit: useRef<HTMLParagraphElement>(null), wheel: useRef<HTMLDivElement>(null),
    logo: useRef<HTMLAnchorElement>(null), btn: useRef<HTMLButtonElement>(null),
    labA: useRef<HTMLParagraphElement>(null), labB: useRef<HTMLParagraphElement>(null), close: useRef<HTMLButtonElement>(null), openBtn: useRef<HTMLButtonElement>(null),
  }
  const glassRefs = useRef<(HTMLButtonElement | null)[]>([])

  const exportCard = cards.find((c) => c.key === mainKey) ?? cards[0]
  const shownCard = (phase === 'done' ? live?.cards.find((c) => c.key === exportCard?.key) : undefined) ?? exportCard
  const others = cards.filter((c) => c.key !== exportCard?.key).slice(0, 2)
  const row = shownCard ? lead(shownCard) : undefined

  useEffect(() => {
    if (!open) return
    refs.close.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); refs.openBtn.current?.focus() } }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open, refs.close, refs.openBtn])

  const pullLive = () => {
    if (pull.current && !pull.current.settled) return
    const p: Pull = { at: clock(), landAt: null, settled: false }
    pull.current = p
    setStatus('')
    setPhase('pull')
    fetch(`/api/live/refresh/${person.label}`)
      .then(async (r) => {
        if (!r.ok) throw new Error(((await r.json()) as { detail: string }).detail)
        return (await r.json()) as Refresh
      })
      .then((data) => {
        liveRef.current = data
        setLive(data)
        if (data.new_nights > 0) p.landAt = Math.max(clock(), p.at + 0.3)
        else { p.settled = true; setPhase('idle'); setStatus(`No new nights since the export yet (asked for ${data.fetched.join(', ') || 'none'}).`) }
      })
      .catch((e: unknown) => { p.settled = true; setPhase('idle'); setStatus(`Couldn't reach Sensor Bio: ${e instanceof Error ? e.message : String(e)}`) })
  }

  useScene(async () => {
    const r = refs, canvas = r.bg.current, cageEl = r.cage.current, cardEl = r.card.current, colsEl = r.cols.current
    const clipc = r.clipc.current, svgc = r.clips.current, btnEl = r.btn.current, logoEl = r.logo.current
    if (!canvas || !cageEl || !cardEl || !colsEl || !clipc || !svgc || !btnEl || !logoEl || !exportCard) return () => undefined

    // the sheet: look 3's whole hand, a crop of its strip render (band 165-245, LED at 215, 125), its grid carried across the card
    const ck = Math.min(0.66, (0.66 * cardEl.getBoundingClientRect().width) / 456) // never larger than on desktop
    const clip = await chart(clipc, '/art/strip-bare.png', { sx: 0, sy: 10, sw: 680, sh: 240, dx: 0, dy: 12, k: ck })
    // the trace, smooth on paper: down out of the band, under the hand, one beat, to the card's edge
    const cW = clip.w, TB = Math.round(((180 * ck) / 0.66 + 12) / 4) * 4, bx0 = 205 * ck, by0 = 195 * ck + 12, runX = bx0 + 70 * ck
    const tpts: [number, number][] = []
    for (let i = 0; i <= 20; i++) {
      const t = i / 20, u = 1 - t
      tpts.push([u * u * u * bx0 + 3 * u * u * t * bx0 + 3 * u * t * t * (bx0 + 30 * ck) + t * t * t * runX, u * u * u * by0 + 3 * u * u * t * TB + 3 * u * t * t * TB + t * t * t * TB])
    }
    for (let x = runX + 1; x <= cW - 16; x += 1) tpts.push([x, TB - ((22 * ck) / 0.66) * beat((x - runX) / Math.max(1, cW - 16 - runX))])
    svgc.setAttribute('viewBox', `0 0 ${cW} ${clip.h}`)
    svgc.innerHTML = `<path d="M${tpts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}" fill="none" stroke="#161412" stroke-width="2.4"/>
      <rect x="${cW - 16}" y="${TB - 2}" width="16" height="4" fill="#161412" shape-rendering="crispEdges"/>
      <circle class="ledpulse" cx="${215 * ck}" cy="${115 * ck + 12}" r="${12 * ck}"/>`
    const ledp = svgc.querySelector<SVGCircleElement>('.ledpulse')

    // the rack backdrop, crushed to four dark steps, outside the cage only
    const img = await loadImage('/art/rack-key-1x.png')
    const oc = new OffscreenCanvas(img.width, img.height).getContext('2d')
    if (!oc) return () => undefined
    oc.drawImage(img, 0, 0)
    const pic = new Uint32Array(oc.getImageData(0, 0, img.width, img.height).data.buffer)

    const s = stage(canvas, PX), W = s.w, H = s.h, base = canvas.getBoundingClientRect(), narrow = matchMedia(PHONE).matches
    const box = (el: Element) => boxOf(el, base, PX)
    const cg = box(cageEl), card = box(cardEl), cols = box(colsEl), lb = box(logoEl)
    const wh = r.wheel.current ? box(r.wheel.current) : { x: 0, y: 0, w: 0, h: 0 }
    const rail = 2, bed = narrow ? 6 : 12, floor = cg.y + cg.h - rail - bed + 3
    const lampX = card.x + Math.round(card.w * 0.5), lampY = narrow ? 12 : 16
    const bg = new Uint32Array(W * H), sc = Math.max(W / img.width, H / img.height)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const sx = Math.min(img.width - 1, Math.floor((x - (W - img.width * sc) / 2) / sc)), sy = Math.min(img.height - 1, Math.floor((y - (H - img.height * sc) / 2) / sc))
      let c = pic[Math.max(0, sy) * img.width + Math.max(0, sx)] ?? C.void
      if (x > cg.x && x < cg.x + cg.w - 1 && y > cg.y + 3 && y < cg.y + cg.h) c = C.void // the cage is dark inside
      if (y >= cg.y + cg.h) c = C.void
      bg[y * W + x] = c
    }
    const bedR = rng(7), bedding = Array.from({ length: cg.w * bed }, () => bedR())

    // the columns' layout, from whichever card is shown (the export's, or the re-judged one once a night lands)
    const layout = (shown: Card, exp: Card) => {
      const rw = lead(shown) as Row, ex = lead(exp) as Row
      const a = rw.a_values, b = rw.b_values
      const waiting = exp.verdict.startsWith('need') // one dotted slot for the night still needed
      const sa = Math.max(a.length, ex.a_values.length + (waiting ? 1 : 0)), sb = b.length
      const stepW = narrow ? 30 : 72, cgap = narrow ? 1 : 3
      const slotW = Math.max(3, Math.min(16, Math.floor((cols.w - stepW - (sa + sb - 2) * cgap) / (sa + sb))))
      const used = (sa + sb) * slotW + (sa + sb - 2) * cgap + stepW, cx0 = cols.x + Math.floor((cols.w - used) / 2)
      const slotX = (side: 'a' | 'b', i: number) => (side === 'a' ? cx0 + i * (slotW + cgap) : cx0 + sa * slotW + (sa - 1) * cgap + stepW + i * (slotW + cgap))
      const max = Math.max(1, ...a, ...b), scale = (floor - cols.y) / max, unitH = Math.max(3, Math.round((floor - cols.y) / 8))
      const yA = floor - Math.round(rw.a_mean * scale), yB = floor - Math.round(rw.b_mean * scale)
      const label = signed(rw.gap), mid = (yA + yB) / 2, sh = Math.max(Math.abs(yA - yB), narrow ? 14 : 30)
      const stepX = slotX('a', sa - 1) + slotW
      const step = { x: stepX, y: Math.round(mid - sh / 2), w: slotX('b', 0) - stepX, h: Math.round(sh) }
      const kBig = Math.max(1, Math.min(Math.floor((step.w - 4) / digitsW(label, 1)), Math.floor((step.h * 0.62) / 7)))
      const out = { x: slotX('a', Math.min(ex.a_values.length, sa - 1)), y: floor - unitH }
      return { a, b, ex, rw, waiting, slotW, slotX, scale, unitH, yA, yB, step, kBig, label, out, sa }
    }
    // the words that belong to the art follow the layout
    const css = (v: number) => `${v * PX}px`
    let placed = ''
    const place = (L: ReturnType<typeof layout>) => {
      const sig = `${L.a.length}/${L.b.length}/${L.step.y}`
      if (sig === placed) return
      placed = sig
      const u = r.unit.current, la = r.labA.current, lbb = r.labB.current
      if (u) { u.style.left = css(L.step.x + L.step.w / 2 - cg.x); u.style.top = css(L.step.y - cg.y + 4 + 7 * L.kBig + 3) }
      if (la) la.style.left = css((L.slotX('a', 0) + L.slotX('a', L.sa - 1) + L.slotW) / 2 - cg.x)
      if (lbb) lbb.style.left = css((L.slotX('b', 0) + L.slotX('b', L.b.length - 1) + L.slotW) / 2 - cg.x)
      if (!narrow) btnEl.style.left = css(L.out.x + L.slotW / 2)
    }
    place(layout(exportCard, exportCard))
    const btnB = box(btnEl)
    const glass = glassRefs.current.flatMap((el, i) => {
      const c = others[i], num = el?.querySelector('.tnum'), pair = el?.querySelector('.pair'), gr = c ? lead(c) : undefined
      return el && num && pair && gr ? [{ num: box(num), pair: box(pair), row: gr, n: signed(gr.gap) }] : []
    })
    const first = layout(exportCard, exportCard)
    const bfx = s.addFx(burst, { x: first.out.x + first.slotW / 2, y: first.out.y + first.unitH / 2 + 30, palette: GREEN, light: 0.9 }, 1e9)
    const trY = card.y + TB / PX, trX0 = card.x + card.w

    const column = (x: number, v: number, L: ReturnType<typeof layout>, isLive: boolean) => {
      let h = Math.round(v * L.scale), y = floor
      while (h > 0) { const ph = Math.min(L.unitH, h); y -= ph; pellet(s, x, y, { w: L.slotW, h: ph, live: isLive }); h -= ph }
    }
    const dashed = (x0: number, x1: number, y: number) => {
      for (let x = x0; x < x1; x++) if (x % 4 < 2) { const u = s.get(x, y); s.put(x, y, u === C.bone || u === C.ember ? C.void : C.bone) }
    }
    const drawCage = (st: Stage) => {
      const { x, y, w, h } = cg
      for (let j = 5; j < h - rail; j++) for (let i = 1; i < w - 1; i++) if ((i + j * 3) % 9 === 0) st.put(x + i, y + j, C.oxblood)
      st.rect(x + 3, y + 8, 1, h - rail - bed - 12, C.rust)
      st.rect(x - 2, y, w + 4, 1, C.ember)
      for (let i = 0; i < w + 4; i += 2) st.rect(x - 2 + i, y + 1, 1, 3, C.lamp)
      st.rect(x - 2, y + 4, w + 4, 1, C.lamp)
      st.rect(x, y + 5, 1, h - 5, C.ember); st.rect(x + w - 1, y + 5, 1, h - 5, C.rust)
      for (let j = 0; j < bed; j++) for (let i = 1; i < w - 1; i++) {
        const v = bedding[j * w + i] ?? 0
        if (j === 0 && v < 0.5) continue
        st.put(x + i, y + h - rail - bed + j, v < 0.22 ? C.ember : v < 0.55 ? C.lamp : v < 0.85 ? C.rust : C.oxblood)
      }
      st.rect(x, y + h - rail, w, rail, C.rust)
    }

    let shownPhase: Phase = 'idle'
    return run(() => {
      const t = FROZEN !== null ? FROZEN / 1000 : clock()
      const p = pull.current, T = p ? t - p.at : -1, land = p?.landAt ?? null, L2 = land === null ? -1 : t - land
      const landed = L2 >= 0.45, fresh = liveRef.current?.cards.find((c) => c.key === exportCard.key)
      const L = layout(landed && fresh ? fresh : exportCard, exportCard)
      place(L)
      const step = STILL ? 0 : Math.floor(t * 12), waitingNow = p !== null && !p.settled && land === null
      s.buf.set(bg)
      s.glow(lampX, lampY + 6, narrow ? 50 : 130, [C.void, C.oxblood, C.rust])
      drawCage(s)
      s.rect(lampX - 1, 0, 2, lampY - 10, C.rust)
      lamp(s, lampX, lampY, narrow ? 0.8 : 2)
      // the feeder tube: from the pull control, through the lid, down to the empty slot; green while Sensor Bio answers
      const flicker = p !== null && T >= 0 && (waitingNow || (land !== null && L2 < 0.45)), tTop = btnB.y + btnB.h, outX = L.out.x
      for (let yy = narrow ? cg.y - 4 : tTop; yy < L.out.y - 2; yy++) {
        const inCage = yy > cg.y + 4
        s.put(outX - 1, yy, inCage ? C.ember : C.rust); s.put(outX + L.slotW, yy, inCage ? C.lamp : C.rust)
        for (let i = 0; i < L.slotW; i++) if ((i + yy) % 4 === 0) s.put(outX + i, yy, C.oxblood)
        if (flicker && (step + yy) % 3 === 0) s.rect(outX, yy, L.slotW, 1, C.led)
      }
      s.rect(outX - 2, cg.y - 1, L.slotW + 4, 2, C.ember)
      // the trace in the room: the same pulse in 4 px steps, from the card's edge into the feeder tube
      if (!narrow) {
        const trX1 = outX - 1, span = trX1 - trX0, lit = T >= 0 && (waitingNow || T < 0.75) ? Math.min(1, T / 0.3) * span : -1
        let py = trY
        for (let x = trX0; x < trX1; x++) {
          const u = (x - trX0 - 4) / Math.max(1, span - 12), y = trY - Math.round(7 * beat(Math.max(0, Math.min(1, u))))
          s.rect(x, Math.min(py, y), 1, Math.abs(py - y) + 1, x - trX0 <= lit ? C.led : C.bone)
          py = y
        }
        s.rect(trX1 - 1, trY - 1, 2, 3, C.ember)
      }
      if (wh.w > 0) {
        const rr = Math.floor(wh.w / 2) - 2, wx = wh.x + Math.floor(wh.w / 2), wy = wh.y + Math.floor(wh.h / 2)
        wheel(s, wx, wy, rr, step)
        rat(s, wx, wy + rr - 2, { k: 1.15, pose: 'run', step })
      }
      // the step between the two sides: flat rust, the gap, with each side's mean as a dashed level
      s.rect(L.step.x, L.step.y, L.step.w, L.step.h, C.rust)
      digits(s, L.label, L.step.x + Math.floor((L.step.w - digitsW(L.label, L.kBig)) / 2), L.step.y + 4, L.kBig, C.bone, C.void)
      // one column per night; nights pulled live from Sensor Bio are green
      L.a.forEach((v, i) => column(L.slotX('a', i), v, L, L.rw.a_live[i] === true))
      L.b.forEach((v, i) => column(L.slotX('b', i), v, L, L.rw.b_live[i] === true))
      dashed(L.slotX('a', 0) - 2, L.step.x, L.yA); dashed(L.step.x + L.step.w, L.slotX('b', L.b.length - 1) + L.slotW + 2, L.yB)
      // the night still needed; the pull drops a green one down the tube
      if (L.waiting && !L.rw.a_live.includes(true) && !L.rw.b_live.includes(true)) {
        s.rect(outX, L.out.y, L.slotW, L.unitH, C.void)
        if (T >= 0 || step % 12 < 9) pellet(s, outX, L.out.y, { w: L.slotW, h: L.unitH, empty: true, ec: C.bone })
      }
      // where the first live night lands: its own column, on whichever side the new data put it
      let dropX = outX, dropY = L.out.y
      if (fresh) {
        const F = layout(fresh, exportCard), ai = F.rw.a_live.indexOf(true), bi = F.rw.b_live.indexOf(true)
        const side = ai >= 0 ? 'a' : 'b', i = ai >= 0 ? ai : bi, v = side === 'a' ? F.a[i] : F.b[i]
        if (i >= 0 && v !== undefined) { dropX = F.slotX(side, i); dropY = floor - Math.max(F.unitH, Math.round(v * F.scale)) }
      }
      if (land !== null && L2 >= 0 && L2 < 0.45) { const u = L2 / 0.45; pellet(s, dropX, Math.round(cg.y + (dropY - cg.y) * u * u), { w: L.slotW, h: L.unitH, live: true }) }
      // the cage card, clipped to the lid: the screen's one framed thing
      const clipAt = (cx: number) => { s.rect(cx, cg.y + 1, 2, card.y - cg.y + 2, C.rust); s.rect(cx - 1, card.y - 1, 4, 2, C.ember) }
      clipAt(card.x + 6); clipAt(card.x + card.w - 8)
      sheet(s, card.x, card.y, card.w, card.h, C.paper, C.ember, C.void)
      // the other results as small pairs of pellet columns (the condition, then the rest), the gap as a rust step
      for (const g of glass) {
        const kk = Math.max(1, Math.min(Math.floor(g.num.h / 7), Math.floor(g.num.w / digitsW(g.n, 1))))
        digits(s, g.n, g.num.x, g.num.y + g.num.h - 7 * kk, kk, C.ember, C.void)
        const P = g.pair, cw2 = Math.floor((P.w - 2) / 2), bot = P.y + P.h, gs = P.h / Math.max(1, g.row.a_mean, g.row.b_mean), ph = narrow ? 2 : 3
        const hA = Math.round(g.row.a_mean * gs), hB = Math.round(g.row.b_mean * gs)
        s.rect(P.x + cw2, bot - Math.max(hA, hB), 2, Math.abs(hA - hB), C.rust)
        for (const [x0, h] of [[P.x, hA], [P.x + cw2 + 2, hB]] as const) for (let y = bot; y > bot - h; y -= ph + 1) pellet(s, x0, y - ph, { w: cw2, h: ph })
      }
      rat(s, lb.x + lb.w / 2 + 2, lb.y + lb.h - 2, { k: narrow ? 0.7 : 1, pose: 'sleep', step })
      bfx.o.x = dropX + L.slotW / 2; bfx.o.y = dropY + L.unitH / 2 + 30
      bfx.start = land === null ? 1e9 : land + 0.45
      s.drawFx(t)
      s.show()
      // the words follow the same clock
      if (ledp) ledp.style.opacity = T >= 0 && T < 0.45 ? String(0.9 - T * 1.6) : '0'
      const ph: Phase = !p ? 'idle' : land === null ? (p.settled ? 'idle' : 'pull') : L2 < 0.6 ? 'pull' : L2 < 0.85 ? 'flip' : 'done'
      if (ph !== shownPhase) {
        shownPhase = ph
        if (ph === 'done' && p) p.settled = true
        setPhase(ph)
      }
    })
  }, [person, mainKey])

  if (!exportCard || !shownCard || !row) return <p className="loading">No experiments for {person.label} yet.</p>
  const [, measure] = shownCard.headline.split(': ')
  const verdict = phase === 'flip' || phase === 'done' ? shownCard.verdict : exportCard.verdict
  const vClass = verdict === 'likely real' && phase === 'done' ? 'vico live' : verdict.startsWith('need') ? 'vico' : 'vico quietv'
  const nightsText = (side: 'a' | 'b') => `${(side === 'a' ? row.a_values : row.b_values).join(', ')}`

  return (
    <div className="screen key">
      <canvas className="px bg" ref={refs.bg} aria-hidden="true" />
      <header className="topbar">
        <a className="logo" ref={refs.logo} href="#/" aria-label="Lab Rat: all cages" />
        <button className={phase === 'pull' ? 'btn pressed' : 'btn'} ref={refs.btn} type="button" onClick={pullLive} disabled={phase === 'pull'}>
          <span className="pel-ico" aria-hidden="true" />Pull nights from Sensor Bio
        </button>
        <nav aria-label="Screens"><a href="#/room">Room</a></nav>
      </header>
      {status && <p className="status" role="status">{status}</p>}
      <main className="cage" ref={refs.cage} aria-label={`${person.label}'s cage at night`}>
        <article className="card" ref={refs.card} aria-labelledby="lead-h">
          <canvas ref={refs.clipc} role="img" aria-label={`The band on ${person.label}'s wrist, its green light lit, the pulse trace running out of it`} />
          <svg ref={refs.clips} aria-hidden="true" />
          <div className="txt">
            <p className="id">{person.label}</p>
            <div className="who">
              <h1 id="lead-h">{shownCard.a_label}<span className="sr">: {measure}</span></h1>
              <p className={phase === 'flip' ? 'verdict mid' : 'verdict'} aria-live="polite">
                <span className={vClass} aria-hidden="true" /><span>{shortVerdict(verdict)}</span>
              </p>
            </div>
          </div>
        </article>
        {others.map((c, i) => {
          const gr = lead(c)
          return gr && (
            <button key={c.key} className={`glass g${i}`} type="button" ref={(el) => { glassRefs.current[i] = el }} onClick={() => { setMainKey(c.key); setOpen(false) }}
              aria-label={`${c.headline}, ${c.verdict}. Show this result.`}>
              <span className="pair" aria-hidden="true" />
              <span className="tnum" aria-hidden="true" />
              <h2>{c.a_label}</h2>
            </button>
          )
        })}
        <div className="cols" ref={refs.cols} role="img"
          aria-label={`${row.label} per night: ${sideWord(shownCard.a_label)} ${nightsText('a')} (mean ${fmt(row.a_mean)}); ${sideWord(shownCard.b_label)} ${nightsText('b')} (mean ${fmt(row.b_mean)})`} />
        <p className="unit" ref={refs.unit} aria-hidden="true">{unitLabel(row)}</p>
        <div className="wheel" ref={refs.wheel} aria-hidden="true" />
        <div className="tray">
          <p ref={refs.labA}>{row.n_a} {sideWord(shownCard.a_label)}</p>
          <p ref={refs.labB}>{row.n_b} {sideWord(shownCard.b_label)}</p>
        </div>
      </main>
      <footer className="foot">
        <button className="quiet" ref={refs.openBtn} type="button" aria-expanded={open} aria-controls="measures" onClick={() => setOpen(!open)}>
          All {shownCard.rows.length} measures
        </button>
        <p className="disclaimer">Band differences, not causes. Not medical advice.</p>
      </footer>
      {open && (
        <section className="sheet" id="measures" aria-label={`${shownCard.a_label}, all measures`}>
          <div className="top">
            <h2>{shownCard.a_label}, all {shownCard.rows.length} measures</h2>
            <button className="quiet" ref={refs.close} type="button" onClick={() => { setOpen(false); refs.openBtn.current?.focus() }}>Close</button>
          </div>
          <p className="how">
            {row.n_a} {sideWord(shownCard.a_label)} nights against {row.n_b} {sideWord(shownCard.b_label)} ones. p shuffles the nights between sides; q corrects p for {shownCard.rows.length} measures.
          </p>
          <div className="scroll"><table>
            <thead><tr><th scope="col">Measure</th><th scope="col">{shownCard.a_label}</th><th scope="col">{shownCard.b_label}</th><th scope="col">Gap</th><th scope="col">p</th><th scope="col">q</th><th scope="col">n</th><th scope="col">Verdict</th></tr></thead>
            <tbody>{shownCard.rows.map((m, i) => (
              <tr key={m.metric} className={i === 0 ? 'lead' : ''}>
                <td>{m.label}</td><td>{fmt(m.a_mean)}</td><td>{fmt(m.b_mean)}</td><td>{signed(m.gap)} {m.unit}</td>
                <td>{fmt(m.p, 3)}</td><td>{fmt(m.q, 2)}</td><td>{m.n_a} / {m.n_b}</td><td>{m.verdict}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </section>
      )}
    </div>
  )
}
