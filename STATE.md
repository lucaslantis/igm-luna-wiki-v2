# Project State — IGM Luna Wiki (LunaV2.1 Clean Repo)

> Last updated: 2026-12-21 | Branch: `main` | Repo: `D:\antigrav\igm-luna-wiki`

## Overall Goal & Live Counts
- **[Done — Live]** Clean-room Idle Guild Master LunaV2.1 offline-first PWA wiki: `https://igm-luna-wiki.pages.dev/`.
- **APK / Pack (RO):** `D:\luna\IdleGuildMaster_LunaV2.1.apk`, `D:\luna\notebooklm_pack_v2.1\` (26 MD files).
- **Assets:** `1,345` PNG sprites (`res/drawable/*.png` SHA-256 matched; `0` non-APK, `0` `site_icon.png`).
- **Data Output:** `data/wiki_data.json` (2,449,508 B) — `182` classes, `12` Hidden Heroes, `750` items (`735` browsable), `392` recipes, `28` areas, `175` enemies, `24` pets, `8` Doctrine trees, `68` achievements, `37` statuses, `10` HQ upgrades.
- **PWA Shell:** `index.html`, `manifest.webmanifest`, `sw.js` (`igm-luna-wiki-v1.0.6`, `1,358` cached), `dist/` (`1,359` files), `styles/main.css`, `js/{store,router,views_core,views_systems}.js`, `playground*.js`.
- **Scripts:** `6` `extract_*.py`, `build_data.py`, `verify_data.py`, `extract_assets.py`, `build_sw.py`, `stage_public.py`, `audit_clean.py`, `peek.py`, `map_repo.py`.
- **Docs:** `GEMINI.md`, `STATE.md`, `CODE_MAP.md`, `README.md`, `CHANGELOG.md`, plus local-only runbook/formulas/provenance log.

## Current Focus
Production wiki live at `v1.0.6` with Lunar Obsidian tactical dark restyle (`#1b2232` elevated sprite slots, ice-blue chrome, muted-gold drop/T10 highlights), verified 0 errors & 0px overflow at 1280px/390px.

## Recent Milestones
- **Lunar Obsidian Restyle (2026-12-21):** Ice-blue obsidian UI (`--accent-lunar`/`--accent-ice`), `#1b2232` sprite wells, muted-gold drop/T10 pills, 390px tree fix; `audit_clean` PASS, deployed `v1.0.6`.
- **Changelog Consolidation & Tidy State (2026-12-21):** Merged 11 entries into `v1.2`/`v1.1`/`v1.0`, archived older milestones, deployed `v1.0.5`.
- **UI Polish & Pet Skill Summaries (2026-12-21):** Skills-first drawers, Achievements `General (56)`/`Hidden Hero (12)`, `All` last (except Items), pet summaries (`v1.0.4`).
- **Hidden Heroes Open Reference (2026-12-21):** All 12 Hidden Heroes always visible/searchable; only exact `HiddenHeroes.java` triggers gated (`v1.0.3`).

## Dead Ends & Gotchas (Do Not Repeat)
- **Large files:** Never raw-read `data/wiki_data.json`, `sw.js`, or `assets/`; inspect via Python only.
- **Data note:** Raw `%s` in pet ability strings is cleaned in UI rendering (`js/views_systems.js`); `data/wiki_data.json` left unmutated.
- **Audit allowlist:** `scripts/audit_clean.py` allowlists only genuine in-game IDs/lore/sprites and excludes local `PROVENANCE_LOG.md`.
- **Local-only files:** Keep `DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, `PROVENANCE_LOG.md`, and `scripts/*` (except `map_repo.py`) in `.git/info/exclude`.

## Exact Next Steps
1. Push `main` to remote when requested.
2. Optionally clean Dove's raw `%s` string during next data regeneration.
3. Future deploys: bump `CACHE_NAME` in `scripts/build_sw.py`, run `build_sw.py` + `stage_public.py`, deploy `dist/` (`igm-luna-wiki`, `main`, no `--force`).
