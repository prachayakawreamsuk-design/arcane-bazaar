import {
  candidates,
  huntEvents,
  encounter,
  spoils,
  monsterById,
} from './monsters.ts'
import {
  card,
  type Card,
  heroes,
  items,
  price,
  random,
  recipes,
  stats,
  skills,
  chest,
  rewards,
} from './catalog.ts'
import { type Duel, type Snapshot, RULES, simulate } from './battle.ts'
export const events = [
  ['Grand Bazaar', 0, 'Shop three curios'],
  ['Ember Hunt', 1, 'Battle for 6 gold + 1 XP'],
  ['Lost Treasure', 2, 'Take a free relic'],
  ['The Oracle', 3, 'Gain 2 extra XP'],
  ['Sun Forge', 4, 'One free upgrade'],
  ['Sacred Grove', 5, 'Gain 35 max health'],
  ['Owl Archives', 6, 'Study a new skill'],
  ['Shadow Market', 7, 'Shop higher tiers'],
  ['Dragon’s Lair', 8, 'Boss • 10 gold + 2 XP'],
  ['Guild Vault', 13, 'Collect 5 gold'],
  ['Fusion Lab', 14, 'Fuse or take 4 gold'],
  ['Iron Caravan', 0, 'Shop weapons'],
  ['High Stakes', 7, 'Risk 3 gold to win 10'],
  ['Royal Bank', 13, 'Earn 25% interest, up to 8'],
  ['Arcane Fair', 3, 'Shop magic'],
  ['Mirror Pool', 5, 'Duplicate an item'],
  ['Hero’s Cache', 12, 'Free signature item'],
  ['Monster Hunt', 1, 'Normal'],
] as const
export type Run = {
  hero: number
  seed: number
  day: number
  period: number
  huntedDay?: number
  gold: number
  hearts: number
  wins: number
  level: number
  xp: number
  bonus: number
  skills: number[]
  board: Card[]
  stash: Card[]
  phase:
    | 'choose'
    | 'shop'
    | 'ready'
    | 'intro'
    | 'battle'
    | 'result'
    | 'skill'
    | 'duel'
    | 'end'
    | 'copy'
  event: number
  offers: Card[]
  choices: number[]
  message: string
  duel?: Duel
  outcome?: number
}
export type Store = {
  version: number
  run?: Run
  coins: number
  history: { wins: number; hero: number; seed: number }[]
  replays: Duel[]
  seen: number[]
  seenMonsters?: number[]
  chests: string[]
  skin: number
  settings: {
    intro?: string
    music: number
    sound: number
    quality: number
    flash: boolean
    shake: boolean
  }
}
export const fresh = (): Store => ({
  version: 1,
  coins: 0,
  history: [],
  replays: [],
  seen: [],
  chests: [],
  skin: 0,
  settings: { music: 25, sound: 45, quality: 2, flash: true, shake: true },
})
const key = 'arcane-market-v1'
export function load(storage: Storage): Store {
  for (const k of [key, key + '-backup'])
    try {
      const v = JSON.parse(storage.getItem(k) || 'null')
      if (
        v?.version === 1 &&
        Array.isArray(v.replays) &&
        Array.isArray(v.seen) &&
        (!v.run || (Array.isArray(v.run.board) && heroes[v.run.hero]))
      ) {
        if (v.run?.period >= 5 && v.run.phase === 'choose') v.run.phase = 'duel'
        if (v.run?.period === 6) v.run.period = 5
        if (
          v.run &&
          v.replays.some(
            (d: Duel) =>
              d.monster &&
              d.player.seed === v.run.seed &&
              d.player.day === v.run.day,
          )
        )
          v.run.huntedDay = v.run.day
        return {
          ...fresh(),
          ...v,
          settings: { ...fresh().settings, ...v.settings },
        }
      }
    } catch {
      /* Try the previous complete save. */
    }
  return fresh()
}
export function save(storage: Storage, s: Store) {
  const value = JSON.stringify(s)
  storage.setItem(key, value)
  storage.setItem(key + '-backup', value)
}
export function pack(cards: Card[]) {
  let pos = 0
  for (const c of cards) {
    c.pos = pos
    pos += items[c.id].size
  }
  return pos
}
export const capacity = (level: number) => Math.min(10, 5 + level)
export const maxHp = (r: Run) =>
  300 + 60 * (r.level - 1) + r.bonus + (r.skills.includes(1) ? 80 : 0)
