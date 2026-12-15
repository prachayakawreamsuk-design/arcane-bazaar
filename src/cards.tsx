import { monsterById } from './monsters'
import { CardEffects } from './CardEffects'
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type CSSProperties,
} from 'react'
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
// The browser drag image can include the tooltip and its offset. Keep the
// preview in viewport coordinates, independent of the board's transforms.
function useCardDrag(controls: Controls | undefined, source: PickCard) {
  const moved = useRef(false)
  const cleanup = useRef<() => void>(() => {})
  useEffect(() => () => cleanup.current(), [])

  function start(e: ReactPointerEvent<HTMLButtonElement>) {
    if (!controls || e.button !== 0 || !e.isPrimary) return
    cleanup.current()
    moved.current = false
    const tile: HTMLButtonElement = e.currentTarget
    const { pointerId, clientX, clientY } = e
    const listeners = new AbortController()
    const options = { signal: listeners.signal }
    let preview: HTMLElement | undefined
    tile.setPointerCapture(pointerId)

    function cancel() {
      listeners.abort()
      preview?.remove()
      tile.classList.remove('drag-source')
      if (tile.hasPointerCapture(pointerId))
        tile.releasePointerCapture(pointerId)
    }
    cleanup.current = cancel
    tile.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerId !== pointerId) return
        if (!preview) {
          if (Math.hypot(event.clientX - clientX, event.clientY - clientY) < 5)
            return
          moved.current = true
          const bounds = tile.getBoundingClientRect()
          preview = tile.cloneNode(true) as HTMLElement
          preview.querySelector('.tip')?.remove()
          preview.classList.remove('foil')
          preview.classList.add('drag-preview')
          preview.setAttribute('aria-hidden', 'true')
          preview.style.width = bounds.width + 'px'
          preview.style.height = bounds.height + 'px'
          document.body.append(preview)
          tile.classList.add('drag-source')
        }
        preview.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0) translate(-50%,-50%)`
      },
      options,
    )
    tile.addEventListener(
      'pointerup',
      (event) => {
        if (event.pointerId !== pointerId) return
        cancel()
        if (!moved.current) return
        const target = document
          .elementFromPoint(event.clientX, event.clientY)
          ?.closest<HTMLElement>('[data-drop-zone]')
        const zone = target?.dataset.dropZone
        if (zone !== 'board' && zone !== 'stash') return
        const pos = target?.dataset.dropPos
        controls.drop(source, zone, pos === undefined ? undefined : Number(pos))
      },
      options,
    )
    tile.addEventListener('lostpointercapture', cancel, options)
    tile.addEventListener('pointercancel', cancel, options)
    window.addEventListener('blur', cancel, options)
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') cancel()
      },
      options,
    )
  }
  return { start, moved }
}
export function Tile({
  c,
  state,
  tick = 0,
  side = 0,
  action,
  controls,
  zone = 'board',
  rate = 1,
}: {
  c: Card
  state?: Frame['cards'][number]
  tick?: number
  side?: number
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
  const drag = useCardDrag(controls, p)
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
      data-drop-zone={controls && zone}
      data-drop-pos={c.pos}
      onPointerDown={drag.start}
      onClick={(e) => {
        if (!drag.moved.current || e.detail === 0) inspect()
      }}
      onContextMenu={(e) => {
        e.preventDefault()
        inspect()
      }}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <div
        className="picture"
        style={{ backgroundImage: 'url(' + item.art + ')' }}
      />
      {state && <CardEffects side={side} card={c} />}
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
          data-drop-zone={controls && zone}
          data-drop-pos={i}
        >
          {i >= max ? <LockKeyhole /> : <Diamond />}
        </div>
      ))}
      {cards.map((c) => (
        <Tile
          key={c.pos + '-' + c.id + '-' + c.tier}
          c={c}
          side={side}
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
      <img
        src={art(
          monster
            ? monsterById(monster)
              ? 'm' + monsterById(monster).index
              : 'e' + monster
            : 'h' + hero,
        )}
      />
      <div>
        <span className="status">
          {monster
            ? (monsterById(monster)?.name ??
              [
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
              ][monster])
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
