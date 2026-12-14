import test from 'node:test'
import assert from 'node:assert/strict'
import { card, items } from '../src/catalog'
import { simulate } from '../src/battle'
import { begin, snapshot, fallback } from '../src/run'
import { choreography, amounts } from '../src/CombatFX'

test('each catalog card produces a visual event tied to an equipped source and valid recipient', () => {
  const missing: string[] = []
  for (const item of items) {
    const d = fallback(snapshot(begin(1, 42)))
    d.player.board = [
      card(item.id),
      card(29, 0, item.size),
      card(24, 0, item.size + 1),
    ]
    d.enemy.board = [card(42), card(27, 0, 2), card(2, 0, 4)]
    d.player.max = 500
    d.enemy.max = 2000
    const sim = simulate(d),
      flights = choreography(sim, d)
    if (!flights.some((f) => f.side === 0 && f.pos === 0 && f.id === item.id))
      missing.push(item.name)
    assert.equal(sim.log.length, sim.impacts.length)
    for (const f of flights) {
      assert.equal(
        (f.side ? d.enemy : d.player).board.find((c) => c.pos === f.pos)?.id,
        f.id,
      )
      if (f.dest !== -1)
        assert.ok(
          (f.target ? d.enemy : d.player).board.find((c) => c.pos === f.dest),
        )
      assert.ok(f.start <= f.end && f.end <= sim.tick)
    }
  }
  assert.deepEqual(missing, [])
})

test('first hit meets a real shield at resolution, without applying blocked damage to HP', () => {
  const d = fallback(snapshot(begin(0, 42)))
  d.player.board = [card(27)]
  d.enemy.board = [card(16)]
  const sim = simulate(d)
  const shot = choreography(sim, d).find((f) => f.id === 27)!
  assert.ok(shot.start < shot.end)
  assert.equal(amounts(sim, shot.end - 1, 1).block, 0)
  assert.equal(amounts(sim, shot.end, 1).block, 28)
  assert.equal(amounts(sim, shot.end, 1).damage, 0)
  assert.equal(sim.frames[shot.end][1].hp, d.enemy.max)
})
