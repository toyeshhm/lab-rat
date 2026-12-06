// Red Light: the code-drawn sprite layer. Everything is drawn pixel by pixel into a small buffer in the
// look's colours, pixelfx composites its effects on top, and the canvas is scaled up with image-rendering: pixelated.
import { clearFrame, composite, createFrame, createFx } from '../vendor/pixelfx/src/core/index.js'
import type { Frame, Fx, FxModule, FxOptions } from '../vendor/pixelfx/src/core/index.js'

const hex = (h: string): number =>
  (0xff000000 | (parseInt(h.slice(4, 6), 16) << 16) | (parseInt(h.slice(2, 4), 16) << 8) | parseInt(h.slice(0, 2), 16)) >>> 0
export const C = {
  void: hex('14050a'), oxblood: hex('3a0c10'), rust: hex('7a1416'), lamp: hex('d8261e'),
  ember: hex('ff7a52'), bone: hex('eadfcf'),
  // from look 3: chart cream, needle black, and LED green, the one cold colour (the live pull only)
  paper: hex('f3ecdb'), needle: hex('161412'), led: hex('16d662'),
}
export const GREEN = ['#3a0c10', '#16d662', '#f3ecdb']
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

// ?t=<ms> freezes the page at that moment (for screenshots); reduced motion gets one still frame.
const query = new URLSearchParams(location.search)
const frozenAt = query.get('t')
export const FROZEN = frozenAt === null ? null : Number(frozenAt)
export const STILL = FROZEN === null && matchMedia('(prefers-reduced-motion: reduce)').matches
const FPS = 12
// the phone layout, the same breakpoint as index.css
export const PHONE = '(max-width: 760px)'

type FxEntry = { mod: FxModule; o: FxOptions; start: number; inst: Fx | null; at: number }
export type Stage = ReturnType<typeof stage>

export function stage(canvas: HTMLCanvasElement, px: number) {
  const r = canvas.getBoundingClientRect()
  const w = Math.ceil(r.width / px), h = Math.ceil(r.height / px)
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no 2d canvas')
  const img = ctx.createImageData(w, h)
  const buf = new Uint32Array(w * h)
  const frame: Frame = createFrame(w, h)
  const fx: FxEntry[] = []
  const s = {
    w, h, px, buf, frame,
    get(x: number, y: number): number { return buf[y * w + x] ?? C.void },
    put(x: number, y: number, c: number) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) buf[y * w + x] = c },
    rect(x: number, y: number, rw: number, rh: number, c: number) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) s.put(x + i, y + j, c) },
    frameRect(x: number, y: number, rw: number, rh: number, c: number) {
      s.rect(x, y, rw, 1, c); s.rect(x, y + rh - 1, rw, 1, c); s.rect(x, y, 1, rh, c); s.rect(x + rw - 1, y, 1, rh, c)
    },
    // a lamp glow in hard dithered steps, all in palette
    glow(cx: number, cy: number, rad: number, steps: readonly number[]) {
      const last = steps.length - 1
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const d = Math.hypot(x - cx, (y - cy) * 1.2) / rad
        if (d >= 1) continue
        const v = (1 - d) * last, k = Math.floor(v), f = v - k
        const c = f * 16 > (BAYER[(y & 3) * 4 + (x & 3)] ?? 0) ? steps[Math.min(k + 1, last)] : steps[k]
        if (c !== undefined && c !== steps[0]) s.put(x, y, c)
      }
    },
    show() { composite(frame, img.data, buf); ctx.putImageData(img, 0, 0) },
    // pixelfx effects: added with a start time (seconds on the page clock), drawn at the page's fps
    addFx(mod: FxModule, o: FxOptions, start = 0): FxEntry { const e = { mod, o, start, inst: null, at: 0 }; fx.push(e); return e },
    drawFx(t: number) {
      clearFrame(frame)
      for (const e of fx) {
        if (t < e.start) continue
        const local = t - e.start
        if (!e.mod.meta.loop && local > e.mod.meta.duration + 0.2) continue
        if (!e.inst || local < e.at) { e.inst = createFx(e.mod, e.o); e.at = 0 }
        const dt = local - e.at
        if (dt > 0) { e.inst.update(dt); e.at = local }
        e.inst.draw(frame)
      }
    },
  }
  return s
}

