# Idle Guild Master — LunaV2.1 Wiki

An offline-first Progressive Web App (PWA) reference wiki and endgame combat Playground for **Idle Guild Master (LunaV2.1)**.

## Live Site & Contents
**Live URL:** https://igm-luna-wiki.pages.dev/

This repository contains:
- `index.html`, `styles/main.css`, `js/` (`store.js`, `router.js`, `views_core.js`, `views_systems.js`) — Offline-first PWA shell covering Classes & Hidden Heroes, Items & Recipes, Areas & Enemies, Pets, Doctrines, Achievements, Status Effects, and Changelog.
- `data/wiki_data.json` — Extracted LunaV2.1 dataset (`182` classes, `12` Hidden Heroes, `740` items / `725` browsable, `392` recipes, `28` areas, `175` enemies, `24` pets, `8` Doctrine trees, `68` achievements, `37` status effects, `10` HQ upgrades).
- `assets/` — `1,345` game PNG sprites extracted directly from the LunaV2.1 APK (`res/drawable/`).
- `playground.js`, `playground_skills.js`, `playground_gear_traits.js` — Endgame build planner, Doctrine picker, Full Potions toggle, shared Party Pet, Testing Dummy (up to 8 enemies), item/trait engine, and combat simulator.
- `manifest.webmanifest`, `sw.js` — Offline PWA manifest and service worker (`13` precached shell entries + on-demand runtime sprite cache).
- `CHANGELOG.md` — Player-facing update history.

## Credits
- **LunaV2.1 Mod:** LordKango — [Join the Mod Discord](https://discord.gg/QX7DCdetn)
- **Wiki & Playground:** Lantis

## Local Preview & Asset Extraction
```powershell
# Re-extract game PNGs from the APK (Python 3 stdlib only)
python -X utf8 scripts/extract_assets.py

# Serve locally (visit http://localhost:8000)
python -m http.server 8000
```

## Hosting
Deployed as a static site on **Cloudflare Pages** from the `main` branch. No login, account, or backend database is required.
