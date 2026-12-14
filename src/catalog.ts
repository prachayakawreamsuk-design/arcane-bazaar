export function imageURL(id: string) {
  return (
    (globalThis as { embeddedArt?: Record<string, string> }).embeddedArt?.[
      id
    ] ?? '/art/' + id + '.webp'
  )
}
export const heroes = [
  {
    name: 'Cassian',
    role: 'Gunsmith',
    passive:
      'Weapons have +17% critical chance. A critical doubles direct damage.',
    start: [24, 25, 0, 10],
    color: '#ff804b',
  },
  {
    name: 'Lyra',
    role: 'Archmage',
    passive: 'Every third Magic cast deals 22 extra damage.',
    start: [27, 7, 29, 4],
    color: '#ce94ff',
  },
  {
    name: 'Orin',
    role: 'Chronomancer',
    passive: 'All active items recover 12% faster.',
    start: [30, 3, 32, 2],
    color: '#44f7ce',
  },
]
export const tiers = ['Bronze', 'Silver', 'Gold', 'Diamond', 'Legendary']
export const skills = [
  ['Iron Pact', 'Start with 65 shield.'],
  ['Vitality', 'Gain 80 maximum health.'],
  ['Precision', 'Gain 12% critical chance.'],
  ['Solar Blessing', 'Healing and shield effects gain 25%.'],
  ['Deep Pockets', 'Gain 4 extra gold each dawn.'],
  [
    'Overclock',
    'Items in the first and last occupied positions recover 18% faster.',
  ],
  ['Deadeye', 'Weapons deal 30% more direct damage.'],
  ['Nova', 'Every third Magic cast gains another 35 damage.'],
  ['Time Loop', 'Start with 25% cooldown charge.'],
  ['Last Stand', 'Gain 90 shield once when below 30% health.'],
  ['Wildfire', 'Double your burn applications.'],
  ['Venomcraft', 'Apply 1 more poison per application.'],
]
export const effects = {
  hit: 'damage',
  fire: 'burn',
  toxin: 'poison',
  guard: 'shield',
  heal: 'healing',
  ice: 's freeze to one active enemy item',
  charge: 's charge to active neighbors',
  income: 'gold at dawn',
  revive: '% HP on lethal damage once',
  coin: 'shield per gold (max 30 gold)',
  battery: 'damage per 3 adjacent Magic casts',
  tech: 'bonus damage per adjacent Technology use since last cast',
  ammo: 'shots before skipping a cast to reload',
  reload: 'ammo restored to each weapon',
  clean: 'stacks removed from each affliction',
  leech: '% direct damage as healing',
  pierce: 'damage through shields',
  crit: '% extra critical chance',
  slow: 's delay to one active enemy item',
  dispel: 'enemy shield removed',
  bash: '% of current shield as damage',
  wealth: 'damage per gold (max 30 gold)',
  chain: 'extra hits at half damage',
  rush: 's charge to one random other active item',
  start: 'shield at battle start',
  rage: 'damage when below half health',
  pack: 'damage per Companion',
  arc: 'damage per Magic item',
  edge: 'damage per neighbor',
  ward: 'shield per occupied slot',
  regen: 'HP every second',
  thorns: 'damage when struck by a direct attack',
  blaze: 'damage per enemy burn',
  venom: 'damage per enemy poison',
  aid: 'healing per occupied slot',
  boost: 's charge to other active Weapons',
  spark: 'damage per adjacent cast',
  drain: 'HP cost',
  echo: 'damage per previous cast of this item',
  chill: 'damage if an enemy item is frozen',
  forge: 'shield per Technology item',
  swift: 's charge to other active Magic items',
}
export type Effect = keyof typeof effects
type Stats = Partial<Record<Effect, number>>
type Entry = [string, number, number, string, Stats]
const entries: Entry[] = [
  ['Infernal Blade', 2, 3, 'Weapon Fire', { hit: 35, fire: 5 }],
  ['Thunder Core', 3, 5, 'Magic Technology', { hit: 80, tech: 24 }],
  ['Guardian Shield', 2, 4, 'Shield', { guard: 45 }],
  ['Chrono Crystal', 1, 6, 'Support', { charge: 1 }],
  ['Frozen Heart', 2, 7, 'Magic Ice', { ice: 2 }],
  ['Phoenix Feather', 1, 0, 'Fire Relic', { revive: 14 }],
  ["Merchant's Crown", 2, 4, 'Economy', { income: 2, coin: 2 }],
  ['Arcane Battery', 1, 0, 'Technology', { battery: 45 }],
  ['Rose Tonic', 1, 4, 'Potion', { heal: 20, clean: 3 }],
  ['Basilisk Oil', 1, 4, 'Potion', { toxin: 3 }],
  ['Bloodthorn', 1, 2, 'Weapon', { hit: 10, leech: 50 }],
  ['Chalice of Dawn', 2, 6, 'Relic', { heal: 25, aid: 6 }],
  ['Pyre Drake', 3, 4, 'Companion Fire', { hit: 48, fire: 9, blaze: 2 }],
  ['Lucky Penny', 1, 3, 'Economy', { income: 1, wealth: 1 }],
  ['Astral Cap', 2, 4, 'Magic', { arc: 10, guard: 12 }],
  ['Icicle Lance', 2, 3.5, 'Weapon Ice', { hit: 35, slow: 0.7 }],
  ['Iron Mantle', 2, 0, 'Armor', { start: 70, thorns: 5 }],
  ['Sunmane', 3, 3, 'Companion', { hit: 34, pack: 13, crit: 20 }],
  ['Sun Staff', 2, 4, 'Magic Fire', { hit: 32, heal: 18, fire: 2 }],
  ['Emberstone', 1, 2, 'Fire', { fire: 4 }],
  ['Spirit Wolf', 2, 2.5, 'Companion Magic', { hit: 18, edge: 6 }],
  ['Rift Gate', 3, 5, 'Magic', { pierce: 56, rush: 2 }],
  ['Jade Viper', 2, 3, 'Companion', { toxin: 3, venom: 3 }],
  ['Lotus Bloom', 1, 0, 'Relic', { regen: 5 }],
  ['Cinderlock', 2, 1.5, 'Weapon Technology', { hit: 23, ammo: 3 }],
  ['Sunshot Rounds', 1, 3, 'Technology', { reload: 2, fire: 3 }],
  [
    'Brass Falcon',
    3,
    3,
    'Technology Companion Weapon',
    { hit: 27, chain: 2, boost: 0.5 },
  ],
  ['Star Codex', 2, 2.5, 'Magic', { hit: 28, swift: 0.4 }],
  ['Falling Star', 3, 5, 'Magic Fire', { hit: 70, arc: 9, fire: 6 }],
  ['Violet Wand', 1, 2, 'Magic', { hit: 11, edge: 2 }],
  ['Sands of Time', 2, 3, 'Magic', { hit: 39, charge: 0.6 }],
  ['Epoch Dial', 3, 4, 'Technology', { hit: 49, slow: 1, rush: 1.5 }],
  ['Emerald Loop', 1, 2, 'Relic', { hit: 14, echo: 3 }],
  ['Ashen Halo', 2, 3, 'Fire', { fire: 8, revive: 20 }],
  ['Stormspire', 3, 3.5, 'Magic Technology', { hit: 45, tech: 20, chain: 1 }],
  ['Aeon Wyrm', 3, 3, 'Companion Magic', { hit: 50, ice: 1, charge: 1 }],
  ['Marching Drum', 2, 4, 'Support', { boost: 1.2, guard: 16 }],
  ['Horn of Valor', 1, 5, 'Support', { pack: 12, rush: 1 }],
  ['Wild Quiver', 1, 2.5, 'Weapon Fire', { hit: 9, fire: 3, ammo: 5 }],
  ['Siege Hammer', 2, 4, 'Weapon', { dispel: 55, hit: 44 }],
  ['Starlight Bow', 2, 3, 'Weapon Magic', { hit: 20, chain: 1, crit: 30 }],
  ['Serpent Eye', 1, 4, 'Relic', { toxin: 2, slow: 0.5 }],
  ['Molten Fist', 2, 3, 'Weapon Fire', { hit: 24, fire: 2, rage: 45 }],
  ['Legion Helm', 1, 4, 'Armor', { guard: 17, bash: 14 }],
  ['Ruby Oath', 1, 0, 'Cursed', { spark: 9, drain: 2 }],
  ['Anchor of Tides', 3, 5, 'Weapon', { hit: 65, ward: 4 }],
  ['Storm Medusa', 2, 4, 'Companion Magic', { hit: 18, toxin: 3, chain: 1 }],
  ['Star of Tides', 1, 4, 'Support', { heal: 12, rush: 0.8 }],
  ['Abyss Trident', 3, 4, 'Weapon Ice', { hit: 60, chill: 45, ice: 0.6 }],
  ['Siren Song', 2, 4, 'Companion', { heal: 30, slow: 1.5 }],
  ['Moon Pearl', 1, 0, 'Relic', { start: 22, regen: 3 }],
  ['Lunar Sickle', 2, 3, 'Magic Weapon', { pierce: 20, hit: 12, leech: 40 }],
  ['Dusk Raven', 1, 2, 'Companion', { hit: 6, pack: 3 }],
  ['Grave Tithe', 2, 3, 'Cursed', { pierce: 55, drain: 15 }],
  ['Jinx', 1, 1.5, 'Companion', { hit: 5, crit: 55 }],
  ['Night Rose', 1, 4, 'Cursed', { toxin: 4, drain: 8 }],
  ['Eden Apple', 1, 6, 'Potion', { clean: 15, guard: 14 }],
  ['Piper’s Call', 2, 3, 'Support', { pack: 14, charge: 0.5 }],
  ['Witch Brew', 3, 5, 'Potion Magic', { toxin: 6, heal: 42, clean: 5 }],
  ['World Tree', 3, 5, 'Relic', { aid: 8, ward: 3 }],
  ['Goldcomb', 1, 5, 'Economy', { income: 1, heal: 17 }],
  ['Iron Express', 3, 4, 'Technology', { hit: 48, echo: 15, forge: 8 }],
  [
    'Cloud Skiff',
    3,
    3,
    'Technology',
    { hit: 25, chain: 1, reload: 1, crit: 15 },
  ],
  ['Torque Key', 1, 3, 'Technology', { forge: 6, charge: 0.3 }],
  ['Clockguard', 2, 4, 'Technology Armor', { guard: 25, forge: 7, thorns: 2 }],
  ['Dynamo', 1, 0, 'Technology', { spark: 6 }],
  ['Silk Purse', 1, 0, 'Economy', { income: 3, start: 15 }],
  ['Sovereign Rod', 2, 3, 'Economy Magic', { wealth: 1, arc: 6 }],
  [
    'Jade Caravan',
    3,
    5,
    'Economy Companion',
    { income: 2, guard: 45, bash: 40 },
  ],
  ['Scales of Fate', 2, 4, 'Economy', { coin: 1, wealth: 1 }],
  ['Hope Diamond', 1, 6, 'Economy', { coin: 1, clean: 4 }],
  ['Winter Owl', 1, 3, 'Companion Ice', { hit: 12, chill: 25 }],
  ['Glacier', 3, 6, 'Ice', { ice: 2.5, guard: 60 }],
  ['Frost Mirror', 2, 4, 'Magic Ice', { guard: 25, ice: 0.8, thorns: 3 }],
  ['Snow Sigil', 1, 5, 'Magic Ice', { ice: 1, hit: 8 }],
  ['White King', 3, 4, 'Companion Ice', { hit: 50, pack: 10, chill: 35 }],
  ['Cinder Titan', 3, 4, 'Fire Armor', { hit: 35, fire: 6, bash: 35 }],
  ['Caldera', 3, 6, 'Fire', { fire: 18, dispel: 45 }],
  ['Smelter', 2, 3, 'Technology Fire', { forge: 9, fire: 4 }],
  ['Campfire', 1, 5, 'Fire', { fire: 4, heal: 13 }],
  ['Doomfall', 3, 7, 'Magic Fire', { hit: 110, fire: 8, blaze: 3 }],
  ['Sand Scourge', 2, 3, 'Companion', { hit: 18, toxin: 2, crit: 15 }],
  ['Briar Wall', 2, 5, 'Shield', { guard: 35, thorns: 6 }],
  ['Spore Cloud', 1, 5, 'Potion', { toxin: 2, clean: 6 }],
  ['Plague Mask', 2, 4, 'Armor', { venom: 5, toxin: 2, guard: 18 }],
  ['Jewel Beetle', 1, 3, 'Companion', { guard: 10, pack: 4 }],
  ['Sunbird', 3, 3, 'Fire Companion', { fire: 8, revive: 20, hit: 32 }],
  ['Astral Matron', 3, 4, 'Magic', { arc: 16, swift: 0.8, heal: 25 }],
  ['Evergreen Rift', 2, 3, 'Magic', { charge: 1, hit: 30, slow: 0.7 }],
  [
    'King of Kings',
    3,
    3,
    'Companion Economy',
    { wealth: 1, pack: 15, guard: 20 },
  ],
]
export const items = entries.map(([name, size, seconds, tags, base], id) => ({
  name,
  size,
  seconds,
  tags,
  base,
  id,
  hero: id >= 24 && id < 33 ? Math.floor((id - 24) / 3) : -1,
  art: imageURL('i' + id),
}))
export type Card = { id: number; tier: number; pos: number }
export const card = (id: number, tier = 0, pos = 0): Card => ({ id, tier, pos })
export const price = (c: Card) => items[c.id].size * 2 + c.tier * 3
export const cooldown = (c: Card) =>
  Math.round(items[c.id].seconds * 20 * (1 - c.tier * 0.05))
