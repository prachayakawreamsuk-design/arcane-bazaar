import { createContext, useContext } from 'react'
import { type Duel, type Signal, type simulate } from './battle'
import { items, type Card } from './catalog'
import { type motifs, type paths, signatures } from './signatures'

type Simulation = ReturnType<typeof simulate>
type Cue = {
  age: number
  event?: Signal
  reload?: boolean
  remaining?: number
  total?: number
  release?: boolean
}
export const Cues = createContext<Map<number, Cue>>(new Map())
export const keyFor = (side: number, pos: number) => side * 10 + pos

// Read recorded frames, never a CSS timeout. Aggregate passive log entries have
// no position, so resolve their contributors using the same equipped order.
export function cuesAt(sim: Simulation, d: Duel, tick: number) {
  const cues = new Map<number, Cue>()
  if (tick >= sim.tick) return cues
  for (const [side, p] of [d.player, d.enemy].entries()) {
    const cards = p.board.slice().sort((a, b) => a.pos - b.pos)
    function mark(c: Card, age: number, event?: Signal) {
      if (age < signatures[c.id][2])
        cues.set(keyFor(side, c.pos), {
          age,
          event,
          reload: event?.name === 'Reload',
        })
    }
    if (tick < 20)
      for (const c of cards) if (items[c.id].base.start) mark(c, tick)
    for (const e of sim.log) {
      if (e.tick > tick) break
      if (e.side !== side || tick - e.tick >= 20) continue
      const age = tick - e.tick
      if (e.pos >= 0) {
        const c = cards.find((c) => c.pos === e.pos)
        if (c) mark(c, age, e)
      } else if (e.name === 'Rebirth') {
        const c = cards.find((c) => items[c.id].base.revive)
        if (c) mark(c, age, e)
      } else if (e.name === 'Regeneration' || e.name === 'Thorns') {
        for (const c of cards)
          if (items[c.id].base[e.name === 'Thorns' ? 'thorns' : 'regen'])
            mark(c, age, e)
      }
    }
  }
  for (const f of sim.freezes) {
    const age = tick - f.tick
    if (age < 0 || age >= f.duration + 5) continue
    const key = keyFor(f.side, f.source)
    const remaining = sim.frames[tick][1 - f.side].cards.find(
      (c) => c.pos === f.target,
    )?.frozen
    // A later application on the same target supersedes the old owner.
    if (
      sim.freezes.some(
        (n) =>
          n.side === f.side &&
          n.target === f.target &&
          n.tick > f.tick &&
          n.tick <= tick,
      )
    )
      continue
    if (remaining)
      cues.set(key, { ...cues.get(key), age, remaining, total: f.duration })
    else if (age >= f.duration && !cues.has(key))
      cues.set(key, { age: age - f.duration, release: true })
  }
  return cues
}

const glyph: Record<keyof typeof motifs, string> = {
  slash: 'M-20 17 Q-5 -8 20 -17 Q-1 0 -20 17Z',
  bolt: 'M3 -21 -13 2H-2L-6 21 15 -5H4L11 -21Z',
  ward: 'M0 -18 17 -11 14 6 Q9 15 0 20 Q-9 15 -14 6 L-17 -11Z M-9 -4L0 7 9 -4',
  clock: 'M0 -18A18 18 0 1 0 .1 -18M0 -13V0L10 6M-20 0H-14M14 0H20',
  shard: 'M0 -22 12 -5 8 12 0 21 -9 11 -13 -5Z M0 -22V21 M-13 -5L0 3 12 -5',
  wing: 'M0 12Q-18 10 -23 -17L-6 -9 0 2 6 -9 23 -17Q18 10 0 12 M-14 -3L0 12 14 -3',
  crown: 'M-19 -11 -9 0 0 -18 9 0 19 -11 14 11H-14Z M-13 16H13',
  orb: 'M0 -16A16 16 0 1 0 .1 -16M-22 10Q0 6 22 -10Q0 -6 -22 10',
  cross: 'M-5 -17H5V-5H17V5H5V17H-5V5H-17V-5H-5Z',
  drop: 'M0 -21Q-27 15 0 18Q27 15 0 -21 M-6 4Q-6 10 0 11',
  fang: 'M-18 -9L-10 17 -4 -7 4 -7 10 17 18 -9Q0 -17 -18 -9Z',
  bloom:
    'M0 0Q-19 -23 0 -20Q19 -23 0 0Q23 -19 20 0Q23 19 0 0Q19 23 0 20Q-19 23 0 0Q-23 19 -20 0Q-23 -19 0 0',
  flame: 'M0 19Q-22 10 -12 -9L-6 -1Q2 -6 0 -22Q28 9 0 19 M0 18Q-7 13 2 3L6 13Z',
  star: 'M0 -22 5 -5 21 0 5 5 0 22 -5 5 -21 0 -5 -5Z',
  claw: 'M-20 12Q-18 -3 -3 -15M-9 18Q-4 -3 11 -17M4 18Q8 1 21 -10',
  arrow: 'M0 19V-19L-14 -3 0 -9 14 -3 0 -19M-8 8L0 15 8 8',
  coil: 'M0 0Q8 -6 8 3C8 18 -17 14 -14 -3C-10 -26 24 -20 19 6',
  wave: 'M-22 -4Q-11 -19 0 -6T22 -6M-22 9Q-11 -6 0 7T22 7',
  hex: 'M0 -20 17 -10 17 10 0 20 -17 10 -17 -10Z M-8 0H8M0 -8V8',
  thorn:
    'M0 -21 5 -4 17 -10 9 5 17 11 3 9 0 21 -3 9 -17 11 -9 5 -17 -10 -5 -4Z',
}

