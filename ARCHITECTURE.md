# Architecture

React owns navigation, modal state and the persisted store. The view submits mutations to a cloned store. Local storage holds a version 1 JSON record and a second copy, each replaced with a single setItem. A malformed primary can fall back to the backup. Save migration currently merges setting defaults for compatible v1 data. There is no cross-device sync.

src/run.ts owns seeded events and the state machine. An event enters a shop, immediate result, copy, skill or battle state. Advancing clears offers and consumes the event exactly once. A level reward between events resumes at the current period. After period six the duel screen locks a deep snapshot on entry to combat. Resolution is idempotent by phase. Only confirmed battle results enter history.

src/battle.ts contains the fixed 20 Hz engine. Each tick charges nonfrozen items, queues ready items in position order and alternates the first side using the seed and tick parity. Both sides commit before any damage. All queued actions resolve before checking deaths. Passive responses cannot publish further uses. At most 20 equipped items can activate per tick, with a ten-tick minimum between activations of an item. Cooldown charges affect future ticks. Freeze is capped at three seconds. Burn damages shields and halves each second. Poison persists and bypasses shields. Sudden death applies escalating true damage from second 60. The 120-second limit and simultaneous deaths count as draws.

The renderer reads recorded frames. Replays retain initial snapshots and the seed for up to 30 battles and regenerate the event log locally. Changing playback speed has no effect on the result. PixiJS is lazy loaded. Browser audio begins after user input.

## Local ghost protocol

POST /api/duel accepts a JSON snapshot up to 4 KiB. The middleware checks bounds, hero exclusivity, occupied slots and known skills. A random HTTP-only same-site cookie distinguishes browser profiles. Pool entries have a matching day and ruleset, at most two trophies and three levels apart. Each browser keeps one entry per day, with at most 1,000 entries across the file. The service returns both snapshots, a seed, the opponent source and its own simulated outcome. The browser recomputes the result. Unavailable matches use a deterministic developer build.

The file replacement uses a temporary file and rename within one process. Credentials, ownership of the run and item provenance are outside this local prototype. Never expose Vite as a production game backend. Static dist has no Node middleware.

### Combat art

The client reads cast signals, successful freeze assignments and 20 Hz target frames via src/CardEffects.tsx. The timer belongs to the source tile and ends when the target thaws. No independent animation clock advances the overlay. Shield, burn and poison are quantities without individual expiry times. The 12 hero skill modifiers are separate from equipped item cards. When adding a card, append its signature at the matching ID in src/signatures.ts and run `npx tsx scripts/effects.ts` to regenerate [the effect index](CARD_EFFECTS.md).
