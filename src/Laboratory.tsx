import { useMemo, useState, useEffect } from 'react'
import {
  Pause,
  Play,
  RotateCcw,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { card, items, tiers, skills } from './catalog'
import { simulate, type Duel } from './battle'
import { begin, snapshot } from './run'
import { defaults, profiles, loadPresets, storageKey, type Tuning } from './vfx'
import { Arena } from './Arena'
import { choreography } from './CombatFX'

// Sandbox loadout only. Passive items require real neighbors, incoming damage
// or a lethal hit, so run the same duel as the game and locate its first use.
export function experiment(id: number, tier: number, skill = -1) {
  const r = begin(1, 42),
    enemy = begin(0, 71)
  r.level = enemy.level = 5
  if (skill >= 0) r.skills = [skill]
  const pos = items[id].size
  r.board = [card(id, tier), card(29, 0, pos), card(24, 0, pos + 1)]
  enemy.board = [card(42), card(27, 0, 2), card(2, 0, 4)]
  const duel: Duel = {
    player: snapshot(r),
    enemy: snapshot(enemy),
    seed: 52,
    source: 'Developer ghost',
  }
  duel.enemy.max = 2000
  const sim = simulate(duel)
  const flight = choreography(sim, duel).find(
    (f) => f.side === 0 && f.pos === 0,
  )
  const start = Math.max(0, (flight?.start ?? 0) - 6)
  const end = Math.min(
    sim.tick,
    (flight?.end ?? 0) +
      Math.max(
        24,
        ...sim.freezes
          .filter((f) => f.source === 0 && f.side === 0)
          .map((f) => f.duration + 7),
      ),
  )
  return { duel, sim, flight, start, end }
}
export function Laboratory({ close }: { close: () => void }) {
  const [id, select] = useState(27),
    [tier, setTier] = useState(4),
    [skill, modify] = useState(-1)
  const [presets, change] = useState(loadPresets),
    [message, notify] = useState('')
  const tuning = presets[id] ?? defaults
  const profile = profiles[id]
  const [playing, play] = useState(true),
    [speed, rate] = useState(1),
    [offset, seek] = useState(0)
  const { duel, sim, start, end, flight } = useMemo(
    () => experiment(id, tier, skill),
    [id, tier, skill],
  )
  const span = end - start
  const tick = start + Math.min(span, offset)
  function choose(next: number) {
    select((next + items.length) % items.length)
    seek(0)
    notify('')
    play(true)
  }
  useEffect(() => {
    if (!playing) return
    const now = performance.now()
    let prev = 0
    const timer = setInterval(() => {
      const steps = Math.floor(((performance.now() - now) * speed) / 50)
      const delta = steps - prev
      prev = steps
      if (delta) seek((n) => (n + delta) % (span + 1))
    }, 25)
    return () => clearInterval(timer)
  }, [playing, speed, span, id, tier, skill])
  const tune = (next: Tuning) => {
    const all = { ...presets, [id]: next }
    change(all)
    try {
      localStorage.setItem(storageKey, JSON.stringify(all))
      notify('Saved on this device')
    } catch {
      notify('Preview only · storage unavailable')
    }
  }
  return (
    <section className="laboratory" aria-label="VFX Laboratory">
      <header>
        <h2>VFX Laboratory</h2>
        <span>Combat replay · {items.length} items</span>
        <button className="round" aria-label="Close laboratory" onClick={close}>
          <X />
        </button>
      </header>
      <div className="lab-stage">
        <Arena
          key={id + '-' + tier + '-' + skill}
          duel={duel}
          finish={close}
          preview={{ sim, tick, speed: playing ? speed : 0, presets }}
        />
      </div>
      <aside>
        <div className="lab-choose">
          <button aria-label="Previous item" onClick={() => choose(id - 1)}>
            <ChevronLeft />
          </button>
          <select
            aria-label="Item"
            value={id}
            onChange={(e) => choose(+e.target.value)}
          >
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
          <button aria-label="Next item" onClick={() => choose(id + 1)}>
            <ChevronRight />
          </button>
        </div>
        <div
          className="lab-art"
          style={{ backgroundImage: 'url(' + items[id].art + ')' }}
        >
          <b>
            {profile.school}
            {profile.ultimate ? ' · ' + profile.ultimate : ''}
          </b>
        </div>
        <div className="lab-pair">
          <select
            aria-label="Tier"
            value={tier}
            onChange={(e) => {
              setTier(+e.target.value)
              seek(0)
            }}
          >
            {tiers.map((t, i) => (
              <option key={t} value={i}>
                {t}
              </option>
            ))}
          </select>
          <select
            aria-label="Passive skill"
            value={skill}
            onChange={(e) => {
              modify(+e.target.value)
              seek(0)
            }}
          >
            <option value={-1}>No passive</option>
            {skills.map(([name, info], i) => (
              <option title={info} key={i} value={i}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="lab-caption">
          {flight
            ? 'First activation · ' + (flight.end / 20).toFixed(2) + 's'
            : 'No activation this duel'}
        </div>
        {(['density', 'bloom', 'warp', 'volume'] as const).map((k) => (
          <label key={k}>
            {
              {
                density: 'Particles',
                bloom: 'Bloom',
                warp: 'Distortion',
                volume: 'Impact audio',
              }[k]
            }
            <output>{tuning[k]}%</output>
            <input
              aria-label={k}
              type="range"
              min={0}
              max={150}
              value={tuning[k]}
              onChange={(e) => tune({ ...tuning, [k]: +e.target.value })}
            />
          </label>
        ))}
        <button className="link" onClick={() => tune({ ...defaults })}>
          <RotateCcw />
          Reset this item
        </button>
        <small>{message || 'Adjustments apply to this item in battle.'}</small>
      </aside>
      <footer>
        <button
          className="round"
          aria-label={playing ? 'Pause preview' : 'Play preview'}
          onClick={() => play(!playing)}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <button
          className="round"
          aria-label="Replay effect"
          onClick={() => {
            seek(0)
            play(true)
          }}
        >
          <RotateCcw />
        </button>
        <input
          aria-label="Replay position"
          type="range"
          min="0"
          max={span}
          value={offset}
          onChange={(e) => {
            play(false)
            seek(+e.target.value)
          }}
        />
        <span>{(tick / 20).toFixed(2)}s</span>
        <button
          className="minor"
          onClick={() => rate(speed === 2 ? 0.5 : speed * 2)}
        >
          {speed}×
        </button>
      </footer>
    </section>
  )
}
