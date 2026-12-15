import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { mkdirSync, existsSync } from 'node:fs'
import { options, type Run } from '../src/run'
process.env.ARCANE_TEST_POOL = '1'
const server = await preview({
  preview: { host: '127.0.0.1', port: 4187, open: false },
})
const url = server.resolvedUrls!.local[0]
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_BIN ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
const folder = '.artifacts'
mkdirSync(folder, { recursive: true })
const errors: string[] = []
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('WebGL effects unavailable'))
    errors.push(m.text())
})
page.setDefaultTimeout(10000)
const click = async (selector: string) => page.locator(selector).first().click()
const label = (s: string) =>
  page.getByRole('button', { name: s, exact: true }).click()
async function shot(name: string) {
  await page.mouse.move(1, 1)
  await page.waitForTimeout(640)
  await page.screenshot({ path: folder + '/' + name + '.png' })
}
async function read(): Promise<Run> {
  return page.evaluate(
    () => JSON.parse(localStorage.getItem('arcane-market-v1')!).run,
  )
}
try {
  await page.goto(url)
  await page.waitForSelector('#effects')
  await shot('menu')
  for (const title of ['Collection', 'Chronicle', 'How to play', 'Settings']) {
    await label(title)
    if (title === 'Collection') {
      await page.fill('input', 'infernal')
      assert.equal(await page.locator('.catalogItem').count(), 1)
    }
    if (title === 'Settings') {
      await page.getByLabel('Effects quality').selectOption('0')
    }
    await label('Close')
  }
  await click('.big')
  await shot('heroes')
  await click('.hero')
  await shot('board')
  await page
    .locator('.tile[data-pos="0"]')
    .dragTo(page.locator('.tile[data-pos="3"]'))
  assert.equal((await read()).board.find((c) => c.pos === 3)?.id, 24)
  await click('.tile[data-pos="3"]')
  await click('.modal .primary')
  await click('.tile[data-pos="3"]')
  await label('Stash')
  const stashToggle = page.locator('.boardLabel [aria-expanded]')
  const board = page.locator('.row.board')
  const stash = page.locator('.row.stash')
  await stashToggle.click()
  assert.ok((await board.isVisible()) && (await stash.isVisible()))
  await shot('stash')
  const stored = stash.locator('.tile[data-id="24"]')
  const bounds = await stored.boundingBox()
  assert.ok(bounds)
  await page.mouse.move(bounds.x + 12, bounds.y + 16)
  await page.mouse.down()
  for (const [x, y] of [
    [340, 220],
    [681, 491],
  ]) {
    await page.mouse.move(x, y)
    const preview = await page.locator('.drag-preview').boundingBox()
    assert.ok(preview)
    assert.ok(Math.abs(preview.x + preview.width / 2 - x) < 1)
    assert.ok(Math.abs(preview.y + preview.height / 2 - y) < 1)
  }
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await page.locator('.drag-preview').count(), 0)
  assert.equal((await read()).stash.length, 1)
  await stored.dragTo(board.locator('.slot').nth(6))
  assert.equal((await read()).stash.length, 1)
  await stored.dragTo(board.locator('.slot').nth(3))
  assert.equal((await read()).board.find((c) => c.pos === 3)?.id, 24)
  assert.equal((await read()).stash.length, 0)
  await board
    .locator('.tile[data-id="24"]')
    .dragTo(stash.locator('.slot').nth(2))
  assert.equal((await read()).stash[0].pos, 2)
  await stored.dragTo(board.locator('.tile[data-pos="0"]'))
  assert.equal((await read()).board.find((c) => c.pos === 0)?.id, 24)
  assert.equal((await read()).stash[0].id, 0)
  await stash.locator('.tile').dragTo(board.locator('.tile[data-pos="0"]'))
  await stored.click()
  await label('Equip')
  assert.ok(await stash.isVisible())
  await stashToggle.click()
  assert.equal(await stash.count(), 0)
  assert.ok(await board.isVisible())
  await label('Fusion')
  await label('Close')
  await label('Arrange')
  await click('.event')
  await shot('merchant')
  await click('.offer .tile')
  await click('.modal .primary')
  assert.equal((await read()).stash.length, 1)
  await stashToggle.click()
  await shot('stash-shop')
  await stash.locator('.tile').click()
  await click('.modal .actions button:last-child')
  assert.equal((await read()).stash.length, 0)
  await label('Board')
  const saved = await read()
  await page.reload()
  await click('.big')
  assert.deepEqual(await read(), saved)
  console.log('Menu, inventory, upgrade, sale and reload passed')
  let choices = 1
  for (let i = 0; i < 28; i++) {
    const r = await read()
    if (r.phase === 'duel') break
    if (r.phase === 'skill') {
      await shot('skills')
      await click('.skill')
      continue
    }
    if (r.phase === 'choose') {
      if (r.period === 2) await shot('noon')
      assert.equal(await page.locator('.event').count(), 3)
      const idx = options(r).findIndex((i) => ![1, 8, 10].includes(i))
      await page
        .locator('.event')
        .nth(idx < 0 ? 0 : idx)
        .click()
      choices++
      if (await page.locator('.modal').count()) await label('Close')
    } else if (r.phase === 'intro') {
      await label('Skip intro')
    } else if (r.phase === 'battle') {
      await label('Skip to result')
      await label('View results')
    } else if (r.phase === 'result') await click('.summary .primary')
    else await click('.encounters .primary')
  }
  assert.equal(choices, 5)
  await label('Fight ghost')
  await page.waitForSelector('.arena')
  const lock = await read()
  assert.equal(lock.duel?.source, 'Developer ghost')
  assert.ok(lock.duel?.verified !== undefined)
  await page.reload()
  await click('.big')
  assert.deepEqual((await read()).duel, lock.duel)
  await page.waitForTimeout(2050)
  await label('Pause or resume')
  await shot('battle')
  await click('.transport button')
  await label('Close')
  await label('Skip to result')
  await label('View results')
  await shot('result')
  await click('.summary .link')
  await label('Close')
  await label('Next day')
  assert.equal((await read()).day, 2)
  await label('Save and return home')
  await label('Chronicle')
  await click('.columns .link')
  await label('Skip to result')
  await label('Close replay')
  await label('Close')
  const second = await browser.newContext()
  const req = await second.request.post(url + 'api/duel', {
    data: { ...lock.duel!.player, seed: 3000 },
  })
  const data = await req.json()
  assert.equal(data.source, 'Player ghost')
  assert.deepEqual(data.enemy, lock.duel!.player)
  const bad = await second.request.post(url + 'api/duel', {
    data: { ...lock.duel!.player, board: [{ id: 1, tier: 10, pos: 9 }] },
  })
  assert.equal(bad.status(), 400)
  await second.close()
  console.log(
    'Five choices plus Night, locked PvP, replay, two ghost sessions, validation passed',
  )
  for (const [width, height] of [
    [1920, 1080],
    [2560, 1440],
    [2560, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    assert.ok(await page.locator('.big').isVisible())
    assert.ok(
      await page
        .locator('main')
        .evaluate((el) => el.getBoundingClientRect().width <= innerWidth + 1),
    )
  }
  assert.deepEqual(errors, [])
  console.log('No browser errors')
} catch (e) {
  console.error(errors, await page.locator('body').innerText())
  await shot('failure')
  throw e
} finally {
  await browser.close()
  await server.close()
}
