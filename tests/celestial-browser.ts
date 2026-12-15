import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { finishers } from '../src/vfx'
import { experiment } from '../src/Laboratory'

const server = await preview({ preview: { host: '127.0.0.1', port: 4215 } })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_BIN ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--disable-webgl'],
})
const dir = '.artifacts/constellation'
mkdirSync(dir, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls!.local[0])
  await page.getByRole('button', { name: /VFX Laboratory/ }).click()
  const canvas = page.locator('.vfx-surface')
  const stage = page.locator('.lab-stage')
  const scrub = async (value: number) => {
    await page.getByLabel('Replay position').evaluate((el, value) => {
      const input = el as HTMLInputElement
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )!.set!.call(input, String(value))
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }, value)
    await page.evaluate(
      () =>
        new Promise<void>((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        ),
    )
  }
  for (const id of [27, 4, 42, 9, 10, ...Object.keys(finishers).map(Number)]) {
    if (id !== 27)
      await page.getByLabel('Item', { exact: true }).selectOption(String(id))
    await page.getByRole('button', { name: 'Pause preview' }).click()
    const { start, flight } = experiment(id, 4)
    assert.ok(flight)
    const sample =
      Math.round(flight.start + (flight.end - flight.start) * 0.68) - start
    await scrub(sample)
    assert.ok(Number(await canvas.getAttribute('data-spells')) > 0)
    await stage.screenshot({ path: dir + '/' + id + '.jpg', quality: 95 })
    const read = () =>
      canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
    const first = await read()
    await page.waitForTimeout(80)
    assert.equal((await read()) === first, true, 'canvas moved during pause')
    await scrub(flight.end - start + 1)
    assert.equal((await read()) === first, false, 'impact did not advance')
    await scrub(sample)
    assert.equal((await read()) === first, true, 'seek changed the effect')
    console.log('paused, hit, seek', id)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await scrub(1)
  assert.ok(
    await canvas.evaluate((el) => {
      const c = el as HTMLCanvasElement
      return !c
        .getContext('2d')!
        .getImageData(0, 0, c.width, c.height)
        .data.some((v) => v)
    }),
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
