# QA report

Test environment used Node 24.22.3, Vite 8.4.3 and headless Chromium on Linux. Tests use a separate local ghost file.

| Check | Result |
|---|---|
| npm test | 9 passed, 0 failed. Covers artwork, capacity, swap, combat lock, trade, fusion, recovery, PvE, cooldowns, simultaneous lethal events, deterministic replay, bounded chains, victory, defeat and level-up progression |
| npm run build | TypeScript and production bundling passed. Vite reported nonfatal Lucide module directive warnings |
| npm run browser | Passed against dist. Checked menu dialogs, item search, settings, upgrade, buy, sale, reload, six event choices, midnight, locked reload, log, result, replay and day two. The stash test opens both rows, rejects a locked slot, moves a two-slot card in both directions, swaps occupied cards and checks both ways to close storage |
| Ghost API | Isolated second session received the first saved player build. An invalid board returned HTTP 400. The first empty-pool encounter had the developer label |
| npm run balance | 3,000 duels completed |
| npm run journeys | 120 runs terminated under standard rules |
| npm run portable | Single-file build loaded through an isolated HTTP response with all external requests blocked. Selected Lyra, shopped and completed a Viper encounter |

The two forced terminal-state unit tests supply controlled opponents. The journey simulator uses unmodified developer opponents. The browser flow covers one day. Larger viewport checks at 1920×1080, 2560×1440 and 2560×1080 verified menu visibility and stage width. The managed Chromium policy blocked direct file navigation, so double-click opening was not verified. There was no hardware FPS benchmark or complete manual audit of every unique card interaction.

## Screenshots from the production preview

[Menu](docs/menu.jpg) · [Heroes](docs/heroes.jpg) · [Events](docs/board.jpg) · [Stash and board](docs/stash.jpg) · [Merchant](docs/merchant.jpg) · [Skills](docs/skills.jpg) · [Battle](docs/battle.jpg) · [Result](docs/result.jpg)

## Pointer alignment

Chromium checked an off-center grab at two mouse positions, cancellation with Escape, locked slots, cross-row transfers and swaps. A separate check of the portable build with WebGL disabled measured the preview centers of one-, two- and three-slot items against the pointer at (354, 238). All were within one CSS pixel on both axes. The WebGL-only foil layer is skipped on the canvas fallback so it cannot obscure item art.

## Card effects and duration tracks

- All 12 tests passed. The catalog has 90 unique motif/trajectory pairs. Tests cover six timed items, no eligible target, seeking, and synthetic replacement and cancellation. The current rules select unfrozen targets and have no manual dispel.
- Before and after the instrumentation, 90 seeded comparisons produced the same SHA-256 for tick count, outcome, log, recorded fighter states and totals (16e5fbfa66985f6bc1291701b320470e15bddd2a4567e74c42dd4c4255f6b906).
- The production build and Chromium smoke suite passed. Run `npx tsx tests/effects-browser.ts` after building to reproduce the [four frames](docs/card-effects.jpg) and tooltip in .artifacts/effects. The test loads a developer duel and drives the actual arena clock. At 6.2s and 7.3s Glacier and Frozen Heart had 46/37 and 24/15 ticks remaining. Pausing held both values. After 500ms at 2× only Glacier remained (4 ticks). Both expired by 9.3s. Infernal Blade had no duration track.
- The combat UI shows cooldown and stat badges, with name, tags, size and description on hover. There is no combat mana cost. The focused browser test samples one encounter, not every catalog entry.
