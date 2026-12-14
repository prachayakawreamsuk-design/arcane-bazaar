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
