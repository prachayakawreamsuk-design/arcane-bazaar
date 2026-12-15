import { type Card, items, cooldown, random, stats } from './catalog.ts'
export const RULES = 1
export type Snapshot = {
  hero: number
  level: number
  day: number
  wins: number
  board: Card[]
  skills: number[]
  gold: number
  max: number
  seed: number
  time: number
  version: number
}
export type Duel = {
  player: Snapshot
  enemy: Snapshot
  seed: number
  source: 'Player ghost' | 'Developer ghost' | 'Hunt' | 'Boss'
  monster?: number
  verified?: number
}
export function adjacent(a: Card, b: Card) {
  return (
    a.pos + items[a.id].size === b.pos || b.pos + items[b.id].size === a.pos
  )
}
export function speed(
  p: Pick<Snapshot, 'hero' | 'skills' | 'board'>,
  card: Card,
) {
  const edge =
    p.board.every((c) => c.pos >= card.pos) ||
    p.board.every((c) => c.pos <= card.pos)
  return (
    1 + (p.hero === 2 ? 0.12 : 0) + (p.skills.includes(5) && edge ? 0.18 : 0)
  )
}
function fighter(p: Snapshot) {
  const has = (i: number) => p.skills.includes(i)
  const cards = p.board
    .slice()
    .sort((a, b) => a.pos - b.pos)
    .map((c) => {
      const s = stats(c),
        cd = cooldown(c) * 100
      return {
        c,
        s,
        cd,
        tags: items[c.id].tags,
        rate: Math.round(100 * speed(p, c)),
        bar: has(8) ? cd / 4 : 0,
        ammo: s.ammo || 0,
        frozen: 0,
        used: 0,
        count: 0,
        last: -100,
      }
    })
  const count = (tag: string) =>
    cards.filter((x) => x.tags.includes(tag)).length
  const sum = (k: 'regen' | 'start' | 'thorns') =>
    cards.reduce((n, x) => n + (x.s[k] || 0), 0)
  return {
    cards,
    has,
    hp: p.max,
    max: p.max,
    shield: sum('start') + (has(0) ? 65 : 0),
    burn: 0,
    poison: 0,
    magic: 0,
    low: false,
    revived: false,
    hero: p.hero,
    gold: Math.min(30, p.gold),
    regen: sum('regen'),
    thorns: sum('thorns'),
    slots: cards.reduce((n, x) => n + items[x.c.id].size, 0),
    pets: count('Companion'),
    spells: count('Magic'),
    tech: count('Technology'),
    total: {
      damage: 0,
      shield: sum('start') + (has(0) ? 65 : 0),
      heal: 0,
      combos: 0,
      byItem: {} as Record<string, number>,
    },
  }
}
type Fighter = ReturnType<typeof fighter>
type Unit = Fighter['cards'][number]
function view(f: Fighter) {
  return {
    hp: Math.max(0, f.hp),
    shield: f.shield,
    burn: f.burn,
    poison: f.poison,
    cards: f.cards.map((x) => ({
      pos: x.c.pos,
      progress: x.cd ? Math.min(1, x.bar / x.cd) : 0,
      frozen: x.frozen,
      ammo: x.ammo,
      last: x.last,
    })),
  }
}
export type Frame = ReturnType<typeof view>
export type Signal = {
  tick: number
  side: number
  pos: number
  name: string
  damage: number
  heal: number
  shield: number
  kind: string
  crit: boolean
}
export function simulate(d: Duel, record = true) {
  const fighters = [fighter(d.player), fighter(d.enemy)],
    rng = random(d.seed)
  const freezes: {
    tick: number
    side: number
    source: number
    target: number
    duration: number
  }[] = []
  // Visual metadata is indexed like log. Never feed presentation back into combat.
  const impacts: {
    blocked: number
    enemy?: number
    allies: number[]
    drain: number
    stripped: number
  }[] = []
  const frames: Frame[][] = [],
    log: Signal[] = []
  const save = () => {
    if (record) frames.push(fighters.map(view))
  }
  save()
  let tick = 0
  function resolve(
    side: number,
    name: string,
    damage = 0,
    pure = 0,
    heal = 0,
    shield = 0,
    kind = 'hit',
    crit = false,
    x?: Unit,
  ) {
    const a = fighters[side],
      b = fighters[1 - side]
    const blocked = Math.min(damage, b.shield)
    b.shield -= blocked
    b.hp -= damage - blocked + pure
    heal = Math.min(a.max - a.hp, heal)
    a.hp += heal
    a.shield += shield
    const sum = a.total
    sum.damage += damage + pure
    sum.heal += heal
    sum.shield += shield
    sum.byItem[name] = (sum.byItem[name] || 0) + damage + pure
    if (record) {
      impacts.push({ blocked, allies: [], drain: x?.s.drain || 0, stripped: 0 })
      log.push({
        tick,
        side,
        pos: x?.c.pos ?? -1,
        name,
        damage: damage + pure,
        heal,
        shield,
        kind,
        crit,
      })
    }
  }
  function cast(side: number, x: Unit) {
    const a = fighters[side],
      b = fighters[1 - side],
      s = x.s,
      name = items[x.c.id].name
    const neighbors = a.cards.filter((y) => adjacent(x.c, y.c))
    const weapon = x.tags.includes('Weapon'),
      magic = x.tags.includes('Magic')
    x.last = tick
    if (s.ammo && !x.ammo) {
      x.ammo = s.ammo
      resolve(side, 'Reload', 0, 0, 0, 0, 'time', false, x)
      return
    }
    if (s.ammo) x.ammo--
    const combo = magic && ++a.magic % 3 === 0 && a.hero === 1
    let raw =
      (s.hit || 0) +
      (s.tech || 0) * x.count +
      (s.edge || 0) * neighbors.length +
      (s.arc || 0) * a.spells +
      (s.wealth || 0) * a.gold +
      ((s.bash || 0) * a.shield) / 100 +
      (s.pack || 0) * a.pets +
      (s.venom || 0) * b.poison +
      (s.blaze || 0) * b.burn +
      (s.echo || 0) * x.used +
      (combo ? (a.has(7) ? 57 : 22) : 0) +
      (a.hp < a.max / 2 ? s.rage || 0 : 0) +
      (b.cards.some((y) => y.frozen) ? s.chill || 0 : 0)
    if (weapon && a.has(6)) raw *= 1.3
    if (s.chain) raw *= 1 + s.chain * 0.5
    if (combo || x.count) a.total.combos++
    x.count = 0
    x.used++
    const crit =
      raw > 0 &&
      rng() * 100 <
        Math.min(
          100,
          (weapon && a.hero === 0 ? 17 : 0) +
            (s.crit || 0) +
            (a.has(2) ? 12 : 0),
        )
    const hit = Math.round(raw * (crit ? 2 : 1))
    const mult = a.has(3) ? 1.25 : 1
    const heal = Math.round(
      ((s.heal || 0) + (s.aid || 0) * a.slots + (hit * (s.leech || 0)) / 100) *
        mult,
    )
    const shield = Math.round(
      ((s.guard || 0) +
        (s.ward || 0) * a.slots +
        (s.forge || 0) * a.tech +
        (s.coin || 0) * a.gold) *
        mult,
    )
    const stripped = Math.min(b.shield, s.dispel || 0)
    let enemy: number | undefined
    b.shield = Math.max(0, b.shield - (s.dispel || 0))
    a.hp -= s.drain || 0
    b.burn += Math.round((s.fire || 0) * (a.has(10) ? 2 : 1))
    b.poison += s.toxin ? Math.round(s.toxin) + (a.has(11) ? 1 : 0) : 0
    a.poison = Math.max(0, a.poison - (s.clean || 0))
    a.burn = Math.max(0, a.burn - (s.clean || 0))
    if (s.slow || s.ice) {
      const active = b.cards.filter((y) => y.cd && !y.frozen),
        target = active[Math.floor(rng() * active.length)]
      if (target) {
        enemy = target.c.pos
        target.frozen = Math.min(60, Math.round((s.ice || 0) * 20))
        if (record && target.frozen)
          freezes.push({
            tick,
            side,
            source: x.c.pos,
            target: target.c.pos,
            duration: target.frozen,
          })
        target.bar = Math.max(0, target.bar - (s.slow || 0) * 2000)
      }
    }
    const kind = s.fire
      ? 'fire'
      : s.ice || s.slow
        ? 'ice'
        : s.toxin
          ? 'poison'
          : s.charge || s.rush
            ? 'time'
            : shield
              ? 'shield'
              : heal
                ? 'heal'
                : magic
                  ? 'magic'
                  : 'hit'
    resolve(side, name, hit, s.pierce || 0, heal, shield, kind, crit, x)
    const impact = record ? impacts.at(-1) : undefined
    if (impact) {
      impact.enemy = enemy
      impact.stripped = stripped
    }
    if (hit && b.thorns) resolve(1 - side, 'Thorns', b.thorns)
    const others = a.cards.filter((y) => y !== x && y.cd)
    const lucky = s.rush ? others[Math.floor(rng() * others.length)] : null
    for (const y of others) {
      const ammo = y.ammo,
        bar = y.bar
      if (y.s.ammo) y.ammo = Math.min(y.s.ammo, y.ammo + (s.reload || 0))
      if (!y.frozen)
        y.bar +=
          2000 *
          ((neighbors.includes(y) ? s.charge || 0 : 0) +
            (y.tags.includes('Magic') ? s.swift || 0 : 0) +
            (y.tags.includes('Weapon') ? s.boost || 0 : 0) +
            (lucky === y ? s.rush || 0 : 0))
      if (y.bar !== bar || y.ammo !== ammo) impact?.allies.push(y.c.pos)
    }
    // Passive responses never recursively publish a use. Charges mature on the next tick.
    for (const y of neighbors) {
      if (y.s.tech && x.tags.includes('Technology')) y.count++
      if (y.s.spark || (y.s.battery && magic && ++y.count % 3 === 0)) {
        a.total.combos++
        y.last = tick
        a.hp -= y.s.drain || 0
        resolve(
          side,
          items[y.c.id].name,
          y.s.spark || y.s.battery,
          0,
          0,
          0,
          'magic',
          false,
          y,
        )
      }
    }
  }
  while (tick < 2400 && fighters.every((f) => f.hp > 0)) {
    tick++
    const queue: [number, Unit][] = []
    // Lock in both sides before applying effects. Alternate initiative each tick.
    for (let i = 0; i < 2; i++) {
      const side = (i + tick + (d.seed & 1)) % 2,
        a = fighters[side]
      for (const x of a.cards) {
        if (!x.cd) continue
        if (x.frozen) {
          x.frozen--
          continue
        }
        x.bar = Math.min(x.cd, x.bar + x.rate)
        if (x.bar >= x.cd && tick - x.last >= 10) {
          x.bar = 0
          queue.push([side, x])
        }
      }
    }
    for (const [side, x] of queue) cast(side, x)
    if (tick % 20 === 0)
      fighters.forEach((f, i) => {
        if (f.burn || f.poison)
          resolve(
            1 - i,
            'Affliction',
            f.burn,
            f.poison,
            0,
            0,
            f.burn ? 'fire' : 'poison',
          )
        f.burn = Math.floor(f.burn / 2)
        if (f.regen) resolve(i, 'Regeneration', 0, 0, f.regen, 0, 'heal')
        if (tick >= 1200)
          resolve(
            1 - i,
            'Sudden death',
            0,
            10 + (tick / 20 - 60) * 5,
            0,
            0,
            'fire',
          )
      })
    fighters.forEach((f, i) => {
      if (f.hp <= 0 && !f.revived) {
        const feather = f.cards.find((x) => x.s.revive)
        if (feather) {
          f.revived = true
          f.hp = 0
          resolve(
            i,
            'Rebirth',
            0,
            0,
            Math.ceil((f.max * feather.s.revive!) / 100),
            0,
            'heal',
          )
        }
      }
      if (!f.low && f.hp < f.max * 0.3 && f.has(9)) {
        f.low = true
        resolve(i, 'Last Stand', 0, 0, 0, 90, 'shield')
      }
    })
    save()
  }
  const [a, b] = fighters
  return {
    tick,
    frames,
    freezes,
    impacts,
    log,
    totals: fighters.map((f) => f.total),
    result: a.hp > 0 && b.hp <= 0 ? 1 : a.hp <= 0 && b.hp > 0 ? -1 : 0,
  }
}
