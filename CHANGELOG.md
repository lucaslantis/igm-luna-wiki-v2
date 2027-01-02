# Changelog — Idle Guild Master LunaV2.1 Wiki

## v1.12 — Playground Ascension, Potion Caps, Base Stats & Healer Enemy Fixes

### Build & Combat Playground
- **Ascended State vs. Promotion Rank (`Plus1`–`Plus5`):** Separated **Ascended** status from **Promotion Rank** (`Plus1`–`Plus5`). All **Tier 10** heroes (including Base `+0` at Lv. 50) are now properly **Ascended** at all times, and all **Tier 9** heroes (such as **Balrog**) and **Hidden Heroes** now have an interactive **Ascended** toggle so they receive the full `+50%` base HP/CON/DEX/INT multiplier, higher post-ascension potion caps, and Doctrine access (with Doctrines disabled when unascended).
- **Exact In-Game Stat Rounding & Hidden Hero Rank Stats:** Matched in-game truncation rounding for trait-multiplied hero stats and weapon damage, and restored missing `+1` stat increases across 15 Hidden Hero rank upgrades (`+1` through `+5`).
- **Stone Shaman & Healer Enemies:** Fixed **Stone Shaman** (and all other healer enemies, including **Troll Shaman**, **Bleak Deacon**, **Dryad**, **Insane Priest**, **Nexus Researcher**, **Priest of Dagon**, **Chief Scientist Ava**, **Elder Dryad**, and **Nexus Lead Researcher**) so they properly heal and cleanse their allies instead of dealing basic-attack damage, and fixed **Stone Shaman's** *Fire Dance* active skill to apply **Ablaze** to itself with zero damage to heroes.

---

## v1.11 — Playground Multi-Hit & Lightning Speed Accuracy

### Build & Combat Playground
- **Multi-Hit Replication (`M1918` & `Bow of Order`):** Extra attacks from Attack Speed, **S.P.I.D.E.R**, and class extra-attack effects now replicate basic-attack modifiers so **M1918** (`6× 0.33×`) and **Bow of Order** (`3× 1.0×`) trigger on every extra attack, matching LunaV2.1.
- **`M1918` Target Retention & Early Return:** **M1918** now focuses its primary target while alive (switching to a random enemy only on kill), applies **Keeper's Skell** at `0.33×` per direct minion if equipped, and returns early without stacking **Eye of the Keeper** or extra basic-attack follow-ups.
- **Ruin `Lightning Speed` & Class Extra Attacks:** Added **Lightning Speed** (`+15%` Attack Speed per rank, up to `+45%` at Lv.3) to the Ruin Doctrine, folded class **Extra Attack** passives (such as **Frozen Wraith**) into total Attack Speed without duplicate triggers, and ensured speed-generated extra attacks apply **War Cloak** bonuses.

---

## v1.10 — Full Playground Combat Accuracy Audit

### Build & Combat Playground
- **Hero Active & Passive Skill Fixes:** Corrected 13 hero skills and passives to match in-game LunaV2.1 behavior, including **Divine Champion** (*En Garde* Defensive Stance), **Balrog** (*Whip and Tear* follow-up multiplier), **Spirit Engraver** (*Thousand Cuts II* Bleed scaling), **Rhawrog** (enemy-only Petrify), **Avatar of Victory** (5× strike + 50% ally heal), **Dragon Rider / Wyrm Rider** (physical end-of-turn strikes), **Snake Lord** (Poison duration scaling), **Inferno** (extra pokes), **Frozen Wrath**, **God of Wrath**, **Corrosive Embodiment**, and **Eldritch Alchemist** (on-death status burst).
- **Combat Formulas, Defenses & Healing:** Fixed flat damage reduction (`CON / 8`, **Exalt** `+5` flat DR, and **Protective** Party Pet flat DR), additive buff/debuff stacking, **Petrify** `+10%` damage taken, **Lesser Phoenix** physical damage reduction, **Versatile / Versatile+** applying to all 6 core stats, pre-shield Lifesteal, **Bloodflame** heal blocking, base `0.5×` healing scaling, pre-clamp healing shields, Night Vision hit chance in Darkness, and routing damage-over-time & retaliation through full defense and shields.
- **Statuses, Turn Order & Party Pet:** Fixed **Poison** bonus attack reduction, **Sleep** cleanse immunity, **Bleed** status-immunity bypass, **Leech** non-stacking overwrite, **Feeble Tether** start-of-turn lethal check, **Evasion** turn-start expiry, **Aerodynamic Garb** / **Hourglass of Ruin** turn priority, **Party Pet** Trait 2 level (`Level - 20`), and threat-weighted **Decoy** intercepts.

