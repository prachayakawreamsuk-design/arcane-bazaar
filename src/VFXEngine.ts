import { celestial, gate } from './Celestial'
import {
  schools,
  profiles,
  defaults,
  key,
  position,
  type Point,
  type Flight,
  type Presets,
  type School,
  type impactFlags,
} from './vfx'
import type { Duel } from './battle'
const TAU = Math.PI * 2
const rows = Object.keys(schools) as School[]
const frames = 12,
  size = 96
let atlas: HTMLCanvasElement | undefined
// Bake animated cel strips and a blurred light pass once, off the frame path.
function sprites() {
  if (atlas) return atlas
  const sheet = document.createElement('canvas')
  sheet.width = frames * size
  sheet.height = rows.length * size * 2
  const c = sheet.getContext('2d')!
  rows.forEach((school, row) => {
    const [base, hot] = schools[school]
    for (let i = 0; i < frames; i++) {
      c.save()
      c.translate(i * size + 48, row * size + 48)
      const a = (i / frames) * TAU
      const g = c.createRadialGradient(0, 0, 1, 0, 0, 45)
      g.addColorStop(0, hot)
      g.addColorStop(0.35, base + '99')
      g.addColorStop(1, base + '00')
      c.fillStyle = g
      c.fillRect(-46, -46, 92, 92)
      c.rotate(a)
      c.strokeStyle = hot
      c.fillStyle = base
      c.lineWidth = 2
      for (let j = 0; j < 6; j++) {
        c.rotate(TAU / 6)
        const r = 23 + 6 * Math.sin(a + j * 2)
        c.beginPath()
        switch (school) {
          case 'Fire':
            c.moveTo(0, 0)
            c.quadraticCurveTo(-20, -16, 4, -r - 6)
            c.quadraticCurveTo(-4, -19, 8, -6)
            break
          case 'Ice':
            c.moveTo(0, -34)
            c.lineTo(6, -14)
            c.lineTo(0, -2)
            c.lineTo(-6, -14)
            c.closePath()
            break
          case 'Lightning':
            c.moveTo(1, 0)
            c.lineTo(-6, -15)
            c.lineTo(5, -13)
            c.lineTo(0, -r - 7)
            break
          case 'Poison':
            c.arc(0, r, 4 + (j % 3), 0, TAU)
            break
          case 'Holy':
            c.moveTo(0, -36)
            c.lineTo(4, -7)
            c.lineTo(-4, -7)
            c.closePath()
            break
          case 'Blood':
            c.moveTo(0, -r - 8)
            c.bezierCurveTo(15, 0, -15, 0, 0, -r - 8)
            break
          case 'Shadow':
            c.arc(0, 0, r, 0, 0.77)
            c.quadraticCurveTo(4, 2, r, 0)
            break
          case 'Void':
            c.ellipse(0, 0, 10, r, 0, 0, Math.PI)
            break
        }
        c.fill()
        c.stroke()
      }
      c.fillStyle = school === 'Void' ? '#120825' : '#fffde4'
      c.beginPath()
      c.arc(0, 0, school === 'Void' ? 14 : 6, 0, TAU)
      c.fill()
      c.restore()
    }
  })
  c.filter = 'blur(6px)'
  c.drawImage(
    sheet,
    0,
    0,
    sheet.width,
    sheet.height / 2,
    0,
    sheet.height / 2,
    sheet.width,
    sheet.height / 2,
  )
  return (atlas = sheet)
}
export class Budget {
  limit = 96
  private slow = 0
  private fast = 0
  sample(ms: number, max: number) {
    // A missed refresh every few frames matters even without a long stall.
    this.slow = Math.max(
      0,
      this.slow + (ms > 21 ? Math.min(4, ms / 12) : -0.25),
    )
    this.fast = ms < 18 ? this.fast + 1 : 0
    if (this.slow >= 9) {
      this.limit = Math.max(12, Math.floor(this.limit * 0.7))
      this.slow = 0
    }
    if (this.fast >= 60) {
      this.limit += 8
      this.fast = 0
    }
    this.limit = Math.min(max, this.limit)
  }
}
export type Scene = {
  points: Record<number, Point>
  flights: Flight[]
  flags: ReturnType<typeof impactFlags>
  duel: Duel
  tick: number
  speed: number
  presets: Presets
  quality: number
}
export class VFXEngine {
  private ctx: CanvasRenderingContext2D
  private sheet = sprites()
  private budget = new Budget()
  // Reuse particle slots. Absolute ages keep paused, skipped and replayed ticks deterministic.
  private pool = Array.from({ length: 192 }, (_, i) => ({
    phase: (i * 0.618034) % 1,
    angle: i * 2.39996,
    x: 0,
    y: 0,
    r: 0,
  }))
  private id = 0
  private last = 0
  private changed = 0
  private scene?: Scene
  private previous = -1
  private limit = 96
  private mobile = matchMedia('(pointer:coarse)').matches
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!
  }
  update(scene: Scene) {
    if (this.previous !== scene.tick) {
      this.changed = performance.now()
      this.previous = scene.tick
    }
    this.scene = scene
    if (!this.id) this.id = requestAnimationFrame(this.draw)
  }
  destroy() {
    cancelAnimationFrame(this.id)
    this.id = 0
  }
  private stamp(
    row: number,
    frame: number,
    x: number,
    y: number,
    r: number,
    bloom: number,
    warp: number,
  ) {
    const c = this.ctx,
      sx = frame * size,
      sy = row * size
    if (bloom > 0) {
      c.globalAlpha = Math.min(0.78, bloom * 0.52)
      c.drawImage(
        this.sheet,
        sx,
        sy + rows.length * size,
        size,
        size,
        x - r * 1.65,
        y - r * 1.65,
        r * 3.3,
        r * 3.3,
      )
    }
    c.globalAlpha = 0.88
    const n = warp > 0 && this.limit > 24 ? 8 : warp > 0 ? 4 : 1
    for (let j = 0; j < n; j++) {
      const shift =
        n === 1 ? 0 : Math.sin(j * 1.26 + frame * 0.52) * warp * r * 0.095
      c.drawImage(
        this.sheet,
        sx,
        sy + (j * size) / n,
        size,
        size / n,
        x - r + shift,
        y - r + (2 * r * j) / n,
        2 * r,
        (2 * r) / n + 0.4,
      )
    }
  }
  private draw = (now: number) => {
    this.id = 0
    const s = this.scene!
    const c = this.ctx
    if (this.reduced.matches || this.canvas.closest('.still')) {
      c.clearRect(0, 0, 1600, 900)
      return
    }
    const cap = Math.min(
      this.mobile ? 72 : 192,
      [20, 48, 96, 144, 192][s.quality] ?? 96,
    )
    if (this.last && now > this.last && now - this.last < 200)
      this.budget.sample(now - this.last, cap)
    this.last = s.speed > 0 ? now : 0
    this.limit = Math.min(cap, this.budget.limit)
    const width =
      this.limit <= 24 ? 640 : this.mobile || this.limit <= 48 ? 800 : 1120
    this.canvas.classList.toggle('economy', this.limit <= 68)
    if (this.canvas.width !== width) {
      this.canvas.width = width
      this.canvas.height = (width * 9) / 16
    }
    c.setTransform(width / 1600, 0, 0, width / 1600, 0, 0)
    c.clearRect(0, 0, 1600, 900)
    c.globalCompositeOperation = 'lighter'
    const tick =
      s.tick + Math.min(0.999, (Math.max(0, now - this.changed) * s.speed) / 50)
    let used = 0
    for (const [side, hero] of [s.duel.player, s.duel.enemy].entries()) {
      for (const item of hero.board) {
        if (item.tier !== 4) continue
        const p = s.points[key(side, item.pos)]
        if (!p) continue
        const w = profiles[item.id].size * 52
        c.strokeStyle = '#ffe197'
        c.globalAlpha = 0.66
        c.lineWidth = 2
        for (let i = 0; i < 3; i++) {
          const a = tick * 0.072 + (i * TAU) / 3
          c.beginPath()
          c.ellipse(p.x, p.y, w, 83, 0, a, a + 0.64)
          c.stroke()
          c.fillStyle = '#ffefad'
          c.fillRect(
            p.x + w * Math.cos(a) - 2,
            p.y + 83 * Math.sin(a) - 2,
            5,
            5,
          )
        }
      }
    }
    const lead = s.flights.at(-1)
    if (lead) {
      const from = s.points[key(lead.side, lead.pos)],
        to = s.points[key(lead.target, lead.dest)]
      const tuning = s.presets[lead.id] ?? defaults
      if (from && to)
        gate(
          c,
          lead,
          from,
          to,
          tick,
          tuning.bloom / 100,
          tuning.density / 100,
          this.limit > 32,
        )
    }
    for (let k = s.flights.length - 1; k >= 0; k--) {
      const f = s.flights[k],
        from = s.points[key(f.side, f.pos)],
        to = s.points[key(f.target, f.dest)]
      if (!from || !to) continue
      const profile = profiles[f.id],
        settings = s.presets[f.id] || defaults
      const school = f.kind === 'recoil' ? 'Blood' : profile.school,
        row = rows.indexOf(school)
      const [color, hot] = schools[school],
        age = tick - f.end
      const p = Math.max(
        0,
        Math.min(
          1,
          ((tick - f.start) / Math.max(1, f.end - f.start) - 0.32) / 0.68,
        ),
      )
      const head = age >= 0 ? to : position(f, from, to, p)
      const main = k >= s.flights.length - 2
      if (main)
        celestial(
          c,
          f,
          from,
          to,
          tick,
          school,
          k === s.flights.length - 1,
          this.limit > 32,
          settings.bloom / 100,
          settings.density / 100,
        )
      const fade =
        age < 0 ? 1 : Math.max(0, 1 - age / (f.weight > 1.2 ? 12 : 8))
      const r = (main ? 1 : 0.52) * f.weight * (age < 0 ? 30 : 54 * fade)
      if (r < 1) continue
      if (profile.ultimate && main) this.finisher(f.id, head, tick, r, color)
      this.stamp(
        row,
        Math.floor((tick - f.start) * 1.4) % frames,
        head.x,
        head.y,
        r,
        settings.bloom / 100,
        settings.warp / 100,
      )
      const n = Math.min(
        this.limit - used,
        Math.round(((main ? 22 : 6) * settings.density) / 100),
      )
      for (let j = 0; j < n; j++) {
        const b = this.pool[used++]
        const t = (b.phase + (tick - f.start) * 0.092) % 1
        const a = b.angle + tick * 0.07
        const radius = age >= 0 ? (1 - fade) * 85 + t * 30 : 14 + t * 28
        b.x =
          head.x +
          Math.cos(a) * radius -
          (to.x - from.x) * t * t * 0.14 * (age < 0 ? p : 0)
        b.y =
          head.y +
          Math.sin(a) * radius -
          (to.y - from.y) * t * t * 0.14 * (age < 0 ? p : 0)
        b.r = (1 - t) * 3.7 + 0.6
        c.globalAlpha = fade * (1 - t) * (main ? 0.9 : 0.53)
        c.fillStyle = j % 3 ? color : hot
        c.fillRect(b.x, b.y, b.r, b.r * (school === 'Fire' ? 2.4 : 1))
      }
    }
    for (const e of s.flags) {
      const age = tick - e.tick
      if (age < 0 || age >= 10) continue
      const point = s.points[key(e.side, -1)]
      if (!point) continue
      c.globalAlpha = 1 - age / 10
      c.strokeStyle = e.broken ? '#a4faff' : '#ffc468'
      c.lineWidth = 3
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12 + age * 0.025,
          r = 26 + age * (e.broken ? 6 : 3)
        c.save()
        c.translate(point.x + Math.cos(a) * r, point.y + Math.sin(a) * r)
        c.rotate(a)
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(i % 2 ? 12 : 26, 4)
        if (e.broken) c.lineTo(5, 12)
        c.closePath()
        c.stroke()
        c.restore()
      }
    }
    this.canvas.dataset.particles = String(used)
    this.canvas.dataset.spells = String(Math.min(2, s.flights.length))
    this.canvas.dataset.budget = String(this.limit)
    if (
      s.speed > 0 &&
      (s.flights.length ||
        used ||
        s.flags.some((e) => tick >= e.tick && tick - e.tick < 10) ||
        s.duel.player.board.some((c) => c.tier === 4) ||
        s.duel.enemy.board.some((c) => c.tier === 4))
    )
      this.id = requestAnimationFrame(this.draw)
    else this.last = 0
  }
  private finisher(id: number, p: Point, t: number, r: number, color: string) {
    const c = this.ctx
    c.save()
    c.translate(p.x, p.y)
    c.globalAlpha = 0.72
    c.strokeStyle = color
    c.lineWidth = 3
    for (let i = 0; i < 6; i++) {
      c.save()
      c.rotate((i * TAU) / 6 + t * 0.09)
      c.beginPath()
      switch (id) {
        case 33:
          c.arc(0, 0, r * 1.64, 0, 0.85)
          break
        case 34:
          c.moveTo(0, 0)
          c.lineTo(-r, r)
          c.lineTo(-r * 0.25, r * 0.8)
          c.lineTo(-r, 2 * r)
          break
        case 35:
          c.ellipse(0, r, r * 0.23, r, 0, 0, TAU)
          break
        case 86:
          c.restore()
          c.save()
          c.scale(i % 2 ? -1 : 1, 1)
          c.moveTo(0, 0)
          c.quadraticCurveTo(r, -r, 2 * r, (Math.floor(i / 2) - 1) * r)
          break
        case 87:
          c.arc(0, 0, r * 1.6, 0, 0.95)
          c.lineTo(-r * 0.9, 0)
          break
        case 88:
          c.ellipse(
            0,
            0,
            r * 0.55,
            r * (1.3 + 0.6 * Math.sin(t * 0.3)),
            0,
            0,
            TAU,
          )
          break
        case 89:
          c.moveTo(-r * 0.6, r)
          c.lineTo(0, r * 1.9)
          c.lineTo(r * 0.6, r)
          break
      }
      c.stroke()
      c.restore()
    }
    c.restore()
  }
}