// the page clock: stepped to FPS, frozen at ?t=, or one still frame. Returns a stop function.
export function run(draw: (t: number) => void): () => void {
  if (FROZEN !== null) { draw(FROZEN / 1000); return () => undefined }
  // reduced motion: the same frame, redrawn slowly so state changes (a pull landing) still show
  if (STILL) { draw(2.5); const id = setInterval(() => draw(2.5), 500); return () => clearInterval(id) }
  const t0 = performance.now()
  let last = -1, id = 0
  const tick = (now: number) => {
    const step = Math.floor(((now - t0) / 1000) * FPS)
    if (step !== last) { last = step; draw(step / FPS) }
    id = requestAnimationFrame(tick)
  }
  id = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(id)
}

// small seeded random, so bedding speckle is the same every frame
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 }
}

function ellipse(s: Stage, cx: number, cy: number, rx: number, ry: number, shade: (dy: number, dx: number) => number) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry
      if (dx * dx + dy * dy <= 1) s.put(x, y, shade(dy, dx))
    }
}

type RatOpts = { k?: number; pose?: 'sleep' | 'run'; step?: number; flip?: boolean; dim?: boolean }
// a white lab rat under red light, facing right; k is the size (1 = about 20 px long)
export function rat(s: Stage, x: number, y: number, { k = 1, pose = 'sleep', step = 0, flip = false, dim = false }: RatOpts = {}) {
  const f = flip ? -1 : 1
  const shade = dim ? (dy: number) => (dy < -0.2 ? C.rust : C.oxblood) : (dy: number) => (dy < -0.35 ? C.bone : dy < 0.35 ? C.ember : C.lamp)
  const breathe = pose === 'sleep' && step % 12 < 6 ? 0.4 : 0
  const bob = pose === 'run' ? step % 2 : 0
  const rx = 7 * k, ry = (pose === 'sleep' ? 4.2 : 3.6) * k + breathe
  const by = y - ry - bob
  for (let i = 0; i < 10 * k; i++) {
    const u = i / (10 * k)
    const tx = x - f * (rx + i * 0.9 - 1)
    const ty = pose === 'sleep' ? y - 1 - Math.sin(u * 2.4) * 2 * k : y - 2 - u * 3 * k + (step % 2) * u * 2
    s.put(tx, ty, i < 2 ? C.ember : C.lamp)
  }
  const hx = x + f * (rx - 0.5), hy = pose === 'sleep' ? by + ry * 0.45 : by - ry * 0.25
  const ink = () => C.void
  ellipse(s, x, by, rx + 1, ry + 1, ink)
  ellipse(s, hx + f * 2 * k, hy, 3.6 * k + 1, 2.8 * k + 1, ink)
  ellipse(s, hx + f * 0.5, hy - 2.6 * k, 1.6 * k + 1, 1.6 * k + 1, ink)
  ellipse(s, x, by, rx, ry, shade)
  ellipse(s, hx + f * 2 * k, hy, 3.6 * k, 2.8 * k, shade)
  s.put(hx + f * 5.6 * k, hy + 0.5, C.lamp)
  ellipse(s, hx + f * 0.5, hy - 2.6 * k, 1.6 * k, 1.6 * k, (dy) => (dy < 0 ? C.bone : C.lamp))
  if (pose === 'sleep') { s.put(hx + f * 2.5 * k, hy - 0.5, C.rust); s.put(hx + f * 3.5 * k, hy - 0.5, C.rust) }
  else s.put(hx + f * 3 * k, hy - 0.8 * k, C.void)
  for (let i = -rx + 2; i < rx - 1; i++) s.put(x + i, Math.round(by + ry), C.rust)
  if (pose === 'run') {
    const a = step % 2
    s.put(x + f * (rx - 2 - a * 2), y, C.ember); s.put(x - f * (rx - 3 - a * 2), y, C.ember)
    s.put(x + f * (rx - 4 + a), y, C.ember); s.put(x - f * (rx - 5 + a), y, C.ember)
  }
}

