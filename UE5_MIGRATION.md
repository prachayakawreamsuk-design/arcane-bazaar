# Unreal Engine migration

The web game remains the playable campaign. The parallel native project targets UE 5.4+ with a C++ HUD and a portable 20 Hz combat model. This checkout contains source and illustrations. UnrealHeaderTool, UnrealBuildTool, Play In Editor, cooking and native performance have not been verified. No engine binaries or fabricated editor assets are included.

## Windows editor handoff

1. Install UE 5.4 or newer, a compatible Visual Studio 2022 Game Development with C++ toolchain and Windows SDK.
2. Select the installed engine for unreal/ArcaneBazaar/ArcaneBazaar.uproject, generate project files and build ArcaneBazaarEditor in Development Editor Win64.
3. Launch the project and use Play In Editor with the engine Entry map. DefaultEngine.ini selects MarketMode. Choose a hero and a lane. Browse encounters cycles the full roster. Check the 4.4 s reveal, Skip, cooldown bars and return button. Day 1, starter boards and seed 42 are fixed in this sandbox.
4. Verify the staged Hunt directory on a cooked build. Confirm every JPG decodes from the mounted package. Compare Lyra vs Ignaroth against the web simulator with the same loadout. Run a cold-start profile before introducing additional effects.

## Boundaries

- MarketFight.cpp uses plain C++17. Fixed input boards come from MarketData.inl. scripts/export-hunt.ts derives five tiers per item, starters, enemy passives and encounter boards from the browser catalog. Run npm run test:native after content edits and review generated JSON and header changes. Health scaling and combat rules are still duplicated. Keep parity tests mandatory.
- MarketMode.cpp uses Canvas hit boxes, runtime texture import and cached UTexture2D objects. It emits Blueprint events OnReveal and OnCast. The latter uses the last-activation tick including reloads and passive triggers. It is not a per-hit event stream. The intro runs outside the simulation. Match advancement uses a 50 ms accumulator.
- HUD art is a JPG conversion of the web illustrations. For new IDs export the corresponding public/art files to Content/Hunt. The current HUD uses simple rectangular crops and a zoom. The web cinematic, audio, Pixi effects and inventory are browser-specific.
- Niagara is enabled for future work. No custom Niagara systems, UMG widgets, skeletal rigs, Sequencer timelines, Android binaries, Windows installer or Pixel Streaming service are included. A web link serves the React game.
