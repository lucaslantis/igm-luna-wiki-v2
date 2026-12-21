# Project State — IGM Luna Wiki (LunaV2.1 Clean Repo)

> Last updated: 2026-12-21 | Branch: `main` | Repo: `D:\antigrav\igm-luna-wiki`

## Overall Goal & Live Counts
- **[Done — Live]** Clean-room rebuild of Idle Guild Master LunaV2.1 offline-first PWA wiki live at `https://igm-luna-wiki.pages.dev/`.
- **APK / Pack (RO):** `D:\luna\IdleGuildMaster_LunaV2.1.apk`, `D:\luna\notebooklm_pack_v2.1\` (26 MD files).
- **Assets:** `1,345` PNG sprites (`res/drawable/*.png` SHA-256 matched; `0` non-APK, `0` `site_icon.png`).
- **Data Output:** `data/wiki_data.json` (2,447,700 B) — `182` classes, `12` Hidden Heroes, `750` items, `392` recipes, `28` areas, `175` enemies, `24` pets, `8` Doctrine trees, `68` achievements, `37` statuses, `10` HQ upgrades.
- **PWA Shell & Tabs:** `index.html`, `manifest.webmanifest`, `sw.js` (`igm-luna-wiki-v1.0.2`, `1,358` cached), `styles/main.css`, `js/{store,router,views_core,views_systems}.js`, `playground*.js`.
- **Scripts:** `6` `extract_*.py`, `build_data.py`, `verify_data.py`, `extract_assets.py`, `build_sw.py`, `stage_public.py`, `audit_clean.py`, `peek.py`, `map_repo.py`.
- **Docs:** `GEMINI.md`, `STATE.md`, `README.md`, `CHANGELOG.md`, plus local-only runbook/formulas/provenance log.

## Current Focus
Live at `https://igm-luna-wiki.pages.dev/` (`sw.js` `v1.0.2`, `dist/` `1,359` files). Simplified item cards & HQ Upgrades removal deployed and browser-verified (`0` console errors, `0` broken visible sprites).

## Recent Milestones
- **Item Cards & HQ Upgrades Cleanup (2026-12-21):** Replaced CRAFT/DROP/MAT badges with all inline stat pills + 2-line effects; removed HQ Upgrades nav/route/search; deployed `v1.0.2`.
- **Items & Recipes UX Polish (2026-12-21):** Clickable gold drop location pills for all `dr.locations`, inline Weapon/Armor sub-category chips, removed `Source` filter row; deployed `v1.0.1`.
- **Cloudflare Pages Deploy (2026-12-21):** Added `scripts/stage_public.py`, staged `dist/` (`1,359` files, `0` forbidden/secrets), deployed `igm-luna-wiki` (`main`), and verified live UI (`0` errors).
- **PWA Manifest, SW & Zero-Overlap Audit (2026-12-21):** Added `manifest.webmanifest`, `scripts/build_sw.py` -> `sw.js` (`1,358` cached), SW link/reg in `index.html`, and `scripts/audit_clean.py` (`PASS`).
- **Systems Tabs & Playground (2026-12-21):** Added `js/views_systems.js` (Pets, Doctrines, Achievements, Statuses, Changelog) and integrated `#/playground` (`0` errors, `0` broken sprites).

## Dead Ends & Gotchas (Do Not Repeat)
- **Large files:** Never raw-read `data/wiki_data.json`, `sw.js`, or `assets/`; inspect via Python only.
- **Data note:** Dove's `Decoy` description shows raw `%s` (`Threat: %s; Can't be hit.`).
- **Audit allowlist:** `scripts/audit_clean.py` allowlists only genuine in-game IDs/lore/sprites and excludes local `PROVENANCE_LOG.md`.
- **Local-only files:** Keep `DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, `PROVENANCE_LOG.md`, and `scripts/*` (except `map_repo.py`) in `.git/info/exclude`.

## Exact Next Steps
1. Push `main` to remote when requested.
2. Optionally clean Dove's raw `%s` string during next data regeneration.
3. For future deploys: `python -B scripts/build_sw.py`, `python -B -X utf8 scripts/stage_public.py`, `npx wrangler pages deploy dist --project-name igm-luna-wiki --branch main`.