export function stats(c: Card) {
  const s = { ...items[c.id].base }
  for (const key of Object.keys(s) as Effect[]) {
    if (!['chain', 'drain', 'ammo', 'leech', 'crit'].includes(key)) {
      const scale = [
        'charge',
        'rush',
        'boost',
        'swift',
        'ice',
        'slow',
      ].includes(key)
        ? 10
        : 1
      s[key] = Math.round(s[key]! * (1 + c.tier * 0.3) * scale) / scale
    }
  }
  if (s.ice) s.ice = Math.min(3, s.ice)
  return s
}
export function describe(c: Card) {
  return Object.entries(stats(c))
    .map(([key, n]) => n + ' ' + effects[key as Effect])
    .join(' · ')
}
export const recipes = [
  [0, 5, 33],
  [1, 7, 34],
  [3, 4, 35],
  [12, 19, 86],
  [14, 18, 87],
  [21, 23, 88],
  [17, 6, 89],
]
export const times = [
  'Dawn',
  'Morning',
  'Noon',
  'Afternoon',
  'Evening',
  'Night',
]
export const rewards = [20, 40, 70, 100, 150, 220, 300, 400, 550, 750, 1000]
export const chest = (n: number) =>
  (
    ({ 5: 'Bronze', 7: 'Silver', 9: 'Gold', 10: 'Legendary' }) as Record<
      number,
      string
    >
  )[n]
export function random(seed: number) {
  let a = seed | 0
  return () => {
    a = (Math.imul(1664525, a) + 1013904223) >>> 0
    return a / 4294967296
  }
}
