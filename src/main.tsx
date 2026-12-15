import { Bestiary, Intro, Hunt } from './Hunt'
import { finishIntro } from './run'
import { monsterById } from './monsters'
import { useState, useEffect, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Settings,
  BookOpen,
  ScrollText,
  CircleHelp,
  Swords,
  ChevronLeft,
  ChevronRight,
  Home,
  Heart,
  Trophy,
  Backpack,
  Hammer,
  ArrowRight,
  LayoutGrid,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  CloudSun,
  SunMedium,
  Volume2,
  VolumeX,
  Play,
  Check,
} from 'lucide-react'
import '@fontsource/cinzel/latin-700.css'
import '@fontsource/cinzel/latin-900.css'
import '@fontsource/alegreya/latin-500.css'
import './style.css'
import {
  items,
  heroes,
  card,
  price,
  recipes,
  skills,
  times,
  chest,
  rewards,
} from './catalog'
import { simulate, speed, adjacent, type Duel } from './battle'
import {
  begin,
  events,
  pack,
  move,
  buy,
  trade,
  fuse,
  load,
  fresh,
  save,
  options,
  choose,
  chooseSkill,
  costOf,
  upgradeCost,
  advance,
  snapshot,
  resolveBattle,
  nextDay,
  fallback,
  maxHp,
  type Store,
  type Run,
} from './run'
import {
  art,
  Modal,
  Life,
  Tile,
  Row,
  Gold,
  Info,
  type PickCard,
  type Controls,
} from './cards'
import { Laboratory } from './Laboratory'
import { Arena } from './Arena'
import { config, startEffects, tone } from './fx'
type Update = (fn: (r: Run, s: Store) => void) => void
const icons = [Sunrise, CloudSun, Sun, SunMedium, Sunset, Moon]
function Crest() {
  return (
    <svg className="crest" viewBox="0 0 520 128" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gold" x2="0" y2="1">
          <stop stopColor="#ffe4a2" />
          <stop offset=".45" stopColor="#fff4bb" />
          <stop offset=".65" stopColor="#ad571b" />
          <stop offset="1" stopColor="#ffcb67" />
        </linearGradient>
      </defs>
      {[1, -1].map((n) => (
        <g
          key={n}
          transform={'translate(260 0) scale(' + n + ' 1)'}
          stroke="url(#gold)"
        >
          <path
            d="M0 5L39 66 0 118M0 28L55 83H143L205 65H77L55 84L35 97H118L140 86H77L58 99"
            strokeWidth="3"
          />
          <path
            d="M0 16L62 74H162L195 62H248L165 81H138M0 111L24 82 16 58 63 105H108M25 46Q53 33 59 13Q60 40 40 56M62 60H106L123 52H152"
            strokeWidth="1.7"
          />
          <path
            d="M12 36A44 44 0 0 1 43 89M21 32A51 51 0 0 1 49 90"
            strokeWidth="2"
          />
          <path d="M80 67H173L147 72H73L42 44Z" fill="url(#gold)" />
        </g>
      ))}
      <path
        d="M260 23L286 68 260 105 234 68Z"
        fill="#3e178e"
        stroke="url(#gold)"
        strokeWidth="5"
      />
      <path d="M260 30L280 67 260 61 240 67Z" fill="#c6faff" />
      <path d="M260 61V98L240 67Z" fill="#56b4fe" />
      <path d="M260 61V98L280 67Z" fill="#613aff" />
    </svg>
  )
}
function Menu({
  cont,
  open,
  start,
}: {
  cont: boolean
  open: (name: string) => void
  start: () => void
}) {
  return (
    <div className="menu">
      <div className="title">
        <Crest />
        <h1>
          <span>Arcane</span>
          <span>Bazaar</span>
        </h1>
        <div className="subtitle">The Eternal Market</div>
      </div>
      <div className="play">
        <button className="primary big" onClick={start}>
          <Swords />
          {cont ? 'Continue' : 'Play'}
        </button>
        {cont && (
          <button className="link" onClick={() => open('New run')}>
            New run
          </button>
        )}
      </div>
      <nav>
        <button onClick={() => open('Bestiary')}>
          <Swords />
          Bestiary
        </button>
        <i />
        <button onClick={() => open('Collection')}>
          <BookOpen />
          Collection
        </button>
        <i />
        <button onClick={() => open('Chronicle')}>
          <ScrollText />
          Chronicle
        </button>
        <i />
        <button onClick={() => open('VFX Laboratory')}>✧ VFX Laboratory</button>
        <i />
        <button onClick={() => open('How to play')}>
          <CircleHelp />
          How to play
        </button>
      </nav>
    </div>
  )
}
function Heroes({
  back,
  start,
}: {
  back: () => void
  start: (i: number) => void
}) {
  return (
    <div className="selection">
      <button className="round topLeft" aria-label="Back" onClick={back}>
        <ChevronLeft />
      </button>
      <h2>Choose your hero</h2>
      <div className="heroList">
        {heroes.map((h, i) => (
          <button
            key={i}
            className="hero foil"
            style={{ '--accent': h.color } as CSSProperties}
            onClick={() => start(i)}
          >
            <img src={art('h' + i)} />
            <div>
              <small>{h.role}</small>
              <h3>{h.name}</h3>
              <p>{h.passive}</p>
              <span>
                {h.start.map((id) => (
                  <img key={id} title={items[id].name} src={items[id].art} />
                ))}
              </span>
            </div>
          </button>
        ))}
      </div>
      <p className="rule">
        Earn 10 trophies before you lose 5 hearts. A defeat or draw costs one
        heart in Ghost PvP.
      </p>
    </div>
  )
}
function Result({ r, update }: { r: Run; update: Update }) {
  const d = r.duel!,
    result = simulate(d, false),
    win = r.outcome === 1,
    end = r.wins === 10 || !r.hearts
  const [stats, show] = useState(false)
  return (
    <div className="summary frame">
      <small>
        {(d.monster && monsterById(d.monster)?.name) || d.source} · Day {r.day}
      </small>
      <h2>{win ? 'Victory' : r.outcome === 0 ? 'Draw' : 'Defeat'}</h2>
      <p>
        {d.monster
          ? win
            ? r.message ||
              (d.monster === 8 ? '+10 gold · +2 XP' : '+6 gold · +1 XP')
            : 'No bounty this time'
          : win
            ? '+1 Trophy'
            : '−1 Heart'}
      </p>
      <div className="trophies">
        {Array.from({ length: 10 }, (_, i) => (
          <Trophy key={i} className={i < r.wins ? 'lit' : ''} />
        ))}
      </div>
      <div className="hearts">
        {[0, 1, 2, 3, 4].map((i) => (
          <Heart key={i} className={i < r.hearts ? 'lit' : ''} />
        ))}
      </div>
      <button className="link" onClick={() => show(true)}>
        Battle statistics · {result.tick / 20}s
      </button>
      <button className="primary" onClick={() => update((r) => nextDay(r))}>
        {end ? 'Claim rewards' : d.monster ? 'Continue' : 'Next day'}
        <ArrowRight />
      </button>
      {stats && (
        <Modal title="Battle statistics" close={() => show(false)} wide>
          <div className="columns">
            {result.totals.map((s, i) => (
              <div key={i}>
                <h3>{i ? 'Rival' : 'You'}</h3>
                <p>
                  Damage {s.damage} · Healing {s.heal} · Shield {s.shield}
                </p>
                {Object.entries(s.byItem).map(([name, v]) => (
                  <p key={name}>
                    {name} · {v}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}
function Board({
  r,
  update,
  open,
  exit,
  notify,
  introMode,
  seen,
}: {
  introMode?: string
  seen?: boolean
  r: Run
  update: Update
  open: (m: string) => void
  exit: () => void
  notify: (s: string) => void
}) {
  const [stashOpen, setStashOpen] = useState(false),
    [pick, look] = useState<PickCard>(),
    [busy, wait] = useState(false),
    [offer, inspect] = useState<number>(),
    [work, forge] = useState(false)
  const phase = r.phase,
    id = r.event
  const click = (
    f: (r: Run) => boolean,
    message = 'Not enough gold or space',
    sound = 'coin',
  ) =>
    update((r) => {
      if (!f(r)) {
        notify(message)
        return
      }
      tone(sound)
      look(undefined)
      inspect(undefined)
    })
  const controls: Controls = {
    look,
    rate: (c) => speed(r, c),
    drop: (p, z, dest) =>
      click((r) => move(r, p.zone, p.pos, z, dest), 'No room there', 'time'),
  }
  const selected = pick && r[pick.zone].find((c) => c.pos === pick.pos)
  const end = () => update((r) => advance(r))
  const fight = async () => {
    if (busy) return
    wait(true)
    const p = snapshot(r)
    let duel = fallback(p)
    try {
      if (import.meta.env.MODE === 'portable' || location.protocol === 'file:')
        throw Error('Portable mode')
      const res = await fetch('/api/duel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(p),
        signal: AbortSignal.timeout(3500),
      })
      if (res.ok) {
        const d: Duel = await res.json()
        if (d.verified === simulate(d, false).result) duel = d
      }
    } catch {
      /* Static hosting or offline mode uses the labeled developer opponent. */
    }
    update((r) => {
      r.duel = duel
      r.phase = 'battle'
    })
    wait(false)
  }
  if (phase === 'intro')
    return (
      <Intro
        duel={r.duel!}
        finish={() => update((_, s) => finishIntro(s))}
        mode={introMode}
        seen={seen}
      />
    )
  if (phase === 'battle')
    return (
      <Arena duel={r.duel!} finish={() => update((_, s) => resolveBattle(s))} />
    )
  if (phase === 'result') return <Result r={r} update={update} />
  if (phase === 'end')
    return (
      <div className="summary frame">
        <small>Run complete</small>
        <h2>{r.wins === 10 ? 'Market champion' : 'Journey’s end'}</h2>
        <h3>{r.wins} victories</h3>
        <img src={art(chest(r.wins) ? 'e2' : 'e13')} />
        <p>
          +{rewards[r.wins]} coins{' '}
          {chest(r.wins) && ' · ' + chest(r.wins) + ' chest'}
        </p>
        <button className="primary" onClick={exit}>
          Return home
        </button>
      </div>
    )
  const offerCard = offer !== undefined ? r.offers[offer] : null
  const eventChoice = (i: number) => {
    update((r) => choose(r, i))
    if (i === 10) forge(true)
  }
  const skillText = (i: number) =>
    i >= 0
      ? skills[i]
      : [
          'Market boon',
          i === -1
            ? 'Gain 6 gold'
            : 'Gain ' + (i === -2 ? 30 : 20) + ' max health',
        ]
  return (
    <div className={stashOpen ? 'run stash-open' : 'run'}>
      <div className="topLeft runLeft">
        <button
          className="round"
          aria-label="Save and return home"
          onClick={exit}
        >
          <Home />
        </button>
        <div className="badge">Day {r.day}</div>
      </div>
      <div className="timeline">
        <b
          className="dial"
          style={{ transform: 'rotate(' + r.period * 60 + 'deg)' }}
        />
        {times.map((name, i) => {
          const Icon = i < r.period ? Check : icons[i]
          return (
            <span
              key={name}
              className={r.period === i ? 'now' : i < r.period ? 'past' : ''}
            >
              <Icon />
              {name}
              <small>{String(i * 3 + 6).padStart(2, '0')}:00</small>
            </span>
          )
        })}
      </div>
      <div className="encounters">
        {phase === 'choose' && r.period === 2 && r.huntedDay !== r.day ? (
          <Hunt r={r} pick={eventChoice} />
        ) : (
          phase === 'choose' && (
            <>
              <h2>Choose your path</h2>
              <div className="choices">
                {options(r).map((i) => (
                  <button
                    className="event foil"
                    key={r.period + '-' + i}
                    onClick={() => eventChoice(i)}
                  >
                    <img src={art('e' + events[i][1])} />
                    <div>
                      <strong>{events[i][0]}</strong>
                      <p>{events[i][2]}</p>
                    </div>
                    <i />
                  </button>
                ))}
              </div>
            </>
          )
        )}
        {phase === 'skill' && (
          <>
            <h2 className={id === 6 ? '' : 'ascend'}>
              {id === 6 ? 'Owl Archives' : 'Level ' + r.level} · Choose a skill
            </h2>
            <div className="choices">
              {r.choices.map((i) => (
                <button
                  className="event foil skill"
                  key={i}
                  onClick={() => {
                    tone('upgrade')
                    update((r) => chooseSkill(r, i))
                  }}
                >
                  <img
                    src={art(
                      i < 0
                        ? 'e13'
                        : 'i' + [2, 8, 40, 18, 6, 31, 24, 27, 30, 43, 0, 22][i],
                    )}
                    onError={(e) => {
                      e.currentTarget.src = art('e13')
                    }}
                  />
                  <div>
                    <strong>{skillText(i)[0]}</strong>
                    <p>{skillText(i)[1]}</p>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
        {phase === 'duel' && (
          <>
            <h2>Night duel</h2>
            <p>Arrange your items before locking the board.</p>
            <div className="duelArt">
              <Swords />
            </div>
            <button className="primary" disabled={busy} onClick={fight}>
              {busy ? 'Matching…' : 'Fight ghost'}
            </button>
          </>
        )}
        {id >= 0 && ['ready', 'copy', 'shop'].includes(phase) && (
          <>
            <h2>{events[id][0]}</h2>
            <div className="trader">
              <img className="merchant" src={art('e' + events[id][1])} />
              {r.offers.length ? (
                r.offers.map((c, i) => (
                  <div className="offer" key={c.id}>
                    <Tile c={c} action={() => inspect(i)} />
                    <button className="minor" onClick={() => inspect(i)}>
                      {costOf(r, c) ? <Gold n={price(c)} /> : 'Free'}
                    </button>
                  </div>
                ))
              ) : (
                <h3>
                  {phase === 'copy'
                    ? 'Select a card to duplicate'
                    : phase === 'shop' && id === 4
                      ? 'Select an item to upgrade'
                      : r.message ||
                        ([0, 2, 7, 11, 14, 16, 4, 15].includes(id)
                          ? 'Trade complete'
                          : events[id][2])}
                </h3>
              )}
            </div>
            <button className="primary" onClick={end}>
              {r.offers.length && !costOf(r, r.offers[0]) ? 'Pass' : 'Continue'}{' '}
              <ChevronRight />
            </button>
          </>
        )}
      </div>
      <div className="lower">
        {stashOpen && (
          <div className="stash-panel" id="stash-panel">
            <div className="row-name badge">
              <Backpack /> Stash
            </div>
            <Row
              cards={r.stash}
              level={r.level}
              controls={controls}
              zone="stash"
            />
          </div>
        )}
        <div className="boardLabel">
          <button
            className={'minor ' + (!stashOpen ? 'chosen' : '')}
            onClick={() => setStashOpen(false)}
            data-drop-zone="board"
          >
            <LayoutGrid />
            Board
          </button>
          <button
            className={'minor ' + (stashOpen ? 'chosen' : '')}
            aria-expanded={stashOpen}
            aria-controls={stashOpen ? 'stash-panel' : undefined}
            onClick={() => setStashOpen((open) => !open)}
            data-drop-zone="stash"
          >
            <Backpack />
            Stash · {r.stash.length}
          </button>
          <div className="spacer" />
          {stashOpen && (
            <small className="drag-hint">
              Drag between rows to move or swap
            </small>
          )}
          <div className="spacer" />
          <button
            className="minor"
            title={stashOpen ? 'Arrange stash' : 'Arrange board'}
            onClick={() =>
              update((r) => {
                pack(
                  r[stashOpen ? 'stash' : 'board'].sort(
                    (a, b) => a.pos - b.pos,
                  ),
                )
              })
            }
          >
            Arrange
          </button>
          <button className="minor" onClick={() => forge(true)}>
            <Hammer />
            Fusion
          </button>
        </div>
        <div className="board-panel">
          {stashOpen && (
            <div className="row-name badge">
              <LayoutGrid /> Board
            </div>
          )}
          <Row cards={r.board} level={r.level} controls={controls} />
        </div>
        <div className="hud frame">
          <div>
            <div className="hearts">
              {[0, 1, 2, 3, 4].map((i) => (
                <Heart key={i} className={r.hearts > i ? 'lit' : ''} />
              ))}
            </div>
            <button className="link" onClick={() => open('Rewards')}>
              <Trophy /> {r.wins} / 10
            </button>
          </div>
          <button className="heroHud" onClick={() => open('Hero skills')}>
            <Life hero={r.hero} max={maxHp(r)} />
            <small>
              Level {r.level} · {r.level === 15 ? 'MAX' : r.xp + ' / 5 XP'} ·{' '}
              {r.skills.length} skills
            </small>
          </button>
          <div className="purse">
            <img src={art('e13')} />
            <Gold n={r.gold} />
          </div>
        </div>
      </div>
      {busy && <div className="veil">Finding an opponent…</div>}
      {selected && pick && (
        <Modal title={items[selected.id].name} close={() => look(undefined)}>
          <div className="compare">
            <img src={items[selected.id].art} />
            <Info
              c={selected}
              rate={pick.zone === 'board' ? speed(r, selected) : 1}
            />
          </div>
          {pick.zone === 'board' && (
            <p>
              Neighbors ·{' '}
              {r.board
                .filter((c) => adjacent(c, selected))
                .map((c) => items[c.id].name)
                .join(' + ') || 'None'}
            </p>
          )}
          {selected.tier < 4 && (
            <>
              <div className="after">
                <small>After upgrade</small>
                <Info
                  c={{ ...selected, tier: selected.tier + 1 }}
                  rate={pick.zone === 'board' ? speed(r, selected) : 1}
                />
              </div>
              <button
                className="primary"
                onClick={() =>
                  click(
                    (r) => trade(r, pick.zone, pick.pos, 'upgrade'),
                    'Not enough gold',
                    'upgrade',
                  )
                }
              >
                Upgrade <Gold n={upgradeCost(r, selected)} />
              </button>
            </>
          )}
          <div className="actions">
            <button
              className="minor"
              onClick={() =>
                controls.drop(pick, pick.zone === 'board' ? 'stash' : 'board')
              }
            >
              {pick.zone === 'board' ? 'Stash' : 'Equip'}
            </button>
            {phase === 'copy' && (
              <button
                className="minor"
                onClick={() =>
                  click((r) => trade(r, pick.zone, pick.pos, 'copy'))
                }
              >
                Duplicate
              </button>
            )}
            <button
              className="minor"
              onClick={() =>
                click((r) => trade(r, pick.zone, pick.pos, 'sell'))
              }
            >
              Sell <Gold n={Math.floor(price(selected) / 2)} />
            </button>
          </div>
        </Modal>
      )}
      {offerCard && offer !== undefined && (
        <Modal title="Item preview" close={() => inspect(undefined)}>
          <div className="compare">
            <img src={items[offerCard.id].art} />
            <Info c={offerCard} />
          </div>
          <p>Purchases go to the board first, then the stash.</p>
          <button
            className="primary"
            onClick={() => click((r) => buy(r, offer))}
          >
            {costOf(r, offerCard) ? (
              <>
                Buy <Gold n={price(offerCard)} />
              </>
            ) : (
              'Take item'
            )}
          </button>
        </Modal>
      )}
      {work && (
        <Modal title="Fusion workshop" close={() => forge(false)} wide>
          <p>
            Combine both ingredients into a Gold item. This consumes both cards
            and packs your rows.
          </p>
          <div className="scroll">
            {recipes.map(([a, b, out], i) => (
              <div key={out} className="recipe">
                <img src={items[a].art} />
                <span>
                  {items[a].name} + {items[b].name}
                </span>
                <ArrowRight />
                <img src={items[out].art} />
                <Info c={card(out, 2)} />
                <button
                  className="minor"
                  disabled={
                    ![a, b].every((id) =>
                      r.board.concat(r.stash).some((c) => c.id === id),
                    )
                  }
                  onClick={() =>
                    click((r) => fuse(r, i), 'Not enough room', 'upgrade')
                  }
                >
                  Fuse
                </button>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}
function Wardrobe({
  store,
  update,
  open,
}: {
  store: Store
  update: Update
  open: (s: string) => void
}) {
  const owned = store.chests.includes('Azure')
  const chest = store.chests.find((c) => c !== 'Azure')
  return (
    <div className="actions">
      <Gold n={store.coins} />
      <button className="minor" onClick={() => open('Rewards')}>
        Rewards
      </button>
      {chest && (
        <button
          className="minor"
          onClick={() => {
            tone('upgrade')
            update((_, s) => {
              s.chests.splice(s.chests.indexOf(chest), 1)
              if (owned) s.coins += 50
              else {
                s.chests.push('Azure')
                s.skin = 1
              }
            })
            open(owned ? 'Bonus coins' : 'Azure unlocked')
          }}
        >
          Open {chest} chest
        </button>
      )}
      <button
        className="minor"
        disabled={!owned && store.coins < 100}
        onClick={() =>
          update((_, s) => {
            if (!owned) {
              s.coins -= 100
              s.chests.push('Azure')
            }
            s.skin = s.skin ? 0 : 1
          })
        }
      >
        {store.skin
          ? 'Equip gold'
          : owned
            ? 'Equip azure'
            : 'Azure trim · 100 coins'}
      </button>
    </div>
  )
}
function App() {
  const [store, set] = useState(() => {
      try {
        return load(window.localStorage)
      } catch {
        // A sandboxed document can throw before the Storage object exists.
        return fresh()
      }
    }),
    [page, go] = useState('menu'),
    [dialog, open] = useState(''),
    [replay, watch] = useState<Duel>(),
    [toast, notify] = useState(''),
    [filter, search] = useState(''),
    [mute, silence] = useState(false)
  const r = store.run,
    settings = store.settings
  const close = () => {
    open('')
    search('')
  }
  const update: Update = (fn) => {
    const next = structuredClone(store)
    fn(next.run!, next)
    if (next.run)
      next.seen = [
        ...new Set([
          ...next.seen,
          ...next.run.board.concat(next.run.stash).map((c) => c.id),
        ]),
      ]
    try {
      save(localStorage, next)
    } catch {
      notify('Local save unavailable')
    }
    set(next)
  }
  const active = page === 'game' && r,
    combat = replay || (active && (r.phase === 'battle' || r.phase === 'intro'))
  config(
    mute ? { ...settings, music: 0, sound: 0 } : settings,
    combat ? 'battle' : active ? r.phase : 'menu',
  )
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => notify(''), 2200)
      return () => clearTimeout(t)
    }
  }, [toast])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    startEffects()
  }, [])
  const home = () => {
    if (r?.phase === 'end') update((_, s) => delete s.run)
    go('menu')
  }
  const canContinue = r && r.phase !== 'end'
  return (
    <div
      className={
        'game ' +
        (settings.flash ? '' : 'still ') +
        (settings.shake ? '' : 'steady ') +
        (store.skin ? 'azure ' : '') +
        (active ? 'period' + r.period : '')
      }
    >
      <div className="market" />
      <div className="shade" />
      <main className={page + (replay ? ' replay' : '')}>
        {!combat && (
          <div className="tools">
            <button
              className="round"
              aria-label="Toggle audio"
              onClick={() => silence(!mute)}
            >
              {mute ? <VolumeX /> : <Volume2 />}
            </button>
            <button
              className="round"
              aria-label="Settings"
              onClick={() => open('Settings')}
            >
              <Settings />
            </button>
          </div>
        )}
        {replay ? (
          <Arena
            duel={replay}
            replay
            finish={() => {
              watch(undefined)
              open('Chronicle')
            }}
          />
        ) : page === 'menu' ? (
          <Menu
            cont={!!canContinue}
            open={open}
            start={() => go(canContinue ? 'game' : 'heroes')}
          />
        ) : page === 'heroes' ? (
          <Heroes
            back={home}
            start={(i) => {
              update((_, s) => {
                s.run = begin(i, crypto.getRandomValues(new Uint32Array(1))[0])
              })
              go('game')
              tone(['fire', 'magic', 'time'][i])
            }}
          />
        ) : (
          r && (
            <Board
              r={r}
              update={update}
              open={open}
              exit={home}
              introMode={settings.intro}
              seen={store.seenMonsters?.includes(r.duel?.monster ?? -1)}
              notify={notify}
            />
          )
        )}
        {dialog === 'VFX Laboratory' && <Laboratory close={close} />}
        {dialog && dialog !== 'VFX Laboratory' && (
          <Modal
            title={dialog}
            close={close}
            wide={['Collection', 'Chronicle', 'Bestiary'].includes(dialog)}
          >
            {dialog === 'Bestiary' && <Bestiary />}
            {dialog === 'New run' && (
              <>
                <p>Choosing another hero replaces your saved run.</p>
                <button
                  className="primary"
                  onClick={() => {
                    close()
                    go('heroes')
                  }}
                >
                  Choose hero
                </button>
              </>
            )}
            {dialog === 'Collection' && (
              <>
                <p>
                  Discovered {store.seen.length} / {items.length} · Base tiers
                </p>
                <input
                  type="search"
                  placeholder="Search by name or category"
                  value={filter}
                  onChange={(e) => search(e.target.value)}
                />
                <div className="scroll catalog">
                  {items
                    .filter((i) =>
                      (i.name + ' ' + i.tags)
                        .toLowerCase()
                        .includes(filter.toLowerCase()),
                    )
                    .map((i) => (
                      <div key={i.id} className="catalogItem">
                        <img src={i.art} loading="lazy" />
                        <Info c={card(i.id)} />
                        {store.seen.includes(i.id) && <Check />}
                      </div>
                    ))}
                </div>
              </>
            )}
            {dialog === 'Settings' && (
              <div className="settings">
                <label>
                  Monster intro
                  <select
                    value={settings.intro ?? 'full'}
                    onChange={(e) =>
                      update((_, s) => {
                        s.settings.intro = e.target.value
                      })
                    }
                  >
                    <option value="full">Cinematic</option>
                    <option value="fast">Fast</option>
                    <option value="reduce">Reduced motion</option>
                    <option value="seen">Skip previously seen</option>
                  </select>
                </label>
                {(['music', 'sound'] as const).map((k) => (
                  <label key={k}>
                    {k === 'music' ? 'Music' : 'Effects'}{' '}
                    <input
                      type="range"
                      value={settings[k]}
                      onChange={(e) =>
                        update((_, s) => {
                          s.settings[k] = +e.target.value
                        })
                      }
                    />
                    {settings[k]}%
                  </label>
                ))}
                <label>
                  Effects quality
                  <select
                    value={settings.quality}
                    onChange={(e) =>
                      update((_, s) => {
                        s.settings.quality = +e.target.value
                      })
                    }
                  >
                    {['Low', 'Medium', 'High', 'Ultra', 'Cinematic'].map(
                      (q, i) => (
                        <option value={i} key={i}>
                          {q}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                {(['flash', 'shake'] as const).map((k) => (
                  <label key={k}>
                    Reduce {k === 'flash' ? 'flashing' : 'screen shake'}
                    <input
                      type="checkbox"
                      checked={!settings[k]}
                      onChange={() =>
                        update((_, s) => {
                          s.settings[k] = !settings[k]
                        })
                      }
                    />
                  </label>
                ))}
                <button className="minor" onClick={() => open('How to play')}>
                  How to play
                </button>
              </div>
            )}
            {['Azure unlocked', 'Bonus coins'].includes(dialog) && (
              <>
                <img className="merchant" src={art('e2')} />
                <h3>
                  {dialog === 'Azure unlocked'
                    ? 'Azure trim equipped'
                    : '+50 coins'}
                </h3>
                <button className="primary" onClick={() => open('Chronicle')}>
                  Continue
                </button>
              </>
            )}
            {dialog === 'Chronicle' && (
              <>
                <Wardrobe store={store} update={update} open={open} />
                <div className="columns">
                  <div>
                    <h3>Run history</h3>
                    <div className="scroll">
                      {store.history.length ? (
                        store.history.map((h, i) => (
                          <p key={i}>
                            {heroes[h.hero].name} · {h.wins} wins ·{' '}
                            {rewards[h.wins]} coins {chest(h.wins)}
                          </p>
                        ))
                      ) : (
                        <p>Finish a run to record it here.</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <h3>Replays</h3>
                    <div className="scroll">
                      {store.replays.length ? (
                        store.replays.map((d, i) => (
                          <button
                            key={i}
                            className="link"
                            onClick={() => {
                              close()
                              watch(d)
                            }}
                          >
                            <Play />
                            Day {d.player.day} · {d.source}
                          </button>
                        ))
                      ) : (
                        <p>Your last 30 battles appear here.</p>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
            {dialog === 'Rewards' && (
              <div className="scroll">
                {rewards.map((n, i) => (
                  <div className="reward" key={i}>
                    <span>
                      <Trophy /> {i}
                    </span>
                    <Gold n={n} />
                    {chest(i) && chest(i) + ' chest'}
                  </div>
                ))}
              </div>
            )}
            {dialog === 'Hero skills' && r && (
              <div className="scroll">
                <h3>{heroes[r.hero].role}</h3>
                <p>{heroes[r.hero].passive}</p>
                {r.skills.map((i) => (
                  <p key={i}>{skills[i].join(' · ')}</p>
                ))}
              </div>
            )}
            {dialog === 'How to play' && (
              <div className="guide scroll">
                <h3>Win the market</h3>
                <p>
                  Collect 10 trophies before losing all 5 hearts. Each day,
                  choose a path, hunt one monster at noon and prepare for night.
                  At 21:00 a ghost victory grants a trophy. A loss or draw costs
                  one heart. Hunts never cost hearts.
                </p>
                <h3>Prepare your board</h3>
                <p>
                  Open Stash to see both rows. Drag between them to move or swap
                  items. Click Stash again to close it. Click a card to upgrade,
                  sell or stash it. Only equipped items fight. Each level opens
                  another slot up to ten. Equip touching cards to trigger
                  neighbor effects.
                </p>
                <h3>Fight automatically</h3>
                <p>
                  Items fire when charged. Shields absorb damage. Every second,
                  burn hits then halves, while poison bypasses shields and
                  persists. Sudden death begins at 60 seconds. Survivors draw at
                  120.
                </p>
                <h3>Ghost matches</h3>
                <p>
                  Midnight matches share your anonymous build with the game
                  server for other players to face. Where no match is available,
                  a labeled developer ghost takes its place. Progress saves on
                  this browser.
                </p>
              </div>
            )}
          </Modal>
        )}
        {toast && <div className="toast">{toast}</div>}
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
