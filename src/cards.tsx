import { useState, type ReactNode, type CSSProperties } from 'react'
import {
  X,
  Clock3,
  LockKeyhole,
  Diamond,
  Shield,
  Flame,
  FlaskConical,
  Coins,
} from 'lucide-react'
import {
  imageURL,
  type Card,
  heroes,
  items,
  tiers,
  describe,
  cooldown,
  stats,
} from './catalog'
import { type Frame } from './battle'
import { capacity, type Zone } from './run'
export const art = imageURL
export const tierColor = ['#de9964', '#d8edff', '#ffcf57', '#6af6ff', '#ff9b37']
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  return (
    <div className="veil" onClick={close}>
      <section
        className={'modal frame ' + (wide ? 'wide' : '')}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={title}
      >
        <button aria-label="Close" className="round close" onClick={close}>
          <X />
        </button>
        <h2>{title}</h2>
        {children}
      </section>
    </div>
  )
}
export function Info({ c, rate = 1 }: { c: Card; rate?: number }) {
  const item = items[c.id]
  return (
    <div className="info">
      <strong style={{ color: tierColor[c.tier] }}>{item.name}</strong>
      <small>
        {tiers[c.tier]} · {item.tags} · {item.size} slot
        {item.size > 1 ? 's' : ''}
      </small>
      <p>
        <Clock3 />{' '}
        {cooldown(c) ? +(cooldown(c) / 20 / rate).toFixed(2) + 's' : 'Passive'}{' '}
        &nbsp; {describe(c)}
      </p>
    </div>
  )
}
export type PickCard = { zone: Zone; pos: number }
export type Controls = {
  look: (p: PickCard) => void
  drop: (p: PickCard, z: Zone, dest?: number) => void
  rate: (c: Card) => number
}
export function Tile({
  c,
  state,
  tick = 0,
  action,
  controls,
  zone = 'board',
  rate = 1,
}: {
  c: Card
  state?: Frame['cards'][number]
  tick?: number
  action?: () => void
  controls?: Controls
  zone?: Zone
  rate?: number
}) {
  const item = items[c.id],
    s = stats(c),
    p = { zone, pos: c.pos }
  const [hover, setHover] = useState(false)
  const n =
    s.hit || s.guard || s.heal || s.fire || s.toxin || s.pierce || s.start
  const tint = s.fire
    ? 0xff7821
    : s.ice
      ? 0x72eeff
      : s.toxin
        ? 0x6dff82
        : s.charge
          ? 0x4dffdf
          : s.guard
            ? 0x4bafff
            : item.tags.includes('Magic')
              ? 0xe096ff
              : 0xffe588
  const active = state && tick - state.last < 6
  const inspect = action || (() => controls?.look(p))
  return (
    <button
      data-pos={c.pos}
      data-id={c.id}
      data-tint={tint}
      className={
        'tile foil tier' +
        c.tier +
        (active ? ' active' : '') +
        (state?.frozen ? ' frozen' : '')
      }
      style={
        {
          '--metal': tierColor[c.tier],
          gridColumn: c.pos + 1 + ' / span ' + item.size,
        } as CSSProperties
      }
      aria-label={item.name}
      draggable={!!controls}
      onClick={inspect}
      onContextMenu={(e) => {
        e.preventDefault()
        inspect()
      }}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onDragStart={(e) => {
        setHover(false)
        e.dataTransfer.setData('application/arcane', JSON.stringify(p))
        e.dataTransfer.effectAllowed = 'move'
      }}
      onDragOver={(e) => controls && e.preventDefault()}
      onDrop={(e) => {
        e.stopPropagation()
        const raw = e.dataTransfer.getData('application/arcane')
        if (raw && controls) controls.drop(JSON.parse(raw), zone, c.pos)
      }}
    >
      <div
        className="picture"
        style={{ backgroundImage: 'url(' + item.art + ')' }}
      />
      {n && (
        <b
          className={
            'stat ' +
            (s.guard || s.start ? 'blue' : s.heal || s.toxin ? 'green' : '')
          }
        >
          {Math.round(n)}
        </b>
      )}
      <span className="cool">
        {cooldown(c) ? (
          +(cooldown(c) / 20 / rate).toFixed(2) + 's'
        ) : (
          <Diamond />
        )}
      </span>
      {state?.ammo !== undefined && s.ammo && (
        <b className="ammo">
          {state.ammo}/{s.ammo}
        </b>
      )}
      {state && !!cooldown(c) && (
        <span className="fill">
          <i style={{ width: state.progress * 100 + '%' }} />
        </span>
      )}
      {hover && (
        <span className="tip">
          <Info c={c} rate={rate} />
        </span>
      )}
    </button>
  )
}
export function Row({
  cards,
  level,
  controls,
  zone = 'board',
  state,
  side = 0,
  tick = 0,
  rate,
}: {
  cards: Card[]
  level: number
  controls?: Controls
  zone?: Zone
  state?: Frame
  side?: number
  tick?: number
  rate?: (c: Card) => number
}) {
  const max = zone === 'board' ? capacity(level) : 10
  return (
    <div className={'row ' + zone} data-side={side}>
      {Array.from({ length: 10 }, (_, i) => (
        <div
          key={i}
          className={'slot ' + (i >= max ? 'locked' : '')}
          style={{ gridColumn: i + 1 }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const raw = e.dataTransfer.getData('application/arcane')
            if (raw && controls) controls.drop(JSON.parse(raw), zone, i)
          }}
        >
          {i >= max ? <LockKeyhole /> : <Diamond />}
        </div>
      ))}
      {cards.map((c) => (
        <Tile
          key={c.pos + '-' + c.id + '-' + c.tier}
          c={c}
          zone={zone}
          controls={controls}
          state={state?.cards.find((x) => x.pos === c.pos)}
          tick={tick}
          rate={zone === 'stash' ? 1 : rate?.(c) || controls?.rate(c)}
        />
      ))}
    </div>
  )
}
export function Life({
  hero,
  max,
  state,
  monster,
}: {
  hero: number
  max: number
  state?: Frame
  monster?: number
}) {
  const hp = state?.hp ?? max
  return (
    <div className="life">
      <img src={art(monster ? 'e' + monster : 'h' + hero)} />
      <div>
        <span className="status">
          {monster
            ? [
                '',
                'Infernal',
                '',
                '',
                '',
                '',
                '',
                '',
                'Ashwing',
                'Frost Titan',
                'Viper',
                'Warlord',
              ][monster]
            : heroes[hero].name}
          {!!state?.shield && (
            <b>
              <Shield />
              {state.shield}
            </b>
          )}
          {!!state?.burn && (
            <b>
              <Flame />
              {state.burn}
            </b>
          )}
          {!!state?.poison && (
            <b>
              <FlaskConical />
              {state.poison}
            </b>
          )}
        </span>
        <div className="health">
          <i style={{ width: (hp / max) * 100 + '%' }} />
          <strong>
            {hp} / {max}
          </strong>
        </div>
      </div>
    </div>
  )
}
export function Gold({ n }: { n: number }) {
  return (
    <span className="gold">
      <Coins />
      {n}
    </span>
  )
}
