import { card, items, random } from './catalog.ts'
import type { Duel, Snapshot } from './battle.ts'
export const lanes = ['Easy', 'Normal', 'Hard']
export const bounty = [
  { gold: 4, xp: 1, chance: 0 },
  { gold: 7, xp: 2, chance: 25 },
  { gold: 11, xp: 3, chance: 60 },
]
export const huntEvents = [1, 17, 8]
type Spec = [string, string, string, number[], number[], string]
const specs: Spec[] = [
  ['Ember Slime', 'Fire', 'Cinder splash', [19, 38], [10], 'Cleanse burn'],
  ['Sand Beetle', 'Earth', 'Shell charge', [43, 13], [3], 'Pierce armor'],
  ['Forest Spider', 'Venom', 'Silk trap', [9, 10], [11], 'Cleanse poison'],
  ['Crystal Bat', 'Arcane', 'Cave echo', [32, 7], [2], 'Freeze the loop'],
  ['Wild Boar', 'Earth', 'Tusk rush', [20, 13], [5], 'Build shield'],
  ['Goblin Scout', 'Metal', 'Quick shot', [24, 25], [8], 'Block the volley'],
  ['Poison Mushroom', 'Venom', 'Toxic cap', [83, 23], [11], 'Race the spores'],
  ['Dust Scorpion', 'Venom', 'Sand sting', [41, 10], [2], 'Cleanse poison'],
  ['Frost Rat', 'Ice', 'Cold snap', [71, 15], [5], 'Use passives'],
  [
    'Cursed Puppet',
    'Shadow',
    'String pull',
    [54, 44],
    [8],
    'Exploit self drain',
  ],
  [
    'Thunder Wolf',
    'Storm',
    'Thunder hunt',
    [17, 20],
    [2],
    'Break adjacency with freeze',
  ],
  [
    'Iron Golem',
    'Metal',
    'Iron avalanche',
    [39, 2, 43],
    [0],
    'Pierce starting armor',
  ],
  [
    'Desert Assassin',
    'Shadow',
    'Twin cuts',
    [51, 10, 54],
    [5],
    'Burst through leech',
  ],
  [
    'Ancient Treant',
    'Nature',
    'Root prison',
    [82, 23, 43],
    [3],
    'Poison through bark',
  ],
  [
    'Flame Elemental',
    'Fire',
    'Furnace flare',
    [0, 19, 78],
    [10],
    'Cleanse burn',
  ],
  [
    'Ice Guardian',
    'Ice',
    'Glacial lock',
    [72, 71, 10],
    [3],
    'Use passive damage',
  ],
  ['Venom Hydra', 'Venom', 'Triple bite', [22, 9, 41], [11], 'Purge stacks'],
  ['Shadow Knight', 'Shadow', 'Night oath', [53, 16, 52], [0], 'Use poison'],
  [
    'Arcane Sentinel',
    'Arcane',
    'Astral lens',
    [27, 7, 29, 14],
    [8],
    'Freeze the codex',
  ],
  [
    'Blood Witch',
    'Blood',
    'Blood price',
    [55, 10, 51],
    [5],
    'Punish self damage',
  ],
  [
    'Ignaroth',
    'Fire',
    'The Ember Tyrant',
    [12, 19, 0],
    [10, 8],
    'Cleanse the drake’s fire',
  ],
  [
    'Abyssal Dragon',
    'Void',
    'Black tide',
    [48, 71, 46],
    [5, 2],
    'Shield the first wave',
  ],
  [
    'Eternal Lich',
    'Shadow',
    'Undying pact',
    [33, 51, 54, 44],
    [9, 5],
    'Stack poison before revival',
  ],
  [
    'Celestial Titan',
    'Holy',
    'Sun judgment',
    [18, 40, 2],
    [3, 2],
    'Pierce the ward',
  ],
  [
    'Infernal Colossus',
    'Fire',
    'Magma crash',
    [76, 78, 19],
    [10, 3],
    'Strip shields',
  ],
  [
    'Void Leviathan',
    'Void',
    'World hunger',
    [21, 48, 10],
    [8, 2],
    'Heal piercing damage',
  ],
  [
    'Ancient Phoenix',
    'Fire',
    'Ash rebirth',
    [86, 19, 18],
    [10, 5],
    'Cleanse the embers',
  ],
  [
    'Storm Sovereign',
    'Storm',
    'Sky rupture',
    [34, 65, 1],
    [8, 5],
    'Freeze Stormspire',
  ],
  [
    'Frost Behemoth',
    'Ice',
    'Endless winter',
    [75, 4, 74],
    [8, 2],
    'Bring passive triggers',
  ],
  [
    'The Eternal Merchant',
    'Gold',
    'Final bargain',
    [89, 69, 13],
    [0, 3],
    'Break wealth shields',
  ],
]
export const monsters = specs.map(
  ([name, element, title, build, skills, counter], index) => ({
    id: index + 100,
    index,
    name,
    element,
    title,
    build,
    skills,
    counter,
    rank: Math.floor(index / 10),
  }),
)
export const monsterById = (id: number) => monsters[id - 100]
export function candidates(seed: number, day: number) {
  const rng = random(seed ^ Math.imul(day, 7919))
  return lanes.map(
    (_, rank) =>
      monsters[
        rank * 10 + (day === 1 ? [0, 1, 0][rank] : Math.floor(rng() * 10))
      ],
  )
}
export function encounter(player: Snapshot, monster: number): Duel {
  const m = monsterById(monster),
    day = player.day,
    rank = m.rank
  const seed = (player.seed ^ Math.imul(day * 100 + monster, 99571)) >>> 0
  const level = Math.min(15, day + rank),
    tier = Math.min(4, Math.floor((day - 1) / 3))
  let pos = 0
  const board = m.build.map((id) => {
    const c = card(id, tier, pos)
    pos += items[id].size
    return c
  })
  const enemy = {
    ...player,
    hero: -1,
    gold: 10 + day,
    seed,
    board,
    level,
    skills: [...m.skills],
    max: [115, 195, 290][rank] + (day - 1) * [39, 58, 80][rank],
  }
  return { player, enemy, seed, monster, source: rank === 2 ? 'Boss' : 'Hunt' }
}
export function spoils(d: Duel) {
  const m = monsterById(d.monster!),
    rng = random(d.seed ^ 0x1f3ad)
  const reward = bounty[m.rank]
  const eligible = m.build.filter(
    (id) => items[id].hero === -1 || items[id].hero === d.player.hero,
  )
  const loot =
    eligible.length && rng() * 100 < reward.chance
      ? card(
          eligible[Math.floor(rng() * eligible.length)],
          m.rank === 2 && rng() < 0.12 ? 4 : m.rank,
        )
      : undefined
  return { ...reward, loot }
}
