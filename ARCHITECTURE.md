# Architecture

React owns navigation, modal state and the persisted store. The view submits mutations to a cloned store. Local storage holds a version 1 JSON record and a second copy, each replaced with a single setItem. A malformed primary can fall back to the backup. Save migration currently merges setting defaults for compatible v1 data. There is no cross-device sync.

src/run.ts owns seeded events and the state machine. An event enters a shop, immediate result, copy, skill or battle state. Advancing clears offers and consumes the event exactly once. A level reward between events resumes at the current period. At period six the duel screen locks a deep snapshot on entry to combat. Resolution is idempotent by phase. Only confirmed battle results enter history.

src/battle.ts contains the fixed 20 Hz engine. Each tick charges nonfrozen items, queues ready items in position order and alternates the first side using the seed and tick parity. Both sides commit before any damage. All queued actions resolve before checking deaths. Passive responses cannot publish further uses. At most 20 equipped items can activate per tick, with a ten-tick minimum between activations of an item. Cooldown charges affect future ticks. Freeze is capped at three seconds. Burn damages shields and halves each second. Poison persists and bypasses shields. Sudden death applies escalating true damage from second 60. The 120-second limit and simultaneous deaths count as draws.

The renderer reads recorded frames. Replays retain initial snapshots and the seed for up to 30 battles and regenerate the event log locally. Changing playback speed has no effect on the result. PixiJS is lazy loaded. Browser audio begins after user input.

## Local ghost protocol

POST /api/duel accepts a JSON snapshot up to 4 KiB. The middleware checks bounds, hero exclusivity, occupied slots and known skills. A random HTTP-only same-site cookie distinguishes browser profiles. Pool entries have a matching day and ruleset, at most two trophies and three levels apart. Each browser keeps one entry per day, with at most 1,000 entries across the file. The service returns both snapshots, a seed, the opponent source and its own simulated outcome. The browser recomputes the result. Unavailable matches use a deterministic developer build.

The file replacement uses a temporary file and rename within one process. Credentials, ownership of the run and item provenance are outside this local prototype. Never expose Vite as a production game backend. Static dist has no Node middleware.

### Combat art

The client reads cast signals, successful freeze assignments and 20 Hz target frames via src/CardEffects.tsx. The timer belongs to the source tile and ends when the target thaws. No independent animation clock advances the overlay. Shield, burn and poison are quantities without individual expiry times. The 12 hero skill modifiers are separate from equipped item cards. When adding a card, append its signature at the matching ID in src/signatures.ts and run `npx tsx scripts/effects.ts` to regenerate [the effect index](CARD_EFFECTS.md).

### Combat flights and impact values

The simulation keeps an optional presentation record (impacts) in the same order as the existing signals, including the amount actually blocked, shield removal, the selected enemy position and allies whose ammo or charge changed. It is empty for headless runs without recording. The client derives source and recipient paths once per recorded duel in src/CombatFX.tsx. The visual lead-in uses the precomputed timeline so that contact shares the resolution tick. Start effects, rebirth and reflected hits resolve immediately. Cooldown bars use card progress, elapsed time uses the arena tick, and the clockwise perimeter consumes the target's recorded frozen ticks.

The SVG measures the actual equipped tiles and hero portraits in arena coordinates with ResizeObserver. The largest two flights retain full strength in crowded scenes. Numbers aggregate by recipient and category over the last 13 ticks. The combat log remains the per-event record. The presentation has no authority over combat, and ghost snapshots do not store it.

### Real-time effects

The engine combines the measured SVG scene and the Canvas 2D additive pass. Both use the same position function in src/vfx.ts. Profiles map stable IDs to eight visual schools, color pairs and audio roots. The seven fusion results get distinct ultimate animations without introducing another gameplay action. Legendary auras follow equipped tier 4 items. src/VFXEngine.ts bakes 12 frames per school and a blurred atlas into an offscreen surface. It distorts sprite strips locally, reuses a fixed pool of 192 particle slots and scales particle count, backing resolution and SVG filters against frame time and quality. The board and text stay at native resolution. The background Pixi ticker pauses while the combat renderer owns the screen.

CombatFX subscribes to the simulation timeline. A visual frame interpolates only within a 50 ms tick. Critical hits come from logged crit flags. Shield depletion is reconstructed in event order from the preceding frame, shield grants, strips and absorbed damage. Web Audio uses one chord per rendered event batch, prioritizing critical hits and mixing special accents. No presentation code runs in battle.ts. The laboratory uses experiment() to simulate a developer opponent with increased HP and equipped neighbors for passive triggers. Only per-item tuning is persisted in arcane-vfx-1.

At period index 2 the run accepts one of three hunt events. The seed and day select the roster. Choosing locks a duel and marks huntedDay before entering intro. Completion and Skip share the same guarded transition into battle. Resolution grants eligible loot once. Previously saved duels retain old ID handling. The Bestiary mounts the reveal independently and never starts a simulation. See UE5_MIGRATION.md for native boundaries.

## Celestial VFX

CombatFX orders visible casts by weight, fusion status and decay. VFXEngine sends one lead spell to the center gate and up to two to the material renderer. Celestial.ts builds tapered wakes from position() using a reusable centerline and normals. Effects use replay ticks with fractional interpolation during playback. The center gate clips to the space between rows. No visual state is stored in battle snapshots.

Run npm run build, then node_modules/.bin/tsx tests/celestial-browser.ts for paused capture, hit, seek and reduced motion. Run tests/lab-browser.ts separately for desktop and touch viewport timing. Avoid running multiple Chromium jobs during performance measurements.
