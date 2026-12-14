import type { simulate } from './battle'
import { items } from './catalog'
import { signatures } from './signatures'

export const schools = {
  Fire: ['#ff5223', '#ffe184', 82],
  Ice: ['#44baff', '#d9ffff', 754],
  Lightning: ['#7387ff', '#e8faff', 220],
  Poison: ['#7ccd2a', '#eaff93', 137],
  Holy: ['#ffbb42', '#fffadb', 523],
  Blood: ['#d81043', '#ff8166', 73],
  Shadow: ['#7644db', '#efa2ff', 164],
  Void: ['#3f37cb', '#55ffeb', 98],
} as const
export type School = keyof typeof schools
const affinity: Record<School, number[]> = {
  Fire: [0, 5, 12, 18, 19, 24, 25, 33, 38, 42, 76, 77, 78, 79, 80, 86],
  Ice: [4, 15, 35, 45, 48, 49, 71, 72, 73, 74, 75],
  Lightning: [1, 7, 26, 29, 34, 46, 61, 62, 63, 65],
  Poison: [9, 22, 41, 55, 58, 81, 82, 83, 84, 85],
  Holy: [
    2, 6, 8, 11, 13, 16, 17, 23, 36, 37, 39, 40, 43, 47, 56, 57, 59, 60, 66, 67,
    68, 69, 70, 89,
  ],
  Blood: [10, 44, 51, 53],
  Shadow: [14, 20, 27, 28, 50, 52, 54, 87],
  Void: [3, 21, 30, 31, 32, 64, 88],
}
export const finishers: Record<number, string> = {
  33: 'Solar eclipse',
  34: 'Storm lattice',
  35: 'Glacial spiral',
  86: 'Phoenix wings',
  87: 'Astral wheel',
  88: 'Rift collapse',
  89: 'Royal coronation',
}
export const profiles = items.map(({ id, size }) => {
  const school = (Object.keys(affinity) as School[]).find((k) =>
    affinity[k].includes(id),
  )!
  return { school, ultimate: finishers[id], size, signature: signatures[id] }
})
export const defaults = { density: 100, bloom: 100, warp: 60, volume: 100 }
export type Tuning = typeof defaults
export type Presets = Record<number, Tuning>
export const storageKey = 'arcane-vfx-1'
export function loadPresets(): Presets {
  const result: Presets = {}
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || '{}')
    for (const { id } of items)
      if (raw[id]) {
        const t = { ...defaults }
        for (const k of Object.keys(t) as (keyof Tuning)[]) {
          const v = raw[id][k]
          if (Number.isFinite(v)) t[k] = Math.max(0, Math.min(150, v))
        }
        result[id] = t
      }
  } catch {
    /* Private browsing can disable storage. */
  }
  return result
}

export type Point = { x: number; y: number }
export type Kind = 'strike' | 'guard' | 'heal' | 'control' | 'boost' | 'recoil'
export type Flight = {
  id: number
  start: number
  end: number
  side: number
  pos: number
  target: number
  dest: number
  kind: Kind
  weight: number
  blocked: number
}
export const key = (side: number, pos: number) => side * 11 + pos + 1
const bends = {
  strike: 0,
  fan: 110,
  pour: -88,
  lock: 44,
  orbit: 135,
  sides: 110,
  rain: -120,
  rise: 55,
  vortex: -80,
  sweep: 155,
  twin: -55,
  leap: 90,
}
export function position(f: Flight, from: Point, to: Point, p: number) {
  const q = f.id === 42 ? p * p : f.id === 29 ? Math.sqrt(p) : p
  const arc = Math.sin(Math.PI * q),
    dir = f.side ? 1 : -1
  return {
    x:
      from.x +
      (to.x - from.x) * q +
      arc *
        (bends[signatures[f.id][1]] * dir +
          (f.id === 7 ? 40 * Math.sin(2 * Math.PI * q) : 0)),
    y:
      from.y +
      (to.y - from.y) * q +
      arc * (f.side === f.target ? dir * (f.kind === 'boost' ? 135 : 230) : 0),
  }
}

// Reconstruct the shield at each resolution, including multiple hits in one tick.
export function impactFlags(sim: ReturnType<typeof simulate>) {
  const shields = [0, 0]
  let tick = -1
  return sim.log.map((e, i) => {
    if (tick !== e.tick) {
      tick = e.tick
      for (const s of [0, 1])
        shields[s] = sim.frames[Math.max(0, tick - 1)][s].shield
    }
    const { blocked, stripped } = sim.impacts[i],
      target = 1 - e.side
    const before = shields[target]
    shields[target] -= blocked + stripped
    shields[e.side] += e.shield
    return {
      tick,
      side: target,
      crit: e.crit,
      broken: before > 0 && shields[target] === 0,
    }
  })
}
