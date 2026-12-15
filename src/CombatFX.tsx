import { useLayoutEffect, useRef, useState, useMemo } from 'react'
import type { Duel, simulate } from './battle'
import { items } from './catalog'
import { signatures } from './signatures'
import { glyph } from './CardEffects'

type Sim = ReturnType<typeof simulate>
type Point = { x: number; y: number }
type Kind = 'strike' | 'guard' | 'heal' | 'control' | 'boost' | 'recoil'
type Flight = {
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
const list = (n: number) => Array.from({ length: n }, (_, i) => i)
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const key = (side: number, pos: number) => side * 11 + pos + 1
const turn = Math.PI * 2

// The duel is already recorded. Back-time only the artwork so contact, HP and
// numbers share one tick. Never queue a delayed hit or run a second timer.
export function choreography(sim: Sim, duel: Duel) {
  const flights: Flight[] = []
  const boards = [duel.player.board, duel.enemy.board]
  for (const [side, board] of boards.entries())
    for (const c of board) {
      if (items[c.id].base.start)
        flights.push({
          id: c.id,
          start: 0,
          end: 0,
          side,
          pos: c.pos,
          target: side,
          dest: -1,
          kind: 'guard',
          weight: 1,
          blocked: 0,
        })
    }
  sim.log.forEach((e, index) => {
    if (e.name === 'Reload') return
    const meta = sim.impacts[index],
      side = e.side,
      board = boards[side]
    const passive =
      e.name === 'Regeneration'
        ? 'regen'
        : e.name === 'Thorns'
          ? 'thorns'
          : e.name === 'Rebirth'
            ? 'revive'
            : null
    const casters = board.filter((c) =>
      passive ? items[c.id].base[passive] : c.pos === e.pos,
    )
    if (passive === 'revive') casters.splice(1)
    for (const c of casters) {
      const id = c.id,
        item = items[id],
        s = item.base
      const weight =
        id === 27
          ? 1.3
          : id === 42
            ? 1.45
            : item.size === 3
              ? 1.38
              : item.seconds >= 4
                ? 1.14
                : 0.94
      const lead =
        passive === 'thorns' || passive === 'revive'
          ? 0
          : id === 27
            ? 19
            : id === 42
              ? 10
              : id === 7
                ? 13
                : Math.round(6 + signatures[id][2] * 0.56 + item.size)
      const send = (kind: Kind, target: number, dest = -1, factor = 1) => {
        flights.push({
          id,
          side,
          pos: c.pos,
          target,
          dest,
          kind,
          weight: weight * factor,
          start: Math.max(0, e.tick - lead),
          end: e.tick,
          blocked: kind === 'strike' ? meta.blocked : 0,
        })
      }
      if (e.damage || (!passive && (s.toxin || s.fire || meta.stripped)))
        send('strike', 1 - side)
      if (meta.enemy !== undefined) send('control', 1 - side, meta.enemy)
      if (e.shield) send('guard', side)
      if (
        e.heal ||
        (!passive && (s.heal || s.clean || s.aid || s.leech)) ||
        passive === 'regen'
      )
        send('heal', side)
      if (meta.drain) send('recoil', side, -1, 0.55)
      for (const pos of meta.allies) send('boost', side, pos, 0.6)
    }
  })
  return flights
}
function measure(svg: SVGSVGElement) {
  const points: Record<number, Point> = {}
  const arena = svg.parentElement!,
    box = svg.getBoundingClientRect()
  const center = (el: Element) => {
    const r = el.getBoundingClientRect()
    return {
      x: ((r.left + r.width / 2 - box.left) * 1600) / box.width,
      y: ((r.top + r.height / 2 - box.top) * 900) / box.height,
    }
  }
  for (const side of [0, 1]) {
    const row = arena.querySelector('.side' + side)!
    points[key(side, -1)] = center(row.querySelector('.life img')!)
    row
      .querySelectorAll<HTMLElement>('.tile[data-pos]')
      .forEach((el) => (points[key(side, Number(el.dataset.pos))] = center(el)))
  }
  return points
}

function Spell({
  flight: f,
  tick,
  points,
  minor,
}: {
  flight: Flight
  tick: number
  points: Record<number, Point>
  minor: boolean
}) {
  const { id, kind } = f
  const from = points[key(f.side, f.pos)],
    to = points[key(f.target, f.dest)]
  if (!from || !to) return null
  const [motif, route, , hex] = signatures[id]
  const rune = id === 27,
    coil = id === 7,
    wand = id === 29,
    fist = id === 42
  const ice = kind === 'control' && items[id].base.ice
  const symbol = ice
    ? 'shard'
    : kind === 'boost'
      ? 'star'
      : kind === 'guard'
        ? 'ward'
        : motif
  const color = kind === 'recoil' ? '#ff4359' : ice ? '#72eeff' : '#' + hex
  const t = clamp((tick - f.start) / Math.max(1, f.end - f.start)),
    age = tick - f.end
  const charge = clamp(t / 0.32),
    progress = clamp((t - 0.32) / 0.68)
  const scale = f.weight * (minor ? 0.8 : 1)
  const count = minor ? 4 : 8
  const dir = f.side ? 1 : -1
  const here = (p: number) => {
    const q = fist ? p * p : wand ? Math.sqrt(p) : p
    const arc = Math.sin(Math.PI * q)
    const curve = {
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
    }[route]
    return {
      x:
        from.x +
        (to.x - from.x) * q +
        arc * (curve * dir + (coil ? 40 * Math.sin(turn * q) : 0)),
      y:
        from.y +
        (to.y - from.y) * q +
        arc * (f.side === f.target ? dir * (kind === 'boost' ? 135 : 230) : 0),
    }
  }
  const head = here(progress)
  const icon = (
    i: number,
    x: number,
    y: number,
    r: number,
    size: number,
    d = glyph[symbol],
  ) => (
    <path
      key={i}
      d={d}
      transform={`translate(${x} ${y}) rotate(${r}) scale(${size})`}
      fill={color}
      fillOpacity=".68"
      stroke="white"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
  )
  const glow = (r: number) => (
    <g>
      <circle r={r} fill={color} mask="url(#glow-mask)" />
      <circle r={r * 0.51} fill="url(#spell-bloom)" />
    </g>
  )
  const ring = (r: number, opacity = 1) => (
    <circle
      r={r}
      stroke={color}
      fill="none"
      strokeWidth={2}
      opacity={opacity}
    />
  )
  const fade = clamp(1 - age / (f.weight > 1.2 ? 12 : 8))
  return (
    <g
      data-source={key(f.side, f.pos)}
      data-spell={id}
      data-target={key(f.target, f.dest)}
      data-phase={age >= 0 ? 'impact' : progress ? 'travel' : 'cast'}
      color={color}
      opacity={(minor ? 0.66 : 1) * fade}
    >
      {age < 0 && (
        <g
          transform={`translate(${from.x} ${from.y}) scale(${scale})`}
          opacity={1 - progress}
        >
          {glow(68)}
          {ring(22 + charge * 31, 0.8)}
          {list(count).map((i) => {
            const a = (i * turn) / count + charge * 1.4
            const r = ice ? 65 - 38 * charge : 12 + charge * 34
            return icon(
              i,
              wand ? (i - count / 2) * 10 : Math.cos(a) * r,
              wand
                ? dir * (i - count / 2) * 13
                : fist
                  ? dir * i * 5 - 22
                  : Math.sin(a) * r,
              wand ? 0 : (a * 360) / turn,
              wand && i / count > charge ? 0 : 0.55,
            )
          })}
        </g>
      )}
      {progress > 0 && age <= 0 && (
        <g>
          {list(minor ? 1 : 3).map((j) => {
            const points = list(15)
              .map((i) => {
                const u = i / 14,
                  p = Math.max(0, progress - (1 - u) * (fist ? 0.64 : 0.48))
                const a = here(p)
                const wobble = coil
                  ? Math.sin(p * turn * 2.6 + j * 2) * 29
                  : fist
                    ? (j - 1) * 43 + Math.sin(i * 2) * 14
                    : (j - 1) * 26
                return [
                  a.x + wobble * Math.sin(u * Math.PI) * scale,
                  a.y + Math.sin(u * Math.PI) * (j - 1) * 12,
                ]
              })
              .join(' ')
            return (
              <g
                key={j}
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
              >
                <polyline
                  points={points}
                  stroke={color}
                  opacity=".32"
                  strokeWidth={scale * (fist ? 32 : 16)}
                />
                <polyline
                  points={points}
                  stroke={fist ? '#ff9624' : color}
                  strokeWidth={scale * (fist ? 12 : 5)}
                />
                <polyline
                  points={points}
                  stroke="#fff6dd"
                  strokeWidth={scale * 1.8}
                />
              </g>
            )
          })}
          {list(count).map((i) => {
            const p = progress - i * 0.048
            if (p < 0) return null
            const a = here(p)
            return icon(
              i,
              a.x + (ice || fist ? ((i % 3) - 1) * 29 : 0),
              a.y,
              ice ? i * 31 : 0,
              (1 - i / count) * scale * (ice ? 1.18 : 0.66),
            )
          })}
          <g transform={`translate(${head.x} ${head.y}) scale(${scale})`}>
            {glow(84)}
            {rune && (
              <g transform={`rotate(${progress * 190})`}>
                {ring(47)}
                {ring(32)}
                <path
                  d="M0 -32L28 16H-28Z M0 32L28 -16H-28Z"
                  fill="none"
                  stroke="white"
                />
                {list(count).map((i) =>
                  icon(
                    i,
                    39 * Math.cos((turn * i) / count),
                    39 * Math.sin((turn * i) / count),
                    (360 * i) / count,
                    0.34,
                  ),
                )}
              </g>
            )}
            {coil && (
              <path
                d="M-25 0 Q-30 -28 0 -28 Q32 -28 32 0 Q32 26 1 23 Q-20 22 -15 -2 Q-8 -19 7 -10 Q18 2 0 4"
                stroke="white"
                fill="none"
                strokeWidth="4"
                transform={`rotate(${progress * 540})`}
              />
            )}
            {icon(-1, 0, 0, fist && dir > 0 ? 180 : 0, fist ? 1.55 : 1)}
          </g>
        </g>
      )}
      {age >= 0 && (
        <g
          data-contact=""
          transform={`translate(${to.x} ${to.y}) scale(${scale})`}
        >
          {glow(78 * fade + 23)}
          {fist && (
            <g stroke="#ffb345" fill="none">
              <circle
                r={20 + 76 * (1 - fade)}
                strokeWidth={6 * fade}
                strokeDasharray="31 6 8 2"
              />
              {list(minor ? 6 : 18).map((i) => (
                <path
                  key={i}
                  transform={`rotate(${i * 137})`}
                  strokeWidth="3"
                  d={`M0 ${27 + (1 - fade) * (95 + (i % 4) * 9)}l3 13`}
                />
              ))}
            </g>
          )}
          {ring(23 + (1 - fade) * 70)}
          {kind === 'guard' && (
            <path
              d={glyph.ward}
              fill={color}
              fillOpacity=".23"
              stroke="#dcfcff"
              transform="scale(2.4)"
            />
          )}
          {f.blocked > 0 && age < 5 && (
            <path
              d="M-42 -19L-8 0 -21 11 21 6 3 22 29 40M-8 0L4 -12 -1 -28 9 -41"
              stroke="#dcffff"
              fill="none"
              strokeWidth="3"
            />
          )}
          {list(count).map((i) => {
            const a = (i * turn) / count,
              r = 25 + (1 - fade) * (53 + (i % 3) * 19)
            return icon(
              i,
              Math.cos(a) * r,
              Math.sin(a) * r,
              i * 45 + age * 9,
              0.23 + 0.35 * fade,
              fist ? glyph.flame : glyph[symbol],
            )
          })}
        </g>
      )}
    </g>
  )
}

export function amounts(sim: Sim, tick: number, side: number) {
  const totals = {
    damage: 0,
    block: 0,
    heal: 0,
    shield: 0,
    strip: 0,
    crit: false,
  }
  sim.log.forEach((e, i) => {
    if (e.tick > tick || e.tick <= tick - 13) return
    const { blocked, drain, stripped } = sim.impacts[i]
    if (e.side === side) {
      totals.heal += e.heal
      totals.shield += e.shield
      totals.damage += drain
    } else {
      totals.block += blocked
      totals.strip += stripped
      totals.damage += e.damage - blocked
      totals.crit ||= e.crit
    }
  })
  return totals
}

export function CombatFX({
  sim,
  duel,
  tick,
}: {
  sim: Sim
  duel: Duel
  tick: number
}) {
  const svg = useRef<SVGSVGElement>(null)
  const [points, setPoints] = useState<Record<number, Point>>({})
  useLayoutEffect(() => {
    const el = svg.current!
    const update = () => setPoints(measure(el))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.parentElement!.querySelectorAll('.tile,.life').forEach((x) =>
      observer.observe(x),
    )
    return () => observer.disconnect()
  }, [duel])
  const flights = useMemo(() => choreography(sim, duel), [sim, duel])
  const visible = flights
    .filter((f) => f.start <= tick && f.end + (f.weight > 1.2 ? 12 : 8) > tick)
    .sort((a, b) => a.weight - b.weight)
  return (
    <svg
      ref={svg}
      className="combat-fx"
      viewBox="0 0 1600 900"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="spell-bloom">
          <stop stopColor="white" stopOpacity=".94" />
          <stop offset=".32" stopColor="white" stopOpacity=".29" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask
          id="glow-mask"
          maskContentUnits="objectBoundingBox"
          x="0"
          y="0"
          width="1"
          height="1"
        >
          <circle cx=".5" cy=".5" r=".5" fill="url(#spell-bloom)" />
        </mask>
      </defs>
      {[0, 1].map((side) => {
        const p = points[key(side, -1)]
        return p && sim.frames[tick][side].shield > 0 ? (
          <g
            key={side}
            transform={`translate(${p.x} ${p.y})`}
            stroke="#83defb"
            fill="#73ceff"
            fillOpacity=".08"
            strokeWidth="2"
          >
            <circle r="43" />
            <path
              d="M0 -47L33 -33 46 0 33 33 0 47 -33 33 -46 0 -33 -33Z"
              opacity=".75"
            />
          </g>
        ) : null
      })}
      <g className="cast-trails">
        {visible.map((f, i) => (
          <Spell
            key={i}
            flight={f}
            tick={tick}
            points={points}
            minor={visible.length > 3 && i < visible.length - 2}
          />
        ))}
      </g>
      {[0, 1].map((side) => {
        const p = points[key(side, -1)]
        if (!p) return null
        const a = amounts(sim, tick, side)
        return (
          <g
            key={side}
            className="result-values"
            transform={`translate(${p.x - 61} ${p.y})`}
            textAnchor="end"
          >
            {a.damage > 0 && (
              <text fill="#ffab82" y="-6">
                −{a.damage}
                {a.crit ? '!' : ''}
              </text>
            )}
            {a.block > 0 && (
              <text fill="#98ebff" fontSize="27" y="28">
                Block {a.block}
              </text>
            )}
            {a.heal > 0 && (
              <text fill="#8bffbe" x="500" textAnchor="start" y="-6">
                +{a.heal}
              </text>
            )}
            {(a.shield > 0 || a.strip > 0) && (
              <text
                fill="#96dbff"
                x="500"
                textAnchor="start"
                y="27"
                fontSize="26"
              >
                Ward {a.shield ? '+' + a.shield : ''}
                {a.strip ? ' −' + a.strip : ''}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
