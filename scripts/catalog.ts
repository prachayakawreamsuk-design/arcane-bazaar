import { writeFileSync } from 'node:fs'
import {
  items,
  card,
  cooldown,
  price,
  describe,
  heroes,
  recipes,
} from '../src/catalog'
const rows = items.map((item) => {
  const c = card(item.id)
  const recipe = recipes.find((r) => r[2] === item.id)
  const pool = recipe
    ? items[recipe[0]].name + ' + ' + items[recipe[1]].name
    : (heroes[item.hero]?.name ?? 'Shared')
  return (
    '| ' +
    [
      item.id,
      item.name,
      pool,
      item.tags,
      item.size,
      price(c) + ' / ' + Math.floor(price(c) / 2),
      cooldown(c) / 20 || 'Passive',
      describe(c),
    ].join(' | ') +
    ' |'
  )
})
writeFileSync(
  'ITEM_DATABASE.md',
  [
    '# Item database',
    '',
    'Generated with `npx tsx scripts/catalog.ts`. Values show the Bronze baseline before skills and hero speed. Fusion creates Gold cards. Tier numbers 0 through 4 add three gold per tier to price. Sale value is half the price, rounded down. Active cooldowns fall by 5% of base per tier and round to ticks. Effect magnitudes scale according to stats in src/catalog.ts.',
    '',
    '| ID | Name | Pool or recipe | Tags | Slots | Price / sale | Seconds | Effects |',
    '|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n'),
)
