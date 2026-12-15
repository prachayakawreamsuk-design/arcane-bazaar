import { defineConfig, type Connect } from 'vite'
import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { randomUUID, randomInt } from 'node:crypto'
import { type Snapshot, RULES, simulate, type Duel } from './src/battle.ts'
import { valid, capacity, fallback } from './src/run.ts'
import { items, skills } from './src/catalog.ts'
const filename =
  process.env.ARCANE_TEST_POOL === '1'
    ? '.arcane-ghosts-test-' + process.pid + '.json'
    : '.arcane-ghosts.json'
type Entry = { owner: string; p: Snapshot }
function allowed(p: Snapshot) {
  return (
    p.version === RULES &&
    [p.day, p.level, p.hero, p.gold, p.wins, p.seed, p.max, p.time].every(
      Number.isSafeInteger,
    ) &&
    p.hero >= 0 &&
    p.hero < 3 &&
    p.level >= 1 &&
    p.level <= 15 &&
    p.day > 0 &&
    p.day <= 14 &&
    p.wins >= 0 &&
    p.wins <= 9 &&
    p.day - p.wins >= 1 &&
    p.day - p.wins <= 5 &&
    p.gold >= 0 &&
    p.gold <= 99 &&
    p.max >= 300 &&
    p.max <= 5000 &&
    Array.isArray(p.board) &&
    valid(p.board, capacity(p.level)) &&
    p.board.every(
      (c) => items[c.id].hero === -1 || items[c.id].hero === p.hero,
    ) &&
    Array.isArray(p.skills) &&
    new Set(p.skills).size === p.skills.length &&
    p.skills.every(
      (i) =>
        Number.isInteger(i) &&
        skills[i] &&
        (i < 6 || i > 8 || i === 6 + p.hero),
    )
  )
}
const match: Connect.NextHandleFunction = async (req, res) => {
  try {
    if (
      req.method !== 'POST' ||
      req.headers['content-type'] !== 'application/json'
    )
      throw Error()
    let body = ''
    for await (const part of req) {
      body += part
      if (body.length > 4096) throw Error()
    }
    const p: Snapshot = JSON.parse(body)
    if (!allowed(p)) throw Error()
    const owner =
      req.headers.cookie?.match(/(?:^|; )arcane=([a-f0-9-]{36})/i)?.[1] ||
      randomUUID()
    res.setHeader(
      'Set-Cookie',
      'arcane=' +
        owner +
        '; Path=/api; HttpOnly; SameSite=Strict; Max-Age=31536000',
    )
    const entries: Entry[] = existsSync(filename)
      ? JSON.parse(readFileSync(filename, 'utf8'))
      : []
    const candidates = entries.filter(
      (e) =>
        e.owner !== owner &&
        e.p.version === RULES &&
        e.p.day === p.day &&
        Math.abs(e.p.wins - p.wins) <= 2 &&
        Math.abs(e.p.level - p.level) <= 3,
    )
    const ghost = candidates[randomInt(Math.max(1, candidates.length))]
    const duel: Duel = ghost
      ? {
          player: p,
          enemy: ghost.p,
          source: 'Player ghost',
          seed: randomInt(2 ** 32),
        }
      : fallback(p)
    duel.verified = simulate(duel, false).result
    const list = entries.filter((e) => e.owner !== owner || p.day !== e.p.day)
    writeFileSync(
      filename + '.tmp',
      JSON.stringify([...list, { p, owner }].slice(-1000)),
      { mode: 0o600 },
    )
    renameSync(filename + '.tmp', filename)
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(duel))
  } catch {
    res.statusCode = 400
    res.end()
  }
}
export default defineConfig({
  server: {
    watch: { ignored: ['**/.arcane-ghosts*'] },
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/.arcane-ghosts*',
      ],
    },
  },
  plugins: [
    {
      name: 'arcane-ghosts',
      configureServer(s) {
        s.middlewares.use('/api/duel', match)
      },
      configurePreviewServer(s) {
        s.middlewares.use('/api/duel', match)
      },
    },
  ],
})
