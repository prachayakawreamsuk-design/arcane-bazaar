import {
  position,
  profiles,
  schools,
  type Flight,
  type Point,
  type School,
} from './vfx'

type C = CanvasRenderingContext2D
const turn = Math.PI * 2
const clamp = (x: number) => Math.max(0, Math.min(1, x))

// Read only the replay clock. The trail survives the impact, but its leading
// edge cannot advance ahead of an unresolved hit.
export function envelope(f: Flight, tick: number) {
  const t = clamp((tick - f.start) / Math.max(1, f.end - f.start))
  const age = tick - f.end
  const life = f.weight > 1.2 ? 12 : 8
  const progress = age >= 0 ? 1 : clamp((t - 0.32) / 0.68)
  return {
    progress,
    charge: clamp(t / 0.32),
    decay: clamp(1 - age / life),
    impact: clamp(age / life),
    age,
  }
}

function light(
  c: C,
  x: number,
  y: number,
  r: number,
  color: string,
  power: number,
  flat = 1,
) {
  if (power <= 0 || r <= 0) return
  c.save()
  c.translate(x, y)
  c.scale(1, flat)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
  g.addColorStop(0, '#fffbe7')
  g.addColorStop(0.13, color)
  g.addColorStop(0.48, color + '53')
  g.addColorStop(1, color + '00')
  c.fillStyle = g
  c.globalAlpha *= clamp(power)
  c.fillRect(-r, -r, 2 * r, 2 * r)
  c.restore()
}

function diamond(c: C, x: number, y: number, w: number, h: number) {
  c.beginPath()
  c.moveTo(x - w, y)
  c.lineTo(x, y - h)
  c.lineTo(x + w, y)
  c.lineTo(x, y + h)
  c.closePath()
  c.fill()
}

// Engraved rings, sun teeth and clockwork facets. Separate rotations let
// the aperture close down onto the source as the missile lifts off.
function seal(
  c: C,
  x: number,
  y: number,
  r: number,
  angle: number,
  school: School,
  points: number,
) {
  const [ink, hot] = schools[school]
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(r / 100, r / 100)
  c.strokeStyle = ink
  c.fillStyle = hot
  c.lineWidth = 2
  for (const radius of [68, 91, 99]) {
    c.beginPath()
    c.arc(0, 0, radius, 0, turn)
    c.stroke()
  }
  c.strokeStyle = hot
  c.lineWidth = 1.3
  for (let i = 0; i < points; i++) {
    c.rotate(turn / points)
    c.beginPath()
    c.moveTo(-11, -87)
    c.lineTo(0, -107)
    c.lineTo(11, -87)
    c.moveTo(-5, -78)
    c.lineTo(0, -72)
    c.lineTo(5, -78)
    c.stroke()
    diamond(c, 0, -94, 3, i % 2 ? 6 : 13)
  }
  c.rotate(-angle * 2.6)
  c.beginPath()
  for (let j = 0; j <= points; j++) {
    const a = (j * turn * Math.floor((points - 1) / 2)) / points
    c.lineTo(68 * Math.cos(a), 68 * Math.sin(a))
  }
  c.strokeStyle = ink
  c.stroke()
  c.restore()
}

