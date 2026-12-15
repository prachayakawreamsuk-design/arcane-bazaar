# Balance report

Run `npm run balance` on the shipped rules with seed 847261. Across 3,000 synthetic duels each hero appeared 2,000 times. Average combat lasted 10.49 simulated seconds. There were 32 draws. The first side at even ticks won 1,464 matches. This is a diagnostic for side bias, not a measure of who landed the first hit.

| Hero | Wins per appearance | Damage per second | Shield generated per duel | Effective healing per duel | Combo triggers per duel |
|---|---|---|---|---|---|
| Cassian | 50.25% | 77.03 | 44.18 | 81.20 | 0.35 |
| Lyra | 47.55% | 78.28 | 42.15 | 38.46 | 7.51 |
| Orin | 50.60% | 67.18 | 242.82 | 38.84 | 0.34 |

The sampler rotates pairs, draws days 1–10, keeps starter rows, varies tiers and fills spare spaces. It excludes skill picks. Damage counts shield absorption and overkill. Combo counters specifically count spell chains, charged bonuses and passive neighbor effects. The script prints appearances and win rates for individual items. Small samples and fixed starters prevent inferring optimal picks. Early runs favored Cassian, prompting lower critical chance and higher base damage for Orin’s starting items.

## Full journeys

Run `npm run journeys` for seeds 1–120. The script prioritizes health, upgrades and skills and fills spare board space. It uses retail event and ghost logic with no forced combat outcomes.

| Hero | Runs won out of 40 | Total trophies | Days played |
|---|---|---|---|
| Cassian | 32 | 391 | 443 |
| Lyra | 30 | 386 | 452 |
| Orin | 35 | 395 | 449 |

All 120 runs terminated. The strategy won 97 and lost 23. Developer ghosts are beatable with a simple policy. Evaluate late-day difficulty and economy with player telemetry before making competitive balance claims.
