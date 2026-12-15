import { finishIntro } from '../src/run'
import {
  begin,
  fresh,
  choose,
  chooseSkill,
  options,
  trade,
  advance,
  resolveBattle,
  nextDay,
  snapshot,
  fallback,
  buy,
  move,
} from '../src/run'
import { heroes, items } from '../src/catalog'
const scores = heroes.map((h) => ({
  name: h.name,
  wins: 0,
  trophies: 0,
  days: 0,
}))
for (let seed = 1; seed <= 120; seed++) {
  const s = fresh(),
    r = (s.run = begin(seed % 3, seed))
  for (let turn = 0; turn < 400 && r.phase !== 'end'; turn++) {
    switch (r.phase) {
      case 'choose': {
        const choices = options(r)
        choose(
          r,
          [5, 4, 6, 3, 9, 16, 2, 11, 0, 14, 13, 10, 7, 1, 15, 12, 8].find((i) =>
            choices.includes(i),
          )!,
        )
        break
      }
      case 'skill':
        chooseSkill(
          r,
          [6 + r.hero, 8, 5, 2, 1, 10, 0, 3, 9].find((k) =>
            r.choices.includes(k),
          ) ?? r.choices[0],
        )
        break
      case 'duel': {
        const priorities = [0, 2, 3, 1]
        for (let attempt = 0; attempt < 5; attempt++) {
          const c = priorities
            .map((i) => r.board[i])
            .filter((c) => c && c.tier < 4)
            .sort((a, b) => a.tier - b.tier)[0]
          if (!c || !trade(r, 'board', c.pos, 'upgrade')) break
        }
        r.duel = fallback(snapshot(r))
        r.phase = 'battle'
        break
      }
      case 'intro':
        finishIntro(s)
        break
      case 'battle':
        resolveBattle(s)
        break
      case 'result':
        nextDay(r)
        break
      default: {
        if (r.event === 4)
          for (const c of r.board)
            if (trade(r, 'board', c.pos, 'upgrade')) break
        for (const c of [...r.stash]) move(r, 'stash', c.pos, 'board')
        for (const c of [...r.offers])
          if (
            items[c.id].size <=
            Math.min(10, 5 + r.level) -
              r.board.reduce((x, c) => x + items[c.id].size, 0)
          )
            buy(r, r.offers.indexOf(c))
        advance(r)
      }
    }
  }
  if (r.phase !== 'end') throw Error('stalled run')
  const t = scores[r.hero]
  t.wins += +(r.wins === 10)
  t.trophies += r.wins
  t.days += r.day
}
console.table(scores)
