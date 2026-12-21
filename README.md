# Idle Guild Master — LunaV2.1 Wiki

An offline-first Progressive Web App (PWA) reference wiki and endgame combat Playground for **Idle Guild Master (LunaV2.1)**.

## Status
This clean repository currently contains:
- `assets/` — 1,345 game PNG sprites extracted directly from the LunaV2.1 APK (`res/drawable/`).
- `playground.js`, `playground_skills.js`, `playground_gear_traits.js` — Endgame build planner, Doctrine picker, item/trait engine, and combat simulator modules.
- `CHANGELOG.md` — Player-facing update history.

## Credits
- **LunaV2.1 Mod:** LordKango — [Join the Mod Discord](https://discord.gg/QX7DCdetn)
- **Wiki & Playground:** Lantis

## Local Preview & Asset Extraction
```powershell
# Re-extract game PNGs from the APK (Python 3 stdlib only)
python -X utf8 scripts/extract_assets.py

# Serve locally once the web app shell is rebuilt
python -m http.server 8000
```

## Hosting
Deployed as a static site on **Cloudflare Pages** from the `main` branch. No login, account, or backend database is required.