// Build a tapered sheet from samples of the same bent trajectory used by
// the card glyphs. Gradients, facets and secondary strands share the path.
// Shared scratch is consumed synchronously before the next strand or spell.
const spine = new Float64Array(23 * 5)
function wake(
  c: C,
  f: Flight,
  from: Point,
  to: Point,
  p: number,
  fade: number,
  t: number,
  school: School,
  detail: boolean,
) {
  if (p <= 0 || fade <= 0) return
  const [ink, hot] = schools[school]
  const n = detail ? 22 : 12
  const tail = Math.max(0, p - (profiles[f.id].ultimate ? 0.95 : 0.68) * fade)
  const a = position(f, from, to, tail),
    b = position(f, from, to, p)
  const g = c.createLinearGradient(a.x, a.y, b.x, b.y)
  g.addColorStop(0, ink + '00')
  g.addColorStop(0.57, ink + '99')
  g.addColorStop(0.91, hot)
  g.addColorStop(1, '#ffffff')
  c.save()
  c.globalAlpha *= fade
  const noise = school === 'Lightning'
  const width = f.weight * (school === 'Fire' ? 40 : school === 'Ice' ? 30 : 23)
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      q = tail + (p - tail) * u,
      point = position(f, from, to, q)
    const next = position(f, from, to, q + 0.002)
    const dx = next.x - point.x,
      dy = next.y - point.y,
      len = Math.hypot(dx, dy) || 1
    const j = i * 5
    const spread = (width * Math.sin(u * Math.PI)) / len
    spine[j] = point.x
    spine[j + 1] = point.y
    spine[j + 2] = -dy * spread
    spine[j + 3] = dx * spread
    spine[j + 4] = q * 12 - t * 0.36
  }
  const path = (strand: number, edge: number, i: number) => {
    const j = i * 5
    const wave = spine[j + 4] + strand * 1.8
    const ripple = noise
      ? Math.sin(i * 142 + strand + Math.floor(t) * 2) * 1.4
      : Math.sin(wave)
    const offset =
      strand === 0 ? edge * 0.85 + ripple * 0.18 : ripple * 1.18 + edge * 0.17
    const x = spine[j] + spine[j + 2] * offset,
      y = spine[j + 1] + spine[j + 3] * offset
    c.lineTo(x, y)
  }
  c.fillStyle = g
  for (let j = 0; j < (detail ? 4 : 2); j++) {
    c.beginPath()
    for (let i = 0; i <= n; i++) path(j, 1, i)
    for (let i = n; i >= 0; i--) path(j, -1, i)
    c.closePath()
    c.fill()
  }
  c.strokeStyle = g
  c.lineWidth = 2
  c.beginPath()
  for (let i = 0; i <= n; i++) path(4, 0, i)
  c.stroke()
  c.restore()
}

function material(
  c: C,
  school: School,
  r: number,
  t: number,
  impact: number,
  density: number,
) {
  const [ink, hot] = schools[school]
  const n = Math.min(16, Math.round((school === 'Holy' ? 8 : 12) * density))
  if (!n) return
  c.save()
  c.rotate(t * (school === 'Void' ? -0.18 : 0.063))
  c.scale(r / 100, r / 100)
  for (let i = 0; i < n; i++) {
    c.rotate(turn / n)
    c.save()
    const h = 62 + Math.sin(t * 0.5 + i * 3.7) * 15 + (i % 3) * 12
    c.translate(0, -impact * (65 + (i % 3) * 17))
    c.strokeStyle = hot
    c.lineWidth = 1.8
    c.fillStyle = i % 2 ? ink + 'a0' : hot + '85'
    c.beginPath()
    switch (school) {
      case 'Fire':
        c.moveTo(-16, -16)
        c.bezierCurveTo(-51, -58, 9, -57, -20, -h)
        c.bezierCurveTo(27, -64, -2, -42, 16, -22)
        c.quadraticCurveTo(0, -40, -16, -16)
        c.fill()
        c.stroke()
        break
      case 'Ice':
        diamond(c, 0, -h * 0.66, 10, h * 0.46)
        c.fillStyle = hot
        c.beginPath()
        c.moveTo(0, -h * 1.12)
        c.lineTo(7, -h * 0.66)
        c.lineTo(0, -h * 0.33)
        c.fill()
        break
      case 'Lightning':
        c.moveTo(0, -15)
        c.lineTo(-12, -h * 0.48)
        c.lineTo(7, -h * 0.42)
        c.lineTo(-14, -h)
        c.lineTo(1, -h * 0.58)
        c.lineTo(-25, -h * 0.76)
        c.stroke()
        break
      case 'Poison':
        c.arc(0, -h * 0.8, 6 + (i % 3) * 4, 0, turn)
        c.fill()
        c.stroke()
        c.fillStyle = hot
        diamond(c, -4, -h * 0.8 - 4, 2, 3)
        break
      case 'Holy':
        diamond(c, 0, -55, 5, i % 2 ? 28 : 68)
        c.fillStyle = hot
        diamond(c, 0, -55, 1, 48)
        break
      case 'Blood':
        c.moveTo(0, -h)
        c.quadraticCurveTo(38, -38, 5, -25)
        c.quadraticCurveTo(18, -49, 0, -h)
        c.fill()
        c.stroke()
        break
      case 'Shadow':
        c.translate(0, -h * 0.83)
        c.rotate(0.7)
        c.strokeRect(-7, -7, 14, 14)
        diamond(c, 0, 0, 3, 10)
        break
      case 'Void':
        c.ellipse(0, -h * 0.46, 13, h * 0.61, 0.68, 0, turn * 0.66)
        c.stroke()
        break
    }
    c.restore()
  }
  c.restore()
}

