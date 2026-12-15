import { finishIntro } from '../src/run'
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { items, card, rewards, heroes, stats } from '../src/catalog'
import { simulate } from '../src/battle'
import {
  begin,
  buy,
  move,
  fuse,
  trade,
  snapshot,
  valid,
  advance,
  choose,
  chooseSkill,
  options,
  resolveBattle,
  nextDay,
  fresh,
  save,
  load,
  fallback,
} from '../src/run'
const duel = () => fallback(snapshot(begin(0, 81)))
test('All art and starter layouts exist', () => {
  assert.equal(items.length, 90)
  for (const i of items) assert.ok(existsSync('public' + i.art))
  heroes.forEach((_, i) => assert.ok(valid(begin(i, 5).board, 6)))
})
test('20Hz cooldown and simultaneous lethal draw', () => {
  const d = duel()
  d.player.board = d.enemy.board = [card(0)]
  d.player.max = d.enemy.max = 30
  const sim = simulate(d)
  assert.equal(sim.tick, 60)
  assert.equal(sim.result, 0)
  assert.deepEqual(sim, simulate(d))
})
test('Adjacent battery and limited chain reactions', () => {
  const d = duel()
  d.player.board = [card(7), card(29, 0, 1), card(7, 0, 2)]
  d.enemy.board = []
  const result = simulate(d)
  assert.equal(
    result.log.filter((e) => e.tick === 120 && e.name === 'Arcane Battery')
      .length,
    2,
  )
  d.player.board = Array.from({ length: 10 }, (_, i) => card(3, 4, i))
  const draw = simulate(d)
  assert.ok(draw.tick >= 1200 && draw.tick <= 2400)
  assert.equal(draw.log.filter((e) => e.tick === 100).length <= 10, true)
})
test('Board cap, swap, stash, invalid transactions and lock', () => {
  const r = begin(0, 1)
  assert.ok(!move(r, 'board', 0, 'board', 5))
  assert.ok(move(r, 'board', 0, 'board', 3))
  assert.ok(move(r, 'board', 0, 'stash'))
  assert.ok(valid(r.board, 6))
  r.phase = 'battle'
  assert.ok(!trade(r, 'stash', 0, 'sell'))
  assert.ok(!move(r, 'stash', 0, 'board'))
})
test('Purchase, upgrade, sale and atomic fusion', () => {
  const r = begin(0, 1)
  choose(r, 0)
  r.offers = [card(5)]
  assert.ok(buy(r, 0))
  assert.ok(!buy(r, 0))
  assert.equal(r.gold, 8)
  assert.ok(trade(r, 'stash', 0, 'upgrade'))
  assert.ok(stats(r.stash[0]).revive! > 14)
  const before = structuredClone(r)
  assert.ok(!fuse(r, 1))
  assert.deepEqual(r, before)
  assert.ok(fuse(r, 0))
  assert.ok(!fuse(r, 0))
  const halo = r.board.find((c) => c.id === 33)!
  assert.ok(trade(r, 'board', halo.pos, 'sell'))
  assert.ok(r.gold > 4)
})
test('Save recovery, locked daily snapshot and PvE', () => {
  const memory = new Map(),
    storage = {
      getItem: (k: string) => memory.get(k),
      setItem: (k: string, v: string) => memory.set(k, v),
    } as unknown as Storage
  const s = fresh(),
    r = (s.run = begin(1, 0))
  r.period = 2
  choose(r, 1)
  save(storage, s)
  memory.set('arcane-market-v1', '!')
  assert.deepEqual(load(storage), s)
  finishIntro(s)
  resolveBattle(s)
  assert.equal(r.wins, 0)
  assert.equal(r.hearts, 5)
})
for (const win of [true, false])
  test('Full daily loop to ' + (win ? 'victory' : 'defeat'), () => {
    const s = fresh(),
      r = (s.run = begin(2, 12))
    assert.equal(r.hearts, 5)
    let periods = 0
    for (let i = 0; i < 300 && r.phase !== 'end'; i++) {
      switch (r.phase) {
        case 'choose': {
          const opts = options(r)
          assert.equal(new Set(opts).size, 3)
          choose(
            r,
            opts.find((x) => ![1, 8].includes(x))!,
          )
          periods++
          break
        }
        case 'intro':
          finishIntro(s)
          break
        case 'battle':
          resolveBattle(s)
          break
        case 'skill':
          chooseSkill(r, r.choices[0])
          break
        case 'duel': {
          assert.equal(periods, 5 * r.day)
          r.duel = fallback(snapshot(r))
          r.phase = 'battle'
          const { player, enemy } = r.duel
          if (win) enemy.board = []
          else {
            player.board = []
            enemy.board = [card(0, 4)]
          }
          resolveBattle(s)
          resolveBattle(s)
          break
        }
        case 'result':
          nextDay(r)
          break
        default:
          advance(r)
      }
    }
    assert.equal(r.phase, 'end')
    assert.equal(r.wins, win ? 10 : 0)
    assert.equal(r.hearts, win ? 5 : 0)
    assert.equal(s.coins, rewards[r.wins])
    assert.equal(s.history.length, 1)
  })
test('A level-up after the fifth event goes straight to night after picking', () => {
  const r = begin(1, 82)
  r.period = 4
  r.xp = 4
  r.event = 5
  r.phase = 'ready'
  advance(r)
  assert.equal(r.phase, 'skill')
  chooseSkill(r, r.choices[0])
  assert.equal(r.phase, 'duel')
  assert.equal(r.period, 5)
})
