# Arcane Bazaar contributor guide

Work only in this repository. Inspect the working tree before editing and preserve unrelated changes. Use a feature branch and checkpoint significant rule changes. Never commit player saves, .arcane-ghosts files, node_modules or generated builds.

Use Node 24 and npm ci. Read PROJECT_STATE.md and ARCHITECTURE.md before changing behavior. UI belongs in src/main.tsx, cards.tsx, Arena.tsx and style.css. Keep Pixi and audio in fx.ts. Combat stays deterministic and independent of DOM time. Keep the server and client on the same simulate function.

Item and skill indices are save IDs. Append entries, preserve artwork indices and migrate persisted data before renumbering. Keep trigger responses bounded. Bump RULES and handle old replays when changing simulation semantics. Avoid passing unvalidated client outcomes to the server.

Run npm test and npm run build. For UI changes also run npm run browser after building and inspect the saved frames. Rerun npm run balance and npm run journeys for rule or economy changes. Document actual evidence and limitations. Format TypeScript and CSS with Prettier using --single-quote --no-semi. Use original or licensed visuals and update ASSET_LICENSES.md.

The Noon encounter lives in src/monsters.ts and src/Hunt.tsx. Reserve IDs 100–129 for these monsters. Run npm run browser:hunt after building. Run npm run test:native with g++ to regenerate shared content and validate fixed-step samples. Check generated diffs. Keep native build outputs untracked. Read UE5_MIGRATION.md before reporting native status.
