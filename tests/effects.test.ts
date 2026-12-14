import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate } from '../src/battle'
import { card, items } from '../src/catalog'
import { begin, snapshot, fallback } from '../src/run'
import { signatures } from '../src/signatures'
import { cuesAt } from '../src/CardEffects'

test('every item has its own silhouette and motion pair', () => {
  assert.equal(signatures.length, items.length)
  assert.equal(
    new Set(signatures.map(([m, p]) => m + '/' + p)).size,
    items.length,
  )
  for (const [, , ticks, hex] of signatures) {
    assert.ok(ticks > 0 && ticks <= 20)
    assert.match(hex, /^[0-9a-f]{6}$/)
  }
})

function duel() {
  const d = fallback(snapshot(begin(0, 42)))
  d.player.max = d.enemy.max = 1200
  d.player.board = [card(4), card(0, 0, 2)]
  d.enemy.board = [card(2)]
  return d
}

test('only successful freezes create a timer, including when seeking a replay', () => {
  const d = duel()
  for (const item of items.filter((i) => i.base.ice)) {
    d.player.board = [card(item.id)]
    const sim = simulate(d)
    const f = sim.freezes[0]
    assert.ok(f, item.name)
    const at = (t: number) => cuesAt(sim, d, t).get(0)
    assert.equal(at(f.tick + f.duration)?.remaining, undefined)
    assert.equal(at(f.tick + 5)?.remaining, f.duration - 5)
    assert.equal(at(f.tick)?.remaining, f.duration)
  }
  d.enemy.board = []
  const sim = simulate(d)
  assert.equal(sim.freezes.length, 0)
  assert.equal(
    cuesAt(sim, d, sim.log.find((e) => e.pos === 0)!.tick).get(0)?.remaining,
    undefined,
  )
})

test('synthetic reapplication transfers ownership and clearing the target stops the timer', () => {
  const d = duel()
  d.player.board = [card(4), card(72, 0, 2)]
  const sim = simulate(d)
  const first = sim.freezes[0]
  const tick = first.tick + 4
  sim.freezes.push({ ...first, tick, source: 0, duration: 40 })
  const target = sim.frames[tick][1].cards[0]
  target.frozen = 40
  const current = cuesAt(sim, d, tick)
  assert.equal(current.get(0)?.remaining, 40)
  assert.equal(current.get(2)?.remaining, undefined)
  target.frozen = 0
  assert.equal(cuesAt(sim, d, tick).get(0)?.remaining, undefined)
  assert.equal(cuesAt(sim, d, sim.tick).size, 0)
})
