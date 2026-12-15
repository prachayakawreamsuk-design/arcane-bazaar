import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { fresh, begin } from '../src/run'
const server = await preview({
  preview: { host: '127.0.0.1', port: 4197, open: false },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--disable-webgl'],
})
const dir = '.artifacts/hunt'
mkdirSync(dir, { recursive: true })
const errors: string[] = []
try {
  const catalog = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  })
  catalog.setDefaultTimeout(5000)
  catalog.on('pageerror', (e) => errors.push(e.message))
  await catalog.goto(server.resolvedUrls!.local[0])
  await catalog.getByRole('button', { name: 'Bestiary' }).tap()
  const selector = catalog.locator('.bestiary select')
  assert.equal(await selector.locator('option').count(), 30)
  for (let i = 0; i < 30; i++) {
    await selector.selectOption(String(i))
    await catalog
      .locator('.bestiary img')
      .evaluate((img: HTMLImageElement) => img.decode())
    await catalog
      .locator('.bestiary .primary')
      .evaluate((el: HTMLButtonElement) => el.click())
    await catalog
      .locator('.reveal .minor')
      .evaluate((el: HTMLButtonElement) => el.click())
  }
  await catalog.close()
  console.log('30 bestiary previews')
  for (const mobile of [true, false]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 844, height: 390 }
        : { width: 1280, height: 720 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    page.setDefaultTimeout(5000)
    page.on('pageerror', (e) => errors.push(e.message))
    const s = fresh()
    s.run = begin(1, 42)
    s.run.period = 2
    await page.addInitScript(
      (state) =>
        localStorage.setItem('arcane-market-v1', JSON.stringify(state)),
      s,
    )
    const start = Date.UTC(2026, 0, 1)
    await page.clock.install({ time: start })
    await page.goto(server.resolvedUrls!.local[0])
    await page.clock.pauseAt(start + 60000)
    const click = async (sel: string, i = 0) => {
      const el = page.locator(sel).nth(i)
      if (mobile) {
        const b = await el.boundingBox()
        assert(b)
        await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2)
      } else await el.evaluate((e) => (e as HTMLButtonElement).click())
    }
    await click('.big')
    await page.clock.runFor(400)
    assert.equal(await page.locator('.prey').count(), 3)
    let frame = 0
    async function capture(ms: number) {
      await page.evaluate((t) => {
        for (const a of document.getAnimations()) {
          a.pause()
          a.currentTime = t
        }
      }, ms)
      await page.screenshot({
        path:
          dir +
          '/' +
          (mobile ? 'mobile' : String(frame++).padStart(3, '0')) +
          '.jpg',
        quality: 88,
      })
    }
    if (!mobile) for (let i = 0; i < 12; i++) await capture(800 + i * 50)
    await click('.prey', 2)
    const phase = () =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('arcane-market-v1')!).run.phase,
      )
    assert.equal(await phase(), 'intro')
    if (mobile) {
      await capture(2400)
      await click('.reveal button')
    } else
      for (let i = 0; i < 88; i++) {
        await capture(i * 50)
        await page.clock.runFor(50)
      }
    console.log(mobile, await phase())
    assert.equal(await phase(), 'battle')
    if (!mobile)
      for (let i = 0; i < 65; i++) {
        await page.clock.runFor(50)
        await capture(i * 50)
      }
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