---

## v1.9 — Playground Combat Accuracy: Meteoric Rain & Devastating Hits

### Build & Combat Playground
- **Meteoric Rain Stun Bonus:** Fixed **Burning Arrows** so **Meteoric Rain** properly deals **+50% damage** on basic attacks and **Comet Barrage** hits against already-**STUNNED** targets (pre-defense, matching in-game behavior).
- **Devastating Hits (Pet Savage):** Fixed the **Savage** party pet trait so it accurately gives a `0.3% × Trait Level` chance on Adventurer critical hits (and critical heals) to trigger a **Devastating Hit**, squaring the full critical multiplier (including skill critical bonuses such as Comet Barrage's `2×`) instead of adding flat critical damage.
- **Hero Stat Cards & Combat Log:** Updated Hero stat cards to show uncapped Critical Chance plus active Savage Devastating Hit chance and squared multiplier, and highlighted Devastating Hits in the combat log with a distinct **DEVASTATING HIT!** callout.

---

## v1.8 — Scarlet Gear Restored & Playground Combat Upgrades

### Items & Recipes
- **Restored Scarlet Chain:** Re-added **Scarlet Strand**, **Scarlet Veil**, and **Scarlet Shroud** (and their crafting recipes) to Items & Recipes (`740` total / `725` browsable items, `392` recipes) and the Playground Medium Armor picker.

### Doctrines & Combat Accuracy
- **Knowledge Doctrine — Lore Master Fix:** Fixed **Lore Master** across both the Doctrines reference and Playground stat calculator to properly double equipped Accessory **HP, Constitution, Dexterity, and Intelligence** (matching in-game behavior).
- **Ghost Knight Physical Damage Reduction:** Fixed **Massive Incorporeal Body** on both the **Ghost Knight** Hidden Hero and **Ghost Knight** enemy so incoming physical hits are reduced to `1` damage while magic damage, true damage, and damage-over-time effects apply normally.

### Build & Combat Playground
- **Expanded Enemy Waves (Up to 8):** Raised the Playground enemy wave cap from `4` to `8` enemies with responsive grid cards on desktop and mobile.
- **Testing Dummy:** Added a Playground-only **Testing Dummy** (`1,000,000` HP, `1` damage, `0` physical/magic defense, zero status immunities) plus damage-per-turn readouts for build DPS testing.
- **Single Shared Party Pet:** Replaced per-hero pet slots with one shared **Party Pet** panel so pet traits, darkness reduction, and turn actions apply once per party just like in-game (older exported build JSONs migrate automatically).

---

## v1.7 — Warm Guild Ledger Redesign & Top Navigation

### Classes Tier Matrix
- **Horizontal T1–T10 Tier Matrix:** Replaced the nested vertical class tree dropdown with horizontal T1 through T10 Rune columns across all 5 branches.
- **Dynamic Lineage Connectors:** Hovering, focusing, or selecting any class highlights its ancestors to the left and branching promotions to the right with smooth curved connectors while dimming unrelated paths.
- **T9–T10 Only Toggle:** Added a quick filter to compare T9 classes and their T10 Promotion Rune upgrades side by side.

### Visual Identity & Navigation
- **Warm Guild Ledger Theme:** Replaced the dark-blue theme with a warm obsidian, dark stone, and burnished brass palette with sharper architectural corners, high-contrast ivory/parchment typography, and distinct semantic tags.
- **Two-Tier Top Navigation Header:** Replaced the desktop left sidebar with a sticky two-row top header featuring the Luna Wiki brand, centered global search (`/` or `Ctrl+K`), language switcher, Discord link, and a horizontal tab bar for all 9 wiki sections with inline counts.
- **In-Game Pixel-Art Nav Icons:** Replaced monochrome outline icons across desktop tabs, mobile bottom navigation, and the mobile More menu with crisp in-game pixel-art sprites.
- **Compact Footer:** Moved credits and dataset info into a clean footer beneath the main workspace while preserving the docked right detail drawer and mobile navigation.

---

## v1.6 — Hidden Heroes Open in Playground

### Hidden Heroes & Playground
- **Hidden Heroes in Playground:** All **12 Hidden Heroes** are now immediately selectable in the Playground class selector and supported via Build JSON Import/Export.
- **Streamlined Hidden Heroes Page:** Cleaned up the Hidden Heroes tab layout and cards for direct browsing.

---

## v1.5 — Unobtainable Item Cleanup & Metropolis Drop Fixes

### Items, Recipes & Enemy Drops
- **Removed 13 Unobtainable Items:** Removed 13 unobtainable/unused items (including unused Scarlet variants, `Captain's Sword`, `Celestial Bow`, `Colossal Sword of Scarlet King`, `Rat Claws`, and the `Scarlet Strand` → `Scarlet Veil` → `Scarlet Shroud` chain) from Items & Recipes (`737` total / `722` browsable, `390` recipes) and the Playground gear selector.
- **Metropolis Drop Table Fix (`Poet in Yellow`):** Added the missing `0.1%` independent drop entries for **Gold Key**, **King In Yellow**, and **Yellow Silk Robe** to both **Poet in Yellow** and each item's **Dropped By** section.

---

## v1.4 — Playground Attack Speed Fix & Full Potions Toggle

### Playground Combat & Build Accuracy
- **Weapon Attack Speed Extra Hits:** Fixed attack-speed weapons (`Cursed Bow`, `Infernal Bow`, and `Celestial Bow`) so bonus Attack Speed now triggers the proper number of end-of-turn `Extra Attack` hits in combat simulations and logs, with a `+ASPD%` badge on the hero stat card.
- **Per-Hero Full Potions Toggle:** Added a **Full Potions** checkbox on each hero card with an inline/hover summary of the exact class-type and ascension potion bonuses, wired into live stats, combat simulation, **Save Setup / Reset**, and **Import / Export Build**.
- **Toolbar Tooltips & User Manual:** Upgraded Playground's top-right buttons (`Save Setup`, `Clear Saved / Reset`, `Import / Export Build`) with higher-contrast styling and hover/focus tooltips, and added a standout **User Manual** modal covering Playground-only controls.
- **Enemy Wave Damage & Damage-Type Fix:** Fixed missing attack ranges and Magic/Physical tags on 17 Metropolis and Bone enemies (including **Large Metal Monstrosity**, **Man Devourer**, **The Keeper**, and **Bone T-Rex**) so every Enemy Wave card and combat simulation displays real damage numbers.

### Items & Recipes
- **Crafted From Drop Links:** Each ingredient in an item's **Crafted From** list now displays up to 3 clickable drop source links (enemy and area/raid) that jump straight to that enemy or area while clicking the ingredient row still opens the material page.

### Localization
- **Language Switcher (`EN` / `한국어` / `中文`):** Added a compact language toggle in the top bar that translates the entire wiki (including Playground) into Korean or Simplified Chinese, remembers your choice across visits, and cleanly restores English on `EN`.

---

## v1.3 — What's New Showcase & Pet Card Fix

### Highlights & Readability
- **What's New in LunaV2.1 Showcase:** Added an Obsidian & Gold showcase banner at the top of the landing page comparing LunaV2.1 against vanilla *Idle Guild Master*—highlighting **40 Promotion Rune T10 classes** (`2×` per T9), the **Outlander** branch, **12 spoiler-safe Hidden Heroes**, **Easy Gems & Gem ↔ Gold Exchange**, and the **2 new dungeons** & **3 Luna boss raids** with clickable artwork.
- **Full Pet Card Skills:** Each pet's guaranteed first-slot abilities now render on their own clean row with bold skill names and full short descriptions, with zero clipping on multi-skill pets (such as `Mosquito`, `Beetle`, and `Tarantula`).

---

## v1.2 — UI Polish & Open Hidden Heroes

### Hero Drawers, Achievements, Filters & Pets
- **Skills-First Hero Drawers:** Moved **Skills** immediately below the description (and T9 → T10 Promotion Rune / Unlock block) in both standard Class and Hidden Hero detail drawers, above Ascensions, Base Stats, and Equipment Rules.
- **Simplified Achievements:** Merged Vanilla, Luna Boss, and Luna Area into a single **General (56)** category alongside **Hidden Hero (12)**, removing raw internal achievement codes.
- **Focused Default Filters:** Moved `All` to the last position across Classes, Areas & Enemies (defaults to Dungeons), Achievements (defaults to General), Status Effects (defaults to Buff), and Pets (defaults to Avian), while keeping `All` first and default in Items & Recipes.
- **Pet Card Skill Summaries:** Added a compact 1–2 line summary of each pet's guaranteed first-slot ability right on its card and cleaned up raw placeholder text.

### Open Hidden Heroes Reference
- **Always-Visible Hidden Heroes:** All 12 Hidden Heroes now display their real names, sprites, titles, base stats, fixed traits, equipment rules, active/passive skills, and **Plus1–Plus5** ascension tables by default, and are always searchable in Global Quick Search.
- **Spoiler-Gated Unlock Triggers:** Only exact unlock conditions (area progress, party/gear/status thresholds, spawn chances, and clickable area/enemy links) stay behind the session spoiler gate; clues remain visible while locked.

### Items, Recipes & Navigation Polish
- **Simplified Item Cards:** Show all stats as compact inline pills (e.g., `CON 15`, `DEX 45`, `HP 310`, `DEF 16`) with short special effects directly below. Removed noisy `Craft`, `Drop`, and `Mat` badges while keeping the subtle `Ultra Rare` badge.
- **Clickable Drop Location Links:** Every enemy drop row highlights each location as a clickable gold pill (e.g., `The Sunken Monolith (Raid) →`) that jumps straight to that area and enemy, with a clear `→` link cue on dungeon/raid drop rows.
- **Inline Gear Chips & Cleaner Filters:** Selecting **Weapon** reveals inline **Bow / Axe / Staff / Dagger / Sword** chips with counts, and **Armor** reveals **Light Armor / Medium Armor / Heavy Armor**. Removed the redundant `Source` filter row and hid the slot dropdown when inline chips or single-slot categories are active.
- **Focused Navigation:** Removed **HQ Upgrades** from navigation and quick search to keep the wiki focused on combat and progression.

---

## v1.1 — Endgame Combat Playground

### Build Planner, Doctrines & Simulator
- **New Playground Sandbox:** Assemble a party of 1–4 endgame heroes (**Tier 9**, **Tier 10**, and **Hidden Heroes**) and test them against 1–4 enemies or any **Dungeon / Raid** wave preset with adjustable Darkness.
- **Interactive Doctrine Picker & Dual Doctrines:** Allocate points across individual Doctrine abilities (`+`/`−`, **Max Preset**, and **Reset**) using level-based point budgets. **Tier 10** classes and **Lv.50+ Hidden Heroes** unlock **2 distinct Doctrine slots** sharing one pool; **Tier 9** and lower-level Hidden Heroes use 1 slot.
- **Live Stat & EHP Calculator:** Equip class-compatible weapons, armor, accessories, and pets (with trait level scaling) plus level and ascension sliders to inspect HP, physical/magic damage ranges, PDef/MDef mitigation, Crit, Dodge/Hit, Mana/turn, Threat, and Physical/Magic EHP in real time.
- **Combat Simulator & Saved Setups:** Run **1× Turn-by-Turn Combat Logs** and **100× Batch Win-Rate Simulations** (win %, average turns, damage dealt/taken, per-hero survival %). Includes **Import / Export Build**, **Save Setup** (persists party, gear, doctrines, traits, pets, enemies, darkness, and seed across reloads), **Clear Saved / Reset**, and **Clear Log**.

### Hero Skills, Status Engine, Gear Passives & Traits
- **Real Skills for All 72 Endgame Heroes:** Replaced placeholders across all **60 Tier 9/10 classes** and **12 Hidden Heroes** with their actual active and passive mechanics (multi-target & distinct-target AoE, multi-hit bursts, conditional debuffs, heals/shields/revives, counterattacks, darkness scaling, and rank-scaled Hidden Hero abilities). Only persistent minion summons remain noted as simplified.
- **Full 37-Status Engine & Visual Pills:** All 37 combat status effects apply, stack/refresh, and trigger their effects (Bleed armor shred, Ablaze/Entangle/Frozen/Terrify/Leech DoTs, Thorns backlash, Sleep wake checks, Bloodlust-to-Tired expiry, Exalt/Delirium/Sinister Curse modifiers, and cleansing), shown as icon pills with stacks/turns above the combat log.
- **Real Item Passives & Procs:** Wired combat passives and status triggers across weapons, armor, and accessories—on-hit procs, when-hit/dodge triggers, retaliation damage, attack-speed extra attacks, end-of-turn item actions, resurrection amulets, and unique weapon/armor hooks. Only summon-dependent or save-stacking gimmicks remain labeled as simplified.
- **Searchable Gear Picker & Hero Traits:** Fast searchable modal for Weapons, Armor, and Accessories (filter by name, stats, or effect text; preview sprite, stats, and short effects) with compact equipped-slot summaries. Added **Trait 1 (Primary)** and **Trait 2 (Secondary)** pickers (including base and `+` upgrades); **Hidden Heroes** auto-display their fixed traits, and saved/exported builds preserve them.

---

## v1.0 — LunaV2.1 Wiki Launch & Drop Fixes

### Areas, Raids & Bestiary
- **28 Areas & Raids:** Full coverage of **13 Dungeons** and **15 Raids** with enemy pools, bosses, party sizes, unlock requirements, and room search drops—including endgame rosters for **Snake Pits** and **Metropolis bathed in Yellow**, plus all **7 one-time Epic Raids** tagged with `1× Clear` warnings and filter tabs.
- **175 Monsters & 28 Bosses:** Complete bestiary with stats, active/passive skills, drop tables, spawn locations, and clickable inline drop chips inside every area page. Marked **Cthulhu** and **Father Dagon** as bosses on their raid pages.
- **Church of the False God Epic Raid:** Completed all 8 Gnostic foes—5 Wave 1 Heralds (**Herald Yao**, **Herald Athoth**, **Herald Eloaios**, **Herald Astaphaios**, **Herald Adonin**) and 3 Wave 2 bosses (**Herald Sabbataios**, **Herald Sabaoth**, **Yaldabaoth, The Demiurge**)—with all 8 guaranteed 100% drops (**Serpent Fleece**, **Serpent Wraps**, **Serpent Maw**, **Serpent Eye**, **Serpent Scales**, **Serpent Flame**, **Serpent Tongue**, **Promotion Scroll**).

### Accurate Drop Tables & Non-Drop Sources
- **True 1,000-Point Drop Odds:** Recalculated all 175 monster drop tables on the game's real fixed 1,000-point roll instead of normalizing to 100%—fixing inflated percentages (e.g., **Stone Shaman**'s **Kindlequartz** from `100.0%` to `0.4%`) and showing exact sub-1% rates (`0.125%`, `0.05%`, `0.01%`).
- **Split Multi-Quantity Tiers & Independent Rolls:** Monsters dropping the same item in multiple stack sizes (**Slime**, **Slime King**, **Electric/Fire/Frozen/Void Slime**, **Dreamwrought Swarm**) list each tier separately (`1×`, `2×`, `3×`). All 6 **Sunken Monolith** / **Sorrowful Seas** enemies (**Deep Caller**, **Deep Cultist**, **Deep Protector**, **Deep Villager**, **Priest of Dagon**, **Star Spawn**) show independent rolls and `1–3×` quantities for **Seaworn Silk** and **Petrified Wood**.
- **Promotion Rune & Fixed Boss Drops:** Lists all 4 **Promotion Rune** sources: **Cthulhu, The Great Old One** (`100.0%`, 2× in **Sorrowful Seas**), **Yaldabaoth, The Demiurge** (`100.0%`, 1× in **Church of the False God**), **Father Dagon** (`10.0%`, 1× in **The Sunken Monolith**), and the **Free Starter Pack** (1×). Fixed boss drops for **Cthulhu**, **Father Dagon** (**Dagon's Essence** 1–3× at 75.0%), **Legate Hadrian** (**Evo-21 Vial** and **Evo-23 Vial** both 100.0%), and **Smoldering Titan** (**Infernite** 100.0%, **Fiery Core** 12.5%).
- **Metropolis & Snake Pits Drops:** Added drop tables for all 9 regular **Metropolis bathed in Yellow** enemies (**Civilian A/B/C**, **Gunman**, **Hitman**, **Man-Made Dragon**, **Militia**, **Poet in Yellow**, **Prisoner**), bonus **Unobtainium** (1–2×) rolls on **The Keeper**, **Large Metal Monstrosity**, and **Man Devourer**, missing boss drops (**Keeper's Skull**, **Hand Grenade**, **Man Eater**), and **Snake Pits** serpent drops (**Serpent Scales**, **Serpent Meat**).
- **Room Search, Events, Overflow & Shop Badges:** Added **Frostbite Peaks** `3×` room-search bundles alongside `1×` loose finds, labeled event-only **Black Ooze** drops (`Event condition only (20%)`), flagged overflow-blocked drops (`0.0%`, `Unreachable (game drop-table overflow)`—e.g., **World Devourer**, **Gold Snake**, **Dreamwrought Swarm**), and added **STARTER PACK**, **REDEEM CODE**, and **SHOP IAP** badges for **Evo-23 Vial**, **Intercession**, **Dreamcatcher**, and **Serpent Staff**.

### Classes, Items, Systems & Navigation
- **182 Standard Classes & 12 Hidden Heroes:** Collapsible T1–T10 branch trees (Footman, Apprentice, Archer, Rogue, Outlander) with the T9 → T10 Promotion Rune tree, Plus1–Plus5 ascension ranks, **Show All Skills** toggle, and Hidden Heroes integrated as the 6th branch tab with spoiler-safe unlock gating.
- **735 Browsable Items & Farming Links:** RPG tabs (**All**, **Weapon**, **Armor**, **Accessory**, **Consumable**, **Evo Vial**, **Material**) with sub-filters (Weapon types, Armor classes, Consumable types), **Drops In**, **Dropped By**, **Farm Ingredients In**, and inline recipe drop links (non-inventory HQ Upgrades and XP Books excluded).
- **Pets, Doctrines, Achievements & Statuses:** **24 Pets** across 8 families (egg sources, hatch rates, guaranteed first-ability pool badges), **8 Ascension Doctrines** (40 abilities, costs, tiers, max-level scaling), **68 Achievements** with gem rewards, and **37 Toxicology Status Effects** in authoritative order.
- **Instant Landing & Cross-Links:** Opens straight into **Changelog** pinned at the top of the left sidebar with **Global Search**, seamless cross-links across every entity, and footer credits with the **Mod Discord** link.
