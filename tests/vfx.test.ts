import test from 'node:test'
import assert from 'node:assert/strict'
import { items, recipes, tiers } from '../src/catalog'
import { experiment } from '../src/Laboratory'
import { profiles, schools, impactFlags, position, finishers } from '../src/vfx'
import { Budget } from '../src/VFXEngine'

test('each laboratory item resolves through a real duel at every tier', () => {
  assert.equal(profiles.length, items.length)
  assert.deepEqual(
    new Set(profiles.map((p) => p.school)),
    new Set(Object.keys(schools)),
  )
  assert.deepEqual(
    Object.keys(finishers).map(Number),
    recipes.map((r) => r[2]),
  )
  for (const item of items)
    for (let tier = 0; tier < tiers.length; tier++) {
      const { flight, sim, start, end } = experiment(item.id, tier)
      assert.ok(flight, item.name)
      assert.equal(flight.id, item.id)
      assert.ok(start <= flight.start && flight.end <= end)
      if (flight.end === 0) assert.ok(item.base.start)
      else assert.ok(sim.log.some((e) => e.tick === flight.end && e.side === 0))
      for (const p of [0, 1]) {
        const pt = position(flight, { x: 50, y: 80 }, { x: 800, y: 400 }, p)
        assert.ok(
          Math.hypot(pt.x - (p ? 800 : 50), pt.y - (p ? 400 : 80)) < 0.001,
        )
      }
    }
})

test('shield break and crit use actual resolutions including absorption', () => {
  const { sim } = experiment(4, 4)
  const flags = impactFlags(sim)
  assert.ok(flags.some((e) => e.broken))
  assert.ok(flags.some((e) => e.crit))
  for (const [i, f] of flags.entries()) {
    assert.equal(f.crit, sim.log[i].crit)
    if (f.broken)
      assert.ok(sim.impacts[i].blocked + sim.impacts[i].stripped > 0)
  }
})

test('adaptive pool trims under load, recovers and stays capped', () => {
  const b = new Budget()
  for (let i = 0; i < 60; i++) b.sample(36, 96)
  assert.equal(b.limit, 12)
  for (let i = 0; i < 300; i++) b.sample(16.6, 32)
  assert.equal(b.limit, 32)
})

import { envelope } from '../src/Celestial'
test('Celestial charge, impact and fade follow the real replay clock across all cards', () => {
  for (const { id } of items) {
    const { flight: f } = experiment(id, 4)
    assert.ok(f)
    if (f.start < f.end) {
      assert.equal(envelope(f, f.start).progress, 0)
      assert.ok(envelope(f, f.end - 0.001).progress < 1)
    }
    assert.equal(envelope(f, f.end).progress, 1)
    assert.equal(envelope(f, f.end).decay, 1)
    assert.equal(envelope(f, f.end + 12).decay, 0)
    const middle = (f.start + f.end) / 2
    const original = envelope(f, middle)
    envelope(f, f.end + 7)
    assert.deepEqual(envelope(f, middle), original)
  }
})
