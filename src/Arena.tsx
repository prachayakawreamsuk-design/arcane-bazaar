import { Cues, cuesAt, Trails } from './CardEffects'
import { useState, useEffect, useMemo, useRef } from 'react'
import { FastForward, ScrollText, Pause, Play } from 'lucide-react'
import { type Duel, simulate, speed } from './battle'
import { Row, Life, Modal } from './cards'
import { tone } from './fx'
export function Arena({
  duel,
  finish,
  replay = false,
}: {
  duel: Duel
  finish: () => void
  replay?: boolean
}) {
  const sim = useMemo(() => simulate(duel), [duel])
  const [tick, set] = useState(0),
    [rate, setRate] = useState(1),
    [paused, pause] = useState(false),
    [log, show] = useState(false)
  const last = useRef(0),
    done = tick >= sim.tick
  useEffect(() => {
    if (paused || log || done) return
    const start = performance.now(),
      base = last.current
    const id = setInterval(() => {
      const n = Math.min(
        sim.tick,
        base + Math.floor(((performance.now() - start) * rate) / 50),
      )
      for (const e of sim.log)
        if (e.tick > last.current && e.tick <= n && rate <= 2) tone(e.kind)
      last.current = n
      set(n)
    }, 40)
    return () => clearInterval(id)
  }, [rate, paused, log, done, sim])
  useEffect(() => {
    if (done) tone(sim.result === 1 ? 'victory' : 'defeat')
  }, [done, sim])
  const side = (i: number) => {
    const p = i ? duel.enemy : duel.player,
      f = sim.frames[tick][i]
    const hit = sim.log.some(
      (e) =>
        e.side !== i && e.damage > 30 && e.tick <= tick && e.tick > tick - 4,
    )
    return (
      <div className={'combatant side' + i + (hit ? ' struck' : '')}>
        <Life
          hero={p.hero}
          state={f}
          max={p.max}
          monster={i ? duel.monster : undefined}
        />
        <Row
          cards={p.board}
          level={p.level}
          state={f}
          side={i}
          tick={tick}
          rate={(c) => speed(p, c)}
        />
      </div>
    )
  }
  return (
    <div className="arena">
      <div className="badge topLeft">
        {replay ? 'Replay • ' : ''}
        {duel.source} · Day {duel.player.day}
      </div>
      <Cues.Provider value={cuesAt(sim, duel, tick)}>
        {side(1)}
        {side(0)}
        <Trails duel={duel} />
      </Cues.Provider>
      <div className="clock">
        {tick >= 1200 ? 'Sudden death · ' : ''}
        {(tick / 20).toFixed(1)}s
      </div>
      <div className="floating">
        {sim.log
          .filter(
            (e) =>
              e.tick <= tick &&
              e.tick > tick - 14 &&
              (e.damage || e.heal || e.shield),
          )
          .slice(-5)
          .map((e, i) => (
            <strong
              key={e.tick + '-' + e.pos + '-' + e.side + '-' + e.name}
              className={e.damage ? 'hurt' : 'aid'}
              style={{
                top: ((e.damage ? !e.side : e.side) ? -3 : 3) + 'rem',
                left: -9 + i * 4 + 'rem',
              }}
            >
              {e.damage ? '-' + e.damage : '+' + (e.heal || e.shield)}
              {e.crit ? '!' : ''}
            </strong>
          ))}
      </div>
      <div className="transport">
        <button className="round" title="Combat log" onClick={() => show(true)}>
          <ScrollText />
        </button>
        {!done && (
          <>
            <button
              className="round"
              aria-label="Pause or resume"
              onClick={() => pause(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
            <button
              className="round"
              onClick={() => setRate(rate === 4 ? 1 : rate * 2)}
            >
              {rate}×
            </button>
            <button
              className="round"
              aria-label="Skip to result"
              onClick={() => set(sim.tick)}
            >
              <FastForward />
            </button>
          </>
        )}
      </div>
      {done && (
        <div className="resolution">
          <h2>
            {sim.result === 1
              ? 'Victory'
              : sim.result === 0
                ? 'Draw'
                : 'Defeat'}
          </h2>
          <button className="primary" onClick={finish}>
            {replay ? 'Close replay' : 'View results'}
          </button>
        </div>
      )}
      {log && (
        <Modal title="Battle record" close={() => show(false)}>
          <div className="scroll">
            {sim.log
              .filter((e) => e.tick <= tick)
              .reverse()
              .map((e, i) => (
                <p key={i}>
                  {(e.tick / 20).toFixed(2)}s · {e.side ? 'Rival' : 'You'} ·{' '}
                  {e.name} {e.damage ? '−' + e.damage : ''}{' '}
                  {e.shield ? 'Shield +' + e.shield : ''}{' '}
                  {e.heal ? 'Heal +' + e.heal : ''}
                </p>
              ))}
          </div>
        </Modal>
      )}
    </div>
  )
}
