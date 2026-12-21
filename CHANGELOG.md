# Changelog — Idle Guild Master LunaV2.1 Wiki

> **Links & Credits**
> - **LunaV2.1 Mod by:** LordKango — [Join the Mod Discord](https://discord.gg/QX7DCdetn)
> - **Wiki by:** Lantis

---

## Update (v1.0.10) — Skills-First Drawers, Cleaner Achievements & Pet Card Summaries
- **Skills First in Hero Drawers:** Moved the **Skills** section immediately below the description (and T9 → T10 Promotion Rune / Unlock block) in both standard Class and Hidden Hero detail drawers, above Ascensions, Base Stats, and Equipment Rules.
- **Simplified Achievements:** Merged Vanilla, Luna Boss, and Luna Area achievements into a single **General (56)** category alongside **Hidden Hero (12)**, and removed raw internal achievement codes under each title.
- **Focused Default Filters:** Moved the `All` filter to the last position across Classes, Areas & Enemies (defaults to Dungeons), Achievements (defaults to General), Status Effects (defaults to Buff), and Pets (defaults to Avian), while keeping `All` first and default in Items & Recipes.
- **Pet Card Skill Summaries:** Added a compact 1–2 line summary of each pet's guaranteed first-slot ability right on its card and cleaned up raw placeholder text.

---

## Update (v1.0.9) — Hidden Heroes Open Reference & Exact Unlock Conditions
- **Always-Visible Hidden Heroes:** All 12 Hidden Heroes now show their real names, sprites, titles, base stats, fixed traits, equipment rules, active/passive skills, and **Plus1–Plus5** ascension tables by default, and are always searchable in Global Quick Search.
- **Exact Unlock Conditions Behind Spoiler Gate:** Only the exact trigger conditions (area progress, party/gear/status thresholds, spawn chances, and clickable area/enemy links) stay behind the session unlock phrase; clues remain visible while locked.

---

## Update (v1.0.8) — Cleaner Item Cards & Navigation
- **Simplified Item Cards:** Item cards now display all stats as compact inline pills (e.g., `CON 15`, `DEX 45`, `HP 310`, `DEF 16`) with short special effects directly below, while removing noisy `Craft`, `Drop`, and `Mat` badges (keeping the subtle `Ultra Rare` badge).
- **Streamlined Navigation:** Removed the **HQ Upgrades** section from navigation and quick search to keep the wiki focused on combat and progression reference.

---

## Update (v1.0.7) — Items & Recipes UX Polish
- **Clickable Drop Location Links:** Every enemy drop row now highlights each drop location as a clickable gold pill (e.g., `The Sunken Monolith (Raid) →`) that jumps straight to that area and enemy, and dungeon/raid drop rows include a clear `→` link cue.
- **Inline Weapon & Armor Type Chips:** Selecting **Weapon** now reveals inline **Bow / Axe / Staff / Dagger / Sword** chips with item counts, and selecting **Armor** reveals **Light Armor / Medium Armor / Heavy Armor** chips.
- **Cleaner Filter Bar:** Removed the redundant `Source` filter row and hid the slot dropdown whenever inline sub-category chips or single-slot categories are active.

---

## Update (v1.0.6) — Gear Passives & Procs, Searchable Gear Picker & Hero Traits
- **Real Item Passives & Status Procs:** Wired combat passives and status triggers across weapons, armor, and accessories—including on-hit status procs, when-hit/dodge triggers, retaliation damage, attack-speed extra attacks, end-of-turn item actions, resurrection amulets, and unique weapon/armor hooks. Only summon-dependent or save-stacking gimmicks remain labeled as simplified.
- **Searchable Gear Picker:** Replaced the plain gear dropdowns with a fast searchable modal for Weapons, Armor, and Accessories. Filter by item name, stats, or effect text, and view each item's **sprite, basic stats, and short description/effects** before equipping, plus a compact summary under every equipped slot.
- **Hero Traits:** Added **Trait 1 (Primary)** and **Trait 2 (Secondary)** pickers to every hero card (including all base and `+` upgrade traits), updating live stats and combat behavior right away. **Hidden Heroes** automatically display their fixed traits, and **Save Setup** / Build JSON persist your selected traits cleanly.

---

## Update (v1.0.5) — Full Endgame Hero Skills, Status Effects & Saved Playground Setups
- **Real Skills for All 72 Endgame Heroes:** Replaced placeholder fallbacks across all **60 Tier 9/10 classes** and **12 Hidden Heroes** with their actual active and passive mechanics (multi-target & distinct-target AoE, multi-hit bursts, conditional debuffs, heals/shields/revives, counterattacks, darkness scaling, and rank-scaled Hidden Hero abilities). Only persistent minion summons remain noted as simplified.
- **Full Status Effect Engine & Visual Pills:** All 37 combat status effects now apply, stack/refresh, trigger their mechanical effects (including Bleed armor shred, Ablaze/Entangle/Frozen/Terrify/Leech DoTs, Thorns backlash, Sleep wake checks, Bloodlust-to-Tired expiry, Exalt/Delirium/Sinister Curse modifiers, and cleansing), and display as icon pills with stacks/turns on party & enemy status cards above the combat log.
- **Save Setup & Clear Log:** Added **Save Setup** (persists your party, gear, doctrines, pets, enemies, darkness, and seed in browser storage and auto-restores on reload), **Clear Saved / Reset**, and **Clear Log** buttons to the Playground.

---

## Update (v1.0.4) — Endgame Build Planner, Doctrine Picker & Combat Playground
- **New Playground Sandbox:** Added an interactive **Playground** tab where you can assemble a party of 1–4 endgame heroes (**Tier 9** & **Tier 10** classes, plus **Hidden Heroes** once unlocked) and test them against 1–4 enemies or any **Dungeon / Raid** wave preset with adjustable Darkness.
- **Interactive Doctrine Skill-Point Picker & Dual Doctrines:** Allocate Doctrine points directly across individual Doctrine abilities (`+`/`−`, **Max Preset**, and **Reset**) using your hero's real level-based point budget. **Tier 10** classes and **Lv.50+ Hidden Heroes** unlock **2 distinct Doctrine slots** sharing the same point pool, while **Tier 9** and lower-level Hidden Heroes use 1 slot.
- **Live Stat & EHP Calculator:** Equip class-compatible weapons, armor, accessories, and pets (with trait level scaling) alongside level and ascension sliders to inspect exact HP, physical/magic damage ranges, PDef/MDef mitigation, Crit, Dodge/Hit, Mana/turn, Threat, and Physical/Magic EHP in real time.
- **Combat Simulator & Shareable Builds:** Run **1× Turn-by-Turn Combat Logs** and **100× Batch Win-Rate Simulations** (showing win %, average turns, damage dealt/taken, and per-hero survival %), and share or load party setups via **Import / Export Build**. Any unique skills or passives not yet individually modeled are clearly badged in the stat sheet and combat log.

---

## Update (v1.0.3) — Accurate Drop Rates, Multi-Qty Tiers & Metropolis Drops
- **True Drop-Table Odds (Out of 1,000):** Recalculated all 175 monster drop tables using the game's real fixed 1,000-point cumulative roll instead of re-normalizing totals to 100%, correcting inflated percentages (such as **Stone Shaman**'s **Kindlequartz** from `100.0%` to `0.4%`) and showing exact sub-1% rates (e.g., `0.125%`, `0.05%`, `0.01%`).
- **Split Multi-Quantity Drop Tiers:** Monsters that drop the same item at multiple stack sizes—such as **Slime**, **Slime King**, **Electric/Fire/Frozen/Void Slime**, and **Dreamwrought Swarm**—now list each quantity tier separately with its true chance (e.g., `1×`, `2×`, `3×` instead of a merged range).
- **Metropolis Mobs & Boss Bonus Rolls:** Added drop tables for all 9 regular **Metropolis bathed in Yellow** enemies (**Civilian A/B/C**, **Gunman**, **Hitman**, **Man-Made Dragon**, **Militia**, **Poet in Yellow**, **Prisoner**) and added the separate bonus **Unobtainium** (1–2×) roll to **The Keeper**, **Large Metal Monstrosity**, and **Man Devourer**.
- **Independent Deep / Dagon Drop Tables:** Fixed all 6 **Sunken Monolith** / **Sorrowful Seas** enemies (**Deep Caller**, **Deep Cultist**, **Deep Protector**, **Deep Villager**, **Priest of Dagon**, **Star Spawn**) to display independent drop rolls and `1–3×` quantities for **Seaworn Silk** and **Petrified Wood**.
- **Room Search Bundles & Overflow / Event Labels:** Added **Frostbite Peaks** `3×` room-search bundle drops alongside `1×` loose finds, clearly marked event-conditional **Black Ooze** drops (`Event condition only (20%)`), and flagged items blocked by the game's own drop-table overflow (`0.0%`, `Unreachable (game drop-table overflow)`—e.g., **World Devourer**, **Gold Snake**, **Dreamwrought Swarm**).

