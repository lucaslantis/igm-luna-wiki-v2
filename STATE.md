# Project State — IGM Luna Wiki (LunaV2.1 Clean Repo)

> Last updated: 2026-12-26 | Branch: `main` | Repo: `D:\antigrav\igm-luna-wiki`

## Overall Goal & Live Counts
- **[Done — Live]** Clean-room Idle Guild Master LunaV2.1 offline-first PWA wiki: `https://igm-luna-wiki.pages.dev/`.
- **APK / Pack (RO):** `D:\antigrav\luna\IdleGuildMaster_LunaV2.1.apk`, `D:\antigrav\luna\notebooklm_pack_v2.1\` (26 MD files).
- **Assets:** `1,345` PNG sprites (`res/drawable/*.png` SHA-256 matched; `0` non-APK, `0` `site_icon.png`).
- **Data Output:** `data/wiki_data.json` (2,366,285 B) — `182` classes, `12` Hidden Heroes, `737` items (`722` browsable), `390` recipes, `28` areas, `175` enemies, `24` pets, `8` Doctrine trees, `68` achievements, `37` statuses, `10` HQ upgrades.
- **PWA Shell:** `index.html`, `manifest.webmanifest`, `sw.js` (`igm-luna-wiki-v1.0.22` shell `13` + `igm-luna-wiki-assets-v1` runtime sprites), `dist/` (`1,359` files), `styles/main.css`, `js/{store,router,views_core,views_systems}.js`, `playground*.js`.
- **Scripts:** `6` `extract_*.py`, `build_data.py`, `verify_data.py`, `extract_assets.py`, `build_sw.py`, `stage_public.py`, `audit_clean.py`, `audit_unobtainable_items.py`, `apply_luna_item_cleanup.py`, `peek.py`, `map_repo.py`.
- **Docs:** `GEMINI.md`, `STATE.md`, `CODE_MAP.md`, `README.md`, `CHANGELOG.md`, plus 6 local-only docs (`STATE_ARCHIVE`, `DEV_CHANGELOG`, `PLAYGROUND_FORMULAS`, `LUNA_UPDATE_RUNBOOK`, `DEPLOY_RUNBOOK`, `PROVENANCE_LOG`).

## Current Focus
Warm Guild Ledger visual redesign & horizontal Classes Tier Matrix (`2026-12-26`): 2-row sticky top header + horizontal tabs + pixel-art sprite nav icons + Warm Obsidian & Burnished Brass palette + interactive T1–T10 horizontal Tier Matrix with dynamic curved SVG lineage connectors and `T9–T10 Only` toggle; rebuilt `sw.js` (`v1.0.22`) & `dist/` (`AUDIT_RESULT=PASS`, ready for deploy).

## Recent Milestones
- **Classes Tier Matrix & SVG Lineage (2026-12-26):** Replaced nested vertical class tree dropdown in `js/views_core.js` with horizontal T1–T10 Tier Matrix, hover/focus/click curved SVG lineage connectors, and `T9–T10 Only` toggle; rebuilt SW `v1.0.22` & `dist/`.
- **Warm Guild Ledger Shell Redesign (2026-12-26):** Replaced left sidebar with 2-row top header + horizontal tabs, pixel-art sprite nav icons, warm obsidian/brass palette, sharp radii, deployed `v1.0.21`.
- **Hidden Heroes Open in Playground (2026-12-25):** Hid lock UI, banner copy & unlock-condition notes (`SPOILER_UNLOCK_UI_HIDDEN`), unlocked all 12 Hidden Heroes in Playground (`PLAYGROUND_HIDDEN_HEROES_OPEN`), deployed `v1.0.20`.
- **Python Pipeline & Audit Pass B (2026-12-24):** Folded 13 cut items & `PoetInYellow` drops into extractors (`737` items/`390` recipes), fixed Doctrine `%`/`%%`/`LORE_MASTER` & pet scaling, excluded `reports/`, hardened `build_sw.py` & atomic writes.
- **JS Security & Simulator Audit Pass A (2026-12-24):** Hardened `pgNormalizeHeroSlot()`/`pgRenderHeroSlotHtml()` against DOM XSS & `NaN`, fixed `CLOAK_REGENERATION`/`RADIANT_BLESSING`, implemented `recastOnKill` & marked unimplemented hooks fallback, fixed router/view desyncs & `formatStatValue()`.
- **Unobtainable Cleanup & PoetInYellow Drops (2026-12-24):** Cut 13 items (`737` items, `390` recipes, PG `404` equip / `133` entries), added `PoetInYellow` `0.1%` drops (`GoldKey`, `KingInYellow`, `YellowSilkRobes`), rebuilt SW `v1.0.18` & `dist/`.

## Dead Ends & Gotchas (Do Not Repeat)
- **Large files:** Never raw-read `data/wiki_data.json`, `sw.js`, or `assets/`; inspect via Python only.
- **Data note:** Raw `%s` in pet ability strings is cleaned in UI rendering (`js/views_systems.js`); `data/wiki_data.json` left unmutated.
- **Audit allowlist:** `scripts/audit_clean.py` allowlists only genuine in-game IDs/lore/sprites and excludes local `PROVENANCE_LOG.md`.
- **Local-only files:** Keep `DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, `DEPLOY_RUNBOOK.md`, `PROVENANCE_LOG.md`, and `scripts/*` (except `map_repo.py`) in `.git/info/exclude`.

## Exact Next Steps
1. Re-enable Hidden Hero lock UI / Playground gate anytime by setting `SPOILER_UNLOCK_UI_HIDDEN = false` and/or `PLAYGROUND_HIDDEN_HEROES_OPEN = false` in `js/store.js`.
2. Optionally clean Dove's raw `%s` string during next data regeneration.
3. Future deploys: bump `CACHE_NAME` in `scripts/build_sw.py`, run `build_sw.py` + `stage_public.py`, deploy `dist/` (`igm-luna-wiki`, `main`, no `--force`).