// an exercise wheel, side view, turning in stepped angles
export function wheel(s: Stage, cx: number, cy: number, r: number, step = 0) {
  for (let a = 0; a < 360; a += 2) {
    const t = (a * Math.PI) / 180
    s.put(cx + Math.cos(t) * r, cy + Math.sin(t) * r, a > 200 && a < 340 ? C.bone : C.ember)
    s.put(cx + Math.cos(t) * (r - 1.5), cy + Math.sin(t) * (r - 1.5), C.lamp)
  }
  for (let i = 0; i < 16; i++) {
    const t = ((i + step * 0.5) / 16) * Math.PI * 2
    s.put(cx + Math.cos(t) * (r - 0.8), cy + Math.sin(t) * (r - 0.8), C.bone)
  }
  for (let i = 0; i < 4; i++) {
    const t = (i / 4 + step / 32) * Math.PI * 2
    for (let d = 0; d < r - 1; d++) s.put(cx + Math.cos(t) * d, cy + Math.sin(t) * d, C.ember)
  }
  s.rect(cx - 1, cy - 1, 2, 2, C.bone)
  for (let d = 0; d < r + 3; d++) { s.put(cx + d * 0.35, cy + d, C.rust); s.put(cx - d * 0.35, cy + d, C.rust) }
}

type PelletOpts = { w?: number; h?: number; empty?: boolean; live?: boolean; ec?: number }
// a food pellet (w x h); empty = a dotted outline where one still has to land; live = pulled from Sensor Bio
export function pellet(s: Stage, x: number, y: number, { w = 4, h = 3, empty = false, live = false, ec = C.lamp }: PelletOpts = {}) {
  if (empty) {
    for (let i = 1; i < w - 1; i++) if (i % 2 === 1) { s.put(x + i, y, ec); s.put(x + i, y + h - 1, ec) }
    for (let j = 1; j < h - 1; j++) if (j % 2 === 1) { s.put(x, y + j, ec); s.put(x + w - 1, y + j, ec) }
    return
  }
  const top = live ? C.led : C.bone, low = live ? C.paper : C.ember
  s.rect(x + 1, y, w - 2, 1, top)
  s.rect(x, y + 1, w, h - 2, top)
  if (h >= 6) { s.rect(x, y + h - 3, w, 2, low); s.put(x + w - 3, y + 2, low) }
  s.rect(x + 1, y + h - 1, w - 2, 1, h >= 6 ? C.lamp : low)
  s.put(x, y + h - 1, C.lamp); s.put(x + w - 1, y + h - 1, C.lamp)
}

// a water bottle hanging on the cage front
export function bottle(s: Stage, x: number, y: number, h = 10, w = 4) {
  s.frameRect(x, y, w, h, C.ember)
  s.rect(x + 1, y + Math.floor(h / 3), w - 2, h - 1 - Math.floor(h / 3), C.rust)
  s.rect(x + 1, y + 1, 1, h - 3, C.bone)
  s.rect(x + Math.floor(w / 2) - 1, y + h, 2, 4, C.bone)
  s.put(x + Math.floor(w / 2), y + h + 4, C.ember)
}

// the red lamp: a dome shade and a glowing bulb
export function lamp(s: Stage, cx: number, cy: number, k = 1) {
  const r = Math.round(6 * k)
  for (let j = 0; j < r; j++) { const half = Math.round(Math.sqrt(r * r - j * j) * 1.3); s.rect(cx - half, cy - j, half * 2 + 1, 1, j === 0 ? C.lamp : C.rust) }
  s.rect(cx - 1, cy - r - 10, 2, 10, C.rust)
  ellipse(s, cx, cy + 2 * k, 3.4 * k, 2.6 * k, (dy) => (dy < -0.2 ? C.bone : C.ember))
}

