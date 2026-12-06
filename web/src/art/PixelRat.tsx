import { useEffect, useRef } from 'react'
import { rat, stage } from './lab'

// the sleeping pixel rat: Lab Rat's logo mark
export function PixelRat({ size = 1 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!ref.current) return
    const s = stage(ref.current, 4)
    rat(s, s.w / 2 + 2, s.h - 2, { k: size, pose: 'sleep' })
    s.show()
  }, [size])
  return <canvas className="px logo-rat" ref={ref} aria-hidden="true" />
}
