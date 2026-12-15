import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ChevronLeft, ChevronRight, Play, Swords } from 'lucide-react'
import { imageURL, items, skills } from './catalog'
import {
  monsters,
  monsterById,
  bounty,
  lanes,
  candidates,
  huntEvents,
  encounter,
} from './monsters'
import { snapshot, type Run } from './run'
import { monsterVoice } from './fx'
import type { Duel } from './battle'
const accents = ['#77f6b1', '#7ad9ff', '#ff795b']
type Beast = (typeof monsters)[number]
const portrait = (m: Beast) => imageURL('m' + m.index)
const theme = (m: Beast) =>
  ({
    '--a': accents[m.rank],
    '--hue': (m.index % 10) * 12 + 'deg',
    '--origin': (m.rank - 1) * 22 + 'rem',
  }) as CSSProperties
export function Hunt({ r, pick }: { r: Run; pick: (id: number) => void }) {
  const [focus, set] = useState<number>()
  const pack = candidates(r.seed, r.day)
  const selected = pack.find((m) => m.id === focus)
  return (
    <div className="hunt">
      <h2>Choose your hunt</h2>
      <div className="choices">
        {pack.map((m) => {
          const d = encounter(snapshot(r), m.id),
            prize = bounty[m.rank]
          return (
            <button
              key={m.id}
              style={theme(m)}
              className="event prey"
              onFocus={() => set(m.id)}
              onPointerEnter={() => {
                set(m.id)
                monsterVoice(m.index, true)
              }}
              onClick={() => pick(huntEvents[m.rank])}
            >
              <img src={portrait(m)} alt="" />
              <em>
                {lanes[m.rank]} · Lv {d.enemy.level}
              </em>
              <div>
                <strong>{m.name}</strong>
                <p>
                  {m.element} · {d.enemy.max} HP
                </p>
                <span>
                  {prize.gold} gold　+{prize.xp} XP
                  {prize.chance ? '　' + prize.chance + '% loot' : ''}
                </span>
              </div>
              <i />
            </button>
          )
        })}
      </div>
      <div className="hunt-info">
        {selected ? (
          <>
            {selected.title} · {items[selected.build[0]].name} ·{' '}
            {selected.counter}
          </>
        ) : (
          'One hunt today · Victory earns a bounty · No hearts at risk'
        )}
      </div>
    </div>
  )
}

export function Reveal({
  m,
  finish,
  mode = 'full',
  seen = false,
  duel,
}: {
  m: Beast
  finish: () => void
  mode?: string
  seen?: boolean
  duel?: Duel
}) {
  const reduce =
    mode === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches
  const duration =
    mode === 'seen' && seen ? 0 : reduce ? 1250 : mode === 'fast' ? 1500 : 4400
  const callback = useRef(finish)
  callback.current = finish
  const done = useRef(false)
  const end = () => {
    if (done.current) return
    done.current = true
    callback.current()
  }
  useEffect(() => {
    const id = setTimeout(end, duration)
    const sound = setTimeout(
      () => monsterVoice(m.index, false),
      duration * 0.25,
    )
    return () => {
      clearTimeout(id)
      clearTimeout(sound)
    }
  }, [duration, m.index])
  if (!duration) return null
  const dragon = m.index === 20
  return (
    <div
      className={'reveal ' + (reduce ? 'calm ' : '') + (dragon ? 'dragon' : '')}
      style={{ ...theme(m), '--d': duration + 'ms' } as CSSProperties}
    >
      <div className="omen">
        <img src={portrait(m)} alt="" />
      </div>
      <div
        className="vista"
        style={{
          backgroundImage:
            'url(' + (dragon ? imageURL('ignaroth') : portrait(m)) + ')',
        }}
      >
        {dragon && <span className="dragon-eye" />}
      </div>
      <div className="circle-rune" />
      <div className="cinders">
        {Array.from({ length: 54 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 31) % 100) + '%',
              animationDelay: -(i * 0.137) + 's',
              animationDuration: 1.2 + (i % 8) * 0.25 + 's',
            }}
          />
        ))}
      </div>
      <section>
        <small>
          {lanes[m.rank]} · {m.element} · {items[m.build[0]].name}
        </small>
        <h1>{m.name}</h1>
        <p>{m.title}</p>
      </section>
      <div className="muster">
        {m.build.map((id, i) => (
          <img
            style={{ animationDelay: duration * (0.75 + i * 0.025) + 'ms' }}
            key={i}
            src={items[id].art}
            alt=""
          />
        ))}
      </div>
      <div className="clash">
        <Swords /> {duel ? 'Battle' : 'Hunt'}
      </div>
      <button className="minor" onClick={end}>
        Skip intro
      </button>
    </div>
  )
}

export function Intro({
  duel,
  finish,
  mode,
  seen,
}: {
  duel: Duel
  finish: () => void
  mode?: string
  seen?: boolean
}) {
  return (
    <Reveal
      m={monsterById(duel.monster!)}
      duel={duel}
      finish={finish}
      mode={mode}
      seen={seen}
    />
  )
}

export function Bestiary() {
  const [id, set] = useState(20),
    [watch, show] = useState(false)
  const m = monsters[id]
  if (watch) return <Reveal m={m} finish={() => show(false)} />
  return (
    <div className="bestiary" style={theme(m)}>
      <img src={portrait(m)} alt={m.name} />
      <div>
        <div className="choices">
          <button
            className="round"
            aria-label="Previous monster"
            onClick={() => set((id + 29) % 30)}
          >
            <ChevronLeft />
          </button>
          <select
            aria-label="Monster"
            value={id}
            onChange={(e) => set(+e.target.value)}
          >
            {monsters.map((n) => (
              <option key={n.id} value={n.index}>
                {n.name}
              </option>
            ))}
          </select>
          <button
            className="round"
            aria-label="Next monster"
            onClick={() => set((id + 1) % 30)}
          >
            <ChevronRight />
          </button>
        </div>
        <p>
          {lanes[m.rank]} · {m.element}
        </p>
        <h3>{m.title}</h3>
        <p>{m.build.map((i) => items[i].name).join(' · ')}</p>
        <p>
          {m.skills.map((i) => skills[i][0]).join(' + ')} · {m.counter}
        </p>
        <button className="primary" onClick={() => show(true)}>
          <Play />
          Preview intro
        </button>
      </div>
    </div>
  )
}
