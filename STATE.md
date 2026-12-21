# Project State — IGM Luna Wiki (LunaV2.1 Clean Repo)

> Last updated: 2026-12-21 | Branch: `main` (uncommitted initial scaffold) | Repo: `D:\antigrav\igm-luna-wiki`

## Overall Goal & Live Counts
- **[In Progress]** Clean-room rebuild of the Idle Guild Master LunaV2.1 offline-first PWA wiki with zero carried-over template files.
- **APK / Pack (RO):** `D:\luna\IdleGuildMaster_LunaV2.1.apk`, `D:\luna\notebooklm_pack_v2.1\` (26 MD files).
- **Assets:** `1,345` game PNG sprites extracted directly from `res/drawable/*.png` in the APK (`0` `site_icon.png`).
- **Data Output:** `data/wiki_data.json` (2,447,700 B) — `182` classes, `12` Hidden Heroes, `750` items, `392` recipes, `28` areas, `175` enemies, `24` pets, `8` Doctrine trees, `68` achievements, `37` status effects, `10` HQ upgrades (`0` missing sprites, `0` forbidden hits).
- **Scripts:** `6` `extract_*.py` refactored to target `data/wiki_data.json` from `{}` seed + `build_data.py` + `verify_data.py` + `extract_assets.py` + `peek.py` + `map_repo.py`.
- **Playground modules:** `playground.js`, `playground_skills.js`, `playground_gear_traits.js`.
- **Docs:** Fresh `GEMINI.md`, `STATE.md`, `README.md`; scrubbed `CHANGELOG.md`, `LUNA_UPDATE_RUNBOOK.md`, `PLAYGROUND_FORMULAS.md`.

## Current Focus
Clean `data/wiki_data.json` pipeline built and verified (`scripts/build_data.py` + `scripts/verify_data.py` exit `0`). Next: rebuild clean PWA shell (`index.html`, `manifest.webmanifest`, `sw.js`, site icon) consuming `data/wiki_data.json`.

## Recent Milestones
- **Clean Data Pipeline (2026-12-21):** Refactored `extract_*.py` to target `data/wiki_data.json` from `{}` seed via `assets/`; added `build_data.py` & `verify_data.py` (`PASS`, 0 errors, 2,447,700 B).
- **Clean Repo Init (2026-12-21):** Initialized `D:\antigrav\igm-luna-wiki` on `main`, set ignore/exclude rules, extracted `1,345` APK PNGs, copied own scripts/Playground/docs, and scrubbed docs.

## Dead Ends & Gotchas (Do Not Repeat)
- **Large files:** Never raw-read `compendium.json`, `catalog.json`, `sw.js`, or `assets/`; use `scripts/peek.py` or bounded Python scripts.
- **Extractors untouched:** Keep copied `extract_*.py` unchanged until clean data regeneration runs; inspect any template-dependent keys before writing `compendium.json`.
- **Local-only files:** Keep `DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, and `scripts/*` (except `scripts/map_repo.py`) excluded via `.git/info/exclude`.

## Exact Next Steps
1. Rebuild fresh `index.html`, `manifest.webmanifest`, and dynamically generated `sw.js` (plus custom site icon) wired to `data/wiki_data.json`.
2. Update `playground.js` data reference (if still pointing to `compendium.json`) and local `LUNA_UPDATE_RUNBOOK.md` / `PLAYGROUND_FORMULAS.md`.
3. Run browser/data audits and make the initial commit on `main`.