export function celestial(
  c: C,
  f: Flight,
  from: Point,
  to: Point,
  tick: number,
  school: School,
  primary: boolean,
  detail: boolean,
  bloom: number,
  density: number,
) {
  const { progress: p, charge, decay, impact, age } = envelope(f, tick)
  if (!decay) return
  const [ink, hot] = schools[school]
  const head = position(f, from, to, p)
  const ultimate = profiles[f.id].ultimate
  const size = f.weight * (primary ? 1 : 0.68)
  c.save()
  c.globalAlpha = primary ? 0.87 : 0.48
  if (age < 0) {
    const opening = charge * (1 - p)
    light(c, from.x, from.y, 153 * size, ink, opening * bloom * 0.64)
    if (primary && opening > 0.04) {
      c.save()
      c.globalAlpha *= Math.sqrt(opening)
      seal(
        c,
        from.x,
        from.y,
        (113 - 44 * charge) * size,
        tick * 0.092,
        school,
        6 + (f.id % 5),
      )
      c.restore()
    }
  }
  wake(c, f, from, to, p, decay, tick, school, detail && primary)
  c.translate(head.x, head.y)
  const radius = (age < 0 ? 39 + charge * 29 : 72 + impact * 45) * size
  c.globalAlpha *= decay * (age < 0 ? 0.32 + 0.68 * charge : 1)
  light(c, 0, 0, radius * 2.1, ink, bloom * 0.6)
  light(c, 0, 0, radius * (age < 0 ? 2.3 : 3.2), hot, bloom * 0.86, 0.052)
  if (primary) {
    material(c, school, radius, tick, impact, density * (detail ? 1 : 0.52))
    if (age >= 0) {
      const radius = (24 + Math.sqrt(impact) * 126) * size
      c.strokeStyle = hot
      c.lineWidth = 1 + 4 * decay
      c.beginPath()
      c.ellipse(
        0,
        0,
        radius,
        radius * (f.kind === 'guard' ? 1 : 0.65),
        0,
        0,
        turn,
      )
      c.stroke()
      if (detail) seal(c, 0, 0, radius * 0.85, tick * 0.035, school, 8)
    }
    if (ultimate) {
      c.save()
      c.globalAlpha *= 0.72
      seal(c, 0, 0, radius * 1.45, -tick * 0.064, school, 8 + (f.id % 5))
      c.restore()
    }
  }
  c.restore()
}

