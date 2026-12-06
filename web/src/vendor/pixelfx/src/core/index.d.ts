// Types for the parts of pixelfx's core that Lab Rat calls (the vendored JS has no types of its own).
export type Frame = { readonly w: number; readonly h: number }
export type FxModule = { readonly meta: { readonly duration: number; readonly loop: boolean } }
export type FxOptions = { x: number; y: number; palette: readonly string[]; light: number }
export type Fx = { update(dt: number): void; draw(frame: Frame): void }
export function createFrame(w: number, h: number): Frame
export function clearFrame(frame: Frame): void
export function createFx(mod: FxModule, options: FxOptions): Fx
export function composite(frame: Frame, out: Uint8ClampedArray, base: Uint32Array): void