export function begin(hero: number, seed: number): Run {
  const board = heroes[hero].start.map((id) => card(id))
  pack(board)
  return {
    hero,
    seed,
    day: 1,
    period: 0,
    gold: 10,
    hearts: 5,
    wins: 0,
    level: 1,
    xp: 0,
    bonus: 0,
    skills: [],
    board,
    stash: [],
    phase: 'choose',
    event: -1,
    offers: [],
    choices: [],
    message: '',
  }
}
export type Zone = 'board' | 'stash'
export function valid(cards: Card[], limit: number) {
  const used = new Set<number>()
  for (const c of cards) {
    if (
      !items[c.id] ||
      ![c.id, c.tier, c.pos].every(Number.isInteger) ||
      c.tier < 0 ||
      c.tier > 4 ||
      c.pos < 0 ||
      c.pos + items[c.id].size > limit
    )
      return false
    for (let i = c.pos; i < c.pos + items[c.id].size; i++) {
      if (used.has(i)) return false
      used.add(i)
    }
  }
  return true
}
function mutable(r: Run) {
  return !['intro', 'battle', 'result', 'end'].includes(r.phase)
}
function place(r: Run, c: Card, zones: Zone[] = ['board', 'stash']) {
  for (const z of zones) {
    const limit = z === 'board' ? capacity(r.level) : 10
    for (let pos = 0; pos < limit; pos++) {
      const copy = { ...c, pos }
      if (valid([...r[z], copy], limit)) {
        r[z].push(copy)
        return true
      }
    }
  }
  return false
}
export function move(r: Run, from: Zone, pos: number, to: Zone, dest?: number) {
  if (
    !mutable(r) ||
    !['stash', 'board'].includes(from) ||
    !['stash', 'board'].includes(to)
  )
    return false
  const next = structuredClone(r),
    i = next[from].findIndex((c) => c.pos === pos)
  if (i < 0) return false
  const [c] = next[from].splice(i, 1)
  if (dest === undefined) {
    if (!place(next, c, [to])) return false
  } else {
    const other = next[to].find(
      (y) => y.pos <= dest && y.pos + items[y.id].size > dest,
    )
    if (other) {
      c.pos = other.pos
      other.pos = pos
      next[to].splice(next[to].indexOf(other), 1)
      next[from].push(other)
    } else c.pos = dest
    next[to].push(c)
  }
  if (!valid(next.board, capacity(r.level)) || !valid(next.stash, 10))
    return false
  r.board = next.board
  r.stash = next.stash
  return true
}
export const earn = (r: Run, n: number) => {
  r.gold = Math.min(99, r.gold + n)
}
export function buy(r: Run, index: number) {
  const c = r.offers[index],
    cost = c && costOf(r, c)
  if (r.phase !== 'shop' || !c || r.gold < cost || !place(r, c)) return false
  r.offers.splice(index, 1)
  r.gold -= cost
  return true
}
export const costOf = (r: Run, c: Card) =>
  [2, 16].includes(r.event) ? 0 : price(c)
export const upgradeCost = (r: Run, c: Card) =>
  r.event === 4 && r.phase === 'shop' ? 0 : 4 + c.tier * 3
