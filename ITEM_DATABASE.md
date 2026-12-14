# Item database

Generated with `npx tsx scripts/catalog.ts`. Values show the Bronze baseline before skills and hero speed. Fusion creates Gold cards. Tier numbers 0 through 4 add three gold per tier to price. Sale value is half the price, rounded down. Active cooldowns fall by 5% of base per tier and round to ticks. Effect magnitudes scale according to stats in src/catalog.ts.

| ID | Name | Pool or recipe | Tags | Slots | Price / sale | Seconds | Effects |
|---|---|---|---|---|---|---|---|
| 0 | Infernal Blade | Shared | Weapon Fire | 2 | 4 / 2 | 3 | 35 damage · 5 burn |
| 1 | Thunder Core | Shared | Magic Technology | 3 | 6 / 3 | 5 | 80 damage · 24 bonus damage per adjacent Technology use since last cast |
| 2 | Guardian Shield | Shared | Shield | 2 | 4 / 2 | 4 | 45 shield |
| 3 | Chrono Crystal | Shared | Support | 1 | 2 / 1 | 6 | 1 s charge to active neighbors |
| 4 | Frozen Heart | Shared | Magic Ice | 2 | 4 / 2 | 7 | 2 s freeze to one active enemy item |
| 5 | Phoenix Feather | Shared | Fire Relic | 1 | 2 / 1 | Passive | 14 % HP on lethal damage once |
| 6 | Merchant's Crown | Shared | Economy | 2 | 4 / 2 | 4 | 2 gold at dawn · 2 shield per gold (max 30 gold) |
| 7 | Arcane Battery | Shared | Technology | 1 | 2 / 1 | Passive | 45 damage per 3 adjacent Magic casts |
| 8 | Rose Tonic | Shared | Potion | 1 | 2 / 1 | 4 | 20 healing · 3 stacks removed from each affliction |
| 9 | Basilisk Oil | Shared | Potion | 1 | 2 / 1 | 4 | 3 poison |
| 10 | Bloodthorn | Shared | Weapon | 1 | 2 / 1 | 2 | 10 damage · 50 % direct damage as healing |
| 11 | Chalice of Dawn | Shared | Relic | 2 | 4 / 2 | 6 | 25 healing · 6 healing per occupied slot |
| 12 | Pyre Drake | Shared | Companion Fire | 3 | 6 / 3 | 4 | 48 damage · 9 burn · 2 damage per enemy burn |
| 13 | Lucky Penny | Shared | Economy | 1 | 2 / 1 | 3 | 1 gold at dawn · 1 damage per gold (max 30 gold) |
| 14 | Astral Cap | Shared | Magic | 2 | 4 / 2 | 4 | 10 damage per Magic item · 12 shield |
| 15 | Icicle Lance | Shared | Weapon Ice | 2 | 4 / 2 | 3.5 | 35 damage · 0.7 s delay to one active enemy item |
| 16 | Iron Mantle | Shared | Armor | 2 | 4 / 2 | Passive | 70 shield at battle start · 5 damage when struck by a direct attack |
| 17 | Sunmane | Shared | Companion | 3 | 6 / 3 | 3 | 34 damage · 13 damage per Companion · 20 % extra critical chance |
| 18 | Sun Staff | Shared | Magic Fire | 2 | 4 / 2 | 4 | 32 damage · 18 healing · 2 burn |
| 19 | Emberstone | Shared | Fire | 1 | 2 / 1 | 2 | 4 burn |
| 20 | Spirit Wolf | Shared | Companion Magic | 2 | 4 / 2 | 2.5 | 18 damage · 6 damage per neighbor |
| 21 | Rift Gate | Shared | Magic | 3 | 6 / 3 | 5 | 56 damage through shields · 2 s charge to one random other active item |
| 22 | Jade Viper | Shared | Companion | 2 | 4 / 2 | 3 | 3 poison · 3 damage per enemy poison |
| 23 | Lotus Bloom | Shared | Relic | 1 | 2 / 1 | Passive | 5 HP every second |
| 24 | Cinderlock | Cassian | Weapon Technology | 2 | 4 / 2 | 1.5 | 23 damage · 3 shots before skipping a cast to reload |
| 25 | Sunshot Rounds | Cassian | Technology | 1 | 2 / 1 | 3 | 2 ammo restored to each weapon · 3 burn |
| 26 | Brass Falcon | Cassian | Technology Companion Weapon | 3 | 6 / 3 | 3 | 27 damage · 2 extra hits at half damage · 0.5 s charge to other active Weapons |
| 27 | Star Codex | Lyra | Magic | 2 | 4 / 2 | 2.5 | 28 damage · 0.4 s charge to other active Magic items |
| 28 | Falling Star | Lyra | Magic Fire | 3 | 6 / 3 | 5 | 70 damage · 9 damage per Magic item · 6 burn |
| 29 | Violet Wand | Lyra | Magic | 1 | 2 / 1 | 2 | 11 damage · 2 damage per neighbor |
| 30 | Sands of Time | Orin | Magic | 2 | 4 / 2 | 3 | 39 damage · 0.6 s charge to active neighbors |
| 31 | Epoch Dial | Orin | Technology | 3 | 6 / 3 | 4 | 49 damage · 1 s delay to one active enemy item · 1.5 s charge to one random other active item |
| 32 | Emerald Loop | Orin | Relic | 1 | 2 / 1 | 2 | 14 damage · 3 damage per previous cast of this item |
| 33 | Ashen Halo | Infernal Blade + Phoenix Feather | Fire | 2 | 4 / 2 | 3 | 8 burn · 20 % HP on lethal damage once |
| 34 | Stormspire | Thunder Core + Arcane Battery | Magic Technology | 3 | 6 / 3 | 3.5 | 45 damage · 20 bonus damage per adjacent Technology use since last cast · 1 extra hits at half damage |
| 35 | Aeon Wyrm | Chrono Crystal + Frozen Heart | Companion Magic | 3 | 6 / 3 | 3 | 50 damage · 1 s freeze to one active enemy item · 1 s charge to active neighbors |
| 36 | Marching Drum | Shared | Support | 2 | 4 / 2 | 4 | 1.2 s charge to other active Weapons · 16 shield |
| 37 | Horn of Valor | Shared | Support | 1 | 2 / 1 | 5 | 12 damage per Companion · 1 s charge to one random other active item |
| 38 | Wild Quiver | Shared | Weapon Fire | 1 | 2 / 1 | 2.5 | 9 damage · 3 burn · 5 shots before skipping a cast to reload |
| 39 | Siege Hammer | Shared | Weapon | 2 | 4 / 2 | 4 | 55 enemy shield removed · 44 damage |
| 40 | Starlight Bow | Shared | Weapon Magic | 2 | 4 / 2 | 3 | 20 damage · 1 extra hits at half damage · 30 % extra critical chance |
| 41 | Serpent Eye | Shared | Relic | 1 | 2 / 1 | 4 | 2 poison · 0.5 s delay to one active enemy item |
| 42 | Molten Fist | Shared | Weapon Fire | 2 | 4 / 2 | 3 | 24 damage · 2 burn · 45 damage when below half health |
| 43 | Legion Helm | Shared | Armor | 1 | 2 / 1 | 4 | 17 shield · 14 % of current shield as damage |
| 44 | Ruby Oath | Shared | Cursed | 1 | 2 / 1 | Passive | 9 damage per adjacent cast · 2 HP cost |
| 45 | Anchor of Tides | Shared | Weapon | 3 | 6 / 3 | 5 | 65 damage · 4 shield per occupied slot |
| 46 | Storm Medusa | Shared | Companion Magic | 2 | 4 / 2 | 4 | 18 damage · 3 poison · 1 extra hits at half damage |
| 47 | Star of Tides | Shared | Support | 1 | 2 / 1 | 4 | 12 healing · 0.8 s charge to one random other active item |
| 48 | Abyss Trident | Shared | Weapon Ice | 3 | 6 / 3 | 4 | 60 damage · 45 damage if an enemy item is frozen · 0.6 s freeze to one active enemy item |
| 49 | Siren Song | Shared | Companion | 2 | 4 / 2 | 4 | 30 healing · 1.5 s delay to one active enemy item |
| 50 | Moon Pearl | Shared | Relic | 1 | 2 / 1 | Passive | 22 shield at battle start · 3 HP every second |
| 51 | Lunar Sickle | Shared | Magic Weapon | 2 | 4 / 2 | 3 | 20 damage through shields · 12 damage · 40 % direct damage as healing |
| 52 | Dusk Raven | Shared | Companion | 1 | 2 / 1 | 2 | 6 damage · 3 damage per Companion |
| 53 | Grave Tithe | Shared | Cursed | 2 | 4 / 2 | 3 | 55 damage through shields · 15 HP cost |
| 54 | Jinx | Shared | Companion | 1 | 2 / 1 | 1.5 | 5 damage · 55 % extra critical chance |
| 55 | Night Rose | Shared | Cursed | 1 | 2 / 1 | 4 | 4 poison · 8 HP cost |
| 56 | Eden Apple | Shared | Potion | 1 | 2 / 1 | 6 | 15 stacks removed from each affliction · 14 shield |
| 57 | Piper’s Call | Shared | Support | 2 | 4 / 2 | 3 | 14 damage per Companion · 0.5 s charge to active neighbors |
| 58 | Witch Brew | Shared | Potion Magic | 3 | 6 / 3 | 5 | 6 poison · 42 healing · 5 stacks removed from each affliction |
| 59 | World Tree | Shared | Relic | 3 | 6 / 3 | 5 | 8 healing per occupied slot · 3 shield per occupied slot |
| 60 | Goldcomb | Shared | Economy | 1 | 2 / 1 | 5 | 1 gold at dawn · 17 healing |
| 61 | Iron Express | Shared | Technology | 3 | 6 / 3 | 4 | 48 damage · 15 damage per previous cast of this item · 8 shield per Technology item |
| 62 | Cloud Skiff | Shared | Technology | 3 | 6 / 3 | 3 | 25 damage · 1 extra hits at half damage · 1 ammo restored to each weapon · 15 % extra critical chance |
| 63 | Torque Key | Shared | Technology | 1 | 2 / 1 | 3 | 6 shield per Technology item · 0.3 s charge to active neighbors |
| 64 | Clockguard | Shared | Technology Armor | 2 | 4 / 2 | 4 | 25 shield · 7 shield per Technology item · 2 damage when struck by a direct attack |
| 65 | Dynamo | Shared | Technology | 1 | 2 / 1 | Passive | 6 damage per adjacent cast |
| 66 | Silk Purse | Shared | Economy | 1 | 2 / 1 | Passive | 3 gold at dawn · 15 shield at battle start |
| 67 | Sovereign Rod | Shared | Economy Magic | 2 | 4 / 2 | 3 | 1 damage per gold (max 30 gold) · 6 damage per Magic item |
| 68 | Jade Caravan | Shared | Economy Companion | 3 | 6 / 3 | 5 | 2 gold at dawn · 45 shield · 40 % of current shield as damage |
| 69 | Scales of Fate | Shared | Economy | 2 | 4 / 2 | 4 | 1 shield per gold (max 30 gold) · 1 damage per gold (max 30 gold) |
| 70 | Hope Diamond | Shared | Economy | 1 | 2 / 1 | 6 | 1 shield per gold (max 30 gold) · 4 stacks removed from each affliction |
| 71 | Winter Owl | Shared | Companion Ice | 1 | 2 / 1 | 3 | 12 damage · 25 damage if an enemy item is frozen |
| 72 | Glacier | Shared | Ice | 3 | 6 / 3 | 6 | 2.5 s freeze to one active enemy item · 60 shield |
| 73 | Frost Mirror | Shared | Magic Ice | 2 | 4 / 2 | 4 | 25 shield · 0.8 s freeze to one active enemy item · 3 damage when struck by a direct attack |
| 74 | Snow Sigil | Shared | Magic Ice | 1 | 2 / 1 | 5 | 1 s freeze to one active enemy item · 8 damage |
| 75 | White King | Shared | Companion Ice | 3 | 6 / 3 | 4 | 50 damage · 10 damage per Companion · 35 damage if an enemy item is frozen |
| 76 | Cinder Titan | Shared | Fire Armor | 3 | 6 / 3 | 4 | 35 damage · 6 burn · 35 % of current shield as damage |
| 77 | Caldera | Shared | Fire | 3 | 6 / 3 | 6 | 18 burn · 45 enemy shield removed |
| 78 | Smelter | Shared | Technology Fire | 2 | 4 / 2 | 3 | 9 shield per Technology item · 4 burn |
| 79 | Campfire | Shared | Fire | 1 | 2 / 1 | 5 | 4 burn · 13 healing |
| 80 | Doomfall | Shared | Magic Fire | 3 | 6 / 3 | 7 | 110 damage · 8 burn · 3 damage per enemy burn |
| 81 | Sand Scourge | Shared | Companion | 2 | 4 / 2 | 3 | 18 damage · 2 poison · 15 % extra critical chance |
| 82 | Briar Wall | Shared | Shield | 2 | 4 / 2 | 5 | 35 shield · 6 damage when struck by a direct attack |
| 83 | Spore Cloud | Shared | Potion | 1 | 2 / 1 | 5 | 2 poison · 6 stacks removed from each affliction |
| 84 | Plague Mask | Shared | Armor | 2 | 4 / 2 | 4 | 5 damage per enemy poison · 2 poison · 18 shield |
| 85 | Jewel Beetle | Shared | Companion | 1 | 2 / 1 | 3 | 10 shield · 4 damage per Companion |
| 86 | Sunbird | Pyre Drake + Emberstone | Fire Companion | 3 | 6 / 3 | 3 | 8 burn · 20 % HP on lethal damage once · 32 damage |
| 87 | Astral Matron | Astral Cap + Sun Staff | Magic | 3 | 6 / 3 | 4 | 16 damage per Magic item · 0.8 s charge to other active Magic items · 25 healing |
| 88 | Evergreen Rift | Rift Gate + Lotus Bloom | Magic | 2 | 4 / 2 | 3 | 1 s charge to active neighbors · 30 damage · 0.7 s delay to one active enemy item |
| 89 | King of Kings | Sunmane + Merchant's Crown | Companion Economy | 3 | 6 / 3 | 3 | 1 damage per gold (max 30 gold) · 15 damage per Companion · 20 shield |