---

## Update (v1.0.2) — Missing Drops, Promotion Rune & Shop Sources
- **Complete Promotion Rune Sources:** Updated **Promotion Rune** to list all 4 ways to get it: **Cthulhu, The Great Old One** (`100.0%`, 2× in **Sorrowful Seas**), **Yaldabaoth, The Demiurge** (`100.0%`, 1× in **Church of the False God**), **Father Dagon** (`10.0%`, 1× in **The Sunken Monolith**), and the **Free Starter Pack** (1× one-time claim in Shop).
- **Accurate Boss Drop Rates & Missing Drops Added:** Fixed guaranteed and independent boss drops for **Cthulhu**, **Father Dagon** (**Dagon's Essence** 1–3× at 75.0%), **Legate Hadrian** (**Evo-21 Vial** and **Evo-23 Vial** both 100.0%), and **Smoldering Titan** (**Infernite** 100.0%, **Fiery Core** 12.5%). Added missing **Metropolis bathed in Yellow** boss drops (**Unobtainium**, **Keeper's Skull**, **Hand Grenade**, **Man Eater**) and **Snake Pits** serpent drops (**Serpent Scales**, **Serpent Meat**).
- **Boss Labels & Non-Drop Sources:** Marked **Cthulhu** and **Father Dagon** as bosses on their raid pages, and added clean **STARTER PACK**, **REDEEM CODE**, and **SHOP IAP** source badges for items such as **Evo-23 Vial**, **Intercession**, **Dreamcatcher**, and **Serpent Staff**.

