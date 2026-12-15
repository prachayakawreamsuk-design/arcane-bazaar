import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import {
  begin,
  fresh,
  choose,
  advance,
  finishIntro,
  options,
  snapshot,
  resolveBattle,
  nextDay,
  move,
  valid,
  capacity,
  load,
  save,
} from '../src/run'
import { simulate } from '../src/battle'
import {
  monsters,
  candidates,
  huntEvents,
  encounter,
  spoils,
} from '../src/monsters'
import { items } from '../src/catalog'
test('Noon is the only hunt and Night only locks PvP', () => {
  for (let seed = 0; seed < 100; seed++) {
    const r = begin(seed % 3, seed)
    for (let period = 0; period < 6; period++) {
      r.period = period
      const offer = options(r)
      assert.equal(offer.length, period === 5 ? 0 : 3)
      assert.deepEqual(
        offer.filter((i) => huntEvents.includes(i)),
        period === 2 ? huntEvents : [],
      )
    }
  }
})
test('30 illustrated opponents, deterministic ranks, hero-safe loot and legal boards', () => {
  const ids = new Set<number>()
  for (let seed = 0; seed < 400; seed++) {
    const day = 1 + (seed % 14)
    const pack = candidates(seed, day)
    assert.deepEqual(
      pack.map((m) => m.rank),
      [0, 1, 2],
    )
    assert.deepEqual(pack, candidates(seed, day))
    for (const m of pack) {
      ids.add(m.id)
      const p = snapshot(begin(seed % 3, seed))
      p.day = day
      const d = encounter(p, m.id),
        prize = spoils(d)
      assert.ok(valid(d.enemy.board, capacity(d.enemy.level)))
      if (prize.loot)
        assert.ok([-1, p.hero].includes(items[prize.loot.id].hero))
    }
  }
  assert.equal(ids.size, 30)
  assert.equal(new Set(monsters.map((m) => m.build.join())).size, 30)
  for (const m of monsters)
    assert.ok(existsSync('public/art/m' + m.index + '.webp'))
})
test('intro survives reload and yields identical combat, idempotent PvE rewards', () => {
  for (const event of huntEvents) {
    const s = fresh(),
      r = (s.run = begin(1, 178))
    r.period = 2
    choose(r, event)
    const locked = structuredClone(r.duel!)
    assert.equal(r.phase, 'intro')
    choose(r, 8)
    advance(r)
    resolveBattle(s)
    assert.equal(move(r, 'board', 0, 'stash'), false)
    assert.deepEqual(r.duel, locked)
    const data = new Map(),
      store = {
        getItem: (k: string) => data.get(k),
        setItem: (k: string, v: string) => data.set(k, v),
      } as unknown as Storage
    save(store, s)
    const copy = load(store)
    finishIntro(copy)
    finishIntro(s)
    finishIntro(s)
    assert.deepEqual(simulate(copy.run!.duel!), simulate(locked))
    resolveBattle(s)
    const result = structuredClone(s)
    resolveBattle(s)
    assert.deepEqual(s, result)
    assert.equal(r.hearts, 5)
    assert.equal(r.wins, 0)
    assert.equal(r.gold, 10 + (r.outcome === 1 ? spoils(locked).gold : 0))
    nextDay(r)
    assert.equal(r.period, 3)
    assert.equal(r.huntedDay, 1)
  }
})
