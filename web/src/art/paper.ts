// The chart paper: look 3's own render (a bare crop of the engraved wrist and band) laid on a sheet whose ECG grid
// is drawn with the render's exact formula and offset, so the crop's grid and the sheet's grid are one grid.
// k scales crop and grid together, so the engraving keeps its proportions against its paper.
import { loadImage } from './lab'

const BOLD = 1440 / 41, FINE = BOLD / 5 // the render: sheet 1440 wide, 41 bold cells
const GRID = { fine: 'rgba(236,178,186,0.42)', bold: 'rgba(222,122,140,0.62)' }

type Crop = { sx: number; sy: number; sw: number; sh: number; dx: number; dy: number; k?: number }

export async function chart(canvas: HTMLCanvasElement, src: string, { sx, sy, sw, sh, dx, dy, k = 1 }: Crop): Promise<{ w: number; h: number }> {
  const img = await loadImage(src)
  const r = canvas.getBoundingClientRect(), dpr = Math.max(1, Math.round(devicePixelRatio))
  const w = Math.round(r.width), h = Math.round(r.height)
  canvas.width = w * dpr; canvas.height = h * dpr
  const g = canvas.getContext('2d')
  if (!g) throw new Error('no 2d canvas')
  g.scale(dpr, dpr)
  g.fillStyle = '#f3ecdb'; g.fillRect(0, 0, w, h)
  const grid = (len: number, off: number, line: (p: number) => void) => {
    for (let n = Math.floor(-off / (FINE * k)) - 5; ; n++) {
      const p = (Math.round(n * FINE) + 0.5) * k + off
      if (p > len) break
      if (p < 0) continue
      const bold = ((n % 5) + 5) % 5 === 0
      g.strokeStyle = bold ? GRID.bold : GRID.fine; g.lineWidth = bold ? 1.6 : 1
      g.beginPath(); line(p); g.stroke()
    }
  }
  grid(w, dx - sx * k, (p) => { g.moveTo(p, 0); g.lineTo(p, h) })
  grid(h, dy - sy * k, (p) => { g.moveTo(0, p); g.lineTo(w, p) })
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, sx, sy, sw, sh, dx, dy, sw * k, sh * k)
  return { w, h }
}