function position(
  path: keyof typeof paths,
  t: number,
  i: number,
  n: number,
  w: number,
  dir: number,
) {
  const k = (i / (n - 1)) * 2 - 1,
    a = (2 * Math.PI * i) / n + 3 * t
  switch (path) {
    case 'strike':
      return [k * 9, dir * (100 * t - 10)]
    case 'fan':
      return [k * w * t * 0.5, dir * t * (86 - 30 * Math.abs(k))]
    case 'pour':
      return [k * w * 0.45 * Math.sin(Math.PI * t), -dir * 68 * t]
    case 'lock':
      return [
        (i % 2 ? 1 : -1) * w * (0.53 - 0.32 * t),
        (i < 2 ? 1 : -1) * (52 - 28 * t),
      ]
    case 'orbit':
      return [Math.cos(a) * w * (0.12 + 0.34 * t), Math.sin(a) * (9 + 36 * t)]
    case 'sides':
      return [(i % 2 ? 1 : -1) * t * w * 0.64, k * 27]
    case 'rain':
      return [k * w * 0.39, 116 * t - 66 + 9 * Math.sin(i * 4)]
    case 'rise':
      return [k * w * 0.4, 43 - 102 * t + 6 * Math.sin(i * 3 + t * 8)]
    case 'vortex':
      return [Math.cos(a) * w * 0.5 * (1 - t), Math.sin(a) * 47 * (1 - t)]
    case 'sweep':
      return [(t - 0.5) * w, k * 17 + dir * 84 * (t - 0.5)]
    case 'twin':
      return [k * w * (0.4 - 0.8 * t), dir * 80 * (t - 0.36)]
    case 'leap':
      return [k * w * 0.24 + Math.sin(Math.PI * t) * 18, dir * 78 * t]
  }
}