// a 3x5 pixel font for cage cards: P and digits
const G3: Record<string, string> = {
  P: '111101111100100', 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111',
  4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111',
  9: '111101111001111', ' ': '000000000000000',
}
export function text3(s: Stage, str: string, x: number, y: number, c: number) {
  for (const ch of str) {
    const g = G3[ch] ?? '000000000000000'
    for (let i = 0; i < 15; i++) if (g[i] === '1') s.put(x + (i % 3), y + Math.floor(i / 3), c)
    x += 4
  }
}

type TubOpts = { heat?: number; seed?: number }
// a lab cage, side view: a clear plastic tub with a wire lid. heat 0..2 = how lit it is.
export function tub(s: Stage, x: number, y: number, w: number, h: number, { heat = 1, seed = 1 }: TubOpts = {}) {
  const pick = (a: readonly [number, number, number]) => a[heat] ?? a[0]
  const edge = pick([C.oxblood, C.rust, C.lamp]), hi = pick([C.rust, C.lamp, C.ember]), wire = pick([C.oxblood, C.rust, C.ember])
  for (let j = 3; j < h; j++) for (let i = 1; i < w - 1; i++) if ((i + j * 3) % 7 === 0 && heat > 0) s.put(x + i, y + j, C.oxblood)
  s.rect(x - 1, y, w + 2, 1, hi)
  for (let i = 0; i < w; i += 2) s.rect(x + i, y + 1, 1, 2, wire)
  s.rect(x - 1, y + 3, w + 2, 1, edge)
  s.rect(x, y + 3, 1, h - 3, hi); s.rect(x + w - 1, y + 3, 1, h - 3, edge)
  s.rect(x, y + h - 1, w, 1, edge)
  s.rect(x + 2, y + 5, 1, Math.max(0, h - 12), heat ? C.oxblood : C.void)
  const r = rng(seed), bed = Math.max(3, Math.round(h * 0.16))
  for (let i = 1; i < w - 1; i++) for (let j = 0; j < bed; j++) {
    const v = r()
    if (j === 0 && v < 0.45) continue
    s.put(x + i, y + h - 2 - j, heat === 0 ? (v < 0.5 ? C.oxblood : C.void) : v < 0.25 ? C.ember : v < 0.6 ? C.lamp : C.rust)
  }
}

// a 5x7 pixel font for the numbers that matter, each cell k x k art pixels, with a one-pixel shadow step
const G5: Record<string, string> = {
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111',
  3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
  6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110',
  9: '01110100011000101111000010001001100', '−': '00000000000000011111000000000000000', '+': '00000001000010011111001000010000000',
  '.': '00000000000000000000000000110001100',
}
// width of a string in art pixels at scale k
export const digitsW = (str: string, k: number): number => [...str].length * 6 * k - k
export function digits(s: Stage, str: string, x: number, y: number, k: number, c: number, shadow: number | null = null) {
  const pass = (ox: number, oy: number, col: number) => {
    let cx = x + ox
    for (const ch of str) {
      const g = G5[ch] ?? G5['−'] ?? ''
      for (let i = 0; i < 35; i++) if (g[i] === '1') s.rect(cx + (i % 5) * k, y + oy + Math.floor(i / 5) * k, k, k, col)
      cx += 6 * k
    }
  }
  if (shadow !== null) pass(1, 1, shadow)
  pass(0, 0, c)
}

// a sheet with notched corners: the cage card, a tag. No outline, just a fill, a lit top edge and a hard shadow.
export function sheet(s: Stage, x: number, y: number, w: number, h: number, fill: number, top: number | null = null, shade: number | null = null) {
  s.rect(x + 1, y, w - 2, h, fill); s.rect(x, y + 1, w, h - 2, fill)
  if (top !== null) s.rect(x + 1, y, w - 2, 1, top)
  if (shade !== null) { s.rect(x + 2, y + h, w - 2, 1, shade); s.rect(x + w, y + 2, 1, h - 2, shade) }
}

// a box of an element on the stage, in art pixels
export function boxOf(el: Element, base: DOMRect, px: number) {
  const b = el.getBoundingClientRect()
  return { x: Math.round((b.left - base.left) / px), y: Math.round((b.top - base.top) / px), w: Math.round(b.width / px), h: Math.round(b.height / px) }
}

export async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}
