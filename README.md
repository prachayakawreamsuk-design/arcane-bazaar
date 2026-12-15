# Arcane Bazaar — The Eternal Market

Build a traveling collection, choose one hunt at Noon and challenge a ghost at Night. Choose Cassian, Lyra or Orin. Reach ten victories before five losses or draws.

![Noon selection](docs/hunt.jpg)

Choose Bestiary → Preview intro to watch Ignaroth without starting a run. For a real encounter, reach the third period and select Hard on day one. Use landscape on phones. Progress belongs to the current browser and site origin. Static hosting uses developer ghosts.

![Ignaroth](docs/ignaroth.jpg)

See [Monster database](MONSTER_DATABASE.md), [native setup and limits](UE5_MIGRATION.md) and [checks](QA_REPORT.md).

## Play

Use a desktop browser with WebGL and a mouse. Run Node.js 24 with npm in this directory.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Choose Play, pick a hero, then pick one encounter per period. Click or right-click a card to inspect, sell, upgrade or move it. Click Stash to keep storage open above the active board. Drag items between rows to move or swap them. Click Stash again or Board to close storage. The board fights automatically. The stash stays inactive. Review the combat log with the scroll button. Open Chronicle on the main menu to watch saved battles.

เกมบันทึกอัตโนมัติในเบราว์เซอร์ เลือก Continue เพื่อเล่นต่อ ชนะการดวลตอนเที่ยงคืนให้ครบ 10 ครั้งก่อนเสียหัวใจ 5 ดวง การแพ้หรือเสมอเสีย 1 ดวง การล่ามอนสเตอร์ไม่เสียหัวใจ

## Build and verify

| Command | Result |
| --- | --- |
| npm run build | Type check and generate the static site in dist |
| npm run preview | Inspect the build with the local ghost service |
| npm run portable | Write a self-contained .artifacts/Arcane-Bazaar.html with developer ghosts |
| npm test | Unit and run regression tests |
| npm run browser | Test dist in Chromium with an isolated preview pool and save screenshots |
| npm run balance | Simulate 3,000 seeded duels |
| npm run journeys | Play 120 seeded runs using normal actions |

For browser tests set CHROME_BIN to a Chromium executable or install the Playwright browser with `npx playwright install chromium`. The test also detects /usr/bin/chromium.

## Ghosts and saves

Development and preview share the Vite middleware in vite.config.ts. A browser sends its equipped build and run statistics at 21:00. The service identifies browsers with a random cookie, matches compatible snapshots and simulates both sides. Use two independent browser profiles on the same server to try it. Static hosting and the standalone edition use labeled developer ghosts when there is no service. Serve dist at the origin root. Keep Vite on a trusted machine. Deployment to a public multiplayer service requires the work in [ROADMAP.md](ROADMAP.md).

Browser saves are local to the origin. Switching ports or clearing site data can make a run unavailable. A locked battle restarts with the same opponent and seed on Continue.

See [project state](PROJECT_STATE.md), [rules](GAME_DESIGN.md), [architecture](ARCHITECTURE.md), [items](ITEM_DATABASE.md) and [test evidence](QA_REPORT.md).

## VFX Laboratory

Open **VFX Laboratory** from the main menu. Choose any of the 90 items and a tier. The item in the first lower slot is the subject. The arena loops a simulated duel around its first activation. Choose a passive to change the sandbox loadout, scrub the timeline, or use the speed control to inspect contact. Passive modifiers retain their normal triggers, so an economic bonus has no separate combat cast.

Particles, bloom, distortion and impact volume are stored per item in browser storage and used in subsequent battles. Reset this item restores its defaults. Changes do not update a save or publish a ghost. Reduce flashing and the system reduced-motion preference suppress moving effects. See [the laboratory](docs/vfx-lab.jpg).

## Celestial VFX

Open **VFX Laboratory** on the home screen, pick a card and drag Replay position. Try Star Codex for runes, Stormspire for branching lightning, Sunbird for fire wings and Evergreen Rift for a collapsing portal. Density, bloom, warp and volume are stored per item in this browser. Settings includes reduced flashing. See [the art direction](VFX_PROMPT.md).

![Celestial spells from the VFX Laboratory](docs/celestial.jpg)
