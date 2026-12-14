# Continuing Arcane Bazaar

Read AGENTS.md for project boundaries and checks. Start with PROJECT_STATE.md and ROADMAP.md. The current product is a TypeScript, React, Vite and PixiJS browser game. The portable edition, normal web build and local ghost server share one ruleset.

For a new item append an entry in src/catalog.ts, supply public/art/i<ID>.webp, add a trigger test and update ITEM_DATABASE.md. For a new event append the definition in src/run.ts, implement its eligibility and outcome, and exercise the transition to the next period. Review both paths through skill selection, including when event is -1 after a level gain.

For multiplayer changes inspect vite.config.ts and the snapshot shape in src/battle.ts. Prioritize authenticated run validation and durable storage before enabling public matchmaking. Recheck both replay and offline fallback. Keep the developer ghost label visible.
