import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { begin, fresh, snapshot } from '../src/run'
import { simulate } from '../src/battle'
import { choreography } from '../src/CombatFX'
import { card, items } from '../src/catalog'
const server = await preview({ preview: { port: 4196, host: '127.0.0.1' } })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_BIN ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--disable-webgl'],
})
try {
  for (const item of items) {
    const page = await browser.newPage({
      viewport:
        item.id % 2
          ? { width: 1280, height: 720 }
          : { width: 940, height: 710 },
    })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    const store = fresh(),
      r = (store.run = begin(1, 42)),
      enemy = begin(0, 71)
    r.level = enemy.level = 5
    r.board = [
      card(item.id),
      card(29, 0, item.size),
      card(24, 0, item.size + 1),
    ]
    enemy.board = [card(42), card(27, 0, 2), card(2, 0, 4)]
    const d = (r.duel = {
      player: snapshot(r),
      enemy: snapshot(enemy),
      seed: 52,
      source: 'Developer ghost',
    })
    d.player.max = 500
    d.enemy.max = 2000
    r.phase = 'battle'
    const sim = simulate(d)
    const shot = choreography(sim, d).find((f) => f.side === 0 && f.pos === 0)!
    assert.ok(shot, item.name)
    await page.addInitScript(
      (s) => localStorage.setItem('arcane-market-v1', JSON.stringify(s)),
      store,
    )
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
    await page.goto(server.resolvedUrls!.local[0])
    await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
    await page.locator('.big').evaluate((el: HTMLButtonElement) => el.click())
    await page.waitForSelector('.arena', { state: 'attached' })
    if (shot.end > 0) await page.clock.fastForward(shot.end * 50)
    const sel = '[data-spell="' + item.id + '"][data-source="1"] [data-contact]'
    await page.waitForSelector(sel, { state: 'attached', timeout: 3000 })
    const offset = await page
      .locator(sel)
      .first()
      .evaluate((el) => {
        const key = Number(el.parentElement!.getAttribute('data-target'))
        const pos = (key % 11) - 1
        const box = document
          .querySelector(
            '.side' +
              Math.floor(key / 11) +
              (pos < 0 ? ' .life img' : ' .tile[data-pos="' + pos + '"]'),
          )!
          .getBoundingClientRect()
        const p = new DOMPoint().matrixTransform(
          (el as SVGGraphicsElement).getScreenCTM()!,
        )
        return Math.hypot(
          p.x - box.x - box.width / 2,
          p.y - box.y - box.height / 2,
        )
      })
    assert.ok(offset < 1, item.name + ' offset ' + offset)
    assert.deepEqual(errors, [])
    await page.close()
    console.log(item.id, item.name, offset.toFixed(2))
  }
} finally {
  await browser.close()
  await server.close()
}
