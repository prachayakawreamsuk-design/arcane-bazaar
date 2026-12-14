import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { experiment } from '../src/Laboratory'
import { impactFlags, schools, profiles } from '../src/vfx'

const server = await preview({ preview: { host: '127.0.0.1', port: 4199 } })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_BIN ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--disable-webgl'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    const native = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (t) {
      document.documentElement.dataset.notes =
        (document.documentElement.dataset.notes || '') +
        ',' +
        this.frequency.value +
        ','
      native.call(this, t)
    }
  })
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.goto(server.resolvedUrls!.local[0])
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
  await page
    .getByRole('button', { name: /VFX Laboratory/ })
    .evaluate((el: HTMLButtonElement) => el.click())
  const folder = '.artifacts/lab-frames'
  mkdirSync(folder, { recursive: true })
  let index = 0
  for (const id of [34, 4, 42, 9, 89, 10, 27, 88]) {
    const { start, end, sim, flight } = experiment(id, 4)
    await page
      .getByLabel('Item', { exact: true })
      .evaluate((el: HTMLSelectElement, id) => {
        el.value = String(id)
        el.dispatchEvent(new Event('change', { bubbles: true }))
      }, id)
    await page.waitForSelector('.side0 [data-pos="0"][data-id="' + id + '"]', {
      state: 'attached',
    })
    const hits = impactFlags(sim)
    const last = Math.min(end, flight!.end + (id === 4 ? 60 : 11))
    await page.evaluate(() => (document.documentElement.dataset.notes = ''))
    for (let tick = start + 1; tick <= last; tick++) {
      await page.clock.fastForward(50)
      if (hits.some((f) => f.tick === tick && f.broken))
        assert.ok(await page.getByText('SHATTER', { exact: true }).count())
      if (hits.some((f) => f.tick === tick && f.crit && !f.broken))
        assert.ok(await page.getByText('CRITICAL', { exact: true }).count())
      if (process.env.CAPTURE)
        await page.screenshot({
          path: folder + '/' + String(index++).padStart(4, '0') + '.jpg',
          quality: 92,
        })
    }
    const notes = await page.locator('html').getAttribute('data-notes')
    console.log(
      id,
      profiles[id].school,
      notes?.includes(',' + schools[profiles[id].school][2] + ','),
    )
    if (id === 34)
      assert.ok(notes?.includes(',220,') && notes.includes(',440,'))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
