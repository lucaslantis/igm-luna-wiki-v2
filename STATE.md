# Project State — IGM Luna Wiki (LunaV2.1 Clean Repo)

> Last updated: 2026-12-31 | Branch: `main` | Repo: `D:\antigrav\igm-luna-wiki`

## Overall Goal & Live Counts
- **[Done — Live]** Clean-room Idle Guild Master LunaV2.1 offline-first PWA wiki: `https://igm-luna-wiki.pages.dev/`.
- **APK / Pack (RO):** `D:\antigrav\luna\IdleGuildMaster_LunaV2.1.apk`, `D:\antigrav\luna\notebooklm_pack_v2.1\` (26 MD files).
- **Assets:** `1,345` PNG sprites (`res/drawable/*.png` SHA-256 matched; `0` non-APK, `0` `site_icon.png`).
- **Data Output:** `data/wiki_data.json` (2,371,250 B) — `182` classes, `12` Hidden Heroes, `740` items (`725` browsable), `392` recipes, `28` areas, `175` enemies, `24` pets, `8` Doctrine trees, `68` achievements, `37` statuses, `10` HQ upgrades.
- **PWA Shell:** `index.html`, `manifest.webmanifest`, `sw.js` (`igm-luna-wiki-v1.0.29` shell `13` + `igm-luna-wiki-assets-v1` runtime sprites), `dist/` (`1,359` files), `styles/main.css`, `js/{store,router,views_core,views_systems}.js`, `playground*.js`.
- **Scripts:** `6` `extract_*.py`, `build_data.py`, `verify_data.py`, `extract_assets.py`, `build_sw.py`, `stage_public.py`, `audit_clean.py`, `audit_unobtainable_items.py`, `apply_luna_item_cleanup.py`, `peek.py`, `map_repo.py`.
- **Docs:** `GEMINI.md`, `STATE.md`, `CODE_MAP.md`, `README.md`, `CHANGELOG.md`, plus 6 local-only docs (`STATE_ARCHIVE`, `DEV_CHANGELOG`, `PLAYGROUND_FORMULAS`, `LUNA_UPDATE_RUNBOOK`, `DEPLOY_RUNBOOK`, `PROVENANCE_LOG`).

## Current Focus
Playground Luna V2.1 multi-hit parity complete (`2026-12-31`): extracted `expansionBasic` helper in `playground.js`, fixed `M1918` target retention + `KeepersSkell` `0.33x` + early return, added Ruin `LIGHTNING_SPEED` (+15%/lv), folded class `EXTRA_ATTACK` into `attackSpeed` with `isExtraAttack: true` (16/16 assertions + `node --check` pass), deployed `v1.0.29`.

## Recent Milestones
- **Playground Multi-Hit & `LIGHTNING_SPEED` Parity (2026-12-31):** Extracted `expansionBasic`, aligned `M1918` target focus/early return/`KeepersSkell`, added Ruin `LIGHTNING_SPEED`, folded class `EXTRA_ATTACK` into `attackSpeed` (16/16 pass); SW `v1.0.29`.
- **Full Playground Combat Audit & 33 Verified Fixes (2026-12-30):** Fixed 13 hero skills/passives, `VERSATILE` 6-stat scope, flat DR/EXALT/PETRIFY/lifesteal/healing/Night Vision/DoTs/statuses/pets/turn order; SW `v1.0.28`.
- **Meteoric Rain Stun Bonus & Devastating Hits (2026-12-30):** Fixed Burning Arrows `1.5x` vs `STUN` and Pet `SAVAGE` Devastating Hits (`critMult²`, log/UI badge, no overcrit); SW `v1.0.27`.
- **Scarlet Items, Lore Master, Ghost Knight DR & Playground Upgrades (2026-12-28):** Restored 3 Scarlet items (+2 recipes), fixed `LORE_MASTER` via DEX bytecode & Ghost Knight phys DR, raised enemy cap to 8, added Testing Dummy & 1 shared Party Pet; SW `v1.0.26`.
- **Tier Matrix Skill Pills & Endgame Default Scroll (2026-12-26):** Restored compact Active/Passive pills on 170px desktop cards & mobile Archetype Cards, auto-scrolled matrix right to T9/T10 + T1/T10 jump buttons; SW `v1.0.24`.

## Dead Ends & Gotchas (Do Not Repeat)
- **Large files:** Never raw-read `data/wiki_data.json`, `sw.js`, or `assets/`; inspect via Python only.
- **JADX branch caveats:** `classes6.dex` disproved 4 JADX inversions: `04a` L6706 (`LORE_MASTER` doubles Accessory HP/CON/DEX/INT `0..3`), `11` L562 (`annihilationCritDamageBonus` checks `Adventurer`), `11` L1150 (`Rhawrog` enemy-only `PETRIFY`), and `11` L1286 (`HiddenSnakeLord` `POISON` `turns = rank + 1`, `0.5` chance).
- **Audit allowlist:** `scripts/audit_clean.py` enforces strict forbidden-term checks, allowlists genuine in-game prose only, and excludes `PROVENANCE_LOG.md`.
- **Local-only files:** Keep `DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, `DEPLOY_RUNBOOK.md`, `PROVENANCE_LOG.md`, and `scripts/*` (except `map_repo.py`) in `.git/info/exclude`.

## Exact Next Steps
1. Before next APK re-extraction, fold the 13 skill/passive fixes + `VERSATILE` 6-stat fix into `scripts/extract_playground_skills.py` & `scripts/extract_playground_gear_traits.py` (see `reports/COMBAT_AUDIT_REPORT.md` & `LUNA_UPDATE_RUNBOOK.md`).
2. Optionally review the 10 `NEEDS MANUAL REVIEW` scope items in `reports/COMBAT_AUDIT_REPORT.md` (e.g., Pet cadence, `ANNIHILATION`, enemy actives/passives) and clean Dove's `%s` string on next data regen.
3. Re-enable Hidden Hero lock UI / Playground gate anytime via `SPOILER_UNLOCK_UI_HIDDEN = false` / `PLAYGROUND_HIDDEN_HEROES_OPEN = false` in `js/store.js`.
