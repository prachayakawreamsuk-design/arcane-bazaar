import { begin, snapshot, pack, capacity } from '../src/run'
import { items, heroes, card, random } from '../src/catalog'
import { simulate } from '../src/battle'
const rng = random(847261)
const scores = heroes.map((h) => ({
  hero: h.name,
  wins: 0,
  played: 0,
  damage: 0,
  heal: 0,
  shield: 0,
  combos: 0,
  time: 0,
}))
const cards = items.map((i) => ({ item: i.name, games: 0, wins: 0 }))
let total = 0,
  first = 0,
  draws = 0
const games = 3000
const pick = (n: number) => Math.floor(rng() * n)
function team(hero: number, day: number) {
  const r = begin(hero, pick(1e7))
  r.day = day
  r.level = Math.min(15, 1 + Math.floor((day - 1) * 1.45))
  r.gold = 5 + pick(26)
  const slots = capacity(r.level)
  for (const c of r.board)
    c.tier = Math.min(4, Math.floor((day - 1) * 0.4 + rng()))
  for (let i = 0; i < 50 && pack(r.board) < slots; i++) {
    const id = pick(items.length)
    if (items[id].hero === -1 && pack(r.board) + items[id].size <= slots)
      r.board.push(card(id, pick(1 + Math.min(4, Math.floor(day / 2)))))
  }
  pack(r.board)
  return snapshot(r)
}
for (let i = 0; i < games; i++) {
  const day = 1 + pick(10),
    a = team(i % 3, day),
    b = team((i + 1) % 3, day)
  const seed = pick(1e8)
  const sim = simulate(
    { player: a, enemy: b, source: 'Developer ghost', seed },
    false,
  )
  total += sim.tick
  if (sim.result === 0) draws++
  if (sim.result === (seed % 2 ? -1 : 1)) first++
  for (const [side, p] of [a, b].entries()) {
    const s = scores[p.hero],
      t = sim.totals[side],
      win = sim.result === (side ? -1 : 1)
    s.played++
    s.wins += +win
    s.damage += t.damage
    s.heal += t.heal
    s.shield += t.shield
    s.combos += t.combos
    s.time += sim.tick / 20
    for (const id of new Set(p.board.map((c) => c.id))) {
      cards[id].games++
      cards[id].wins += +win
    }
  }
}
console.log({ games, seconds: total / games / 20, first, draws })
console.table(
  scores.map((s) => ({
    hero: s.hero,
    win: s.wins / s.played,
    dps: s.damage / s.time,
    shield: s.shield / s.played,
    heal: s.heal / s.played,
    combos: s.combos / s.played,
  })),
)
console.table(
  cards
    .filter((c) => c.games)
    .map((c) => ({ ...c, rate: (c.wins / c.games).toFixed(3) })),
)
