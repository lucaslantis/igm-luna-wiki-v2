# Project State — IGM Luna Wiki (LunaV2.1 Clean Repo)

> Last updated: 2026-12-21 | Branch: `main` (uncommitted initial scaffold) | Repo: `D:\antigrav\igm-luna-wiki`

## Overall Goal & Live Counts
- **[In Progress]** Clean-room rebuild of the Idle Guild Master LunaV2.1 offline-first PWA wiki with zero carried-over template files.
- **APK / Pack (RO):** `D:\luna\IdleGuildMaster_LunaV2.1.apk`, `D:\luna\notebooklm_pack_v2.1\` (26 MD files).
- **Assets:** `1,345` game PNG sprites extracted directly from `res/drawable/*.png` in the APK (`0` `site_icon.png`).
- **Scripts copied (as-is):** `6` `extract_*.py` + `peek.py` + `map_repo.py` + new `extract_assets.py`.
- **Playground modules:** `playground.js`, `playground_skills.js`, `playground_gear_traits.js`.
- **Docs:** Fresh `GEMINI.md`, `STATE.md`, `README.md`; scrubbed `CHANGELOG.md`, `LUNA_UPDATE_RUNBOOK.md`, `PLAYGROUND_FORMULAS.md`.

## Current Focus
Initial clean repository scaffolded with APK-extracted `assets/`, own extractors, Playground simulator modules, and clean documentation. Data JSON (`compendium.json`, `catalog.json`) and PWA shell (`index.html`, `sw.js`, `manifest.webmanifest`) are intentionally omitted pending fresh generation and rebuild.

## Recent Milestones
- **Clean Repo Init (2026-12-21):** Initialized `D:\antigrav\igm-luna-wiki` on `main`, set ignore/exclude rules, extracted `1,345` APK PNGs, copied own scripts/Playground/docs, and scrubbed docs.

## Dead Ends & Gotchas (Do Not Repeat)
- **Large files:** Never raw-read `compendium.json`, `catalog.json`, `sw.js`, or `assets/`; use `scripts/peek.py` or bounded Python scripts.
- **Extractors untouched:** Keep copied `extract_*.py` unchanged until clean data regeneration runs; inspect any template-dependent keys before writing `compendium.json`.
- **Local-only files:** Keep `DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, and `scripts/*` (except `scripts/map_repo.py`) excluded via `.git/info/exclude`.

## Exact Next Steps
1. Regenerate `compendium.json` and `catalog.json` cleanly from the APK pack and extracted `assets/` (zero baseline merge).
2. Rebuild fresh `index.html`, `manifest.webmanifest`, and dynamically generated `sw.js` (plus custom site icon).
3. Run browser/data audits, generate `CODE_MAP.md` with `python scripts/map_repo.py`, and make the initial commit on `main`.
