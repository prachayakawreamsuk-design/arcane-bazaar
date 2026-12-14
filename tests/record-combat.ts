import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { begin, fresh, snapshot } from '../src/run'
import { card } from '../src/catalog'
const server = await preview({ preview: { port: 4194, host: '127.0.0.1' } })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_BIN ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const single of [true, false]) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
    })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    const store = fresh(),
      r = (store.run = begin(0, 42)),
      enemy = begin(1, 71)
    r.level = enemy.level = 5
    r.board = [
      card(72),
      card(0, 0, 3),
      card(4, 0, 5),
      card(3, 0, 7),
      card(2, 0, 8),
    ]
    enemy.board = [
      card(27),
      card(7, 0, 2),
      card(29, 0, 3),
      card(12, 0, 4),
      card(8, 0, 7),
      card(2, 0, 8),
    ]
    r.board[1] = card(42, 0, 3)
    if (single) {
      r.board = [card(27, 3, 3), card(7, 0, 5)]
      enemy.board = [card(16, 0, 4)]
    }
    r.duel = {
      player: snapshot(r),
      enemy: snapshot(enemy),
      seed: 52,
      source: 'Developer ghost',
    }
    r.phase = 'battle'
    await page.addInitScript(
      (s) => localStorage.setItem('arcane-market-v1', JSON.stringify(s)),
      store,
    )
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
    await page.goto(server.resolvedUrls!.local[0])
    await page.waitForSelector('#effects')
    await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
    await page.locator('.big').evaluate((el: HTMLButtonElement) => el.click())
    await page.waitForSelector('.arena', { state: 'attached' })

    const dir =
      '.artifacts/combat/' +
      (process.env.VERSION || 'after') +
      (single ? 'book' : 'storm')
    mkdirSync(dir, { recursive: true })
    await page.clock.fastForward(single ? 1150 : 4850)
    for (let i = 0; i < (single ? 46 : 96); i++) {
      await page.screenshot({
        path: dir + '/' + String(i).padStart(3, '0') + '.jpg',
        quality: 94,
      })
      await page.clock.fastForward(50)
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