// A wide, foreshortened summoning gate on the empty strip between rows.
// Nothing in this pass can cover a portrait, an HP bar or a cooldown.
export function gate(
  c: C,
  f: Flight,
  from: Point,
  to: Point,
  tick: number,
  bloom: number,
  density: number,
  detail: boolean,
) {
  const { progress, charge, decay, age, impact } = envelope(f, tick)
  if (f.kind === 'recoil' || f.kind === 'boost' || !decay) return
  const { school, ultimate } = profiles[f.id]
  const [ink, hot] = schools[school]
  const cross = position(
    f,
    from,
    to,
    clamp((450 - from.y) / (to.y - from.y || 1)),
  )
  const margin = ultimate ? 520 : 440
  const x = Math.max(
    margin,
    Math.min(1600 - margin, f.side === f.target ? from.x : cross.x),
  )
  const phase = tick - f.start
  const power =
    (ultimate ? 1 : f.weight > 1.2 ? 0.84 : 0.52) * (age < 0 ? charge : decay)
  if (power < 0.01) return
  c.save()
  c.beginPath()
  c.rect(190, 318, 1220, 264)
  c.clip()
  c.translate(x, 450)
  c.globalAlpha = power
  light(c, 0, 0, 440, ink, 0.68 * bloom, 0.32)
  light(c, 0, 0, 540, hot, 0.72 * bloom, 0.026)
  const radius =
    (ultimate ? 285 : 205) *
    (1.23 - 0.3 * charge + 0.2 * progress + 0.4 * impact)
  c.save()
  c.scale(
    Math.min(1, (x - 195) / (radius * 1.14), (1405 - x) / (radius * 1.14)),
    Math.min(0.39, 113 / radius),
  )
  seal(c, 0, 0, radius, phase * 0.046, school, 9 + (f.id % 5))
  c.globalAlpha *= 0.55
  seal(c, 0, 0, radius * 0.79, -phase * 0.091, school, 12)
  c.restore()
  const n = Math.round((detail ? 46 : 18) * density)
  c.fillStyle = hot
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + phase * 0.03,
      r = ((i * 47) % 113) / 113
    const u = (r + phase * 0.025) % 1
    c.globalAlpha = power * Math.sin(Math.PI * u)
    const d = radius * (0.4 + u * 1.27)
    diamond(
      c,
      d * Math.cos(a),
      Math.sin(a) * d * 0.28,
      1.4 + (i % 3),
      i % 4 === 0 ? 9 : 3,
    )
  }
  c.globalAlpha = power * 0.68
  if (ultimate) {
    c.scale(
      Math.min(0.82 + 0.18 * charge, (x - 195) / 435, (1405 - x) / 435),
      1,
    )
    c.lineWidth = 2
    c.strokeStyle = hot
    c.fillStyle = ink + '88'
    for (const sign of [-1, 1]) {
      c.save()
      c.scale(sign, 1)
      for (let i = 0; i < 6; i++) {
        const u = i / 6,
          l = 1 - u * 0.68
        const y = -100 + 36 * i
        c.beginPath()
        switch (f.id) {
          case 33:
            c.ellipse(
              0,
              0,
              105 + i * 11,
              72 + i * 8,
              0,
              -1.56 + phase * 0.05,
              1.1 + phase * 0.05,
            )
            break
          case 34:
            c.moveTo(0, 0)
            c.lineTo(98, y * 0.2)
            c.lineTo(162, y * 0.71)
            c.lineTo(133, y * 0.25)
            c.lineTo(270, y * 0.55)
            c.lineTo(400 + 35 * Math.sin(phase + i), y)
            break
          case 35:
            c.moveTo(30, 0)
            c.lineTo(173, y * 0.65 + 17)
            c.lineTo(320 * l, y)
            c.lineTo(135, y * 0.45 - 11)
            c.closePath()
            c.fill()
            break
          case 86:
            c.moveTo(5, 21)
            c.bezierCurveTo(131, 99, 184, y * 0.45, 350 * l, y - 20 * charge)
            c.quadraticCurveTo(152, y + 13, 5, 21)
            c.fill()
            break
          case 87:
            c.ellipse(
              0,
              0,
              125 + i * 30,
              95 - i * 9,
              0.12 * Math.cos(i + phase * 0.16),
              -0.92,
              1.1,
            )
            diamond(c, 125 + i * 30, y * 0.48, 6, 14)
            break
          case 88:
            c.ellipse(
              0,
              0,
              300 - i * 31,
              20 + i * 7,
              -0.21 + phase * 0.007,
              0,
              turn,
            )
            break
          case 89:
            c.moveTo(0, 50)
            c.lineTo(i * 45, 54 - i * 3)
            c.lineTo(35 + i * 42, -95 + i * 16)
            c.lineTo(5 + i * 42, -18 + i * 9)
            c.closePath()
            c.fill()
            break
        }
        c.stroke()
      }
      c.restore()
    }
    if (f.id === 33 || f.id === 88) {
      c.globalCompositeOperation = 'source-over'
      c.fillStyle = '#090320'
      c.beginPath()
      c.arc(0, 0, 54 + 20 * progress, 0, turn)
      c.fill()
      c.stroke()
    }
  }
  c.restore()
}
