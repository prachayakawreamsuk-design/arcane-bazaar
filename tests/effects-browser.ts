import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { begin, fresh, snapshot } from '../src/run'
import { card } from '../src/catalog'
const server = await preview({ preview: { port: 4191, host: '127.0.0.1' } })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_BIN ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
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
  const shot = async (name: string) =>
    page.screenshot({
      path: '.artifacts/effects/' + name + '.png',
      timeout: 12000,
    })
  mkdirSync('.artifacts/effects', { recursive: true })
  const times = () =>
    page
      .locator('.side0 [data-remaining]')
      .evaluateAll((es) =>
        es.map((e) => Number(e.getAttribute('data-remaining'))),
      )
  const click = (label: string) =>
    page
      .getByRole('button', { name: label })
      .evaluate((el: HTMLButtonElement) => el.click())
  if (process.env.CAPTURE_EFFECTS) {
    mkdirSync('.artifacts/effects/frames', { recursive: true })
    await page.clock.fastForward(5700)
    for (let frame = 0; frame < 81; frame++) {
      await page.screenshot({
        path:
          '.artifacts/effects/frames/' +
          String(frame).padStart(3, '0') +
          '.jpg',
        quality: 95,
      })
      await page.clock.fastForward(50)
    }
    assert.deepEqual(errors, [])
  } else {
    await page.clock.fastForward(6200)
    await page.waitForSelector('.side0 [data-remaining]', { state: 'attached' })
    assert.deepEqual(await times(), [46, 37])
    await shot('1-cast')
    // Resize with two active timers, then check the actual enemy contact point.
    await page.setViewportSize({ width: 960, height: 720 })
    const delta = await page
      .locator('[data-spell="4"] [data-contact]')
      .first()
      .evaluate((el) => {
        const target = Number(el.parentElement!.getAttribute('data-target'))
        const rect = document
          .querySelector('.side1 .tile[data-pos="' + (target - 12) + '"]')!
          .getBoundingClientRect()
        const actual = new DOMPoint().matrixTransform(
          (el as SVGGraphicsElement).getScreenCTM()!,
        )
        return Math.hypot(
          actual.x - rect.left - rect.width / 2,
          actual.y - rect.top - rect.height / 2,
        )
      })
    assert.ok(delta < 1)
    assert.deepEqual(await times(), [46, 37])
    await page.setViewportSize({ width: 1440, height: 810 })
    assert.equal(
      await page.locator('.side0 [data-id="0"] [data-remaining]').count(),
      0,
    )
    await page.clock.fastForward(1100)
    const remaining = await times()
    assert.deepEqual(remaining, [24, 15])
    assert.equal(remaining.length, 2)
    await shot('2-active')
    await click('Pause or resume')
    await page.clock.fastForward(1000)
    assert.deepEqual(await times(), remaining)
    await page.locator('.side0 [data-id="4"]').dispatchEvent('pointerover')
    const tip = page.locator('.side0 [data-id="4"] .tip')
    assert.ok(await tip.isVisible())
    assert.match(await tip.innerText(), /freeze to one active enemy item/i)
    await shot('tooltip')
    await page.locator('.side0 [data-id="4"]').dispatchEvent('pointerout')
    await click('1×')
    await click('Pause or resume')
    await page.clock.fastForward(500)
    assert.deepEqual(await times(), [4])
    assert.equal((await times())[0], remaining[0] - 20)
    await shot('3-ending')
    await page.clock.fastForward(520)
    assert.deepEqual(await times(), [])
    await shot('4-expired')
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
  await server.close()
}
