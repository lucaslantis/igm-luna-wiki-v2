# Project State — IGM Luna Wiki (LunaV2.1 Clean Repo)

> Last updated: 2026-12-24 | Branch: `main` | Repo: `D:\antigrav\igm-luna-wiki`

## Overall Goal & Live Counts
- **[Done — Live]** Clean-room Idle Guild Master LunaV2.1 offline-first PWA wiki: `https://igm-luna-wiki.pages.dev/`.
- **APK / Pack (RO):** `D:\antigrav\luna\IdleGuildMaster_LunaV2.1.apk`, `D:\antigrav\luna\notebooklm_pack_v2.1\` (26 MD files).
- **Assets:** `1,345` PNG sprites (`res/drawable/*.png` SHA-256 matched; `0` non-APK, `0` `site_icon.png`).
- **Data Output:** `data/wiki_data.json` (2,366,291 B) — `182` classes, `12` Hidden Heroes, `737` items (`722` browsable), `390` recipes, `28` areas, `175` enemies, `24` pets, `8` Doctrine trees, `68` achievements, `37` statuses, `10` HQ upgrades.
- **PWA Shell:** `index.html`, `manifest.webmanifest`, `sw.js` (`igm-luna-wiki-v1.0.18` shell `13` + `igm-luna-wiki-assets-v1` runtime sprites), `dist/` (`1,359` files), `styles/main.css`, `js/{store,router,views_core,views_systems}.js`, `playground*.js`.
- **Scripts:** `6` `extract_*.py`, `build_data.py`, `verify_data.py`, `extract_assets.py`, `build_sw.py`, `stage_public.py`, `audit_clean.py`, `audit_unobtainable_items.py`, `apply_luna_item_cleanup.py`, `peek.py`, `map_repo.py`.
- **Docs:** `GEMINI.md`, `STATE.md`, `CODE_MAP.md`, `README.md`, `CHANGELOG.md`, plus 6 local-only docs (`STATE_ARCHIVE`, `DEV_CHANGELOG`, `PLAYGROUND_FORMULAS`, `LUNA_UPDATE_RUNBOOK`, `DEPLOY_RUNBOOK`, `PROVENANCE_LOG`).

## Current Focus
Python pipeline & audit Pass B (`2026-12-24`): folded v1.0.18 13-item exclusion & `PoetInYellow` hoisted `Double.valueOf` drops into extractors, fixed Doctrine `%`/`%%` & `LORE_MASTER` + `PET_ABILITY_FORMULAS`, excluded `reports/` + anchored audit baseline & script paths, added SW `cache:'reload'`/`ignoreSearch` and atomic writes.

## Recent Milestones
- **Python Pipeline & Audit Pass B (2026-12-24):** Folded 13 cut items & `PoetInYellow` drops into extractors (`737` items/`390` recipes), fixed Doctrine `%`/`%%`/`LORE_MASTER` & pet scaling, excluded `reports/`, hardened `build_sw.py` & atomic writes.
- **JS Security & Simulator Audit Pass A (2026-12-24):** Hardened `pgNormalizeHeroSlot()`/`pgRenderHeroSlotHtml()` against DOM XSS & `NaN`, fixed `CLOAK_REGENERATION`/`RADIANT_BLESSING`, implemented `recastOnKill` & marked unimplemented hooks fallback, fixed router/view desyncs & `formatStatValue()`.
- **Unobtainable Cleanup & PoetInYellow Drops (2026-12-24):** Cut 13 items (`737` items, `390` recipes, PG `404` equip / `133` entries), added `PoetInYellow` `0.1%` drops (`GoldKey`, `KingInYellow`, `YellowSilkRobes`), rebuilt SW `v1.0.18` & `dist/`.
- **SW On-Demand Sprite Caching (2026-12-21):** Refactored `scripts/build_sw.py` to precache `13` shell files only and runtime-cache `assets/*.png` in persistent `igm-luna-wiki-assets-v1` (`sw.js` `3,180` B), deployed `v1.0.17`.
- **Topbar Language Switcher (2026-12-21):** Added `EN | 한국어 | 中文` switcher (`index.html`, `styles/main.css`, `js/router.js`) with lazy Google Translate, hidden top banner, cookie+localStorage persistence, deployed `v1.0.16`.

## Dead Ends & Gotchas (Do Not Repeat)
- **Large files:** Never raw-read `data/wiki_data.json`, `sw.js`, or `assets/`; inspect via Python only.
- **Data note:** Raw `%s` in pet ability strings is cleaned in UI rendering (`js/views_systems.js`); `data/wiki_data.json` left unmutated.
- **Audit allowlist:** `scripts/audit_clean.py` allowlists only genuine in-game IDs/lore/sprites and excludes local `PROVENANCE_LOG.md`.
- **Local-only files:** Keep `DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, `DEPLOY_RUNBOOK.md`, `PROVENANCE_LOG.md`, and `scripts/*` (except `map_repo.py`) in `.git/info/exclude`.

## Exact Next Steps
1. Push `main` to remote when requested.
2. Optionally clean Dove's raw `%s` string during next data regeneration.
3. Future deploys: bump `CACHE_NAME` in `scripts/build_sw.py`, run `build_sw.py` + `stage_public.py`, deploy `dist/` (`igm-luna-wiki`, `main`, no `--force`).
