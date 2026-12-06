// The pixel layer: the sleeping rat logo, drawn pixel by pixel into a small buffer in the look's colours
// and scaled up with image-rendering: pixelated.
const hex = (h: string): number =>
  (0xff000000 | (parseInt(h.slice(4, 6), 16) << 16) | (parseInt(h.slice(2, 4), 16) << 8) | parseInt(h.slice(0, 2), 16)) >>> 0
export const C = {
  void: hex('14050a'), oxblood: hex('3a0c10'), rust: hex('7a1416'), lamp: hex('d8261e'),
  ember: hex('ff7a52'), bone: hex('eadfcf'),
  // from look 3: chart cream, needle black, and LED green, the one cold colour (the live pull only)
  paper: hex('f3ecdb'), needle: hex('161412'), led: hex('16d662'),
}
// the phone layout, the same breakpoint as index.css
export const PHONE = '(max-width: 760px)'

export type Stage = ReturnType<typeof stage>
export function stage(canvas: HTMLCanvasElement, px: number) {
  const r = canvas.getBoundingClientRect()
  const w = Math.ceil(r.width / px), h = Math.ceil(r.height / px)
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no 2d canvas')
  const img = ctx.createImageData(w, h), buf = new Uint32Array(img.data.buffer)
  return {
    w, h,
    put(x: number, y: number, c: number) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) buf[y * w + x] = c },
    show() { ctx.putImageData(img, 0, 0) },
  }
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

export async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}
