# QA report

Test environment used Node 24.22.3, Vite 8.4.3 and headless Chromium on Linux. Tests use a separate local ghost file.

| Check | Result |
|---|---|
| npm test | 20 passed, 0 failed. Covers artwork, capacity, swap, combat lock, trade, fusion, recovery, PvE, cooldowns, simultaneous lethal events, deterministic replay, bounded chains, victory, defeat and level-up progression |
| npm run build | TypeScript and production bundling passed. Vite reported nonfatal Lucide module directive warnings |
| npm run browser | Passed against dist. Checked menu dialogs, item search, settings, upgrade, buy, sale, reload, five event choices, Night, locked reload, log, result, replay and day two. The stash test opens both rows, rejects a locked slot, moves a two-slot card in both directions, swaps occupied cards and checks both ways to close storage |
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

## Combat VFX comparison

- Run `npm run build`, `npm test`, `npm run browser`, then `npx tsx tests/effects-browser.ts` and `npx tsx tests/catalog-browser.ts`. The focused tests use a developer duel in Chromium. The catalog test alternates 940×710 and 1280×720 viewports with WebGL disabled and measures the first contact of each source via the SVG screen transform. A separate SwiftShader test resizes 1440×810 to 960×720 during two simultaneous freezes, with a tolerance of one CSS pixel. Pause, 2×, expiry and tooltip checks use the same recorded duel.
- All 14 unit tests passed. The previous 90-duel state/log fingerprint still matches. The visual record adds no random draws. The shield test confirms that a fully blocked hit costs zero HP.
- `npx tsx tests/record-combat.ts` saves 20 fps JPEG sequences under .artifacts/combat. For the comparison the same capture script ran against d90fc6b with VERSION=before and against this build. [Star Codex](docs/codex-flight.jpg) covers 1.15–3.40s with a tiered book and Iron Mantle. [Concurrent casts](docs/molten-flight.jpg) cover 4.85–9.60s with Molten Fist, Glacier, Frozen Heart, Chrono Crystal and opposing magic. The videos use a stepped browser clock. They test timing and presentation, not real-time GPU throughput. Visual review covered these encounters, not every possible loadout.
- The catalog browser run passed all 90 first-contact checks (each reported 0.00 CSS px at two decimal places). The standalone HTML reached PLAY over loopback HTTP. Direct file URL testing was blocked by the managed browser.

## VFX Laboratory

- The production build, 17 tests, Chromium smoke suite, and effects-browser checks passed. All 450 item/tier combinations produced an activation in real simulated duels. The recorded 90-duel fingerprint remains 16e5fbfa66985f6bc1291701b320470e15bddd2a4567e74c42dd4c4255f6b906. Combat, economy and catalog source files are unchanged.
- After building, run `npx tsx tests/lab-browser.ts` to check scrubbing, live canvas pixels, tier and passive selection, local tuning, reset, audio nodes and closing the lab without a run save. Run `npx tsx tests/lab-capture.ts` for eight elemental casts, crit and shield-break labels and oscillator schedules. Set CAPTURE=1 for 20 Hz JPEG capture. The demonstration video uses those frames plus a second pass mirroring the game's oscillator and gain schedules into Web Audio offline rendering, normalized for listening.
- Three-second requestAnimationFrame samples in the Star Codex preview with headless Chromium and WebGL disabled measured 53.4 FPS at 1440×810 and 56.0 FPS at 844×390 with touch emulation. These are single-run browser callbacks, not guaranteed GPU frame rates. The 60 FPS target remains unverified on physical devices. The normal browser suite also exercised the Pixi integration under SwiftShader.

## Monster Hunt checks

The production Chromium run passed with WebGL software rendering. A separate browser:hunt run disabled WebGL, decoded all 30 portraits, opened and dismissed all Bestiary previews, tapped the Hard lane and Skip at 844×390 with touch emulation, and let the 4.4 second reveal finish at 1280×720. Its capture uses a seeded Noon save and controlled browser clock. The MP4 is a silent sequence of game frames, not an FPS benchmark. Physical Android and iOS were not tested.

npm run test:native compiled the portable source with g++ C++17 and warnings as errors. All 450 fixtures matched the TypeScript result, final tick and a rolling checksum of per-tick HP, shield, burn, poison, freeze, ammo and last activation for 3 starter heroes × 30 opponents × days 1, 4, 7, 10 and 13. This covers a subset of boards. The UE module still requires an engine build.

npm run balance completed 3,000 simulated matches including 32 draws. npm run journeys completed 120 seeded runs with 26 Cassian, 20 Lyra and 30 Orin victories. The scripted strategy selects Easy at Noon. These figures do not measure human lane balance.

## Celestial VFX

The production build and 21 tests passed. The browser regression passed including inventory, reload, Night, replay, two local ghost sessions and validation. The Laboratory generated real combats for all 90 items across all five tiers. A separate Chromium test sampled 12 selected items including the seven fusion recipes. It compared Canvas pixels across pause, impact and seek back, then checked that reduced motion clears the overlay. Instrumented Web Audio playback detected the expected root notes for all eight schools.

The two silent comparison clips use identical seeded encounters and a controlled 20 Hz browser clock played at half speed. They were captured before final refinements to the edge margins and path sampling. The montage in docs uses the final build. The clips do not measure frame rate. Actual mobile hardware and an Unreal build are outside these web checks.
