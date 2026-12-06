import { useEffect, useState } from 'react'

// Runs a screen's drawing setup once the fonts are in and the layout has settled, again after a resize,
// and stops its clock when the screen goes away. Setup reads element boxes, so it runs after render.
export function useScene(setup: () => Promise<() => void>, deps: readonly unknown[]): void {
  const [size, setSize] = useState(0)
  useEffect(() => {
    let timer = 0
    const onResize = () => { clearTimeout(timer); timer = window.setTimeout(() => setSize((n) => n + 1), 150) }
    addEventListener('resize', onResize)
    return () => { clearTimeout(timer); removeEventListener('resize', onResize) }
  }, [])
  useEffect(() => {
    let stop: (() => void) | null = null, alive = true
    void document.fonts.ready
      .then(setup)
      .then((s) => { if (alive) stop = s; else s() })
      .catch((e: unknown) => { console.error('scene setup failed', e) })
    return () => { alive = false; stop?.() }
    // the caller lists what setup reads in deps
  }, [size, ...deps])
}
