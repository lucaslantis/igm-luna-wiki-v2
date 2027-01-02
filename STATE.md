# Project State — IGM Luna Wiki (LunaV2.1 Clean Repo)

> Last updated: 2027-01-02 | Branch: `main` | Repo: `D:\antigrav\igm-luna-wiki`

## Overall Goal & Live Counts
- **[Done — Live]** Clean-room Idle Guild Master LunaV2.1 offline-first PWA wiki: `https://igm-luna-wiki.pages.dev/`.
- **APK / Pack (RO):** `D:\antigrav\luna\IdleGuildMaster_LunaV2.1.apk`, `D:\antigrav\luna\notebooklm_pack_v2.1\` (26 MD files).
- **Assets:** `1,345` PNG sprites (`res/drawable/*.png` SHA-256 matched; `0` non-APK, `0` `site_icon.png`).
- **Data:** `data/wiki_data.json` (2,378,014 B) — `182` classes, `12` Hidden, `740` items (`725` browsable), `392` recipes, `28` areas, `175` enemies, `24` pets, `8` Doctrines, `68` achievements, `37` statuses, `10` HQ upgrades.
- **PWA Shell:** `index.html`, `manifest.webmanifest`, `sw.js` (`igm-luna-wiki-v1.0.30` shell `13` + `igm-luna-wiki-assets-v1` runtime sprites), `dist/` (`1,359` files), `styles/main.css`, `js/{store,router,views_core,views_systems}.js`, `playground*.js`.
- **Scripts:** `6` `extract_*.py`, `build_data.py`, `verify_data.py`, `extract_assets.py`, `build_sw.py`, `stage_public.py`, `audit_clean.py`, `audit_unobtainable_items.py`, `apply_luna_item_cleanup.py`, `peek.py`, `map_repo.py`.
- **Docs:** `GEMINI.md`, `STATE.md`, `CODE_MAP.md`, `README.md`, `CHANGELOG.md`, + 6 local-only docs (`STATE_ARCHIVE`, `DEV_CHANGELOG`, `PLAYGROUND_FORMULAS`, `LUNA_UPDATE_RUNBOOK`, `DEPLOY_RUNBOOK`, `PROVENANCE_LOG`).

## Current Focus
Playground Ascension, Potion Caps, Rounding & Healer Enemy fixes (`2027-01-02`): decoupled `ascended` boolean from `Plus1`–`Plus5` Promotion Rank (T10 always ascended, T9/Hidden toggleable, Doctrines gated), matched DEX `Utils.round`, fixed 15 Hidden Hero `++` deltas, extracted enemy combat flags & scripted `StoneShaman` + all 10 healer enemies (`11/11` pass, `0` Java mismatches); deployed `v1.0.30`.

## Recent Milestones
- **Ascension, Potions, Rounding & Healer Enemies (2027-01-02):** Decoupled `ascended` from `Plus1`–`Plus5`, fixed Balrog/T9/T10-Base stats & potions, `Utils.round`, 15 Hidden `++` deltas, Stone Shaman & 10 healer enemies (`11/11` pass); SW `v1.0.30`.
- **Playground Multi-Hit & `LIGHTNING_SPEED` Parity (2026-12-31):** Extracted `expansionBasic`, aligned `M1918` focus/early return/`KeepersSkell`, added Ruin `LIGHTNING_SPEED`, folded class `EXTRA_ATTACK` (16/16 pass); SW `v1.0.29`.
- **Full Playground Combat Audit & 33 Fixes (2026-12-30):** Fixed 13 hero skills/passives, `VERSATILE` 6-stat scope, flat DR/EXALT/PETRIFY/lifesteal/healing/Night Vision/DoTs/statuses/pets/turn order; SW `v1.0.28`.
- **Meteoric Rain Stun Bonus & Devastating Hits (2026-12-30):** Fixed Burning Arrows `1.5x` vs `STUN` and Pet `SAVAGE` Devastating Hits (`critMult²`, log/UI badge, no overcrit); SW `v1.0.27`.
- **Scarlet Items, Lore Master & Ghost Knight DR (2026-12-28):** Restored 3 Scarlet items (+2 recipes), DEX-verified `LORE_MASTER` & Ghost Knight phys DR, raised enemy cap to 8, added Testing Dummy & shared Party Pet; SW `v1.0.26`.

## Dead Ends & Gotchas (Do Not Repeat)
- **Large files:** Never raw-read `data/wiki_data.json`, `sw.js`, or `assets/`; inspect via Python only.
- **JADX branch caveats:** `classes6.dex` disproved 4 JADX inversions: `04a` L6706 (`LORE_MASTER` doubles Accessory HP/CON/DEX/INT `0..3`), `11` L562 (`annihilationCritDamageBonus` checks `Adventurer`), `11` L1150 (`Rhawrog` enemy-only `PETRIFY`), and `11` L1286 (`HiddenSnakeLord` `POISON` `turns = rank + 1`, `0.5` chance).
- **Audit allowlist:** `scripts/audit_clean.py` enforces strict forbidden-term checks, allowlists genuine in-game prose only, and excludes `PROVENANCE_LOG.md`.
- **Local-only files:** Keep `DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, `DEPLOY_RUNBOOK.md`, `PROVENANCE_LOG.md`, and `scripts/*` (except `map_repo.py`) in `.git/info/exclude`.

## Exact Next Steps
1. Before next APK re-extraction, fold the 13 skill/passive fixes + `VERSATILE` 6-stat fix into `scripts/extract_playground_skills.py` & `scripts/extract_playground_gear_traits.py` (see `reports/COMBAT_AUDIT_REPORT.md` & `LUNA_UPDATE_RUNBOOK.md`).
2. Optionally review the 10 `NEEDS MANUAL REVIEW` scope items in `reports/COMBAT_AUDIT_REPORT.md` and clean Dove's `%s` string on next data regen.
3. Re-enable Hidden Hero lock UI / Playground gate anytime via `SPOILER_UNLOCK_UI_HIDDEN = false` / `PLAYGROUND_HIDDEN_HEROES_OPEN = false` in `js/store.js`.
