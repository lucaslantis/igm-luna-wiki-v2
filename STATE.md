# Project State — IGM Luna Wiki (LunaV2.1 Clean Repo)

> Last updated: 2026-12-30 | Branch: `main` | Repo: `D:\antigrav\igm-luna-wiki`

## Overall Goal & Live Counts
- **[Done — Live]** Clean-room Idle Guild Master LunaV2.1 offline-first PWA wiki: `https://igm-luna-wiki.pages.dev/`.
- **APK / Pack (RO):** `D:\antigrav\luna\IdleGuildMaster_LunaV2.1.apk`, `D:\antigrav\luna\notebooklm_pack_v2.1\` (26 MD files).
- **Assets:** `1,345` PNG sprites (`res/drawable/*.png` SHA-256 matched; `0` non-APK, `0` `site_icon.png`).
- **Data Output:** `data/wiki_data.json` (2,371,250 B) — `182` classes, `12` Hidden Heroes, `740` items (`725` browsable), `392` recipes, `28` areas, `175` enemies, `24` pets, `8` Doctrine trees, `68` achievements, `37` statuses, `10` HQ upgrades.
- **PWA Shell:** `index.html`, `manifest.webmanifest`, `sw.js` (`igm-luna-wiki-v1.0.27` shell `13` + `igm-luna-wiki-assets-v1` runtime sprites), `dist/` (`1,359` files), `styles/main.css`, `js/{store,router,views_core,views_systems}.js`, `playground*.js`.
- **Scripts:** `6` `extract_*.py`, `build_data.py`, `verify_data.py`, `extract_assets.py`, `build_sw.py`, `stage_public.py`, `audit_clean.py`, `audit_unobtainable_items.py`, `apply_luna_item_cleanup.py`, `peek.py`, `map_repo.py`.
- **Docs:** `GEMINI.md`, `STATE.md`, `CODE_MAP.md`, `README.md`, `CHANGELOG.md`, plus 6 local-only docs (`STATE_ARCHIVE`, `DEV_CHANGELOG`, `PLAYGROUND_FORMULAS`, `LUNA_UPDATE_RUNBOOK`, `DEPLOY_RUNBOOK`, `PROVENANCE_LOG`).

## Current Focus
Playground combat accuracy pass (`2026-12-30`): verified and fixed `MeteoricRain` Burning Arrows `+50%` vs `STUN` (pre-armor/pre-on-hit, strictly `STUN`) and DEX-verified Devastating Hits via Party Pet `SAVAGE` (`0.3% × Lv` on Adventurer crit/heal -> squares full crit multiplier, no >100% overcrit), added hero stat card Devastating readout + `.pg-log-devastating` (`DEVASTATING HIT!`) styling, and deployed `v1.0.27`.

## Recent Milestones
- **Meteoric Rain Stun Bonus & Devastating Hits (2026-12-30):** Fixed Burning Arrows `1.5x` vs `STUN` and Pet `SAVAGE` Devastating Hits (`critMult²`, log/UI badge, no overcrit); SW `v1.0.27`.
- **Scarlet Items, Lore Master, Ghost Knight DR & Playground Upgrades (2026-12-28):** Restored 3 Scarlet items (+2 recipes), fixed `LORE_MASTER` via DEX bytecode & Ghost Knight phys DR, raised enemy cap to 8, added Testing Dummy & 1 shared Party Pet; SW `v1.0.26`.
- **Tier Matrix Skill Pills & Endgame Default Scroll (2026-12-26):** Restored compact Active/Passive pills on 170px desktop cards & mobile Archetype Cards, auto-scrolled matrix right to T9/T10 + T1/T10 jump buttons; SW `v1.0.24`.
- **Classes Tier Matrix & SVG Lineage (2026-12-26):** Replaced nested vertical class tree dropdown in `js/views_core.js` with horizontal T1–T10 Tier Matrix, hover/focus/click curved SVG lineage connectors, and `T9–T10 Only` toggle; deployed `v1.0.22`.
- **Warm Guild Ledger Shell Redesign (2026-12-26):** Replaced left sidebar with 2-row top header + horizontal tabs, pixel-art sprite nav icons, warm obsidian/brass palette, sharp radii, deployed `v1.0.21`.

## Dead Ends & Gotchas (Do Not Repeat)
- **Large files:** Never raw-read `data/wiki_data.json`, `sw.js`, or `assets/`; inspect via Python only.
- **JADX branch caveats:** `04a_adventurer_base.md` L6706 inverted `EquipmentView.stat` (`classes6.dex` confirms `LORE_MASTER` doubles Accessory HP/CON/DEX/INT `0..3`); `11_area_resolveDamage.md` L562 inverted `!z2` (`classes6.dex` `pc 05d6` confirms `annihilationCritDamageBonus` checks `entity instanceof Adventurer` after Savage squaring).
- **Audit allowlist:** `scripts/audit_clean.py` enforces strict forbidden-term checks, allowlists genuine in-game prose only, and excludes `PROVENANCE_LOG.md`.
- **Local-only files:** Keep `DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, `DEPLOY_RUNBOOK.md`, `PROVENANCE_LOG.md`, and `scripts/*` (except `map_repo.py`) in `.git/info/exclude`.

## Exact Next Steps
1. Re-enable Hidden Hero lock UI / Playground gate anytime by setting `SPOILER_UNLOCK_UI_HIDDEN = false` and/or `PLAYGROUND_HIDDEN_HEROES_OPEN = false` in `js/store.js`.
2. Optionally clean Dove's raw `%s` string during next data regeneration.
3. Future deploys: bump `CACHE_NAME` in `scripts/build_sw.py`, run `build_sw.py` + `stage_public.py`, deploy `dist/` (`igm-luna-wiki`, `main`, no `--force`).
