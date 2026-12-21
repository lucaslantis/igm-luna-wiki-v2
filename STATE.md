# Project State — IGM Luna Wiki (LunaV2.1 Clean Repo)

> Last updated: 2026-12-21 | Branch: `main` | Repo: `D:\antigrav\igm-luna-wiki`

## Overall Goal & Live Counts
- **[Done — Live]** Clean-room Idle Guild Master LunaV2.1 offline-first PWA wiki: `https://igm-luna-wiki.pages.dev/`.
- **APK / Pack (RO):** `D:\luna\IdleGuildMaster_LunaV2.1.apk`, `D:\luna\notebooklm_pack_v2.1\` (26 MD files).
- **Assets:** `1,345` PNG sprites (`res/drawable/*.png` SHA-256 matched; `0` non-APK, `0` `site_icon.png`).
- **Data Output:** `data/wiki_data.json` (2,452,053 B) — `182` classes, `12` Hidden Heroes, `750` items (`735` browsable), `392` recipes, `28` areas, `175` enemies, `24` pets, `8` Doctrine trees, `68` achievements, `37` statuses, `10` HQ upgrades.
- **PWA Shell:** `index.html`, `manifest.webmanifest`, `sw.js` (`igm-luna-wiki-v1.0.16`, `1,358` cached), `dist/` (`1,359` files), `styles/main.css`, `js/{store,router,views_core,views_systems}.js`, `playground*.js`.
- **Scripts:** `6` `extract_*.py`, `build_data.py`, `verify_data.py`, `extract_assets.py`, `build_sw.py`, `stage_public.py`, `audit_clean.py`, `peek.py`, `map_repo.py`.
- **Docs:** `GEMINI.md`, `STATE.md`, `CODE_MAP.md`, `README.md`, `CHANGELOG.md`, plus 6 local-only docs (`STATE_ARCHIVE`, `DEV_CHANGELOG`, `PLAYGROUND_FORMULAS`, `LUNA_UPDATE_RUNBOOK`, `DEPLOY_RUNBOOK`, `PROVENANCE_LOG`).

## Current Focus
Topbar language switcher (`EN` / `한국어` / `中文`, `v1.0.16`): custom Obsidian/Slate + Gold/Amber `notranslate` toggle driving lazy Google Translate (`ko`, `zh-CN`) with `googtrans` cookie + `localStorage` persistence and clean `EN` reset.

## Recent Milestones
- **Topbar Language Switcher (2026-12-21):** Added `EN | 한국어 | 中文` switcher (`index.html`, `styles/main.css`, `js/router.js`) with lazy Google Translate, hidden top banner, cookie+localStorage persistence, deployed `v1.0.16`.
- **Enemy Wave DMG Fix & Docs Sync (2026-12-21):** Populated missing damage/magic/ranged stats for 17 Metropolis/Bone enemies (`175/175` verified, `0` undefined), rendered `pgComputeEnemyStats()` on cards, synced all 11 root `.md` docs, deployed `v1.0.15`.
- **Playground Manual & Crafted Drops (2026-12-21):** Added crisp toolbar buttons/tooltips + `User Manual` modal (`playground.js`), clickable drop subtext in `CRAFTED FROM` (`js/views_core.js`, `styles/main.css`), deployed `v1.0.14`.
- **Playground ASPD Fix & Full Potions (2026-12-21):** Fixed `attackSpeed: 100 + gAttackSpeed` extra hits, added per-hero Full Potions toggle (`72/72` heroes verified), staged `v1.0.13`.
- **Changelog 2/3 + 1/3 Split Redesign (2026-12-21):** 2×2 What's New left, height-matched scrollable Changelog right, 5-col zones strip below (`0` overflow/errors), deployed `v1.0.12`.

## Dead Ends & Gotchas (Do Not Repeat)
- **Large files:** Never raw-read `data/wiki_data.json`, `sw.js`, or `assets/`; inspect via Python only.
- **Data note:** Raw `%s` in pet ability strings is cleaned in UI rendering (`js/views_systems.js`); `data/wiki_data.json` left unmutated.
- **Audit allowlist:** `scripts/audit_clean.py` allowlists only genuine in-game IDs/lore/sprites and excludes local `PROVENANCE_LOG.md`.
- **Local-only files:** Keep `DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, `DEPLOY_RUNBOOK.md`, `PROVENANCE_LOG.md`, and `scripts/*` (except `map_repo.py`) in `.git/info/exclude`.

## Exact Next Steps
1. Push `main` to remote when requested.
2. Optionally clean Dove's raw `%s` string during next data regeneration.
3. Future deploys: bump `CACHE_NAME` in `scripts/build_sw.py`, run `build_sw.py` + `stage_public.py`, deploy `dist/` (`igm-luna-wiki`, `main`, no `--force`).
