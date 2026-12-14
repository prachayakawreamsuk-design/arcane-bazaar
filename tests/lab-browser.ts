import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { experiment } from '../src/Laboratory'
const server = await preview({ preview: { host: '127.0.0.1', port: 4198 } })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_BIN ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: [process.env.GL ? '--enable-unsafe-swiftshader' : '--disable-webgl'],
})
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 844, height: 390 }
        : { width: 1440, height: 810 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(() => {
      const old = AudioContext.prototype.createOscillator
      AudioContext.prototype.createOscillator = function () {
        const root = document.documentElement
        root.dataset.tones = String(Number(root.dataset.tones || 0) + 1)
        return old.call(this)
      }
    })
    await page.goto(server.resolvedUrls!.local[0])
    const button = (name: string) =>
      page.getByRole('button', { name, exact: true })
    await page.getByRole('button', { name: /VFX Laboratory/ }).click()
    const canvas = page.locator('.vfx-surface')
    await page.waitForSelector('.vfx-surface[data-budget]')
    await page.waitForTimeout(600)
    const fps = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let n = 0
          const start = performance.now()
          const raf = {
            sample(t: number) {
              n++
              if (t - start >= 3000) resolve((n * 1000) / (t - start))
              else requestAnimationFrame(raf.sample)
            },
          }
          requestAnimationFrame(raf.sample)
        }),
    )
    console.log(
      mobile ? 'mobile viewport' : 'desktop',
      fps.toFixed(1),
      'fps',
      await canvas.getAttribute('data-budget'),
    )
    const scrub = async (v: number) => {
      await page.getByLabel('Replay position').evaluate((el, value) => {
        const input = el as HTMLInputElement
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          'value',
        )!.set!.call(input, String(value))
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }, v)
      await page.waitForTimeout(180)
    }
    await button('Pause preview').click()
    for (const id of [27, 34, 88]) {
      if (id !== 27)
        await page.getByLabel('Item', { exact: true }).selectOption(String(id))
      const { start, flight } = experiment(id, 4)
      await scrub(flight!.end - start - 5)
      await page.screenshot({
        path: '.artifacts/lab-' + id + (mobile ? '-phone' : '') + '.jpg',
        quality: 94,
      })
      assert.ok(Number(await canvas.getAttribute('data-particles')) > 0)
      const pixel = await canvas.evaluate((el) => {
        const ctx = (el as HTMLCanvasElement).getContext('2d')!
        return ctx
          .getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
          .data.some((v) => v > 0)
      })
      assert.ok(pixel)
    }
    await page.getByLabel('density').press('Home')
    await page.waitForTimeout(150)
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem('arcane-vfx-1')!)[88].density,
      ),
      0,
    )
    await button('Reset this item').click()
    await page.getByLabel('Tier').selectOption('0')
    await page.getByLabel('Passive skill').selectOption('8')
    await button('Replay effect').click()
    await page.waitForTimeout(1600)
    assert.ok(Number(await page.locator('html').getAttribute('data-tones')) > 4)
    await button('Close laboratory').click()
    assert.equal(await canvas.count(), 0)
    assert.equal(
      await page.evaluate(() => localStorage.getItem('arcane-market-v1')),
      null,
    )
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
