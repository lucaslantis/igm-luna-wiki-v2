# Project State — IGM Luna Wiki (LunaV2.1 Clean Repo)

> Last updated: 2026-12-21 | Branch: `main` (uncommitted initial scaffold) | Repo: `D:\antigrav\igm-luna-wiki`

## Overall Goal & Live Counts
- **[In Progress]** Clean-room rebuild of the Idle Guild Master LunaV2.1 offline-first PWA wiki with zero carried-over template files.
- **APK / Pack (RO):** `D:\luna\IdleGuildMaster_LunaV2.1.apk`, `D:\luna\notebooklm_pack_v2.1\` (26 MD files).
- **Assets:** `1,345` game PNG sprites extracted directly from `res/drawable/*.png` in the APK (`0` `site_icon.png`).
- **Data Output:** `data/wiki_data.json` (2,447,700 B) — `182` classes, `12` Hidden Heroes, `750` items, `392` recipes, `28` areas, `175` enemies, `24` pets, `8` Doctrine trees, `68` achievements, `37` status effects, `10` HQ upgrades (`0` missing sprites, `0` forbidden hits).
- **UI Shell & Core Tabs:** `index.html`, `styles/main.css` (obsidian/slate + gold/amber `lw-*` system), `js/store.js`, `js/router.js`, `js/views_core.js`, `js/views_systems.js` — Classes (`182`), Hidden Heroes (`12`), Items/Recipes (`735` / `392`), Areas/Enemies (`28` / `175`), Pets (`24` / `8` families), Doctrines (`8` / `40` / `96` records), Achievements (`68`), Status Effects (`37`), HQ Upgrades (`10`), Changelog (`CHANGELOG.md`), Playground.
- **Scripts:** `6` `extract_*.py` refactored to target `data/wiki_data.json` from `{}` seed + `build_data.py` + `verify_data.py` + `extract_assets.py` + `peek.py` + `map_repo.py`.
- **Playground modules:** `playground.js`, `playground_skills.js`, `playground_gear_traits.js`.
- **Docs:** Fresh `GEMINI.md`, `STATE.md`, `README.md`; scrubbed `CHANGELOG.md`, `LUNA_UPDATE_RUNBOOK.md`, `PLAYGROUND_FORMULAS.md`.

## Current Focus
All wiki tabs (`pets`, `doctrines`, `achievements`, `statuses`, `upgrades`, `changelog`) and `#/playground` integration are live and browser-verified (`0` console errors, `0` failed requests, `0` broken sprites). Next: `manifest.webmanifest`, dynamic `sw.js`, and committing verified milestone on `main`.

## Recent Milestones
- **Systems Tabs & Playground Integration (2026-12-21):** Added `js/views_systems.js` (Pets, Doctrines, Achievements, Statuses, Upgrades, Changelog), wired routes/nav/quick search, and adapted `playground.js` to `#lw-main`, `data/wiki_data.json`, and Obsidian/Gold theme (`0` errors, `0` broken sprites).
- **Hidden Heroes Spoiler Gate (2026-12-21):** Added clue-only `Hidden Heroes (12)` branch, `#/hidden` routes, hash-checked `sessionStorage` gate, and `window.isSpoilerUnlocked()` (`0` errors, `0` broken sprites).
- **Classes Promotion Tree (2026-12-21):** Upgraded `#/classes` into nested collapsible `T1→T10` tree with branch sprite tabs, skill pills, lineage filter, and drawer auto-expand/highlight (`0` errors, `0` broken sprites).
- **PWA Shell & Core Tabs (2026-12-21):** Built obsidian/gold `index.html`, `styles/main.css`, `js/store.js`, `js/router.js`, `js/views_core.js`; committed on `main` (`9578c73`).
- **Clean Data Pipeline (2026-12-21):** Refactored `extract_*.py` to target `data/wiki_data.json` from `{}` seed via `assets/`; added `build_data.py` & `verify_data.py` (`PASS`, 0 errors, 2,447,700 B).

## Dead Ends & Gotchas (Do Not Repeat)
- **Large files:** Never raw-read `compendium.json`, `catalog.json`, `sw.js`, or `assets/`; use `scripts/peek.py` or bounded Python scripts.
- **Extractors untouched:** Keep copied `extract_*.py` unchanged until clean data regeneration runs.
- **Data note:** Dove's `Decoy` guaranteed ability description shows raw `%s` from `data/wiki_data.json` (`Threat: %s; Can't be hit.`).
- **Local-only files:** Keep `DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, and `scripts/*` (except `scripts/map_repo.py`) excluded via `.git/info/exclude`.

## Exact Next Steps
1. Add `manifest.webmanifest` and dynamically generated `sw.js` for full offline PWA support.
2. Optionally clean Dove's raw `%s` string in `extract_remaining_systems.py` if needed during next data regen.
3. Commit verified milestone on `main` after secret scan.