function Duration({ cue, w, color }: { cue: Cue; w: number; color: string }) {
  const left = cue.remaining!,
    total = cue.total!
  const sweep = Math.min(3, Math.floor(total / 4))
  const ratio = cue.age < sweep ? (cue.age + 1) / sweep : left / total
  const pulse = Math.sin(Math.PI * Math.min(1, left / Math.min(7, total * 0.4)))
  // One clockwise perimeter from top center. Interpolate the tip along the
  // same segments as the line so it stays aligned on 1–3 slot cards.
  const x = w / 2 - 1,
    y = 49
  const pts = [
    [0, -y],
    [x - 4, -y],
    [x, -y + 4],
    [x, y - 4],
    [x - 4, y],
    [-x + 4, y],
    [-x, y - 4],
    [-x, -y + 4],
    [-x + 4, -y],
    [0, -y],
  ]
  const lengths = pts
    .slice(1)
    .map(([a, b], i) => Math.hypot(a - pts[i][0], b - pts[i][1]))
  let rest = ratio * lengths.reduce((a, b) => a + b, 0)
  const path = [pts[0]]
  for (const [i, len] of lengths.entries()) {
    const f = Math.min(1, rest / len)
    path.push(pts[i].map((a, j) => a + (pts[i + 1][j] - a) * f))
    if (rest <= len) break
    rest -= len
  }
  const [cx, cy] = path.at(-1)!
  return (
    <g data-remaining={left} strokeLinejoin="round" fill="none">
      <polyline
        points={pts.join(' ')}
        stroke={color}
        opacity=".35"
        strokeWidth="2"
      />
      <polyline
        points={path.join(' ')}
        stroke="#091128"
        opacity=".8"
        strokeWidth="3.6"
      />
      <polyline
        points={path.join(' ')}
        stroke={color}
        strokeWidth="1.9"
        className="lit-path"
      />
      <circle cx={cx} cy={cy} r={5 + pulse * 2} fill={color} opacity=".48" />
      <circle cx={cx} cy={cy} r={2.3 + pulse} fill="white" />
    </g>
  )
}
export function CardEffects({ card, side }: { card: Card; side: number }) {
  const cues = useContext(Cues)
  const cue = cues.get(keyFor(side, card.pos))
  if (!cue) return null
  const [symbol, route, ticks, hex] = signatures[card.id]
  const shape = cue.reload ? 'clock' : symbol,
    motion = cue.reload ? 'vortex' : route
  const w = items[card.id].size * 57 - 2,
    dir = side ? 1 : -1,
    color = '#' + hex
  const t = Math.min(1, cue.age / ticks)
  const n = motion === 'lock' ? 4 : cues.size >= 4 ? 3 : 6
  const strength = cues.size >= 4 ? 0.72 : 1
  return (
    <svg
      className="card-fx"
      data-motif={shape}
      aria-hidden="true"
      viewBox={[-w / 2, -50, w, 100].join(' ')}
      preserveAspectRatio="none"
      style={{ color }}
    >
      {cue.remaining && <Duration cue={cue} w={w} color={color} />}
      {cue.release ? (
        <g opacity={1 - cue.age / 5}>
          {[-1, 1].map((j) => (
            <path
              key={j}
              d={glyph.shard}
              transform={`translate(${j * w * 0.4} ${-cue.age * 3}) scale(.35)`}
              stroke={color}
              fill="none"
            />
          ))}
        </g>
      ) : (
        <g className="cast-motion" opacity={strength}>
          <g
            className="lit-path"
            opacity={t === 1 ? 0.24 : Math.min(1, (1 - t) * 3)}
            transform={`translate(0 ${t === 1 ? 0 : dir * 8 * t}) scale(${t === 1 ? 0.42 : 0.65 + 0.45 * Math.sin(t * Math.PI)})`}
          >
            <path
              d={glyph[shape]}
              stroke="white"
              fill={color}
              fillOpacity=".28"
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
          </g>
          {t < 1 &&
            Array.from({ length: n }, (_, i) => {
              const f = Math.max(0, Math.min(1, t * 1.25 - (0.23 * i) / n))
              const [x, y] = position(motion, f, i, n, w, dir)
              const [px, py] = position(
                motion,
                Math.max(0, f - 0.22),
                i,
                n,
                w,
                dir,
              )
              return (
                <g
                  key={i}
                  opacity={Math.min(1, (1 - t) * 4)}
                  strokeLinecap="round"
                >
                  <path
                    d={`M${px} ${py}L${x} ${y}`}
                    stroke={color}
                    strokeWidth="2"
                  />
                  <path
                    d={glyph[shape]}
                    transform={`translate(${x} ${y}) scale(.23)`}
                    fill={color}
                    stroke="white"
                    strokeWidth="3"
                  />
                </g>
              )
            })}
          {motion === 'pour' &&
            t > 0.62 &&
            Array.from({ length: n }, (_, i) => (
              <circle
                key={i}
                cx={(i - n / 2) * 28 * (t - 0.62)}
                cy={-dir * (64 + 20 * Math.sin(i) * (t - 0.62))}
                r="1.7"
                fill={color}
                opacity={1 - t}
              />
            ))}
        </g>
      )}
    </svg>
  )
}

// Coordinates share the arena's 100 x 56.25 rem layout. Keep trails below
// badges and tooltips, and stop rendering them as soon as the replay ends.
export function Trails({ duel }: { duel: Duel }) {
  const cues = useContext(Cues)
  return (
    <svg className="cast-trails" viewBox="0 0 100 56.25" aria-hidden="true">
      {[...cues].flatMap(([key, cue]) => {
        const side = Math.floor(key / 10)
        const c = (side ? duel.enemy : duel.player).board.find(
          (c) => c.pos === key % 10,
        )!
        const item = items[c.id]
        const [, , ticks, hex] = signatures[c.id]
        if (cue.release || cue.reload || cue.age >= ticks) return []
        const x = 17 + (c.pos + item.size / 2) * 6.6,
          y = side ? 14 : 42.25
        const destinations: number[] = []
        if (cue.event?.damage) destinations.push(side ? 51 : 5.25)
        if (cue.event?.heal) destinations.push(side ? 5.25 : 51)
        const f = cue.age / ticks
        return destinations.map((end) => {
          const bend = end > y ? 1 : -1
          const point = (t: number) => [
            x + (50 - x) * t + Math.sin(Math.PI * t) * bend * 3,
            y + (end - y) * t,
          ]
          const [cx, cy] = point(f)
          return (
            <g
              key={key + '-' + end}
              opacity={Math.sin(f * Math.PI) * (cues.size > 3 ? 0.44 : 0.88)}
            >
              <polyline
                points={[
                  point(Math.max(0, f - 0.19)),
                  point(Math.max(0, f - 0.09)),
                  [cx, cy],
                ].join(' ')}
                fill="none"
                stroke={'#' + hex}
                strokeWidth=".18"
              />
              <circle cx={cx} cy={cy} r=".51" fill={'#' + hex} />
              <circle cx={cx} cy={cy} r=".24" fill="white" />
            </g>
          )
        })
      })}
    </svg>
  )
}
