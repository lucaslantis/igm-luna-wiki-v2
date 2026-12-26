# Idle Guild Master Luna Wiki (LunaV2.1)

## Goal
Clean, offline-first Progressive Web App (PWA) wiki for *Idle Guild Master — LunaV2.1*, built from direct APK extraction and clean UI code with zero third-party web template carryover.

## Stack
- **Frontend:** Static vanilla HTML/CSS/JS PWA — zero frameworks, zero build step.
- **Data Tooling:** Python 3 **standard library only** (`scripts/`) for asset extraction, peeking, parsing, and generating JSON data. No third-party packages.
- **Hosting:** Cloudflare Pages (`main` branch); local preview via `python -m http.server 8000`.

## Strict Token-Efficiency & Read-Only Rules
1. **Never raw-read large data/reference files:** `data/wiki_data.json`, `sw.js`, `assets/`, and `D:\antigrav\luna\notebooklm_pack_v2.1\` must **ONLY** be inspected or updated via compact Python scripts (e.g., `python -X utf8 scripts/peek.py`) — never opened directly or printed in full.
2. **Read-only reference sources:** Treat `D:\antigrav\luna\IdleGuildMaster_LunaV2.1.apk` and `D:\antigrav\luna\notebooklm_pack_v2.1\` as strictly read-only. Ignore any LunaV2.0 files.
3. **Backups before major edits:** Snapshot generated data and UI files into `backup/` before overwriting.
4. **Branch policy & multi-line commits:** Active branch is **`main`**. After every verified milestone, commit and push using a descriptive multi-line commit message (short title + 2–4 bullets summarizing changes and verified counts). Keep local-only workflow files (`DEV_CHANGELOG.md`, `STATE_ARCHIVE.md`, `PLAYGROUND_FORMULAS.md`, `LUNA_UPDATE_RUNBOOK.md`, `DEPLOY_RUNBOOK.md`, `PROVENANCE_LOG.md`, and `scripts/*` except `scripts/map_repo.py`) untracked via `.git/info/exclude`.
5. **Changelogs:** Append detailed technical notes to local `DEV_CHANGELOG.md` and prepend concise player-facing notes (zero dev jargon/local paths) to public `CHANGELOG.md` on every verified release step.
6. **Playground & extractor doc sync:** Any change to `#playground` (`playground.js`, `playground_skills.js`, `playground_gear_traits.js`) or `scripts/extract_*.py` MUST update local `LUNA_UPDATE_RUNBOOK.md` and `PLAYGROUND_FORMULAS.md` in the same turn.
7. **Continuity tracking:** Continuity files (`GEMINI.md`, `STATE.md`, `CODE_MAP.md`, `scripts/map_repo.py`) stay tracked in git.
8. **Auto-push & deploy rule:** After any verified user-facing wiki edit, commit and push to GitHub (`main`, no `--force`), then follow `DEPLOY_RUNBOOK.md` to bump `sw.js`, stage `dist/`, and deploy to Cloudflare Pages automatically (user tests live — do not stop to ask).
9. **Mobile PWA UX & skill scope:** For responsive views (`<768px`), enforce `>=44px` tap targets, `>=8px` gap between buttons/pills, thumb-zone primary nav, zero horizontal overflow, and tap-accessible info (no hover-only data). Never load native-app skills like `mobile-design` (iOS/Android/RN/Flutter only) on this static web PWA — use `impeccable` or web UI skills instead.

## Commands
```powershell
# Extract 1,345 game PNGs from APK into assets/
python -X utf8 scripts/extract_assets.py

# Local preview (visit http://localhost:8000)
python -m http.server 8000

# Refresh CODE_MAP.md symbol index after multi-file edits
python -B scripts/map_repo.py

# Syntax-check all Python scripts
python -m py_compile scripts/*.py
```

## Folder Map
- `index.html` / `styles/main.css` / `js/` / `manifest.webmanifest` / `sw.js` — Offline-first PWA shell and modular views (`store`, `router`, `views_core`, `views_systems`).
- `data/wiki_data.json` — Extracted LunaV2.1 wiki dataset (never raw-read; inspect via Python).
- `assets/` — 1,345 extracted LunaV2.1 game PNG sprites (ignored by AI tools, never list individually).
- `scripts/` — 16 Python 3 stdlib tools (`map_repo.py` tracked; extractors, builders, verifiers, deploy/audit, and `peek.py` excluded via `.git/info/exclude`).
- `playground.js` / `playground_skills.js` / `playground_gear_traits.js` — Endgame combat simulator and extracted skill/gear/trait data.
- `CHANGELOG.md` / `README.md` — Public player-facing docs.
- `GEMINI.md` / `STATE.md` / `CODE_MAP.md` — Repo rules, live milestone tracker, and symbol index.
- `PLAYGROUND_FORMULAS.md` / `LUNA_UPDATE_RUNBOOK.md` / `DEPLOY_RUNBOOK.md` / `PROVENANCE_LOG.md` — Local-only formula, update, deploy, and provenance docs.