---

## Update (v1.0.1) — Church of the False God Epic Raid Roster & Drops
- **Church of the False God Epic Raid Completed:** Added all 8 Gnostic foes—5 Wave 1 Heralds (**Herald Yao**, **Herald Athoth**, **Herald Eloaios**, **Herald Astaphaios**, **Herald Adonin**) and 3 Wave 2 bosses (**Herald Sabbataios**, **Herald Sabaoth**, and **Yaldabaoth, The Demiurge**)—to the raid page and Bestiary.
- **Guaranteed Gnostic Drops Linked:** Wired all 8 guaranteed 100% drops (**Serpent Fleece**, **Serpent Wraps**, **Serpent Maw**, **Serpent Eye**, **Serpent Scales**, **Serpent Flame**, **Serpent Tongue**, and **Promotion Scroll**) across the raid page, monster entries, and item pages.

---

## First Release (v1.0) — LunaV2.1 Wiki Launch

**v1.0** launches a complete, interconnected **Idle Guild Master — LunaV2.1** reference where every item, monster, area, class, and pet links directly together.

### Areas, Raids & Bestiary
- **28 Areas & Raids:** Full coverage of all **13 Dungeons** and **15 Raids** with enemy pools, bosses, party sizes, unlock requirements, and room search drops—including complete endgame rosters for **Snake Pits** and **Metropolis bathed in Yellow**.
- **7 One-Time Epic Raids Clearly Tagged:** All 7 one-time **Epic Raids** are tagged with a **`1× Clear`** warning banner and filter tab across Areas & Raids, monster locations, and item drop paths so you always know which raids cannot be rerun once cleared.
- **175 Monsters & 28 Bosses:** Complete bestiary with full stats, active and passive skills, drop tables, spawn locations, and clickable inline drop chips right inside every Dungeon and Raid page.

### Classes & Hidden Heroes
- **182 Standard Classes (T1–T10):** Interactive collapsible branch trees for Footman, Apprentice, Archer, Rogue, and Outlander, including the full **Tier 9 → Tier 10 Promotion Rune** tree, ascension ranks (Plus 1–Plus 5), and a **Show All Skills** quick-preview toggle.
- **12 Hidden Heroes (Spoiler-Safe):** Moved into Classes as the 6th branch tab so all playable heroes live in one place. Each Hidden Hero page shows the official in-game **Clue**, **Unlock Area**, and **Hidden Boss Encounter** by default, while keeping the true unlock requirement hidden behind an optional password-gated spoiler lock.

### Items, Crafting & Farming
- **735 Browsable Items:** Organized into clean RPG tabs (**All**, **Weapon**, **Armor**, **Accessory**, **Consumable**, **Evo Vial**, **Material**) with contextual sub-filters for **Weapon** types (Sword, Axe, Dagger, Staff, Bow), **Armor** classes (Heavy, Medium, Light), and **Consumables** (Food, Potion, Egg, Other).
- **Complete Farming & Recipe Links:** Every item page now shows **Drops In** (Dungeons/Raids), **Dropped By** (monsters with drop rates and location badges), **Farm Ingredients In** (single-dungeon farming shortcuts for crafted gear), and inline `Dropped by Monster in Dungeon` links inside every crafting recipe.
- **Cleaner Catalog:** Removed non-inventory Headquarters Upgrades and internal XP Books from the browsable items list and search so browsing gear and materials stays focused.

### Pets, Doctrines, Achievements & Status Effects
- **24 Pets Across 8 Families:** Dedicated pet pages with clickable egg sources, hatch rates, ability slots, and **Guaranteed First Ability Pool** badges directly in the Pets list.
- **8 Ascension Doctrines:** Full Doctrine trees with all 40 abilities, point costs, tiers, and max-level scaling.
- **68 Achievements:** Unified **All / General / Hidden Hero** view with unlock conditions and gem rewards.
- **37 Toxicology Status Effects:** Authoritative in-game Toxicology order with icons, Buff/Debuff/Stackable/Persists tags, and full mechanical explanations.

### Navigation & Polish
- **Streamlined Sidebar & Instant Landing:** Removed the extra Overview dashboard so the wiki opens straight into **Changelog** (`Wiki Changelog` and `Game Changelog` tabs) pinned at the top of the left sidebar.
- **Global Search & Clickable Cross-Links:** Search across every category from the top bar and jump seamlessly between items, recipes, monsters, areas, classes, and pets, plus updated footer credits and a direct **Mod Discord** link.