export function trade(
  r: Run,
  z: Zone,
  pos: number,
  act: 'sell' | 'upgrade' | 'copy',
) {
  const i = r[z].findIndex((c) => c.pos === pos),
    c = r[z][i]
  if (!mutable(r) || !c) return false
  if (act === 'sell') {
    earn(r, Math.floor(price(c) / 2))
    r[z].splice(i, 1)
  }
  if (act === 'upgrade') {
    const cost = upgradeCost(r, c)
    if (c.tier >= 4 || r.gold < cost) return false
    r.gold -= cost
    c.tier++
    if (!cost) r.phase = 'ready'
  }
  if (act === 'copy') {
    if (r.phase !== 'copy' || !place(r, c)) return false
    r.phase = 'ready'
  }
  return true
}
export function fuse(r: Run, index: number) {
  if (!mutable(r) || !recipes[index]) return false
  const [a, b, out] = recipes[index],
    tmp = structuredClone(r)
  for (const id of [a, b]) {
    const z = tmp.board.some((c) => c.id === id) ? 'board' : 'stash'
    const i = tmp[z].findIndex((c) => c.id === id)
    if (i < 0) return false
    tmp[z].splice(i, 1)
  }
  pack(tmp.board)
  pack(tmp.stash)
  if (!place(tmp, card(out, 2))) return false
  r.board = tmp.board
  r.stash = tmp.stash
  return true
}
function stream(r: Run, salt: number) {
  return random(
    (r.seed ^ Math.imul(6 * r.day + r.period, 2654435761) ^ salt) >>> 0,
  )
}
function sample<T>(pool: T[], n: number, rand: () => number) {
  const result: T[] = []
  while (pool.length && result.length < n)
    result.push(pool.splice(Math.floor(rand() * pool.length), 1)[0])
  return result
}
export function options(r: Run) {
  if (r.period >= 5) return []
  if (r.period === 2 && r.huntedDay !== r.day) return [...huntEvents]
  const rand = stream(r, 7919)
  const pool = events
    .map((_, i) => i)
    .filter(
      (i) =>
        !(
          huntEvents.includes(i) ||
          (i === 12 && r.gold < 3) ||
          (i === 13 && r.gold < 8) ||
          (i === 7 && r.level < 2) ||
          (i === 6 && r.skills.length >= 9) ||
          (i === 15 && r.day < 3)
        ),
    )
  const list: number[] = []
  if (r.period === 0) list.push(0)
  while (list.length < 3) {
    const choices = pool
      .filter((i) => !list.some((j) => events[j][1] === events[i][1]))
      .flatMap((i) => Array([0, 1, 4, 9].includes(i) ? 3 : 1).fill(i))
    list.push(choices[Math.floor(rand() * choices.length)])
  }
  return list
}
function study(r: Run) {
  const pool = skills
    .map((_, i) => i)
    .filter(
      (i) => !r.skills.includes(i) && (i < 6 || i > 8 || i === 6 + r.hero),
    )
  r.choices = sample(pool, 3, stream(r, 123 + r.level))
  while (r.choices.length < 3) r.choices.push(-1 - r.choices.length)
  r.phase = 'skill'
}
export function chooseSkill(r: Run, i: number) {
  if (r.phase !== 'skill' || !r.choices.includes(i)) return
  if (i >= 0) r.skills.push(i)
  else if (i === -1) earn(r, 6)
  else r.bonus += i === -2 ? 30 : 20
  r.phase = 'ready'
  r.choices = []
  if (r.event === -1) advance(r)
}
export function snapshot(r: Run): Snapshot {
  return {
    hero: r.hero,
    day: r.day,
    wins: r.wins,
    board: structuredClone(r.board),
    skills: [...r.skills],
    gold: r.gold,
    seed: r.seed,
    level: r.level,
    max: maxHp(r),
    version: RULES,
    time: Date.now(),
  }
}
export function fallback(p: Snapshot, monster?: number): Duel {
  const seed = (p.seed ^ Math.imul(p.day * 100 + (monster ?? 0), 99571)) >>> 0,
    rng = random(seed)
  const hero = Math.floor(rng() * 3),
    boss = monster === 8
  const ids = monster
    ? (
        {
          1: [0, 19, 38],
          8: [12, 19, 78, 0],
          9: [15, 4, 71],
          10: [22, 9, 41],
          11: [39, 10, 43],
        } as Record<number, number[]>
      )[monster]
    : [
        ...heroes[hero].start,
        ...sample([2, 12, 17, 16, 23, 9, 39, 20, 65, 10, 19], 9, rng),
      ]
  const level = Math.min(15, 1 + Math.floor((p.day - 1) * 1.45))
  const board: Card[] = []
  for (const id of ids) {
    const c = card(id, Math.min(4, Math.floor((p.day - 1) * 0.43 + rng())))
    if (pack([...board, c]) <= capacity(level)) board.push(c)
  }
  const enemy = {
    ...p,
    board,
    hero: monster ? -1 : hero,
    level,
    gold: 15,
    seed,
    skills: !monster
      ? [2, 6 + hero, 5, 0, 10, 9].slice(0, Math.floor(p.day / 2))
      : [],
    max: monster
      ? (boss ? 350 : 150) + 70 * (p.day - 1)
      : 300 + (p.day - 1) * 135,
  }
  return {
    player: p,
    enemy,
    seed,
    source: monster ? (boss ? 'Boss' : 'Hunt') : 'Developer ghost',
    monster,
  }
}
export function choose(r: Run, id: number) {
  if (r.phase !== 'choose' || !options(r).includes(id)) return
  r.event = id
  r.phase = 'ready'
  r.message = ''
  const rng = stream(r, 321 + id)
  if ([0, 2, 7, 11, 14, 16].includes(id)) {
    const pool = items.filter(
      (i) =>
        (i.hero < 0 || i.hero === r.hero) &&
        !recipes.some((x) => x[2] === i.id) &&
        (id !== 11 || i.tags.includes('Weapon')) &&
        (id !== 14 || i.tags.includes('Magic')) &&
        (id !== 16 || i.hero === r.hero),
    )
    const n = id === 2 || id === 16 ? 1 : 3
    r.offers = sample(pool, n, rng).map((i) =>
      card(
        i.id,
        Math.min(4, (id === 7 ? 1 : 0) + Math.floor(r.day / 5 + rng() * 0.8)),
      ),
    )
    r.phase = 'shop'
  }
  if (id === 4) r.phase = 'shop'
  if (id === 15) r.phase = 'copy'
  if (huntEvents.includes(id)) {
    const monster = candidates(r.seed, r.day)[huntEvents.indexOf(id)]
    r.duel = encounter(snapshot(r), monster.id)
    r.huntedDay = r.day
    r.phase = 'intro'
  }
  if (id === 6) study(r)
  if (id === 3) r.xp += 2
  if (id === 5) r.bonus += 35
  if (id === 9) earn(r, 5)
  if (id === 10) earn(r, 4)
  if (id === 12) {
    const won = rng() < 0.5
    earn(r, won ? 7 : -3)
    r.message = won ? 'You won 7 gold' : 'You lost 3 gold'
  }
  if (id === 13) earn(r, Math.min(8, Math.floor(r.gold / 4)))
}
export function finishIntro(store: Store) {
  const r = store.run
  if (r?.phase !== 'intro' || !r.duel?.monster) return
  store.seenMonsters = [
    ...new Set([...(store.seenMonsters || []), r.duel.monster]),
  ]
  r.phase = 'battle'
}
export function advance(r: Run) {
  if (!['ready', 'shop', 'copy'].includes(r.phase)) return
  r.offers = []
  r.message = ''
  if (r.event !== -1) {
    r.xp++
    r.period++
    r.event = -1
  }
  if (r.xp >= 5 && r.level < 15) {
    r.xp -= 5
    r.level++
    study(r)
    return
  }
  if (r.level === 15) r.xp = 0
  r.phase = r.period >= 5 ? 'duel' : 'choose'
}
export function resolveBattle(store: Store) {
  const r = store.run
  if (!r?.duel || r.phase !== 'battle') return
  const d = r.duel,
    result = simulate(d, false).result
  if (d.verified !== undefined && d.verified !== result)
    throw new Error('Rules mismatch')
  store.replays = [d, ...store.replays].slice(0, 30)
  r.outcome = result
  r.phase = 'result'
  if (d.monster) {
    if (result === 1) {
      if (monsterById(d.monster)) {
        const { gold, xp, loot } = spoils(d)
        earn(r, gold)
        r.xp += xp
        r.message = '+' + gold + ' gold · +' + xp + ' XP'
        if (loot) {
          if (place(r, loot, ['stash', 'board']))
            r.message += ' · ' + items[loot.id].name
          else {
            earn(r, 4)
            r.message += ' · Full inventory +4 gold'
          }
        }
      } else {
        earn(r, d.monster === 8 ? 10 : 6)
        r.xp += d.monster === 8 ? 2 : 1
      }
    }
  } else if (result === 1) r.wins++
  else r.hearts--
  if (!r.hearts || r.wins === 10) {
    store.coins += rewards[r.wins]
    if (chest(r.wins)) store.chests.push(chest(r.wins))
    store.history = [
      { wins: r.wins, hero: r.hero, seed: r.seed },
      ...store.history,
    ].slice(0, 50)
  }
}
export function nextDay(r: Run) {
  if (r.phase !== 'result') return
  if (!r.hearts || r.wins === 10) {
    r.phase = 'end'
    return
  }
  if (r.duel?.monster) {
    r.phase = 'ready'
    advance(r)
  } else {
    r.day++
    r.period = 0
    r.phase = 'choose'
    r.event = -1
    r.xp++
    earn(
      r,
      6 +
        (r.skills.includes(4) ? 4 : 0) +
        r.board.reduce((n, c) => n + (stats(c).income || 0), 0),
    )
    if (r.xp >= 5 && r.level < 15) {
      r.xp -= 5
      r.level++
      study(r)
    }
  }
  delete r.duel
}
