// ============================================================================
// IGM Luna Wiki — #/playground Build Planner & Combat Simulator MVP
// Adapted to mount into #lw-main using data/wiki_data.json (via store),
// window.isSpoilerUnlocked(), and Obsidian/Slate + Gold/Amber theme.
// ============================================================================

// Host bridge (store / wiki_data.json + DOM & formatting helpers)
let db = null;
let byId = {
  hero: new Map(),
  hidden: new Map(),
  item: new Map(),
  enemy: new Map(),
  dungeon: new Map(),
  pet: new Map(),
};
let pgMountEl = null;
let pgStoreRef = null;
let pgDataPromise = null;

function $(id) {
  return document.getElementById(id);
}

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function imgTag(src, alt, cls = '') {
  if (!src) return '';
  return `<img class="${esc(cls)}" src="${esc(src)}" alt="${esc(alt || '')}" loading="lazy">`;
}

function setActiveNav() {
  // Handled by js/router.js
}

const footer = '';

function isSpoilerUnlocked() {
  return typeof window !== 'undefined' && typeof window.isSpoilerUnlocked === 'function'
    ? Boolean(window.isSpoilerUnlocked())
    : false;
}

function isPlaygroundHiddenEnabled() {
  if (typeof window !== 'undefined' && typeof window.PLAYGROUND_HIDDEN_HEROES_OPEN === 'boolean') {
    return window.PLAYGROUND_HIDDEN_HEROES_OPEN || isSpoilerUnlocked();
  }
  return true;
}

function pgSyncStore(storeOrRaw) {
  const src = storeOrRaw || (typeof window !== 'undefined' ? window.LW_STORE : null);
  if (!src) return false;
  pgStoreRef = src;
  db = src;
  byId = {
    hero: src.heroById instanceof Map ? src.heroById : new Map((src.heroes || []).map(h => [h.id, h])),
    hidden: src.hiddenById instanceof Map ? src.hiddenById : new Map((src.hiddenHeroes || []).map(h => [h.id, h])),
    item: src.itemById instanceof Map ? src.itemById : new Map((src.items || []).map(i => [i.id, i])),
    enemy: src.enemyById instanceof Map ? src.enemyById : new Map((src.enemies || []).map(e => [e.id, e])),
    dungeon: src.dungeonById instanceof Map ? src.dungeonById : new Map((src.dungeons || []).map(d => [d.id, d])),
    pet: src.petById instanceof Map ? src.petById : new Map((src.pets || []).map(p => [p.id, p])),
  };
  return true;
}

function visibleItems() {
  if (pgStoreRef && Array.isArray(pgStoreRef.visibleItems)) return pgStoreRef.visibleItems;
  return (db?.items || []).filter(it => it && it.category !== 'Upgrade' && !(typeof it.id === 'string' && it.id.startsWith('XPBook')));
}

function pgEnsureData(storeArg) {
  if (pgSyncStore(storeArg)) return Promise.resolve(true);
  if (db) return Promise.resolve(true);
  if (!pgDataPromise) {
    pgDataPromise = fetch('data/wiki_data.json')
      .then(r => {
        if (!r.ok) throw new Error(`Failed to load wiki_data.json (HTTP ${r.status})`);
        return r.json();
      })
      .then(raw => {
        pgSyncStore(raw);
        return true;
      });
  }
  return pgDataPromise;
}

// ----------------------------------------------------------------------------
// SECTION 1: STATE, CONSTANTS, STYLES & DATA HELPERS
// ----------------------------------------------------------------------------

const PG_WEAPON_RULES = {
  Sword:  { con: 1, int: 0, dex: 0, delta: 0.15, isMagic: false, isRanged: false },
  Axe:    { con: 1, int: 1, dex: 0, delta: 0.20, isMagic: false, isRanged: false },
  Bow:    { con: 0, int: 0, dex: 1, delta: 0.10, isMagic: false, isRanged: true  },
  Dagger: { con: 1, int: 0, dex: 1, delta: 0.25, isMagic: false, isRanged: false },
  Staff:  { con: 0, int: 1, dex: 0, delta: 0.05, isMagic: true,  isRanged: true  }
};

const PG_WEAPON_TYPE_MAP = {
  SWORD: 'Sword', AXE: 'Axe', BOW: 'Bow', DAGGER: 'Dagger', STAFF: 'Staff', NONE: 'None'
};

const PG_ARMOR_TYPE_MAP = {
  'HEAVY ARMOR': 'Heavy Armor', 'MEDIUM ARMOR': 'Medium Armor', 'LIGHT ARMOR': 'Light Armor', NONE: 'None'
};

const PG_MAX_ENEMIES = 8;
const PG_TESTING_DUMMY_ID = '__TESTING_DUMMY__';
const PG_TESTING_DUMMY_DEF = {
  id: PG_TESTING_DUMMY_ID,
  name: 'Testing Dummy',
  sprite: '',
  isBoss: false,
  isDummy: true,
  stats: {
    maxHp: 1000000,
    constitution: 10,
    dexterity: 1,
    intelligence: 1,
    defense: 0,
    magicDefense: 0,
    minDamage: 1,
    maxDamage: 1,
    isMagic: false,
    threat: 1,
    immunityToStatus: 0,
    regeneration: 0
  }
};

function pgIsValidEnemyId(id) {
  return id === PG_TESTING_DUMMY_ID || byId.enemy.has(id);
}

function pgGetEnemyEntry(id) {
  return id === PG_TESTING_DUMMY_ID ? PG_TESTING_DUMMY_DEF : (byId.enemy.get(id) || null);
}

const PG_PET_TRAITS = {
  HEALER:       { name: 'Healer',       desc: 'Heals lowest-HP ally for 1 + 0.2 × Lv once per turn' },
  FIGHTER:      { name: 'Fighter',      desc: 'Strikes a random enemy for 1 + 0.5 × Lv phys dmg once per turn' },
  BARRIER:      { name: 'Protective',   desc: 'Reduces incoming damage to party by round(1 + 0.1 × Lv) flat DR' },
  LIFESTEAL:    { name: 'Bloodthirsty', desc: '+0.15% × Lv lifesteal for party' },
  REGENERATION: { name: 'Soothing',     desc: 'Restores round(1 + 0.3 × Lv) HP to party once per turn' },
  SAVAGE:       { name: 'Savage',       desc: 'Critical hits: 0.3% × Lv chance for a Devastating Hit (squares crit multiplier)' },
  BRIGHT:       { name: 'Bright',       desc: 'Reduces area darkness by round(1 + 0.5 × Lv) once for party' },
  DECOY:        { name: 'Decoy',        desc: 'Threat-weighted (0.01 × Lv) chance to intercept an enemy attack on the party' }
};

function pgNormalizePartyPet(rawState, rawHeroes) {
  const validPetId = (v) => (typeof v === 'string' && v && (!byId.pet.size || byId.pet.has(v))) ? v : '';
  const validPetTrait = (v) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(PG_PET_TRAITS, v)) ? v : '';
  const clampLv = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(1, Math.min(100, Math.trunc(n))) : 50;
  };
  let src = rawState && typeof rawState === 'object' ? rawState : {};
  const hasTopPetField = Object.prototype.hasOwnProperty.call(src, 'petId');
  if (!hasTopPetField && Array.isArray(rawHeroes)) {
    const priorHero = rawHeroes.find(h => h && typeof h === 'object' && validPetId(h.petId));
    if (priorHero) src = priorHero;
  }
  const petId = validPetId(src.petId);
  return {
    petId,
    petLevel: clampLv(src.petLevel),
    petTrait1: petId ? validPetTrait(src.petTrait1) : '',
    petTrait2: petId ? validPetTrait(src.petTrait2) : ''
  };
}

function pgBuildPartyPetSpec(petCfg) {
  if (!petCfg || !petCfg.petId) return null;
  const pet = byId.pet.get(petCfg.petId);
  if (!pet) return null;
  const level = Math.max(1, Math.min(100, Number(petCfg.petLevel) || 50));
  const traits = [];
  if (petCfg.petTrait1 && PG_PET_TRAITS[petCfg.petTrait1]) traits.push({ id: petCfg.petTrait1, lv: level });
  const trait2Lv = level - 20;
  if (trait2Lv > 0 && petCfg.petTrait2 && PG_PET_TRAITS[petCfg.petTrait2]) traits.push({ id: petCfg.petTrait2, lv: trait2Lv });
  let darknessReduction = 0, lifesteal = 0, savageChance = 0, barrier = 0;
  for (const pt of traits) {
    if (pt.id === 'BRIGHT') darknessReduction += Math.round(1 + 0.5 * pt.lv);
    if (pt.id === 'LIFESTEAL') lifesteal += 0.0015 * pt.lv;
    if (pt.id === 'SAVAGE') savageChance = Math.min(1.0, Math.max(savageChance, 0.003 * pt.lv));
    if (pt.id === 'BARRIER') barrier += Math.round(1 + 0.1 * pt.lv);
  }
  return {
    pet,
    petId: pet.id,
    name: pet.name,
    sprite: pet.sprite,
    level,
    traits,
    darknessReduction,
    lifesteal,
    savageChance,
    barrier
  };
}

const PG_DOCTRINE_STAT_MAP = {
  IMPROVED_HEALTH:         { stat: 'maxHp' },
  EXALTED_HEALTH:          { stat: 'maxHp' },
  IMPROVED_CONSTITUTION:   { stat: 'constitution' },
  EXALTED_CONSTITUTION:    { stat: 'constitution' },
  IMPROVED_DEXTERITY:      { stat: 'dexterity' },
  EXALTED_DEXTERITY:       { stat: 'dexterity' },
  IMPROVED_INTELLIGENCE:   { stat: 'intelligence' },
  EXALTED_INTELLIGENCE:    { stat: 'intelligence' },
  EXALTED_MANA:            { stat: 'manaRegen' },
  TROLL_RESISTANCE:        { stat: 'defense' },
  WARLOCK_RESILIENCE:      { stat: 'magicDefense' },
  MANIFEST_DANGER:         { stat: 'threat' },
  EXPOSE_WEAKNESS:         { stat: 'criticalChance', scale: 0.01 },
  EXPLOIT_WEAKNESS:        { stat: 'criticalDamage', scale: 0.01 },
  EPHEMERAL_PRESENCE:      { stat: 'flatDodge', scale: 0.01 },
  SERVUS_SANGUINIS:        { stat: 'lifesteal', scale: 0.01 },
  SELFLESS_SPIRIT:         { stat: 'healingModifier', scale: 0.01 },
  IMPENETRABLE_WILLPOWER:  { stat: 'immunityToStatus', scale: 0.01 },
  TACTICAL_KNOWLEDGE:      { stat: 'armorIgnore', scale: 0.01 },
  LIGHTNING_SPEED:         { stat: 'attackSpeed' }
};

const PG_DOCTRINE_SPECIAL_SCRIPTED = new Set([
  'LORE_MASTER', 'RAGEBOUND', 'EYE_FOR_AN_EYE', 'BEAT_THE_ODDS'
]);

// Verified LunaV2.1 PotionDrinkerType.java (04b L1779-1916) & Adventurer.calculateMaxPotions (04a L6321-6327)
// Order: [CON, DEX, INT, HP, PDef, MDef, Precision(Crit), Viciousness(CritDmg), Darkness, Immunity, Agility(Dodge)]
const PG_POTION_STEP = 1 / 35;
function pgUtilsRound(x) {
  return Math.floor(Number(x) + 1e-4);
}
const PG_POTION_DRINKER_TYPES = {
  NONE:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  WARRIOR: [9, 3, 1, 10, 5, 5, 2, 2, 3, 15, 3],
  ARCHER:  [4, 10, 4, 5, 3, 3, 6, 6, 4, 3, 6],
  THIEF:   [7, 7, 4, 5, 3, 3, 8, 4, 6, 1, 6],
  MAGE:    [3, 3, 14, 3, 1, 5, 2, 6, 4, 10, 3]
};

function pgComputeFullPotions(drinkerType, maxLevel, ascended) {
  const key = (drinkerType && PG_POTION_DRINKER_TYPES[drinkerType]) ? drinkerType : 'NONE';
  const coeff = PG_POTION_DRINKER_TYPES[key];
  const ml = Number(maxLevel || 45);
  const preLv = ascended ? 45 : ml;
  const counts = coeff.map((c, i) => {
    const pre = c * preLv * PG_POTION_STEP;
    let post = 0;
    if (ascended) {
      if (i <= 3) post = c * ml * PG_POTION_STEP;
      else if (i === 4 || i === 5) post = 1.0;
      else post = c * ml * PG_POTION_STEP * 0.5;
    }
    return Math.floor(pre + post);
  });
  return {
    drinkerType: key,
    counts,
    constitution: counts[0],
    dexterity: counts[1],
    intelligence: counts[2],
    maxHp: counts[3] * 5,
    defense: counts[4],
    magicDefense: counts[5],
    critChance: counts[6] * 0.01,
    critDamage: counts[7] * 0.02,
    darknessDamageAmp: counts[8] * 0.001,
    immunityToStatus: counts[9] * 0.01,
    flatDodge: counts[10] * 0.01
  };
}

function pgFormatPotionSummary(pot) {
  if (!pot || pot.drinkerType === 'NONE') return 'No potion bonuses';
  return `+${pot.constitution} CON, +${pot.dexterity} DEX, +${pot.intelligence} INT, +${pot.maxHp} HP, +${pot.defense}/${pot.magicDefense} Def, +${Math.round(pot.critChance * 100)}% Crit, +${Math.round(pot.critDamage * 100)}% CDmg, +${Math.round(pot.flatDodge * 100)}% Dodge, +${Math.round(pot.immunityToStatus * 100)}% Imm`;
}

function pgFormatPotionTooltip(pot) {
  if (!pot || pot.drinkerType === 'NONE') return 'Full Potions: None';
  const c = pot.counts;
  return `Full Potions (${pot.drinkerType}): ` +
    `CON +${pot.constitution} (${c[0]}), DEX +${pot.dexterity} (${c[1]}), INT +${pot.intelligence} (${c[2]}), ` +
    `HP +${pot.maxHp} (${c[3]}), PDef +${pot.defense} (${c[4]}), MDef +${pot.magicDefense} (${c[5]}), ` +
    `Crit +${Math.round(pot.critChance * 100)}% (${c[6]}), Crit Dmg +${Math.round(pot.critDamage * 100)}% (${c[7]}), ` +
    `Darkness +${(pot.darknessDamageAmp * 100).toFixed(1)}%/Dark (${c[8]}), Immunity +${Math.round(pot.immunityToStatus * 100)}% (${c[9]}), ` +
    `Dodge +${Math.round(pot.flatDodge * 100)}% (${c[10]})`;
}

const PG_STORAGE_KEY = 'igm_luna_playground_setup_v1';

let pgState = null;
let pgGearPicker = null;
let pgEscBound = false;

function pgGearTraitsData() {
  return (typeof window !== 'undefined' && window.PG_GEAR_TRAITS_DATA) ? window.PG_GEAR_TRAITS_DATA : null;
}

function pgTraitById(id) {
  if (!id) return null;
  return pgGearTraitsData()?.traits?.[id] || null;
}

function pgItemFx(itemId) {
  if (!itemId) return null;
  return pgGearTraitsData()?.items?.[itemId] || null;
}

function pgHiddenFixedTraits(hero) {
  if (!hero || !hero._isHidden) return null;
  const fromData = pgGearTraitsData()?.hiddenFixedTraits?.[hero.id];
  if (fromData) return { common: fromData.common || '', rare: fromData.rare || '' };
  const t = hero.traits || {};
  return { common: t.common || '', rare: t.rare || '' };
}

function pgFormatItemStatsLine(it) {
  if (!it) return '';
  const s = it.stats || {};
  const parts = [];
  const push = (val, lbl, fmt) => {
    if (val === undefined || val === null || val === 0 || val === false) return;
    parts.push(fmt ? fmt(val) : `${val > 0 ? '+' : ''}${val} ${lbl}`);
  };
  push(s.maxHp, 'HP');
  push(s.constitution, 'CON');
  push(s.dexterity, 'DEX');
  push(s.intelligence, 'INT');
  push(s.defense, 'PDef');
  push(s.magicDefense, 'MDef');
  push(s.criticalChance, 'Crit', v => `${v > 0 ? '+' : ''}${Math.round(v * 100)}% Crit`);
  push(s.criticalDamage, 'CritDmg', v => `${v > 0 ? '+' : ''}${Math.round(v * 100)}% CritDmg`);
  push(s.flatDodgeChance, 'Dodge', v => `${v > 0 ? '+' : ''}${Math.round(v * 100)}% Dodge`);
  push(s.manaRegen, 'Mana', v => `${v > 0 ? '+' : ''}${v} Mana/t`);
  push(s.threat, 'Threat');
  push(s.defensePerThreat, 'Def/Thr');
  push(s.lifesteal, 'LS', v => `${v > 0 ? '+' : ''}${v}% LS`);
  push(s.healingModifier, 'Heal', v => `${v > 0 ? '+' : ''}${Math.round(v * 100)}% Heal`);
  push(s.immunityToStatus, 'Imm', v => `${Math.round(v * 100)}% Status Imm`);
  push(s.counterattack, 'Counter', v => `${Math.round(v * 100)}% Counter`);
  push(s.darknessReduction, 'Dark', v => `-${v} Dark`);
  push(s.darknessDamageAmplification, 'DarkDmg', v => `+${(v * 100).toFixed(1).replace(/\.0$/, '')}%×Dark`);
  push(s.regeneration, 'Regen', v => `+${v} Regen/t`);
  push(s.attackSpeed, 'ASPD', v => `+${v}% ASPD`);
  if (s.alwaysHits) parts.push('Always Hits');
  if (s.initiative) parts.push('Initiative');
  if (s.forcesMagic) parts.push('Forces Magic');
  return parts.join(' • ');
}

function pgItemEffectLine(it) {
  if (!it) return '';
  const fx = pgItemFx(it.id);
  if (fx?.summary) return fx.summary;
  if (Array.isArray(it.effects) && it.effects.length) return it.effects.join('; ');
  return it.description || '';
}

function pgSaveSetupToStorage() {
  if (!pgState) return false;
  try {
    const payload = {
      v: 2,
      heroes: pgState.heroes,
      enemies: pgState.enemies,
      petId: pgState.petId || '',
      petLevel: Number(pgState.petLevel || 50),
      petTrait1: pgState.petTrait1 || '',
      petTrait2: pgState.petTrait2 || '',
      dungeonPreset: pgState.dungeonPreset || '',
      darkness: Number(pgState.darkness || 0),
      seed: Number(pgState.seed || 1337)
    };
    localStorage.setItem(PG_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (err) {
    return false;
  }
}

function pgLoadSetupFromStorage() {
  try {
    const raw = localStorage.getItem(PG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.heroes) || !Array.isArray(parsed.enemies)) return null;
    const pet = pgNormalizePartyPet(parsed, parsed.heroes);
    const validHeroes = parsed.heroes.slice(0, 4).filter(h => h && pgFindHero(h.heroId)).map(pgNormalizeHeroSlot);
    const validEnemies = parsed.enemies.slice(0, PG_MAX_ENEMIES).filter(e => e && pgIsValidEnemyId(e.enemyId));
    if (!validHeroes.length || !validEnemies.length) return null;
    return {
      heroes: validHeroes,
      enemies: validEnemies,
      petId: pet.petId,
      petLevel: pet.petLevel,
      petTrait1: pet.petTrait1,
      petTrait2: pet.petTrait2,
      dungeonPreset: String(parsed.dungeonPreset || ''),
      darkness: Math.max(0, Math.min(100, Number(parsed.darkness) || 0)),
      seed: Number(parsed.seed) || 1337
    };
  } catch (err) {
    return null;
  }
}

function pgHasSavedSetup() {
  try { return Boolean(localStorage.getItem(PG_STORAGE_KEY)); } catch (err) { return false; }
}

function pgClearSavedSetup() {
  try { localStorage.removeItem(PG_STORAGE_KEY); } catch (err) {}
}

function pgStatusInfo(statusId) {
  if (db && Array.isArray(db.statusEffects)) {
    const found = db.statusEffects.find(s => s.id === statusId);
    if (found) return found;
  }
  const negGuess = !['REGENERATION', 'CLOAK_REGENERATION', 'RADIANT_BLESSING', 'DEFENSIVE_STANCE', 'FALSE_LIFE', 'RAGE', 'FRENZY', 'ANOINTED', 'INSPIRE', 'EXALT', 'DELIRIUM', 'SKELETON_KEY', 'BLOODLUST', 'EVASION', 'GREATER_EVASION', 'FEEBLE_TETHER'].includes(statusId);
  return {
    id: statusId,
    name: statusId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    negative: negGuess,
    stackable: statusId === 'BLEED' || statusId === 'THORNS' || statusId === 'SANGUINE_FERVOR',
    sprite: ''
  };
}

function pgStatusLabel(statusId) {
  return pgStatusInfo(statusId).name || statusId;
}

function pgIsStatusNegative(statusId) {
  return Boolean(pgStatusInfo(statusId).negative);
}

function pgIsStatusStackable(statusId) {
  return statusId === 'BLEED' || statusId === 'THORNS' || statusId === 'SANGUINE_FERVOR';
}

function pgEnsureStyles() {
  if (document.getElementById('pg-styles')) return;
  const st = document.createElement('style');
  st.id = 'pg-styles';
  st.textContent = `
    .pg-root{color:var(--text-primary)}
    .pg-root .head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:14px}
    .pg-root .head h2{margin:0;font-size:22px;font-weight:700;color:var(--text-primary);letter-spacing:-.01em}
    .pg-root .head p{margin:4px 0 0;color:var(--text-muted);font-size:13px}
    .pg-root .muted,.pg-modal-backdrop .muted{color:var(--text-muted)}
    .pg-root .empty,.pg-modal-backdrop .empty{padding:22px;text-align:center;color:var(--text-muted);font-size:13px}
    .pg-root .thumb-sm,.pg-modal-backdrop .thumb-sm{width:26px;height:26px;object-fit:contain;image-rendering:pixelated;border-radius:6px;background:var(--bg-well);border:1px solid var(--border-slate);padding:2px;flex:none}
    .pg-root .tag,.pg-modal-backdrop .tag{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:999px;background:var(--tag-craft-bg);border:1px solid rgba(73,179,145,.38);color:var(--tag-craft);white-space:nowrap}
    .pg-root .tag.gold,.pg-modal-backdrop .tag.gold{background:var(--accent-gold-dim);border-color:var(--accent-gold-line);color:var(--accent-amber)}
    .pg-root .tag.soft,.pg-modal-backdrop .tag.soft{background:var(--tag-neutral-bg);border-color:var(--border-slate);color:var(--text-secondary)}
    .pg-root .tag.boss,.pg-modal-backdrop .tag.boss{background:var(--tag-boss-bg);border-color:rgba(217,137,54,.42);color:var(--tag-boss)}
    .pg-root .stat{background:var(--bg-well);border:1px solid var(--border-slate);border-radius:9px;padding:10px 12px}
    .pg-root .stat b{display:block;font-size:15px;color:var(--accent-amber);font-variant-numeric:tabular-nums}
    .pg-root .stat span{display:block;font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-top:2px}
    .pg-root .tablewrap{overflow-x:auto;border:1px solid var(--border-slate);border-radius:10px}
    .pg-root table{width:100%;border-collapse:collapse;font-size:12.5px}
    .pg-root th,.pg-root td{padding:8px 10px;text-align:left;border-bottom:1px solid var(--border-slate)}
    .pg-root th{background:var(--bg-panel-alt);color:var(--text-muted);font-size:11px;text-transform:uppercase;letter-spacing:.06em;font-weight:600}
    .pg-root tr:last-child td{border-bottom:0}
    .pg-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px}
    .pg-card{background:var(--bg-panel);border:1px solid var(--border-slate);border-radius:13px;padding:14px}
    .pg-card h3{margin:0 0 10px;font:700 15.5px var(--font-sans);color:var(--accent-amber);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
    .pg-slot{background:var(--bg-panel-alt);border:1px solid var(--border-slate);border-radius:11px;padding:11px;margin-bottom:10px}
    .pg-slot-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
    .pg-slot-title{display:flex;align-items:center;gap:8px;font-weight:700;color:var(--text-primary)}
    .pg-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:6px}
    .pg-row3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:6px}
    .pg-field label{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.7px;color:var(--text-muted);margin-bottom:3px}
    .pg-field select,.pg-field input[type="number"],.pg-field input[type="text"],.pg-textarea{width:100%;padding:7px 9px;border-radius:8px;border:1px solid var(--border-slate);background:var(--bg-well);color:var(--text-primary);font:12px/1.3 var(--font-sans);outline:none}
    .pg-field select:focus,.pg-field input:focus,.pg-textarea:focus{border-color:var(--accent-gold)}
    .pg-field input[type="range"]{width:100%;accent-color:var(--accent-gold)}
    .pg-potion-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;padding:6px 8px;border-radius:8px;border:1px solid var(--border-slate);background:var(--bg-well)}
    .pg-potion-toggle{display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:11.5px;font-weight:700;color:var(--text-primary);white-space:nowrap}
    .pg-potion-toggle input{accent-color:var(--accent-gold);width:14px;height:14px;margin:0;cursor:pointer}
    .pg-potion-note{font-size:10.5px;color:var(--text-muted);line-height:1.3;flex:1;min-width:160px}
    .pg-head-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:flex-end}
    .pg-btn{border:1px solid var(--border-strong);background:var(--bg-hover);color:var(--text-primary);padding:6px 11px;border-radius:8px;font-size:12px;font-weight:600;transition:border-color .14s ease,background .14s ease,color .14s ease,transform .12s ease,box-shadow .14s ease}
    .pg-btn:hover{border-color:var(--accent-gold-line);background:var(--accent-gold-dim);color:var(--accent-amber)}
    .pg-btn:focus-visible{outline:2px solid var(--accent-gold);outline-offset:2px}
    .pg-btn.primary{border-color:var(--accent-gold);background:linear-gradient(135deg,#c99a38,#8f6b21);color:#0b0e14;font-weight:700}
    .pg-btn.primary:hover{filter:brightness(1.08);color:#0b0e14}
    .pg-btn.danger{border-color:rgba(217,137,54,.45);background:rgba(217,137,54,.12);color:#f0b575}
    .pg-btn.danger:hover{border-color:var(--tag-boss);background:rgba(217,137,54,.22);color:#ffd29e}
    .pg-btn.pg-btn-save{border-color:rgba(73,179,145,.75);background:rgba(73,179,145,.20);color:#aef2da;font-weight:700;padding:7px 13px;box-shadow:0 2px 10px rgba(73,179,145,.12)}
    .pg-btn.pg-btn-save:hover,.pg-btn.pg-btn-save:focus-visible{border-color:#7ce2bd;background:rgba(73,179,145,.32);color:#ecfdf5;transform:translateY(-1px)}
    .pg-btn.pg-btn-reset{border-color:rgba(229,136,74,.72);background:rgba(229,136,74,.16);color:#ffd0a6;font-weight:700;padding:7px 13px}
    .pg-btn.pg-btn-reset:hover,.pg-btn.pg-btn-reset:focus-visible{border-color:#f4a261;background:rgba(229,136,74,.28);color:#fff1e4;transform:translateY(-1px)}
    .pg-btn.pg-btn-io{border-color:rgba(148,176,220,.58);background:rgba(36,48,70,.92);color:#e5edf9;font-weight:700;padding:7px 13px}
    .pg-btn.pg-btn-io:hover,.pg-btn.pg-btn-io:focus-visible{border-color:var(--accent-gold);background:var(--accent-gold-dim);color:var(--accent-amber);transform:translateY(-1px)}
    .pg-btn.pg-btn-manual{display:inline-flex;align-items:center;gap:7px;border:1.5px solid #f0c96d;background:linear-gradient(135deg,#dfb14a 0%,#a6781f 100%);color:#0b0e14;font-size:13px;font-weight:800;letter-spacing:.01em;padding:8px 16px;border-radius:9px;box-shadow:0 0 0 1px rgba(240,201,109,.28),0 6px 18px rgba(201,154,56,.26);cursor:pointer}
    .pg-btn.pg-btn-manual:hover,.pg-btn.pg-btn-manual:focus-visible{filter:brightness(1.09);color:#05070a;border-color:#ffe08a;box-shadow:0 0 0 2px rgba(240,201,109,.38),0 8px 22px rgba(201,154,56,.34);transform:translateY(-1px)}
    .pg-btn.pg-btn-manual svg{width:15px;height:15px;flex:none}
    .pg-tip{position:relative}
    .pg-tip::after,.pg-tip::before{position:absolute;opacity:0;pointer-events:none;transition:opacity .14s ease,transform .14s ease;z-index:80}
    .pg-tip::after{content:attr(data-tip);top:calc(100% + 9px);right:0;width:max-content;max-width:250px;padding:7px 10px;border-radius:8px;background:#0b1019;border:1px solid var(--accent-gold-line);color:var(--text-primary);font:500 11.5px/1.38 var(--font-sans);text-align:left;white-space:normal;box-shadow:0 10px 24px rgba(0,0,0,.55);transform:translateY(-3px)}
    .pg-tip::before{content:'';top:calc(100% + 4px);right:14px;border:5px solid transparent;border-top:0;border-bottom-color:var(--accent-gold-line);transform:translateY(-3px)}
    .pg-tip:hover::after,.pg-tip:hover::before,.pg-tip:focus-visible::after,.pg-tip:focus-visible::before{opacity:1;transform:translateY(0)}
    .pg-manual-modal{width:min(700px,100%);max-height:84vh}
    .pg-manual-body{overflow-y:auto;padding:14px 16px 16px;display:flex;flex-direction:column;gap:12px}
    .pg-manual-intro{margin:0;font-size:12.5px;color:var(--text-secondary);line-height:1.45;padding:8px 11px;border-radius:9px;background:var(--bg-well);border:1px solid var(--border-slate)}
    .pg-manual-section{background:var(--bg-panel-alt);border:1px solid var(--border-slate);border-radius:11px;padding:11px 13px}
    .pg-manual-section h5{margin:0 0 8px;font:700 12.5px var(--font-sans);color:var(--accent-amber);text-transform:uppercase;letter-spacing:.05em}
    .pg-manual-list{display:flex;flex-direction:column;gap:7px;margin:0;padding:0;list-style:none}
    .pg-manual-list li{font-size:12.5px;line-height:1.44;color:var(--text-secondary);padding-left:10px;border-left:2px solid var(--accent-gold-line)}
    .pg-manual-list li b{color:var(--text-primary)}
    .pg-manual-list li code{font:600 11px var(--font-mono);color:var(--accent-amber);background:var(--bg-well);border:1px solid var(--border-slate);border-radius:4px;padding:1px 5px}
    .pg-manual-close{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border-radius:8px;border:1px solid var(--border-strong);background:var(--bg-hover);color:var(--text-primary);font-size:19px;line-height:1;cursor:pointer}
    .pg-manual-close:hover,.pg-manual-close:focus-visible{border-color:var(--accent-gold);background:var(--accent-gold-dim);color:var(--accent-amber)}
    .pg-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0;padding:11px 13px;background:var(--bg-panel);border:1px solid var(--border-slate);border-radius:12px}
    .pg-stats-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(265px,1fr));gap:10px;margin-top:10px}
    .pg-stat-card{background:var(--bg-panel-alt);border:1px solid var(--border-slate);border-radius:11px;padding:12px}
    .pg-stat-nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}
    .pg-mini{background:var(--bg-well);border:1px solid var(--border-slate);border-radius:7px;padding:5px 7px}
    .pg-mini span{display:block;font-size:9px;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px}
    .pg-mini b{font-size:13px;color:var(--text-primary);font-variant-numeric:tabular-nums}
    .pg-badge-fb{display:inline-block;font-size:10px;font-weight:700;padding:2px 7px;border-radius:99px;background:var(--tag-boss-bg);border:1px solid rgba(217,137,54,.45);color:#f0b575;margin:2px 3px 0 0}
    .pg-badge-ok{display:inline-block;font-size:10px;font-weight:700;padding:2px 7px;border-radius:99px;background:var(--tag-craft-bg);border:1px solid rgba(73,179,145,.42);color:#8de3c4;margin:2px 3px 0 0}
    .pg-log{max-height:420px;overflow:auto;background:var(--bg-void);border:1px solid var(--border-slate);border-radius:10px;padding:10px;font:12px/1.5 var(--font-mono)}
    .pg-log-line{padding:2px 4px;border-bottom:1px solid rgba(38,48,66,.55)}
    .pg-log-turn{color:var(--accent-amber);font-weight:700;background:var(--bg-panel);margin-top:4px;padding:3px 6px;border-radius:5px}
    .pg-log-crit{color:#f0c665}
    .pg-log-devastating{color:#ff8f5c;font-weight:700;background:rgba(217,84,48,.14);border-left:2px solid #ff7847;padding-left:6px}
    .pg-log-heal{color:#7ae0b6}
    .pg-log-dodge{color:#7db3ea}
    .pg-log-death{color:#eb9b64;font-weight:700}
    .pg-log-status{color:#c4a0f0}
    .pg-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:10px 0}
    .pg-io-box{margin-top:10px;padding:10px;background:var(--bg-panel);border:1px solid var(--border-strong);border-radius:10px}
    .pg-doc-box{margin-top:8px;padding:9px;background:var(--bg-well);border:1px solid var(--border-slate);border-radius:9px}
    .pg-doc-head{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:7px;font-size:11px;color:var(--text-secondary)}
    .pg-doc-tree-title{font-size:11px;font-weight:700;color:var(--accent-amber);margin:6px 0 4px;display:flex;justify-content:space-between;align-items:center}
    .pg-doc-nodes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .pg-doc-node{background:var(--bg-panel-alt);border:1px solid var(--border-slate);border-radius:8px;padding:6px 7px;display:flex;flex-direction:column;gap:4px}
    .pg-doc-node.active{border-color:var(--accent-gold-line);background:var(--accent-gold-dim)}
    .pg-doc-node-top{display:flex;justify-content:space-between;align-items:center;gap:5px}
    .pg-doc-node-name{font-size:11px;font-weight:700;color:var(--text-primary);display:flex;align-items:center;gap:5px;min-width:0}
    .pg-doc-ctrl{display:flex;align-items:center;gap:4px;flex:none}
    .pg-doc-ctrl button{width:22px;height:22px;padding:0;border-radius:6px;border:1px solid var(--border-strong);background:var(--bg-hover);color:var(--text-primary);font-weight:700;line-height:1}
    .pg-doc-ctrl button:hover:not(:disabled){border-color:var(--accent-gold-line);color:var(--accent-amber)}
    .pg-doc-ctrl button:disabled{opacity:.35;cursor:not-allowed}
    .pg-doc-ctrl span{min-width:26px;text-align:center;font-size:11px;font-weight:700;color:var(--accent-amber)}
    .pg-doc-desc{font-size:10px;color:var(--text-muted);line-height:1.3}
    .pg-status-row{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;min-height:18px}
    .pg-status-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 6px;border-radius:99px;font-size:10px;font-weight:700;line-height:1.2;border:1px solid var(--border-strong);background:var(--bg-hover);color:var(--text-secondary);white-space:nowrap}
    .pg-status-pill.neg{background:var(--tag-boss-bg);border-color:rgba(217,137,54,.45);color:#f0b575}
    .pg-status-pill.pos{background:var(--tag-craft-bg);border-color:rgba(73,179,145,.42);color:#8de3c4}
    .pg-status-pill.hist{opacity:.72;border-style:dashed}
    .pg-status-pill img{width:14px;height:14px;object-fit:contain;image-rendering:pixelated;border-radius:3px}
    .pg-battle-units{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0 12px}
    .pg-unit-group-title{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--text-muted);margin:0 0 6px}
    .pg-unit-card{background:var(--bg-panel-alt);border:1px solid var(--border-slate);border-radius:10px;padding:8px 10px;margin-bottom:7px}
    .pg-unit-card.dead{opacity:.58;border-color:rgba(217,137,54,.42)}
    .pg-unit-top{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px}
    .pg-unit-name{display:flex;align-items:center;gap:7px;font-weight:700;color:var(--text-primary);min-width:0}
    .pg-hp-bar{height:7px;background:var(--bg-well);border-radius:99px;overflow:hidden;margin-top:5px}
    .pg-hp-fill{height:100%;background:linear-gradient(90deg,#2fa86f,#63d1a9);border-radius:99px}
    .pg-hp-fill.enemy{background:linear-gradient(90deg,#b36a27,#e89b4a)}
    .pg-hp-fill.dead{width:0!important}
    .pg-toast{font-size:11px;color:#8de3c4;font-weight:650;padding:3px 8px;border-radius:99px;background:var(--tag-craft-bg);border:1px solid rgba(73,179,145,.42)}
    .pg-log-passive{color:#7db3ea}
    .pg-log-aoe{color:#f0b575}
    .pg-gear-btn{width:100%;display:flex;align-items:center;gap:7px;padding:6px 8px;border-radius:8px;border:1px solid var(--border-slate);background:var(--bg-well);color:var(--text-primary);text-align:left;cursor:pointer;min-height:36px}
    .pg-gear-btn:hover:not(:disabled){border-color:var(--accent-gold-line);background:var(--bg-hover)}
    .pg-gear-btn:disabled{opacity:.48;cursor:not-allowed}
    .pg-gear-btn-main{flex:1;min-width:0;overflow:hidden}
    .pg-gear-btn-name{display:block;font-size:12px;font-weight:650;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .pg-gear-btn img{width:22px;height:22px;object-fit:contain;image-rendering:pixelated;flex:none;border-radius:4px}
    .pg-gear-clear{padding:2px 6px;border-radius:6px;border:1px solid var(--border-strong);background:var(--bg-hover);color:var(--text-muted);font-size:10px;line-height:1.2;flex:none}
    .pg-gear-clear:hover{border-color:var(--accent-gold-line);color:var(--accent-amber)}
    .pg-gear-summary{font-size:10px;line-height:1.3;color:var(--text-muted);margin-top:3px;min-height:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .pg-gear-summary b{color:var(--accent-amber);font-weight:600}
    .pg-trait-summary{font-size:10px;color:var(--text-secondary);background:var(--bg-well);border:1px solid var(--border-slate);border-radius:7px;padding:4px 7px;margin-top:5px;line-height:1.35}
    .pg-modal-backdrop{position:fixed;inset:0;z-index:999;background:rgba(4,7,12,.82);display:flex;align-items:center;justify-content:center;padding:14px;backdrop-filter:blur(2px)}
    .pg-modal{width:min(680px,100%);max-height:86vh;display:flex;flex-direction:column;background:var(--bg-panel);border:1px solid var(--border-strong);border-radius:14px;box-shadow:var(--shadow-pop);overflow:hidden}
    .pg-modal-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-bottom:1px solid var(--border-slate);background:var(--bg-panel-alt)}
    .pg-modal-head h4{margin:0;font:700 15.5px var(--font-sans);color:var(--accent-amber)}
    .pg-modal-search-wrap{padding:10px 14px;border-bottom:1px solid var(--border-slate);background:var(--bg-panel-alt)}
    .pg-modal-search{width:100%;padding:8px 11px;border-radius:9px;border:1px solid var(--border-strong);background:var(--bg-well);color:var(--text-primary);font:13px/1.3 var(--font-sans);outline:none}
    .pg-modal-search:focus{border-color:var(--accent-gold)}
    .pg-gear-list{overflow-y:auto;padding:8px 12px 12px;display:flex;flex-direction:column;gap:6px;max-height:60vh}
    .pg-gear-opt{display:flex;align-items:flex-start;gap:10px;width:100%;text-align:left;padding:8px 10px;border-radius:10px;border:1px solid var(--border-slate);background:var(--bg-panel-alt);color:var(--text-primary);cursor:pointer}
    .pg-gear-opt:hover{border-color:var(--accent-gold-line);background:var(--bg-hover)}
    .pg-gear-opt.selected{border-color:var(--accent-gold);background:var(--accent-gold-dim)}
    .pg-gear-opt img{width:34px;height:34px;object-fit:contain;image-rendering:pixelated;flex:none;background:var(--bg-well);border:1px solid var(--border-slate);border-radius:7px;padding:2px}
    .pg-gear-opt-body{flex:1;min-width:0}
    .pg-gear-opt-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .pg-gear-opt-top b{font-size:13px;color:var(--text-primary)}
    .pg-gear-opt-stats{font-size:11px;color:var(--accent-amber);margin-top:2px;line-height:1.3}
    .pg-gear-opt-desc{font-size:11px;color:var(--text-muted);margin-top:2px;line-height:1.32}
    .pg-enemy-grid{display:grid;grid-template-columns:1fr;gap:8px}
    .pg-enemy-grid.dense{grid-template-columns:repeat(2,minmax(0,1fr))}
    .pg-enemy-grid .pg-slot{margin-bottom:0}
    .pg-pet-card{background:var(--bg-panel-alt);border:1px solid var(--accent-gold-line);border-radius:11px;padding:11px;margin-bottom:10px}
    .pg-pet-summary{font-size:11px;color:var(--text-secondary);margin-top:6px;line-height:1.35}
    .pg-wave-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    @media(max-width:960px){.pg-grid,.pg-battle-units,.pg-enemy-grid.dense{grid-template-columns:1fr}.pg-summary{grid-template-columns:repeat(2,1fr)}.pg-doc-nodes{grid-template-columns:1fr}}
    @media(max-width:767px){.pg-btn,.pg-field select,.pg-field input[type="number"],.pg-gear-btn{min-height:44px}.pg-head-actions,.pg-bar,.pg-wave-actions,.pg-slot-head{gap:8px}.pg-row,.pg-row3{grid-template-columns:1fr}.pg-root{overflow-x:hidden}}
  `;
  document.head.appendChild(st);
}

function pgGetEligibleHeroes() {
  const std = (db?.heroes || [])
    .filter(h => h.tier === 9 || h.tier === 10)
    .map(h => ({ ...h, _isHidden: false }));
  std.sort((a, b) => (b.tier - a.tier) || String(a.branch || '').localeCompare(String(b.branch || '')) || a.name.localeCompare(b.name));
  const hid = isPlaygroundHiddenEnabled()
    ? (db?.hiddenHeroes || []).map(h => ({ ...h, tier: 10, branch: 'Hidden', _isHidden: true }))
    : [];
  return [...std, ...hid];
}

function pgFindHero(id) {
  const std = byId.hero.get(id);
  if (std && (std.tier === 9 || std.tier === 10)) return { ...std, _isHidden: false };
  if (isPlaygroundHiddenEnabled()) {
    const hid = byId.hidden.get(id);
    if (hid) return { ...hid, tier: 10, branch: 'Hidden', _isHidden: true };
  }
  return null;
}

function pgFilterGear(hero) {
  const items = visibleItems();
  const er = hero?.equipmentRules || {};
  const wType = PG_WEAPON_TYPE_MAP[String(er.weaponType || 'None').toUpperCase()] || 'None';
  const aType = PG_ARMOR_TYPE_MAP[String(er.armorType || 'None').toUpperCase()] || 'None';
  const accSlots = Number(er.accessorySlots ?? 1);
  const weapons = wType === 'None' ? [] : items.filter(x => x.category === 'Weapon' && x.slot === wType).sort((a, b) => a.name.localeCompare(b.name));
  const armors = aType === 'None' ? [] : items.filter(x => x.category === 'Armor' && x.slot === aType).sort((a, b) => a.name.localeCompare(b.name));
  const accessories = accSlots > 0 ? items.filter(x => x.category === 'Accessory').sort((a, b) => a.name.localeCompare(b.name)) : [];
  return { wType, aType, accSlots, weapons, armors, accessories };
}

function pgIsAlwaysAscended(hero) {
  return Boolean(hero && !hero._isHidden && Number(hero.tier) >= 10);
}

function pgEffectiveAscended(hero, slot) {
  if (pgIsAlwaysAscended(hero)) return true;
  return Boolean(slot?.ascended);
}

function pgCreateHeroSlot(heroId) {
  const eligible = pgGetEligibleHeroes();
  const h = (heroId && pgFindHero(heroId)) || eligible[0] || null;
  const maxLv = h?.baseStats?.maxLevel || 45;
  const fixed = pgHiddenFixedTraits(h);
  return {
    heroId: h ? h.id : '',
    level: maxLv,
    ascRank: 0,
    ascended: true,
    fullPotions: false,
    trait1: fixed ? fixed.common : '',
    trait2: fixed ? fixed.rare : '',
    weaponId: '',
    armorId: '',
    acc1Id: '',
    acc2Id: '',
    doctrines: [{ id: '', ranks: {} }, { id: '', ranks: {} }],
    docOpen: false
  };
}

function pgHasSecondDoctrineSlot(maxLevel) {
  return Number(maxLevel || 0) >= 50;
}

function pgDoctrinePointBudget(level, maxLevel) {
  const ml = Math.max(5, Number(maxLevel) || 45);
  const lv = Math.max(1, Math.min(ml, Number(level) || ml));
  const progress = Math.floor((ml - 5) * 0.5 * (ml / 5)) + lv;
  return Math.floor(progress / 15) + 3;
}

function pgDoctrineTreeById(treeId) {
  return (db?.doctrine?.trees || []).find(t => t.id === treeId) || null;
}

function pgMaxPresetRanks(treeId, availablePoints) {
  const tree = pgDoctrineTreeById(treeId);
  if (!tree) return {};
  const ranks = {};
  let rem = Math.max(0, Number(availablePoints || 0));
  const ordered = (tree.abilities || []).slice().sort((a, b) => (a.tier || 1) - (b.tier || 1) || (a.pointCost || 1) - (b.pointCost || 1));
  for (const ab of ordered) {
    const cost = Math.max(1, Number(ab.pointCost || 1));
    const maxR = Math.max(1, Number(ab.maxLevel || 1));
    const canBuy = Math.min(maxR, Math.floor(rem / cost));
    if (canBuy > 0) {
      ranks[ab.id] = canBuy;
      rem -= canBuy * cost;
    }
  }
  return ranks;
}

function pgNormalizeHeroSlot(raw) {
  const rawObj = (raw && typeof raw === 'object') ? raw : {};
  const base = pgCreateHeroSlot(typeof rawObj.heroId === 'string' ? rawObj.heroId : undefined);
  const hero = pgFindHero(base.heroId);
  const ascList = hero?.statGrowth?.ascensions || [];
  const rawAsc = Number(rawObj.ascRank);
  const ascRank = Number.isFinite(rawAsc) ? Math.max(0, Math.min(Math.trunc(rawAsc), ascList.length)) : 0;
  const alwaysAsc = pgIsAlwaysAscended(hero);
  const ascended = alwaysAsc
    ? true
    : (rawObj.ascended !== undefined
      ? Boolean(rawObj.ascended)
      : (hero?._isHidden ? (ascRank > 0) : true));
  const maxLv = Number((ascRank > 0 ? ascList[ascRank - 1]?.maxLevel : null) || hero?.baseStats?.maxLevel || 45);
  const rawLv = Number(rawObj.level);
  const level = Number.isFinite(rawLv) ? Math.max(1, Math.min(Math.trunc(rawLv), maxLv)) : maxLv;
  const budget = ascended ? pgDoctrinePointBudget(level, maxLv) : 0;

  let doctrines;
  if (!Array.isArray(rawObj.doctrines)) {
    const oldId = typeof rawObj.doctrineId === 'string' ? rawObj.doctrineId : '';
    doctrines = [
      { id: oldId, ranks: oldId ? pgMaxPresetRanks(oldId, budget) : {} },
      { id: '', ranks: {} }
    ];
  } else {
    doctrines = [0, 1].map(i => {
      const d = (rawObj.doctrines[i] && typeof rawObj.doctrines[i] === 'object') ? rawObj.doctrines[i] : {};
      const safeRanks = {};
      if (d.ranks && typeof d.ranks === 'object') {
        for (const [k, v] of Object.entries(d.ranks)) {
          const n = Number(v);
          if (Number.isFinite(n) && n > 0) safeRanks[String(k)] = Math.trunc(n);
        }
      }
      return { id: typeof d.id === 'string' ? d.id : '', ranks: safeRanks };
    });
  }

  const validItemId = (v) => (typeof v === 'string' && (!byId.item.size || byId.item.has(v))) ? v : '';

  const slot = {
    heroId: base.heroId,
    level,
    ascRank,
    ascended,
    fullPotions: Boolean(rawObj.fullPotions),
    trait1: '',
    trait2: '',
    weaponId: validItemId(rawObj.weaponId),
    armorId: validItemId(rawObj.armorId),
    acc1Id: validItemId(rawObj.acc1Id),
    acc2Id: validItemId(rawObj.acc2Id),
    doctrines,
    docOpen: Boolean(rawObj.docOpen)
  };

  // Backward-compatible Trait validation & Hidden Hero fixed traits
  const fixed = pgHiddenFixedTraits(hero);
  if (fixed) {
    slot.trait1 = fixed.common || '';
    slot.trait2 = fixed.rare || '';
  } else {
    const t1 = typeof rawObj.trait1 === 'string' ? pgTraitById(rawObj.trait1) : null;
    const t2 = typeof rawObj.trait2 === 'string' ? pgTraitById(rawObj.trait2) : null;
    slot.trait1 = (t1 && t1.slot === 'common') ? t1.id : '';
    slot.trait2 = (t2 && t2.slot === 'rare') ? t2.id : '';
  }
  return slot;
}

function pgDoctrineSpent(slot, maxSlots) {
  const docs = slot.doctrines || [];
  let spent = 0;
  for (let i = 0; i < maxSlots; i++) {
    const d = docs[i];
    if (!d || !d.id) continue;
    const tree = pgDoctrineTreeById(d.id);
    if (!tree) continue;
    for (const ab of (tree.abilities || [])) {
      const r = Math.max(0, Math.min(Number(ab.maxLevel || 1), Number(d.ranks?.[ab.id] || 0)));
      spent += r * Math.max(1, Number(ab.pointCost || 1));
    }
  }
  return spent;
}

function pgInitState() {
  if (pgState) return pgState;
  const saved = pgLoadSetupFromStorage();
  if (saved) {
    pgState = {
      heroes: saved.heroes,
      enemies: saved.enemies,
      petId: saved.petId || '',
      petLevel: saved.petLevel || 50,
      petTrait1: saved.petTrait1 || '',
      petTrait2: saved.petTrait2 || '',
      dungeonPreset: saved.dungeonPreset,
      darkness: saved.darkness,
      seed: saved.seed,
      ioOpen: false,
      ioMessage: '',
      saveMsg: 'Restored saved setup.',
      lastSingle: null,
      lastBatch: null
    };
    return pgState;
  }
  const eligible = pgGetEligibleHeroes();
  const defaultHero = eligible.find(h => h.id === 'AbsoluteFortress') || eligible[0];
  const defaultHero2 = eligible.find(h => h.id === 'Archangel') || eligible[1] || defaultHero;
  const firstDungeon = (db?.dungeons || []).find(d => d.enemies && d.enemies.length) || (db?.dungeons || [])[0];
  const initEnemies = [];
  if (firstDungeon && firstDungeon.enemies && firstDungeon.enemies.length) {
    for (let i = 0; i < Math.min(2, firstDungeon.enemies.length); i++) {
      initEnemies.push({ enemyId: firstDungeon.enemies[i].enemyId });
    }
  } else if (db?.enemies?.length) {
    initEnemies.push({ enemyId: db.enemies[0].id });
  }
  pgState = {
    heroes: [
      pgCreateHeroSlot(defaultHero?.id),
      ...(defaultHero2 && defaultHero2.id !== defaultHero?.id ? [pgCreateHeroSlot(defaultHero2.id)] : [])
    ],
    enemies: initEnemies,
    petId: '',
    petLevel: 50,
    petTrait1: '',
    petTrait2: '',
    dungeonPreset: firstDungeon ? firstDungeon.id : '',
    darkness: firstDungeon ? Number(firstDungeon.darkness || 0) : 0,
    seed: 1337,
    ioOpen: false,
    ioMessage: '',
    saveMsg: '',
    lastSingle: null,
    lastBatch: null
  };
  return pgState;
}

// ----------------------------------------------------------------------------
// SECTION 2: VERIFIED LUNAV2.1 STAT & COMBAT MATH
// (See local PLAYGROUND_FORMULAS.md for exact decompiled APK references)
// ----------------------------------------------------------------------------

function pgDoctrineBonuses(slot, maxSlots) {
  const out = {
    maxHp: 0, constitution: 0, dexterity: 0, intelligence: 0,
    defense: 0, magicDefense: 0, manaRegen: 0, threat: 0,
    criticalChance: 0, criticalDamage: 0, flatDodge: 0,
    lifesteal: 0, healingModifier: 0, immunityToStatus: 0,
    armorIgnore: 0, attackSpeed: 0,
    doubleAccCore: false, ragebound: false, eyeForAnEye: false, beatTheOdds: false,
    unscripted: []
  };
  const docs = slot?.doctrines || [];
  for (let i = 0; i < maxSlots; i++) {
    const d = docs[i];
    if (!d || !d.id) continue;
    const tree = pgDoctrineTreeById(d.id);
    if (!tree) continue;
    for (const ab of (tree.abilities || [])) {
      const rank = Math.max(0, Math.min(Number(ab.maxLevel || 1), Number(d.ranks?.[ab.id] || 0)));
      if (rank <= 0) continue;
      const map = PG_DOCTRINE_STAT_MAP[ab.id];
      if (map) {
        const val = Number(ab.increasePerLevel || 0) * rank * (map.scale || 1);
        out[map.stat] = (out[map.stat] || 0) + val;
      } else if (ab.id === 'LORE_MASTER') {
        out.doubleAccCore = true;
      } else if (ab.id === 'RAGEBOUND') {
        out.ragebound = true;
      } else if (ab.id === 'EYE_FOR_AN_EYE') {
        out.eyeForAnEye = true;
      } else if (ab.id === 'BEAT_THE_ODDS') {
        out.beatTheOdds = true;
      } else {
        out.unscripted.push(ab.name || ab.id);
      }
    }
  }
  return out;
}

function pgComputeHeroStats(slot, partyPetSpec = null) {
  const hero = pgFindHero(slot.heroId);
  if (!hero) return null;
  const bs = hero.baseStats || {};
  const sg = hero.statGrowth || {};
  const ascList = sg.ascensions || [];
  const ascRank = Math.max(0, Math.min(Number(slot.ascRank) || 0, ascList.length));
  const ascEntry = ascRank > 0 ? ascList[ascRank - 1] : null;
  const ascDeltas = ascEntry?.statDeltas || {};
  const maxLevel = Number(ascEntry?.maxLevel || bs.maxLevel || 45);
  const level = Math.max(1, Math.min(Number(slot.level) || maxLevel, maxLevel));
  const ascended = pgEffectiveAscended(hero, slot);
  const ascMult = ascended ? Number(sg.ascendedStatMultiplier || 1.5) : 1.0;

  const baseMaxHp = Number(bs.maxHp || 100) + Number(ascDeltas.maxHp || 0);
  const baseCon = Number(bs.constitution || 10) + Number(ascDeltas.constitution || 0);
  const baseDex = Number(bs.dexterity || 10) + Number(ascDeltas.dexterity || 0);
  const baseInt = Number(bs.intelligence || 10) + Number(ascDeltas.intelligence || 0);
  const baseDef = Number(bs.defense || 0) + Number(ascDeltas.defense || 0);
  const baseMDef = Number(bs.magicDefense || 0) + Number(ascDeltas.magicDefense || 0);
  const baseThreat = Number(bs.threat ?? 1);

  const weapon = slot.weaponId ? byId.item.get(slot.weaponId) : null;
  const armor = slot.armorId ? byId.item.get(slot.armorId) : null;
  const acc1 = slot.acc1Id ? byId.item.get(slot.acc1Id) : null;
  const acc2 = slot.acc2Id ? byId.item.get(slot.acc2Id) : null;
  const gear = [weapon, armor, acc1, acc2].filter(Boolean);

  const maxDocSlots = pgHasSecondDoctrineSlot(maxLevel) ? 2 : 1;
  const doc = ascended ? pgDoctrineBonuses(slot, maxDocSlots) : pgDoctrineBonuses(null, 0);
  const fallbacks = [];

  let gHp = 0, gCon = 0, gDex = 0, gInt = 0, gDef = 0, gMDef = 0;
  let gCrit = 0, gCritDmg = 0, gDodge = 0, gMana = 0, gThreat = 0;
  let gDefPerThreat = 0, gLifesteal = 0, gDarkRed = 0, gDarkAmp = 0, gHealMod = 0, gRegen = 0;
  let gImmunity = 0, gCounter = 0, gAttackSpeed = 0, gRetalPhys = 0, gRetalMag = 0;
  let gOnFireBonus = 0, gFreezeBonus = 0, gBloodflameBonus = 0, gRegenBonus = 0;
  let gExaltExtraTurns = 0, gDecayFlat = 0, gExtraAtkBonus = 0, gThornsWhenHit = 0;
  let gOutgoingMult = 1.0, gHitChanceBonus = 0;
  let alwaysHits = false, initiative = false, forcesMagic = false;
  let dodgeCounterattack = false, sleepOnCritical = false, stunAfterAttack = false;
  let frenzyOnHit = false, randomDamageRange = false, serpentBite = false;
  let fireAndIce = false, orderlyArmor = false, oceansPressure = false;
  let goneWithTheWind = false, selfPoisonStartTurn = false, shieldFromDmgPct = 0;
  let aerodynamicGarb = false, carrionCleaver = false, deadlyThrowingKnife = false;
  let eyeOfTheKeeper = false, handGrenade = false, hourglassOfRuin = false;
  let kingInYellow = false, m1918 = false, robesOfReversal = false, keepersSkell = false;
  let spellbreaker = false, springfieldBayonet = false, yellowSilkRobes = false;
  let resurrectChances = [], itemOnTargetHit = [], itemOnSelfHit = [];
  let itemEndOfTurn = [], itemLunaHooks = [], itemBasicFollowups = [];
  let weaponDeltaOverride = null, weaponIsMagicOverride = false;
  const scriptedItems = [];

  for (const it of gear) {
    const s = it.stats || {};
    const fx = pgItemFx(it.id);
    // Verified in classes6.dex (Adventurer$EquipmentView.stat pc 175-185):
    // LORE_MASTER doubles Accessory HP, CON, DEX, INT (indices 0..3), NOT Def/MDef (4..5).
    const accCoreMult = (doc.doubleAccCore && it.category === 'Accessory') ? 2 : 1;
    gHp += Number(s.maxHp || 0) * accCoreMult;
    gCon += Number(s.constitution || 0) * accCoreMult;
    gDex += Number(s.dexterity || 0) * accCoreMult;
    gInt += Number(s.intelligence || 0) * accCoreMult;
    gDef += Number(s.defense || 0);
    gMDef += Number(s.magicDefense || 0);
    gCrit += Number(s.criticalChance || 0);
    gCritDmg += Number(s.criticalDamage || 0);
    gDodge += Number(s.flatDodgeChance || 0);
    gMana += Number(s.manaRegen || 0);
    gThreat += Number(s.threat || 0);
    gDefPerThreat += Number(s.defensePerThreat || 0);
    // Verified Java fix: item.lifesteal is integer percentage (e.g. 20 = 20%)
    gLifesteal += Number(s.lifesteal || 0) * 0.01;
    gImmunity += Number(s.immunityToStatus || 0);
    gCounter += Number(s.counterattack || 0);
    gDarkRed += Number(s.darknessReduction || 0);
    gDarkAmp += Number(s.darknessDamageAmplification || 0);
    gHealMod += Number(s.healingModifier || 0);
    gRegen += Number(s.regeneration || 0);
    if (s.alwaysHits) alwaysHits = true;
    if (s.initiative) initiative = true;
    if (s.forcesMagic) forcesMagic = true;
    if (it.id === 'KeepersSkell') keepersSkell = true;
    gAttackSpeed += Number((fx && fx.attackSpeed !== undefined) ? fx.attackSpeed : (s.attackSpeed || 0));

    if (fx) {
      if (it.category === 'Weapon') {
        if (fx.damageDelta !== undefined) weaponDeltaOverride = fx.damageDelta;
        if (fx.isMagic) weaponIsMagicOverride = true;
      }
      gRetalPhys += Number(fx.retaliationPhys || 0);
      gRetalMag += Number(fx.retaliationMag || 0);
      gOnFireBonus += Number(fx.onFireBonusDamage || 0);
      gFreezeBonus += Number(fx.freezeBonusDamage || 0);
      gBloodflameBonus += Number(fx.bloodflameDamageBonus || 0);
      gRegenBonus += Number(fx.regenerationBonus || 0);
      gExaltExtraTurns += Number(fx.exaltInspireBonusTurns || 0);
      gDecayFlat += Number(fx.decay || 0);
      gExtraAtkBonus += Number(fx.extraAttackBonusDamage || 0);
      gThornsWhenHit += Number(fx.thornsWhenHitStacks || 0);
      if (fx.outgoingDamageMultiplier) gOutgoingMult *= Number(fx.outgoingDamageMultiplier);
      if (fx.dodgeCounterattack) dodgeCounterattack = true;
      if (fx.sleepOnCritical) sleepOnCritical = true;
      if (fx.stunAfterAttack) stunAfterAttack = true;
      if (fx.frenzyOnHit) frenzyOnHit = true;
      if (fx.randomDamageRange) randomDamageRange = true;
      if (Array.isArray(fx.basicFollowups)) itemBasicFollowups.push(...fx.basicFollowups);
      if (Array.isArray(fx.onTargetHit)) {
        for (const st of fx.onTargetHit) itemOnTargetHit.push({ ...st, _src: it.name });
      }
      if (Array.isArray(fx.onSelfHit)) {
        for (const st of fx.onSelfHit) itemOnSelfHit.push({ ...st, _src: it.name });
      }
      if (fx.endOfTurn) itemEndOfTurn.push({ ...fx.endOfTurn, _src: it.name });
      if (fx.luna) {
        itemLunaHooks.push({ id: it.id, name: it.name, ...fx.luna });
        if (fx.luna.hitChanceBonus) gHitChanceBonus += Number(fx.luna.hitChanceBonus);
      }
      if (fx.special) {
        if (fx.special.reviveChance) resurrectChances.push({ name: it.name, chance: Number(fx.special.reviveChance) });
        if (fx.special.scaleByThreat) serpentBite = true;
        if (fx.special.fireAndIce) fireAndIce = true;
        if (fx.special.doubleCounterattack) orderlyArmor = true;
        if (fx.special.oceansPressure) oceansPressure = true;
        if (fx.special.goneWithTheWind) goneWithTheWind = true;
        if (fx.special.selfPoisonStartTurn) selfPoisonStartTurn = true;
        if (fx.special.shieldFromDamagePct) shieldFromDmgPct += Number(fx.special.shieldFromDamagePct);
      }
      if (fx.carcosa) {
        if (fx.carcosa.aerodynamicGarb) aerodynamicGarb = true;
        if (fx.carcosa.carrionCleaver) carrionCleaver = true;
        if (fx.carcosa.deadlyThrowingKnife) deadlyThrowingKnife = true;
        if (fx.carcosa.eyeOfTheKeeper) eyeOfTheKeeper = true;
        if (fx.carcosa.handGrenade) handGrenade = true;
        if (fx.carcosa.hourglassOfRuin) hourglassOfRuin = true;
        if (fx.carcosa.kingInYellow) kingInYellow = true;
        if (fx.carcosa.m1918) m1918 = true;
        if (fx.carcosa.robesOfReversal) robesOfReversal = true;
        if (fx.carcosa.spellbreaker) spellbreaker = true;
        if (fx.carcosa.springfieldBayonet) springfieldBayonet = true;
        if (fx.carcosa.yellowSilkRobes) yellowSilkRobes = true;
      }
      if (fx.mode === 'fallback') {
        fallbacks.push(`Item: ${it.name} (${fx.fallbackReason || 'unmodeled'})`);
      } else if (fx.mode === 'scripted') {
        scriptedItems.push(it.name);
      }
    }
  }

  // Hero Traits (Primary = common stat multipliers, Secondary = rare combat bonuses)
  const fixedTraits = pgHiddenFixedTraits(hero);
  const t1 = pgTraitById(fixedTraits ? fixedTraits.common : slot.trait1);
  const t2 = pgTraitById(fixedTraits ? fixedTraits.rare : slot.trait2);
  let damageTakenMult = 1.0, decayPct = 0, startShieldPct = 0, loneWolf = false;
  let traitAttackDmgMult = 1.0, traitCritDmgMult = 1.0, traitHealMult = 1.0, traitArmorIgnore = 0;
  const heroRankTier = Math.floor(maxLevel / 5);
  if (t2) {
    gMana += Number(t2.manaRegen || 0);
    gThreat += Number(t2.threat || 0);
    gDarkRed += Number(t2.darknessReduction || 0);
    gImmunity += Number(t2.immunityToStatus || 0);
    gDodge += Number(t2.flatDodge || 0);
    gCrit += Number(t2.critChance || 0);
    gLifesteal += Number(t2.lifesteal || 0);
    gCounter += Number(t2.counterattack || 0);
    gDarkAmp += Number(t2.darknessDamageAmp || 0);
    traitArmorIgnore += Number(t2.armorIgnore || 0);
    gHitChanceBonus += Number(t2.hitChanceBonus || 0);
    if (t2.initiative) initiative = true;
    if (t2.critDamageMult) traitCritDmgMult *= Number(t2.critDamageMult);
    if (t2.healMult) traitHealMult *= Number(t2.healMult);
    if (t2.attackDamageMult) traitAttackDmgMult *= Number(t2.attackDamageMult);
    if (t2.damageTakenMult) damageTakenMult *= Number(t2.damageTakenMult);
    if (t2.dragonBlood) damageTakenMult *= Math.max(0, 1 - heroRankTier * 0.01);
    if (t2.decayPct) decayPct += Number(t2.decayPct);
    if (t2.startShieldPct) startShieldPct = Math.max(startShieldPct, Number(t2.startShieldPct));
    if (t2.loneWolf) loneWolf = true;
  }

  // Single shared Party Pet passive bonuses (BRIGHT is applied once at party level in combat/hit calc; SAVAGE triggers Devastating Hits on crit)
  const effectivePartyPet = partyPetSpec || (pgState ? pgBuildPartyPetSpec(pgState) : null);
  const savageChance = effectivePartyPet?.savageChance || 0;
  if (effectivePartyPet) {
    gLifesteal += effectivePartyPet.lifesteal || 0;
  }

  // Extracted class flags & passive/active definitions (playground_skills.js)
  const skillData = (typeof window !== 'undefined' ? window.PG_SKILLS_DATA?.heroes?.[hero.id] : null) || null;
  const cf = skillData?.classFlags || {};
  const passiveMeta = skillData?.passive || null;

  // Apply class-level bonuses (only fields NOT already in compendium.json baseStats)
  gLifesteal += Number(cf.baseLifesteal || 0) * 0.01;
  gDodge += Number(cf.flatDodgeChance || 0);
  gDarkRed += Number(cf.darknessReduction || 0);
  gDarkAmp += Number(cf.darknessDamageAmplification || 0);
  gHealMod += Number(cf.healingModifier || 0);
  gRegen += Number(cf.regeneration || 0);
  gCounter += Number(cf.counterattack || 0);
  if (cf.alwaysHits) alwaysHits = true;
  if (cf.initiative) initiative = true;

  // Per-hero Full Potions (PotionDrinkerType.getMaxAmount + Adventurer.calculateMaxPotions)
  const pot = slot.fullPotions ? pgComputeFullPotions(sg.potionDrinkerType, maxLevel, ascended) : null;

  // Verified LunaV2.1 stat formulas (Adventurer.calculateTotalStat + Utils.round = floor(x + 1e-4))
  const constitution = pgUtilsRound((Math.floor(baseCon * ascMult) + (pot?.constitution || 0) + doc.constitution + gCon) * (t1?.conMult || 1));
  const intelligence = pgUtilsRound((Math.floor(baseInt * ascMult) + (pot?.intelligence || 0) + doc.intelligence + gInt) * (t1?.intMult || 1));
  const dexterity = pgUtilsRound((Math.floor(baseDex * ascMult) + (pot?.dexterity || 0) + doc.dexterity + gDex) * (t1?.dexMult || 1));
  const maxHp = Math.max(1, pgUtilsRound((Math.floor((baseMaxHp + level - 1) * ascMult) + (pot?.maxHp || 0) + doc.maxHp + gHp) * (t1?.hpMult || 1)));
  if (t2?.trollBlood) {
    gRegen += Math.floor((maxHp * heroRankTier + 100) / 200);
  }
  const threat = Math.max(1, baseThreat + gThreat + doc.threat);
  const defense = pgUtilsRound((baseDef + (pot?.defense || 0) + doc.defense + gDef) * (t1?.defMult || 1)) + (gDefPerThreat * threat);
  const magicDefense = pgUtilsRound((baseMDef + (pot?.magicDefense || 0) + doc.magicDefense + gMDef) * (t1?.mdefMult || 1)) + (gDefPerThreat * threat);

  // Weapon scaling & damage range (Adventurer.calculateMin/MaxAttackDamage + Utils.round)
  const wRule = weapon ? (PG_WEAPON_RULES[weapon.slot] || PG_WEAPON_RULES.Sword) : null;
  const effDelta = weaponDeltaOverride !== null ? weaponDeltaOverride : (wRule ? wRule.delta : 0);
  const conScale = bs.attackConScaling ?? (wRule ? wRule.con : 0);
  const intScale = bs.attackIntScaling ?? (wRule ? wRule.int : 0);
  const dexScale = bs.attackDexScaling ?? (wRule ? wRule.dex : 0);
  const isMagic = forcesMagic || weaponIsMagicOverride || Boolean(cf.isMagic) || Boolean(wRule?.isMagic);

  let minDamage = 1, maxDamage = 1;
  if (weapon && wRule) {
    const cPart = pgUtilsRound(constitution * conScale);
    const iPart = pgUtilsRound(intelligence * intScale);
    const dPart = pgUtilsRound(dexterity * dexScale);
    let mod = weapon.slot === 'Axe' ? (cPart + iPart) : (cPart + iPart + dPart);
    if (serpentBite) mod *= threat;
    if (traitAttackDmgMult !== 1.0) mod *= traitAttackDmgMult;
    minDamage = Math.max(1, pgUtilsRound(mod * (1 - effDelta)));
    maxDamage = Math.max(minDamage, pgUtilsRound(mod * (1 + effDelta)));
  } else if (hero._isHidden) {
    let raw = Math.max(1, pgUtilsRound(constitution * conScale + dexterity * dexScale + intelligence * intScale));
    if (traitAttackDmgMult !== 1.0) raw = Math.max(1, pgUtilsRound(raw * traitAttackDmgMult));
    minDamage = raw;
    maxDamage = raw;
  }

  // Crit, Mana, Dodge, EHP (Adventurer.calculateCriticalChance 04a L7563: stat contribution capped at 40%, total uncapped)
  const critStat = isMagic ? intelligence : dexterity;
  const critChance = Math.min(0.40, critStat * 0.004) + (pot?.critChance || 0) + gCrit + doc.criticalChance;
  const critDamage = (2.0 + (pot?.critDamage || 0) + gCritDmg + doc.criticalDamage) * traitCritDmgMult;
  const manaPerTurn = Math.min(60, Math.floor(intelligence / 10) + 10 + gMana + doc.manaRegen);
  const flatDodge = Math.max(0, (pot?.flatDodge || 0) + gDodge + doc.flatDodge);
  const pMit = defense > 0 ? defense / (50 + defense) : 0;
  const mMit = magicDefense > 0 ? magicDefense / (50 + magicDefense) : 0;
  const physEhp = Math.round(maxHp * (50 + Math.max(0, defense)) / 50);
  const magEhp = Math.round(maxHp * (50 + Math.max(0, magicDefense)) / 50);

  // Active & passive skill check (playground_skills.js)
  const activeMeta = pgResolveActiveSkill(hero.activeSkill, hero.id);
  if (activeMeta.isFallback) {
    fallbacks.push(activeMeta.fallbackReason || `Active: ${hero.activeSkill?.name || 'Skill'}`);
  }
  if (passiveMeta?.fallbackReason) {
    fallbacks.push(passiveMeta.fallbackReason);
  }
  if (cf.gainsVictoryDamage) fallbacks.push('Class trait: Victory kill-damage scaling');
  if (cf.chaoticTargets) fallbacks.push('Class trait: Chaotic target selection');
  if (doc.unscripted.length) fallbacks.push(`Doctrine: ${doc.unscripted.join(', ')}`);

  return {
    id: hero.id,
    name: hero.name,
    sprite: hero.sprite,
    isHero: true,
    isHidden: Boolean(hero._isHidden),
    level, maxLevel, ascRank, ascended,
    trait1: t1, trait2: t2,
    maxHp, constitution, dexterity, intelligence,
    defense, magicDefense, pMit, mMit, physEhp, magEhp,
    minDamage, maxDamage, isMagic,
    critChance, critDamage, savageChance, flatDodge, manaPerTurn, threat,
    hitChanceBonus: gHitChanceBonus,
    lifesteal: gLifesteal + doc.lifesteal,
    healingModifier: (1 + gHealMod + doc.healingModifier) * traitHealMult,
    immunityToStatus: Math.min(1, Number(bs.immunityToStatus ?? (Number(cf.immunityToStatus || 0) * 0.01)) + (pot?.immunityToStatus || 0) + gImmunity + doc.immunityToStatus),
    ignoreImmunityToStatus: Number(cf.ignoreImmunityToStatus || 0),
    armorIgnore: Math.min(1, doc.armorIgnore + traitArmorIgnore),
    damageTakenMult,
    decayPct, decayFlat: gDecayFlat,
    startShieldPct, loneWolf,
    ragebound: doc.ragebound,
    eyeForAnEye: doc.eyeForAnEye,
    beatTheOdds: doc.beatTheOdds,
    darknessReduction: gDarkRed, regenFlat: gRegen,
    alwaysHits, initiative,
    nightVision: Boolean(cf.nightVision),
    healer: Boolean(cf.healer),
    cleanser: Boolean(cf.cleanser),
    aimsAtLowestHp: Boolean(cf.aimsAtLowestHp),
    ignoresThreat: Boolean(cf.ignoresThreat),
    chaoticTargets: Boolean(cf.chaoticTargets),
    darknessDamageAmp: gDarkAmp + (pot?.darknessDamageAmp || 0),
    darknessHealing: Boolean(cf.darknessHealing),
    counterattack: gCounter,
    poisonBonus: Number(cf.poisonBonus || 0),
    bleedDamageDivisor: Number(cf.bleedDamageDivisor || 0),
    stunChanceOnLowerHp: Number(cf.stunChanceOnLowerHp || 0),
    gainsVictoryDamage: Boolean(cf.gainsVictoryDamage),
    attackSpeed: 100 + gAttackSpeed + (doc.attackSpeed || 0) + (
      passiveMeta?.endOfTurnAction?.id === 'EXTRA_ATTACK'
        ? Math.round(100 * Math.max(1, Number(passiveMeta.endOfTurnAction.repeats || 1)) * (passiveMeta.endOfTurnAction.probability !== undefined ? Number(passiveMeta.endOfTurnAction.probability) : 1.0))
        : 0
    ),
    fullPotions: Boolean(slot.fullPotions),
    potionBonuses: pot,
    retaliationPhys: gRetalPhys,
    retaliationMag: gRetalMag,
    onFireBonusDamage: gOnFireBonus,
    freezeBonusDamage: gFreezeBonus,
    bloodflameDamageBonus: gBloodflameBonus,
    regenerationBonus: gRegenBonus,
    exaltInspireBonusTurns: gExaltExtraTurns,
    outgoingDamageMultiplier: gOutgoingMult,
    extraAttackBonusDamage: gExtraAtkBonus,
    thornsWhenHitStacks: gThornsWhenHit,
    dodgeCounterattack, sleepOnCritical, stunAfterAttack, frenzyOnHit, randomDamageRange,
    fireAndIce, orderlyArmor, oceansPressure, goneWithTheWind,
    selfPoisonStartTurn, shieldFromDmgPct,
    aerodynamicGarb, carrionCleaver, deadlyThrowingKnife, eyeOfTheKeeper,
    handGrenade, hourglassOfRuin, kingInYellow, m1918, robesOfReversal, keepersSkell,
    spellbreaker, springfieldBayonet, yellowSilkRobes,
    resurrectChances, itemOnTargetHit, itemOnSelfHit,
    itemEndOfTurn, itemLunaHooks, itemBasicFollowups,
    scriptedItems,
    classFlags: cf,
    activeSkill: hero.activeSkill || null,
    activeMeta,
    passiveMeta,
    massiveIncorporeal: Boolean(passiveMeta?.physicalDamageCap === 1 || hero.id === 'HiddenGhostKnight'),
    bizarreGenealogy: Boolean(passiveMeta?.id === 'PASSIVE_HIDDEN_BIZARRE_GENEALOGY' || hero.id === 'HiddenLesserPhoenix'),
    incorporeal: false,
    fallbacks
  };
}

function pgComputeEnemyStats(enemyId) {
  const e = pgGetEnemyEntry(enemyId);
  if (!e) return null;
  const s = e.stats || {};
  const isMagic = Boolean(s.isMagic);
  const con = Number(s.constitution || 10);
  const dex = Number(s.dexterity || 10);
  const intel = Number(s.intelligence || 10);
  const def = Number(s.defense || 0);
  const mdef = Number(s.magicDefense || 0);
  const maxHp = Math.max(1, Number(s.maxHp || 50));
  const minDamage = Math.max(1, Number(s.minDamage || 1));
  const maxDamage = Math.max(minDamage, Number(s.maxDamage || minDamage));
  const critStat = isMagic ? intel : dex;
  const critChance = e.isDummy ? 0 : Math.min(0.40, critStat * 0.004);
  const critDamage = Number(s.criticalDamage || 2.0);
  const manaPerTurn = e.isDummy ? 0 : Math.min(60, Math.floor(intel / 10) + 10);
  const activeMeta = pgResolveActiveSkill(e.activeSkill);
  const passiveIds = (e.passiveSkills || []).map(p => p.id).filter(Boolean);
  return {
    id: e.id,
    name: e.name,
    sprite: e.sprite,
    isHero: false,
    isBoss: Boolean(e.isBoss),
    isDummy: Boolean(e.isDummy),
    maxHp, constitution: con, dexterity: dex, intelligence: intel,
    defense: def, magicDefense: mdef,
    minDamage, maxDamage, isMagic,
    critChance, critDamage,
    flatDodge: Number(s.flatDodgeChance || 0),
    manaPerTurn, threat: Math.max(1, Number(s.threat ?? 1)),
    startMana: Number(s.startMana || 0),
    lifesteal: Number(s.baseLifesteal || 0) * 0.01 + Number(s.lifesteal || 0),
    healingModifier: Number(s.healingModifier || 1),
    healer: Boolean(s.healer),
    cleanser: Boolean(s.cleanser),
    increaseHealingAgainst: s.increaseHealingAgainst || null,
    darknessReduction: 0,
    darknessDamageAmp: Number(s.darknessDamageAmplification || 0),
    regenFlat: Number(s.regeneration || 0),
    alwaysHits: Boolean(s.alwaysHits),
    initiative: Boolean(s.initiative),
    counterattack: Number(s.counterattack || 0),
    poisonBonus: Number(s.poisonBonus || 0),
    aimsAtLowestHp: Boolean(s.aimsAtLowestHp),
    ignoresThreat: Boolean(s.ignoresThreat),
    chaoticTargets: Boolean(s.chaoticTargets),
    itemOnTargetHit: s.onTargetHit ? [{ ...s.onTargetHit, _src: e.name }] : [],
    immunityToStatus: Number(s.immunityToStatus || 0),
    massiveIncorporeal: e.id === 'GhostKnightEnemy',
    incorporeal: e.id === 'WillOWisp',
    passiveIds,
    activeSkill: e.activeSkill || null,
    activeMeta,
    fallbacks: activeMeta.isFallback && e.activeSkill ? [`Enemy Active: ${e.activeSkill.name}`] : []
  };
}

function pgMitigateDamage(rawDmg, defender, isMagic, armorIgnore = 0) {
  const baseDef = isMagic ? defender.magicDefense : defender.defense;
  const bleedStacks = defender.statuses?.BLEED?.stacks || 0;
  const bleedShred = Math.min(15, Math.floor(bleedStacks * 0.1)) * 0.01;
  const effDef = Math.max(0, baseDef * (1 - armorIgnore) * (1 - bleedShred));
  const armorFactor = effDef > 0 ? effDef / (50 + effDef) : 0;
  return Math.max(1, Math.round(rawDmg * (1 - armorFactor)));
}

function pgHitChance(attacker, defender, isMagic, localDarkness) {
  if (attacker.alwaysHits) return 1.0;
  if (defender.statuses?.FROZEN || defender.statuses?.ENTANGLE || defender.statuses?.PETRIFY || defender.statuses?.SLEEP) return 1.0;
  const stat1 = isMagic ? attacker.intelligence : attacker.dexterity;
  const stat2 = isMagic ? defender.intelligence : defender.dexterity;
  let hit = stat1 / ((stat2 / 5.0) + Math.max(1, stat1));
  if (localDarkness > 0) {
    const dPct = Math.min(100, localDarkness) * 0.01;
    const isNV = (!attacker.isHero) ? (defender.nightVision ? 0 : 1) : (attacker.nightVision ? 1 : 0);
    hit -= dPct * (hit - isNV);
  }
  if (attacker.hitChanceBonus) hit += attacker.hitChanceBonus;
  let dodgeBonus = defender.flatDodge || 0;
  if (defender.statuses?.EVASION) dodgeBonus += 0.25;
  if (defender.statuses?.GREATER_EVASION) dodgeBonus += 0.40;
  return Math.min(1.0, Math.max(0.10, hit - dodgeBonus));
}

// ----------------------------------------------------------------------------
// SECTION 3: DATA-DRIVEN SKILL RESOLVER (playground_skills.js + ENEMY FALLBACK)
// ----------------------------------------------------------------------------

const PG_UNIMPLEMENTED_ACTIVE_HOOKS = new Set([]);

// Verified non-hero / enemy active skills (10b Area.cast & 09c seaHeal)
const PG_ENEMY_ACTIVE_OVERRIDES = {
  ACTIVE_FIRE_DANCE: {
    id: 'ACTIVE_FIRE_DANCE',
    name: 'Fire Dance',
    mode: 'structured',
    selfOnly: true,
    target: 'self',
    hits: 0,
    mult: 0,
    healMult: 0,
    isHeal: false,
    statuses: [],
    selfBuffs: [{ id: 'ABLAZE', turns: 3, chance: 1.0 }],
    allyBuffs: [],
    followUp: []
  },
  ACTIVE_MASS_HEAL_I: {
    id: 'ACTIVE_MASS_HEAL_I',
    name: 'Mass Heal',
    mode: 'structured',
    target: 'all_allies',
    hits: 1,
    mult: 0,
    healMult: 1.0,
    isHeal: true,
    statuses: [],
    selfBuffs: [],
    allyBuffs: [],
    followUp: []
  },
  ACTIVE_LUNA_PRIESTOFDAGON: {
    id: 'ACTIVE_LUNA_PRIESTOFDAGON',
    name: 'Ode to Dagon',
    mode: 'structured',
    hook: 'priest_of_dagon_ode',
    target: 'all_allies',
    hits: 7,
    mult: 0,
    healMult: 0.5,
    critMult: 2.0,
    isHeal: true,
    statuses: [],
    selfBuffs: [],
    allyBuffs: [],
    followUp: []
  },
  ACTIVE_DAZE: {
    id: 'ACTIVE_DAZE',
    name: 'Daze',
    mode: 'structured',
    target: 'aoe_enemies',
    hits: 1,
    mult: 0.10,
    forceMagic: true,
    healMult: 0,
    isHeal: false,
    statuses: [{ id: 'STUN', turns: 2, chance: 1.0 }],
    selfBuffs: [],
    allyBuffs: [],
    followUp: []
  },
  ACTIVE_HIDDEN_DAZE_VI: {
    id: 'ACTIVE_HIDDEN_DAZE_VI',
    name: 'Dazing Nature VI',
    mode: 'structured',
    target: 'aoe_enemies',
    hits: 1,
    mult: 0.85,
    forceMagic: true,
    stripPositiveBuffs: true,
    healMult: 0,
    isHeal: false,
    statuses: [{ id: 'STUN', turns: 2, chance: 1.0 }],
    selfBuffs: [],
    allyBuffs: [],
    followUp: []
  },
  ACTIVE_LIVE_TEST: {
    id: 'ACTIVE_LIVE_TEST',
    name: 'Live Test',
    mode: 'structured',
    target: 'aoe_enemies',
    hits: 1,
    mult: 0.05,
    healMult: 0,
    isHeal: false,
    statuses: [{ id: 'POISON', turns: 3, chance: 1.0, beforeHit: true }],
    selfBuffs: [],
    allyBuffs: [],
    followUp: []
  },
  ACTIVE_OVERDRIVE: {
    id: 'ACTIVE_OVERDRIVE',
    name: 'Overdrive',
    mode: 'structured',
    target: 'aoe_enemies',
    hits: 1,
    mult: 0.70,
    forceMagic: true,
    healMult: 0,
    isHeal: false,
    statuses: [{ id: 'STUN', turns: 1, chance: 1.0 }],
    selfBuffs: [],
    allyBuffs: [],
    followUp: []
  },
  ACTIVE_HIDDEN_OVERDRIVE_VI: {
    id: 'ACTIVE_HIDDEN_OVERDRIVE_VI',
    name: 'Overdrive VI',
    mode: 'structured',
    target: 'aoe_enemies',
    hits: 1,
    mult: 3.20,
    forceMagic: true,
    healMult: 0,
    isHeal: false,
    statuses: [{ id: 'STUN', turns: 1, chance: 1.0 }],
    selfBuffs: [],
    allyBuffs: [],
    followUp: []
  }
};

function pgResolveActiveSkill(skill, heroId) {
  const data = typeof window !== 'undefined' ? window.PG_SKILLS_DATA : null;
  const normalizeActive = (a) => {
    const unimplHook = Boolean(a.hook && PG_UNIMPLEMENTED_ACTIVE_HOOKS.has(a.hook));
    const isFb = a.mode === 'fallback' || unimplHook;
    return {
      ...a,
      mode: isFb ? 'fallback' : a.mode,
      scripted: !isFb,
      isFallback: isFb,
      fallbackReason: a.fallbackReason || (unimplHook ? `Active: ${a.name || a.id} (${a.hook})` : undefined)
    };
  };
  if (heroId && data?.heroes?.[heroId]?.active) {
    return normalizeActive(data.heroes[heroId].active);
  }
  if (!skill || !skill.id) {
    return { scripted: false, isFallback: false, none: true };
  }
  if (data?.activesById?.[skill.id]) {
    return normalizeActive(data.activesById[skill.id]);
  }
  if (PG_ENEMY_ACTIVE_OVERRIDES[skill.id]) {
    return normalizeActive(PG_ENEMY_ACTIVE_OVERRIDES[skill.id]);
  }
  const desc = String(skill.description || '');
  const mPct = desc.match(/(\d+(?:\.\d+)?)%/);
  const mult = mPct ? Math.max(0.5, Number(mPct[1]) / 100) : 1.75;
  const isHeal = /heal/i.test(desc) && /all(y|ies)/i.test(desc);
  const isAoe = /all enemies/i.test(desc);
  return {
    id: skill.id,
    name: skill.name || skill.id,
    mode: 'fallback',
    target: isHeal ? 'all_allies' : (isAoe ? 'aoe_enemies' : 'single'),
    hits: 1,
    mult: isHeal ? 0 : mult,
    healMult: isHeal ? mult : 0,
    isHeal,
    statuses: [],
    selfBuffs: [],
    allyBuffs: [],
    followUp: [],
    scripted: false,
    isFallback: true
  };
}

// ----------------------------------------------------------------------------
// SECTION 4: DETERMINISTIC COMBAT SIMULATOR ENGINE (FULL TOXICOLOGY + PASSIVES)
// ----------------------------------------------------------------------------

function pgCreateRng(seed) {
  let a = (Number(seed) || 1337) >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pgHasNegativeStatus(unit) {
  return Object.keys(unit.statuses || {}).some(k => pgIsStatusNegative(k));
}

function pgClearNegativeStatuses(unit, ctx) {
  const negs = Object.keys(unit.statuses || {}).filter(k => pgIsStatusNegative(k) && k !== 'STUN_NOT_CLEANSABLE' && k !== 'SLEEP');
  if (!negs.length) return 0;
  for (const k of negs) delete unit.statuses[k];
  if (ctx.recordLog) {
    ctx.log.push({ cls: 'pg-log-heal', text: `  ✦ Cleansed ${negs.map(pgStatusLabel).join(', ')} from ${unit.label}.` });
  }
  return negs.length;
}

// Area.cleanseOneNegative (10a): removes the single cleansable negative status with the highest turns/stacks
function pgCleanseOneNegative(unit, ctx) {
  const negs = Object.keys(unit.statuses || {}).filter(k => pgIsStatusNegative(k) && k !== 'STUN_NOT_CLEANSABLE' && k !== 'SLEEP');
  if (!negs.length) return 0;
  let pick = negs[0];
  let bestVal = Number(unit.statuses[pick]?.turns ?? unit.statuses[pick]?.stacks ?? 0);
  for (let i = 1; i < negs.length; i++) {
    const k = negs[i];
    const v = Number(unit.statuses[k]?.turns ?? unit.statuses[k]?.stacks ?? 0);
    if (v > bestVal) {
      bestVal = v;
      pick = k;
    }
  }
  delete unit.statuses[pick];
  if (ctx.recordLog) {
    ctx.log.push({ cls: 'pg-log-heal', text: `  ✦ Cleansed ${pgStatusLabel(pick)} from ${unit.label}.` });
  }
  return 1;
}

function pgClearPositiveStatuses(unit, ctx) {
  const pos = Object.keys(unit.statuses || {}).filter(k => !pgIsStatusNegative(k));
  if (!pos.length) return 0;
  for (const k of pos) delete unit.statuses[k];
  if (ctx.recordLog) {
    ctx.log.push({ cls: 'pg-log-status', text: `  ✦ Stripped ${pos.map(pgStatusLabel).join(', ')} from ${unit.label}.` });
  }
  return pos.length;
}

function pgApplyStatus(target, spec, causeUnit, ctx, reasonTag) {
  if (!target || !target.alive || !spec) return false;
  const id = spec.id || spec.type;
  if (!id) return false;
  const { rng, log, recordLog } = ctx;
  const chance = spec.chance !== undefined ? Number(spec.chance) : 1.0;
  if (chance < 1.0 && rng() > chance) return false;

  const isNeg = pgIsStatusNegative(id);
  const bleedBlocked = id === 'BLEED' && (target.id === 'HorselessCarriage' || target.id === 'ManMadeDragon' || target.id === 'LargeMetalMonstrosity');
  if (bleedBlocked) {
    if (recordLog) log.push({ cls: 'pg-log-dodge', text: `  ↳ ${target.label} is immune to ${pgStatusLabel(id)}.` });
    return false;
  }
  const ignImm = causeUnit ? (Number(causeUnit.ignoreImmunityToStatus || 0) * 0.01) : 0;
  const effImm = Math.max(0, (target.immunityToStatus || 0) - ignImm);
  if (isNeg && id !== 'BLEED' && effImm > 0 && rng() < effImm) {
    if (recordLog) log.push({ cls: 'pg-log-dodge', text: `  ↳ ${target.label} resists ${pgStatusLabel(id)}.` });
    return false;
  }

  if (!target.appliedStatuses) target.appliedStatuses = {};
  const tag = reasonTag ? ` [${reasonTag}]` : '';
  const isStack = pgIsStatusStackable(id);

  if (isStack) {
    const addStacks = Math.max(1, Math.round(Number(spec.stacks ?? spec.turns ?? 1)));
    const prev = target.statuses[id]?.stacks || 0;
    target.statuses[id] = { stacks: prev + addStacks, cause: causeUnit || target.statuses[id]?.cause || null };
    target.appliedStatuses[id] = (target.appliedStatuses[id] || 0) + addStacks;
    if (recordLog) {
      log.push({ cls: 'pg-log-status', text: `  ↳ ${target.label} gains +${addStacks} ${pgStatusLabel(id)} (total ${target.statuses[id].stacks})${tag}.` });
    }
    if (isNeg && target.robesOfReversal && !spec._reflected) {
      const foes = (target.side === 'hero' ? ctx.enemies : ctx.heroes).filter(f => f.alive);
      for (const foe of foes) pgApplyStatus(foe, { ...spec, chance: 1.0, _reflected: true }, target, ctx, 'Robes of Reversal');
    }
    return true;
  }

  let turns = Math.max(1, Math.round(Number(spec.turns ?? 2)));
  if ((id === 'EXALT' || id === 'INSPIRE') && causeUnit?.exaltInspireBonusTurns) {
    turns += causeUnit.exaltInspireBonusTurns;
  }
  const prevTurns = target.statuses[id]?.turns || 0;
  const nextTurns = (id === 'DEFENSIVE_STANCE' || id === 'FALSE_LIFE') ? 999 : Math.max(prevTurns, turns);
  target.statuses[id] = {
    turns: nextTurns,
    originalDuration: turns,
    regenPct: spec.regenPct || target.statuses[id]?.regenPct || 0,
    cause: causeUnit || target.statuses[id]?.cause || null
  };
  target.appliedStatuses[id] = (target.appliedStatuses[id] || 0) + 1;
  if (recordLog) {
    const durTxt = nextTurns >= 900 ? 'until hit' : `${nextTurns}t`;
    log.push({ cls: 'pg-log-status', text: `  ↳ ${target.label} gains ${pgStatusLabel(id)} (${durTxt})${tag}.` });
  }
  if (isNeg && target.robesOfReversal && !spec._reflected) {
    const foes = (target.side === 'hero' ? ctx.enemies : ctx.heroes).filter(f => f.alive);
    for (const foe of foes) pgApplyStatus(foe, { ...spec, chance: 1.0, _reflected: true }, target, ctx, 'Robes of Reversal');
  }
  return true;
}

function pgPickWeighted(candidates, rng) {
  let total = 0;
  for (const u of candidates) total += Math.max(1, u.threat);
  let r = rng() * total;
  for (const u of candidates) {
    r -= Math.max(1, u.threat);
    if (r <= 0) return u;
  }
  return candidates[candidates.length - 1];
}

function pgPickSingleEnemy(attacker, candidates, mode, rng) {
  const alive = candidates.filter(u => u.alive);
  if (!alive.length) return null;
  if (mode === 'lowest_hp' || mode === 'lowest_hp_enemy') return alive.reduce((a, b) => (a.hp < b.hp ? a : b));
  if (mode === 'lowest_relative_enemy') return alive.reduce((a, b) => ((a.hp / a.maxHp) < (b.hp / b.maxHp) ? a : b));
  if (mode === 'highest_hp' || mode === 'highest_hp_enemy') return alive.reduce((a, b) => (a.hp > b.hp ? a : b));
  if (mode === 'random' || mode === 'random_enemy' || mode === 'unweighted_enemy') return alive[Math.floor(rng() * alive.length)];
  // Taunt override
  const taunt = attacker.statuses?.TAUNT;
  if (taunt && taunt.cause && taunt.cause.alive && alive.includes(taunt.cause)) return taunt.cause;
  // HIT mark priority
  const marked = alive.filter(u => u.statuses?.HIT);
  if (marked.length) return pgPickWeighted(marked, rng);
  if (attacker.aimsAtLowestHp) return alive.reduce((a, b) => (a.hp < b.hp ? a : b));
  if (attacker.ignoresThreat) return alive[Math.floor(rng() * alive.length)];
  return pgPickWeighted(alive, rng);
}

function pgSelectTargets(attacker, allies, foes, mode, hits, rng, sameTargets) {
  const isMad = Boolean(attacker.statuses?.MADNESS);
  const effectiveFoes = (isMad ? allies : foes).filter(u => u.alive);
  const effectiveAllies = (isMad ? foes : allies).filter(u => u.alive);
  const poolNoSelf = [...allies, ...foes].filter(u => u.alive && u !== attacker);

  if (mode === 'same_targets' && Array.isArray(sameTargets)) return sameTargets.filter(u => u.alive);
  if (mode === 'self') return attacker.alive ? [attacker] : [];
  if (mode === 'all_allies') return effectiveAllies;
  if (mode === 'lowest_hp_ally') {
    if (!effectiveAllies.length) return [];
    return [effectiveAllies.reduce((a, b) => ((a.hp / a.maxHp) < (b.hp / b.maxHp) ? a : b))];
  }
  if (mode === 'aoe_enemies' || mode === 'all_enemies') return effectiveFoes;
  if (mode === 'all_except_self') return poolNoSelf;
  if (mode === 'random_except_self') return poolNoSelf.length ? [poolNoSelf[Math.floor(rng() * poolNoSelf.length)]] : [];
  if (mode === 'two_distinct_enemies' || mode === 'four_distinct_enemies') {
    const n = mode === 'four_distinct_enemies' ? 4 : 2;
    const copy = effectiveFoes.slice();
    const out = [];
    while (copy.length && out.length < n) {
      const idx = Math.floor(rng() * copy.length);
      out.push(copy.splice(idx, 1)[0]);
    }
    return out;
  }
  if (mode === 'two_lowest_absolute_enemies') {
    return effectiveFoes.slice().sort((a, b) => a.hp - b.hp).slice(0, 2);
  }
  if (mode === 'random_n') {
    const n = Math.max(1, Number(hits || 2));
    const out = [];
    for (let k = 0; k < n; k++) {
      if (!effectiveFoes.length) break;
      out.push(effectiveFoes[Math.floor(rng() * effectiveFoes.length)]);
    }
    return out;
  }
  if (mode === 'lowest_hp_enemy' || mode === 'lowest_hp' || mode === 'lowest_relative_enemy' || mode === 'highest_hp_enemy' || mode === 'highest_hp' || mode === 'random_enemy' || mode === 'unweighted_enemy' || mode === 'random') {
    const out = [];
    const n = Math.max(1, Number(hits || 1));
    for (let k = 0; k < n; k++) {
      const t = pgPickSingleEnemy(attacker, effectiveFoes, mode, rng);
      if (t) out.push(t);
    }
    return out;
  }
  // default single threat-weighted target (repeats for hits > 1)
  const out = [];
  const n = Math.max(1, Number(hits || 1));
  for (let k = 0; k < n; k++) {
    const t = pgPickSingleEnemy(attacker, effectiveFoes, 'threat', rng);
    if (t) out.push(t);
  }
  return out;
}

function pgRollDamage(attacker) {
  let baseRoll = attacker.minDamage + (attacker.rng ? attacker.rng() : Math.random()) * (attacker.maxDamage - attacker.minDamage);
  return baseRoll;
}

function pgHandleUnitDeath(victim, killer, allies, foes, ctx) {
  if (victim.alive) return;
  const { log, recordLog } = ctx;
  // Amulet of Resurrection (10b L2030: 40% revive at 100% HP, clear negative statuses)
  if (victim.resurrectChances && victim.resurrectChances.length) {
    for (const rc of victim.resurrectChances) {
      if (ctx.rng() < rc.chance) {
        victim.alive = true;
        victim.hp = victim.maxHp;
        pgClearNegativeStatuses(victim, ctx);
        if (recordLog) log.push({ cls: 'pg-log-heal', text: `  ✦ ${victim.label} is resurrected by ${rc.name} (${victim.hp}/${victim.maxHp} HP)!` });
        return;
      }
    }
  }
  // HiddenLesserPhoenix self-revive (Bizarre Genealogy)
  if (victim.passiveMeta?.reviveMaxCount && (victim.reviveCount || 0) < victim.passiveMeta.reviveMaxCount) {
    if (ctx.rng() < (victim.passiveMeta.reviveChance || 0.25)) {
      victim.reviveCount = (victim.reviveCount || 0) + 1;
      victim.alive = true;
      victim.hp = Math.max(1, Math.round(victim.maxHp * 0.5));
      if (recordLog) log.push({ cls: 'pg-log-heal', text: `  ✦ ${victim.label} rises from the ashes (${victim.reviveCount}/${victim.passiveMeta.reviveMaxCount})!` });
      return;
    }
  }
  if (recordLog) log.push({ cls: 'pg-log-death', text: `  ☠ ${victim.label} falls!` });

  // HandGrenade on death (09c L871: 5x phys AoE + Ablaze 3t)
  const victimFoes = victim.side === 'hero' ? ctx.enemies : ctx.heroes;
  if (victim.handGrenade) {
    if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${victim.label}'s Hand Grenade explodes!` });
    for (const f of victimFoes.filter(u => u.alive)) {
      pgDealHit(victim, f, 5.0, false, { label: 'Hand Grenade', guaranteedHit: true, skipPassiveOnHit: true, skipCounter: true }, ctx, true);
      if (f.alive) pgApplyStatus(f, { id: 'ABLAZE', turns: 3, chance: 1.0 }, victim, ctx, 'Hand Grenade');
    }
  }

  // Log curse triggers on death (cannot spawn full minion entity in MVP)
  const curseIds = ['DRACONIC_CURSE', 'ABHORRENT_CURSE', 'OMINOUS_CURSE', 'GREATER_CURSE', 'CURSE', 'LESSER_CURSE', 'SINISTER_CURSE'];
  for (const cid of curseIds) {
    if (victim.statuses?.[cid] && recordLog) {
      log.push({ cls: 'pg-log-status', text: `  ↳ ${pgStatusLabel(cid)} triggers on ${victim.label}'s death (summon omitted in sim).` });
    }
  }

  // Own death burst (e.g., AncientAlchemist) & on-death status burst (e.g., EldritchAlchemist)
  const killerAllies = killer ? (killer.side === 'hero' ? ctx.heroes : ctx.enemies) : [];
  if (victim.passiveMeta?.ownDeathBurst && victim.passiveMeta?.deathBurstMultiplier) {
    if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${victim.label}'s death burst triggers!` });
    for (const f of victimFoes.filter(u => u.alive)) {
      pgDealHit(victim, f, victim.passiveMeta.deathBurstMultiplier, true, { label: 'Death Burst', guaranteedHit: true, skipPassiveOnHit: true, skipCounter: true }, ctx, true);
    }
  }
  if (victim.passiveMeta?.onDeathStatuses) {
    const ods = victim.passiveMeta.onDeathStatuses;
    const victimAllies = victim.side === 'hero' ? ctx.heroes : ctx.enemies;
    if (ods.enemies?.length) {
      for (const f of victimFoes.filter(u => u.alive)) {
        for (const st of ods.enemies) pgApplyStatus(f, st, victim, ctx, victim.passiveMeta.name);
      }
    }
    if (ods.allies?.length) {
      for (const a of victimAllies.filter(u => u.alive && u !== victim)) {
        for (const st of ods.allies) pgApplyStatus(a, st, victim, ctx, victim.passiveMeta.name);
      }
    }
  }

  // Any-death burst chance (e.g., EldritchPhilosopher)
  for (const u of [...ctx.heroes, ...ctx.enemies].filter(x => x.alive && x !== victim && x.passiveMeta?.anyDeathBurstChance)) {
    if (ctx.rng() < u.passiveMeta.anyDeathBurstChance) {
      const uFoes = u.side === 'hero' ? ctx.enemies : ctx.heroes;
      const t = pgPickSingleEnemy(u, uFoes, 'random', ctx.rng);
      if (t) {
        if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${u.label}'s Death Burst strikes ${t.label}!` });
        pgDealHit(u, t, 1.0, u.isMagic, { label: 'Volatile Burst', skipCounter: true }, ctx);
      }
    }
  }

  if (killer && killer.alive && killer.passiveMeta && !ctx.inKillProc) {
    ctx.inKillProc = true;
    try {
      if (killer.passiveMeta.deathEvasionToAlly && killer.passiveMeta.deathEvasionTurns) {
        const injured = killerAllies.filter(a => a.alive && a !== killer).sort((a, b) => a.hp - b.hp)[0] || killer;
        pgApplyStatus(injured, { id: 'EVASION', turns: killer.passiveMeta.deathEvasionTurns, chance: 1.0 }, killer, ctx, killer.passiveMeta.name);
      }
      if (killer.passiveMeta.attacksOnEnemyDeath && killer.alive) {
        const nextFoe = pgPickSingleEnemy(killer, victim.side === 'hero' ? ctx.heroes : ctx.enemies, 'threat', ctx.rng);
        if (nextFoe) {
          if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${killer.label} gains a bonus attack on kill!` });
          pgDealHit(killer, nextFoe, 1.0, killer.isMagic, { label: 'Kill Strike', skipCounter: true }, ctx);
        }
      }
    } finally {
      ctx.inKillProc = false;
    }
  }

  // On ally death trigger (e.g., ElDiablo)
  const victimAllies = victim.side === 'hero' ? ctx.heroes : ctx.enemies;
  for (const a of victimAllies.filter(x => x.alive && x !== victim && x.passiveMeta?.attacksOnAllyDeath)) {
    const f = pgPickSingleEnemy(a, victimFoes, 'threat', ctx.rng);
    if (f) {
      if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${a.label} avenges ${victim.label}!` });
      pgDealHit(a, f, 1.0, a.isMagic, { label: 'Avenging Strike', skipCounter: true }, ctx);
    }
  }
}

function pgApplyOnHitPassives(attacker, defender, dmgDealt, opts, ctx) {
  if (!attacker.alive || !defender) return;
  const p = attacker.passiveMeta;
  const rank = attacker.ascRank || 0;

  // Structured getPassiveHitEffects() & onTargetHit (e.g. DaturaHierophant's 4x 35% independent rolls!)
  if (p?.onHitStatuses && p.onHitStatuses.length && defender.alive) {
    for (const st of p.onHitStatuses) {
      pgApplyStatus(defender, st, attacker, ctx, p.name);
    }
  }

  // Rank-scaled Hidden passive on-hit hooks
  if (p?.hook === 'hidden_ghost_knight_stun' && defender.alive) {
    pgApplyStatus(defender, { id: 'STUN', turns: (p.hookParams?.stunBase || 2) + rank * (p.hookParams?.stunPerRank || 1), chance: 1.0 }, attacker, ctx, p.name);
  } else if (p?.hook === 'hidden_royal_taunt' && defender.alive) {
    pgApplyStatus(defender, { id: 'TAUNT', turns: (p.hookParams?.tauntBase || 1) + rank * (p.hookParams?.tauntPerRank || 1), chance: 1.0 }, attacker, ctx, p.name);
  } else if (p?.hook === 'hidden_desert_archer_stun' && defender.alive) {
    const ch = (p.hookParams?.chanceBase || 0.1) + rank * (p.hookParams?.chancePerRank || 0.05);
    pgApplyStatus(defender, { id: 'STUN', turns: p.hookParams?.turns || 1, chance: ch }, attacker, ctx, p.name);
  } else if (p?.hook === 'hidden_snake_poisoning_fang' && defender.alive) {
    const hp = p.hookParams || {};
    const pCh = Math.min(1.0, (hp.poisonChanceBase || 0.5) + rank * (hp.poisonChancePerRank || 0));
    const pTurns = (hp.poisonTurnsBase || 1) + rank * (hp.poisonTurnsPerRank || 1);
    const bCh = (hp.bleedChanceBase || 0.175) + rank * (hp.bleedChancePerRank || 0.025);
    const bStacks = (hp.bleedBase || 1) + rank * (hp.bleedPerRank || 25) + Math.floor(ctx.rng() * (hp.bleedRandMax || 130));
    pgApplyStatus(defender, { id: 'POISON', turns: pTurns, chance: pCh }, attacker, ctx, p.name);
    pgApplyStatus(defender, { id: 'BLEED', stacks: bStacks, chance: bCh }, attacker, ctx, p.name);
  }

  // bleedDamageDivisor (e.g., ScarletEngraver)
  const bDiv = opts.bleedDamageDivisor || attacker.bleedDamageDivisor || 0;
  if (bDiv > 0 && dmgDealt > 0 && defender.alive) {
    const stacks = Math.max(1, Math.round(dmgDealt / bDiv));
    pgApplyStatus(defender, { id: 'BLEED', stacks, chance: 1.0 }, attacker, ctx, 'Bleed');
  }

  // stunChanceOnLowerHp (e.g., BlackRegent / BlackTyrant / DreadRegent)
  if (attacker.stunChanceOnLowerHp > 0 && defender.alive && defender.hp < attacker.hp) {
    pgApplyStatus(defender, { id: 'STUN', turns: 1, chance: attacker.stunChanceOnLowerHp }, attacker, ctx, 'Crushing Presence');
  }
}

function pgResolveIncomingDamage(rawDmg, defender, isMagic, armorIgnore, isTrueDamage, ctx) {
  let dmg = isTrueDamage ? Math.max(1, Math.round(rawDmg)) : pgMitigateDamage(rawDmg, defender, isMagic, armorIgnore);

  // Physical passives pre-incoming-multipliers (03 L922-930)
  if (!isMagic && !isTrueDamage) {
    if (defender.incorporeal) dmg = 1;
    else if (defender.bizarreGenealogy) dmg *= 0.25;
  }

  // Incoming damage modifiers (additive status/doctrine + multiplicative trait, rounded once: 03 L503-531, L931-938)
  let inAdd = 1.0;
  if (defender.statuses?.RAGE) inAdd += 0.30;
  if (defender.statuses?.PETRIFY) inAdd += 0.10;
  if (defender.statuses?.SINISTER_CURSE) inAdd += 0.50;
  if (defender.ragebound) inAdd += 0.35;
  const inMult = inAdd * (defender.damageTakenMult || 1.0);
  dmg = Math.round(dmg * inMult);

  // Flat DR (03 L939-949, L986-997; 11 L666-671; DEX pc 0772-077e): floor(CON/8) + EXALT(5) + Party Pet BARRIER
  const flatDr = Math.floor((defender.constitution || 0) / 8)
    + (defender.statuses?.EXALT ? 5 : 0)
    + (defender.isHero ? (ctx?.partyPet?.barrier || 0) : 0);
  dmg = Math.max(1, dmg - flatDr);

  // PASSIVE_HIDDEN_MASSIVE_INCORPOREAL_BODY (03 L940-946): unconditionally clamps physical hits to 1
  if (!isMagic && !isTrueDamage && defender.massiveIncorporeal) {
    dmg = 1;
  }
  return dmg;
}

function pgApplyDirectDamage(defender, rawDmg, isMagic, armorIgnore, isTrueDamage, ctx) {
  let dmg = pgResolveIncomingDamage(rawDmg, defender, isMagic, armorIgnore, isTrueDamage, ctx);
  let absorbed = 0;
  if (defender.shield > 0) {
    absorbed = Math.min(defender.shield, dmg);
    defender.shield -= absorbed;
    dmg -= absorbed;
  }
  const totalDmg = dmg + absorbed;
  defender.hp = Math.max(0, defender.hp - dmg);
  defender.dmgTaken += dmg;
  return { hpDmg: dmg, absorbed, totalDmg };
}

function pgDealHit(attacker, defender, mult, isMagic, opts, ctx, allowDeadAttacker = false) {
  if (!defender || !defender.alive || (!attacker.alive && !allowDeadAttacker)) return 0;
  const { rng, log, recordLog, localDarkness } = ctx;

  // Decoy pet check (18 L281, 12 L2820-2825: threat-weighted decoy / (partyThreat + decoy))
  if (!attacker.isHero && defender.isHero && ctx.partyPet?.traits?.length) {
    const decoy = ctx.partyPet.traits.find(t => t.id === 'DECOY');
    if (decoy) {
      const decoyWeight = 0.01 * decoy.lv;
      const partyThreat = (ctx.heroes || []).filter(h => h.alive).reduce((s, h) => s + Math.max(1, h.threat || 1), 0);
      if (rng() < decoyWeight / (partyThreat + decoyWeight)) {
        if (recordLog) log.push({ cls: 'pg-log-dodge', text: `  ↳ Party Pet (${ctx.partyPet.name}) [Decoy] intercepts ${attacker.label}'s attack on ${defender.label}!` });
        return 0;
      }
    }
  }

  const hitProb = pgHitChance(attacker, defender, isMagic, localDarkness);
  if (!opts.guaranteedHit && rng() > hitProb) {
    if (recordLog) log.push({ cls: 'pg-log-dodge', text: `  ↳ ${defender.label} dodges ${attacker.label} (${Math.round((1 - hitProb) * 100)}% dodge).` });
    if (opts.applyEffectOnDodge && opts.dodgeStatuses) {
      for (const st of opts.dodgeStatuses) pgApplyStatus(defender, st, attacker, ctx, opts.label);
    }
    // On-dodge gear triggers (AerodynamicGarb, LuckyCape, DeepwalkerBoots, DeepwalkerCape)
    if (defender.aerodynamicGarb && !defender.statuses?.SLEEP) {
      defender.dodgeCount = Math.min(10, (defender.dodgeCount || 0) + 1);
    }
    if (!opts.skipCounter && defender.alive && attacker.alive && !defender.statuses?.SLEEP) {
      if (defender.aerodynamicGarb) {
        if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${defender.label} [Aerodynamic Garb] parries ${attacker.label}!` });
        pgDealHit(defender, attacker, 2.0, defender.isMagic, { label: 'Parry', skipCounter: true, isExtraAttack: true }, ctx);
      }
      if (defender.dodgeCounterattack && attacker.alive && defender.alive) {
        if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${defender.label} [Lucky Cape] counters on dodge!` });
        pgDealHit(defender, attacker, 1.0, defender.isMagic, { label: 'Dodge Counter', skipCounter: true, isExtraAttack: true }, ctx);
      }
      if (defender.itemLunaHooks && attacker.alive && defender.alive) {
        for (const lh of defender.itemLunaHooks) {
          if (lh.onDodgeStrike && attacker.alive && defender.alive && rng() < lh.onDodgeStrike.chance) {
            if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${defender.label} [${lh.name}] parries ${attacker.label}!` });
            pgDealHit(defender, attacker, lh.onDodgeStrike.mult || 1.0, defender.isMagic, { label: lh.name, skipCounter: true, isExtraAttack: true }, ctx);
          }
        }
      }
    }
    return 0;
  }

  // Damage negation buffs
  if (defender.statuses?.DEFENSIVE_STANCE) {
    delete defender.statuses.DEFENSIVE_STANCE;
    if (recordLog) log.push({ cls: 'pg-log-dodge', text: `  ↳ ${defender.label}'s Defensive Stance negates the hit!` });
    return 0;
  }
  if (defender.statuses?.FALSE_LIFE) {
    delete defender.statuses.FALSE_LIFE;
    if (recordLog) log.push({ cls: 'pg-log-dodge', text: `  ↳ ${defender.label}'s False Life negates the hit!` });
    return 0;
  }

  let baseRoll = attacker.minDamage + rng() * (attacker.maxDamage - attacker.minDamage);
  if (attacker.beatTheOdds) {
    baseRoll = Math.max(
      baseRoll,
      attacker.minDamage + rng() * (attacker.maxDamage - attacker.minDamage),
      attacker.minDamage + rng() * (attacker.maxDamage - attacker.minDamage)
    );
  }
  let raw = baseRoll * mult;

  // Outgoing damage modifiers (03 L349-482, L886-898; 04a L7932-8095)
  if (attacker.statuses?.POISON) {
    const pCause = attacker.statuses.POISON.cause;
    let pRed = 0.20 + (pCause?.poisonBonus || 0) * 0.01;
    if (pCause?.passiveMeta?.corrosivePoisonPerStatus) {
      pRed += Object.keys(attacker.statuses || {}).length * pCause.passiveMeta.corrosivePoisonPerStatus;
    }
    raw *= (1 - Math.min(0.95, pRed));
  }
  if (attacker.statuses?.ENTANGLE && !attacker.isHero) raw *= 0.80;
  let outAdd = 1.0;
  if (attacker.statuses?.FRENZY) outAdd += 0.30;
  if (attacker.statuses?.RAGE) outAdd += 0.30;
  if (attacker.statuses?.ANOINTED) outAdd += 0.25;
  if (attacker.statuses?.INSPIRE) outAdd += 0.25;
  if (attacker.statuses?.EXALT) outAdd += 0.25;
  if (attacker.statuses?.DELIRIUM) outAdd += 1.00;
  if (attacker.statuses?.SKELETON_KEY) outAdd += 1.00;
  if (attacker.ragebound) outAdd += 0.35;
  if (attacker.eyeForAnEye && attacker.hp <= attacker.maxHp * 0.5) outAdd += 0.50;
  if (attacker.passiveMeta?.damageBonusPerSelfStatus) {
    const selfStCount = Object.keys(attacker.statuses || {}).length;
    outAdd += Math.min(attacker.passiveMeta.damageBonusPerSelfStatusCap || 2.0, selfStCount * attacker.passiveMeta.damageBonusPerSelfStatus);
  }
  raw *= outAdd;
  if (attacker.statuses?.BLOODLUST) raw *= 1.70;
  if (attacker.statuses?.TIRED) raw *= 0.50;

  // Crit & Devastating Hit (Pet Savage) roll (10a L876-894, 11 L551-561, DEX Area.resolveDamage pc 059f-05d5)
  const critRoll = pgRollCritMultiplier(attacker, opts.critMult || 1.0, ctx);
  const isCrit = critRoll.isCrit;
  const isDevastating = critRoll.isDevastating;
  if (isCrit) raw *= critRoll.mult;

  // Extra attack flat bonus (WarCloak: 11 L705-712, added after crit & outgoing status mults, pre-armor)
  if (opts.isExtraAttack && attacker.extraAttackBonusDamage > 0) {
    raw += attacker.extraAttackBonusDamage;
  }

  // Verified Java fix (11 L592): darknessDamageAmplification is already fractional per 1 darkness
  if (attacker.darknessDamageAmp > 0 && localDarkness > 0) {
    raw *= (1 + localDarkness * attacker.darknessDamageAmp);
  }
  if (attacker.passiveMeta?.darknessDamageScaleMax && localDarkness > 0) {
    raw *= (1 + Math.min(attacker.passiveMeta.darknessDamageScaleMax, localDarkness) * 0.01);
  }
  // LONE_WOLF (11 L544, DEX pc 0528): +5% dmg per unoccupied or fallen ally slot out of 4
  if (attacker.loneWolf && attacker.side === 'hero') {
    const livingOtherAllies = (ctx.heroes || []).filter(h => h !== attacker && h.alive).length;
    const emptyOrFallen = Math.max(0, 3 - livingOtherAllies);
    raw *= (1 + emptyOrFallen * 0.05);
  }
  // Gear outgoing multipliers
  if (attacker.outgoingDamageMultiplier && attacker.outgoingDamageMultiplier !== 1.0) raw *= attacker.outgoingDamageMultiplier;
  if (attacker.oceansPressure && attacker.constitution < 350) raw *= 0.5;
  if (attacker.randomDamageRange) raw *= (rng() * 2.0);
  if (attacker.aerodynamicGarb && (attacker.dodgeCount || 0) > 0) raw *= (1 + Math.min(10, attacker.dodgeCount) * 0.1);
  if (attacker.hourglassOfRuin && ctx.actedThisTurn) {
    let otherActed = 0;
    for (const u of ctx.actedThisTurn) if (u !== attacker) otherActed++;
    raw *= (1 + otherActed * 0.25);
  }
  if (attacker.itemLunaHooks) {
    for (const lh of attacker.itemLunaHooks) {
      if (lh.damageMultIfStatus && defender.statuses?.[lh.damageMultIfStatus.status]) {
        raw *= lh.damageMultIfStatus.mult;
      }
    }
  }
  // Passive target-status damage multipliers (Meteoric Rain +50% vs STUN 11 L737-765; Frozen Wrath +5%/status 11 L767-769)
  if (attacker.passiveMeta?.damageMultIfStatus && defender.statuses?.[attacker.passiveMeta.damageMultIfStatus.status]) {
    raw *= attacker.passiveMeta.damageMultIfStatus.mult;
  }
  if (attacker.passiveMeta?.damageBonusPerTargetStatus) {
    const defStCount = Object.keys(defender.statuses || {}).length;
    if (defStCount > 0) raw *= (1 + defStCount * attacker.passiveMeta.damageBonusPerTargetStatus);
  }
  // CarrionCleaver flat bonus damage = target bleed stacks (11 L829-834, pre-armor)
  if (attacker.carrionCleaver && defender.statuses?.BLEED?.stacks > 0) {
    raw += defender.statuses.BLEED.stacks;
  }

  // Defense mitigation, physical passives, incoming multipliers, flat DR & massiveIncorporeal
  const totalIgnore = Math.min(1, (opts.ignoreDef || 0) + (attacker.armorIgnore || 0));
  let dmg = pgResolveIncomingDamage(raw, defender, isMagic, totalIgnore, Boolean(opts.isTrueDamage), ctx);

  // Wake SLEEP on hit
  if (defender.statuses?.SLEEP) {
    delete defender.statuses.SLEEP;
    if (recordLog) log.push({ cls: 'pg-log-status', text: `  ↳ ${defender.label} wakes up from the hit!` });
  }

  // Shield absorption
  let absorbed = 0;
  if (defender.shield > 0) {
    absorbed = Math.min(defender.shield, dmg);
    defender.shield -= absorbed;
    dmg -= absorbed;
  }
  const totalDmg = dmg + absorbed;
  defender.hp = Math.max(0, defender.hp - dmg);
  attacker.dmgDealt += totalDmg;
  defender.dmgTaken += dmg;

  // Lifesteal (03 L959-961, 11 L1244, DEX pc 116a-1187: based on pre-shield resolved damage totalDmg)
  if (attacker.lifesteal > 0 && totalDmg > 0 && attacker.alive && !attacker.statuses?.BLOODFLAME) {
    const ls = Math.round(totalDmg * attacker.lifesteal);
    if (ls > 0) {
      const actual = Math.max(0, Math.min(attacker.maxHp - attacker.hp, ls));
      attacker.hp += actual;
      attacker.healingDone += actual;
    }
  }
  // Ophidian weapons: shield +25% damage dealt (11 L1178-1180)
  if (attacker.shieldFromDmgPct > 0 && totalDmg > 0 && attacker.alive) {
    const addSh = Math.round(totalDmg * attacker.shieldFromDmgPct);
    if (addSh > 0) attacker.shield += addSh;
  }

  if (recordLog) {
    const tag = opts.label ? `[${opts.label}] ` : '';
    const critTxt = isDevastating ? ' DEVASTATING HIT!' : (isCrit ? ' CRIT!' : '');
    const shTxt = absorbed > 0 ? ` (${absorbed} shielded)` : '';
    const lineCls = isDevastating ? 'pg-log-devastating' : (isCrit ? 'pg-log-crit' : (opts.isAoe ? 'pg-log-aoe' : ''));
    log.push({
      cls: lineCls,
      text: `  • ${attacker.label} ${tag}hits ${defender.label} for ${dmg}${shTxt}${critTxt} (${defender.hp}/${defender.maxHp} HP)`
    });
  }

  // THORNS backlash on attacker (1% of damage dealt per stack, ignoring defense)
  if (!opts.skipThorns && attacker.alive && attacker.statuses?.THORNS?.stacks > 0 && totalDmg > 0) {
    const tStacks = attacker.statuses.THORNS.stacks;
    const tDmg = Math.max(1, Math.round(totalDmg * tStacks * 0.01));
    attacker.hp = Math.max(0, attacker.hp - tDmg);
    attacker.dmgTaken += tDmg;
    if (recordLog) {
      log.push({ cls: 'pg-log-status', text: `  ↳ ${attacker.label} takes ${tDmg} Thorns self-damage (${tStacks} stacks) (${attacker.hp}/${attacker.maxHp} HP).` });
    }
    if (attacker.hp <= 0) {
      attacker.alive = false;
      pgHandleUnitDeath(attacker, defender, ctx.heroes, ctx.enemies, ctx);
    }
  }

  // Execute threshold
  if (opts.executePct && defender.alive && defender.hp > 0) {
    const ratio = defender.hp / defender.maxHp;
    const hitExec = opts.inclusiveExecute ? (ratio <= opts.executePct) : (ratio < opts.executePct);
    if (hitExec) {
      defender.hp = 0;
      if (recordLog) log.push({ cls: 'pg-log-death', text: `  ☠ ${attacker.label} executes ${defender.label}!` });
    }
  }

  const prevBleedStacks = defender.statuses?.BLEED?.stacks || 0;
  if (defender.hp <= 0) {
    defender.alive = false;
    // CarrionCleaver: spread bleed stacks on kill (11 L1355-1380)
    if (attacker.carrionCleaver && prevBleedStacks > 0) {
      const otherFoes = (defender.side === 'enemy' ? ctx.enemies : ctx.heroes).filter(f => f.alive && f !== defender);
      if (otherFoes.length) {
        const dst = otherFoes[Math.floor(rng() * otherFoes.length)];
        pgApplyStatus(dst, { id: 'BLEED', stacks: prevBleedStacks, chance: 1.0 }, attacker, ctx, 'Carrion Cleaver');
      }
    }
    pgHandleUnitDeath(defender, attacker, ctx.heroes, ctx.enemies, ctx);
  } else {
    // Passive on-hit effects
    if (!opts.skipPassiveOnHit && attacker.alive) {
      pgApplyOnHitPassives(attacker, defender, totalDmg, opts, ctx);
    }
    // Item on-hit effects (onTargetHit, LunaCombatItem.onHit, Carcosa, self-hit costs)
    if (attacker.alive && !opts.skipItemOnHit) {
      if (attacker.itemOnTargetHit && attacker.itemOnTargetHit.length) {
        for (const st of attacker.itemOnTargetHit) {
          if (!defender.alive) break;
          const spec = st.turnsMin !== undefined
            ? { id: st.id, turns: st.turnsMin + Math.floor(rng() * (st.turnsMax - st.turnsMin + 1)), chance: st.chance }
            : st;
          pgApplyStatus(defender, spec, attacker, ctx, st._src);
        }
      }
      if (attacker.frenzyOnHit) {
        pgApplyStatus(attacker, { id: 'FRENZY', turns: 3, chance: 1.0 }, attacker, ctx, 'Serpent Wraps');
      }
      if (attacker.sleepOnCritical && isCrit) {
        pgApplyStatus(attacker, { id: 'SLEEP', turns: 10, chance: 1.0 }, attacker, ctx, 'Sleep on Crit');
      }
      if (attacker.stunAfterAttack) {
        pgApplyStatus(attacker, { id: 'STUN', turns: 1, chance: 1.0 }, attacker, ctx, 'Serpent Fleece');
      }
      if (attacker.goneWithTheWind) {
        if (rng() < 0.5) pgApplyStatus(attacker, { id: 'EVASION', turns: 1, chance: 1.0 }, attacker, ctx, 'Gone With The Wind');
        if (isCrit && rng() < 0.5) pgApplyStatus(attacker, { id: 'GREATER_EVASION', turns: 1, chance: 1.0 }, attacker, ctx, 'Gone With The Wind');
      }
      if (attacker.deadlyThrowingKnife && defender.alive) {
        pgApplyStatus(defender, { id: 'HIT', turns: 3, chance: 1.0 }, attacker, ctx, 'Deadly Throwing Knife');
      }
      if (attacker.carrionCleaver && totalDmg >= 3 && defender.alive) {
        pgApplyStatus(defender, { id: 'BLEED', stacks: Math.floor(totalDmg / 3), chance: 1.0 }, attacker, ctx, 'Carrion Cleaver');
      }
      if (attacker.spellbreaker && !opts.isFollowup && defender.alive) {
        const stripped = pgClearPositiveStatuses(defender, ctx);
        if (stripped > 0) {
          pgDealHit(attacker, defender, stripped * 0.75, true, { label: 'Spellbreaker', skipCounter: true, isFollowup: true, skipItemOnHit: true }, ctx);
        }
      }
      if (attacker.itemLunaHooks && attacker.itemLunaHooks.length) {
        for (const lh of attacker.itemLunaHooks) {
          if (lh.onHit) {
            for (const st of lh.onHit) {
              if (!defender.alive) break;
              const spec = st.stacksMin !== undefined
                ? { id: st.id, stacks: st.stacksMin + Math.floor(rng() * (st.stacksMax - st.stacksMin + 1)), chance: st.chance }
                : st;
              pgApplyStatus(defender, spec, attacker, ctx, lh.name);
            }
          }
          if (lh.onHitCrit && isCrit && defender.alive) {
            for (const st of lh.onHitCrit) pgApplyStatus(defender, st, attacker, ctx, lh.name);
          }
          if (lh.onHitRandomOne && defender.alive && rng() < lh.onHitRandomOne.chance) {
            const pick = lh.onHitRandomOne.options[Math.floor(rng() * lh.onHitRandomOne.options.length)];
            const dst = pick.target === 'self' ? attacker : defender;
            const spec = pick.stacksMin !== undefined
              ? { id: pick.id, stacks: pick.stacksMin + Math.floor(rng() * (pick.stacksMax - pick.stacksMin + 1)), chance: 1.0 }
              : { id: pick.id, turns: pick.turns || 1, chance: 1.0 };
            pgApplyStatus(dst, spec, attacker, ctx, lh.name);
          }
        }
      }
      // SpringfieldBayonet: follow-up hits trigger 2.0x bayonet strike (11 L1391)
      if (attacker.springfieldBayonet && opts.isFollowup && !opts.isBayonet && defender.alive) {
        pgDealHit(attacker, defender, 2.0, false, { label: 'Springfield Bayonet', skipCounter: true, isBayonet: true, skipItemOnHit: true, isExtraAttack: true }, ctx);
      }
    }
    // Defender onSelfHit passive (DivineChampion, DivineParagon, PrimordialChampion)
    if (defender.passiveMeta?.onSelfHitStatuses?.length) {
      for (const st of defender.passiveMeta.onSelfHitStatuses) {
        pgApplyStatus(defender, st, defender, ctx, defender.passiveMeta.name);
      }
    }
    // Defender item onDamaged / onSelfHit / retaliation / FireAndIce / thornsWhenHitStacks
    if (defender.alive) {
      if (defender.thornsWhenHitStacks > 0 && attacker.alive) {
        pgApplyStatus(attacker, { id: 'THORNS', stacks: defender.thornsWhenHitStacks, chance: 1.0 }, defender, ctx, 'Floral Thorns');
      }
      if (defender.fireAndIce && attacker.alive) {
        pgApplyStatus(attacker, { id: 'ABLAZE', turns: 1, chance: 1.0 }, defender, ctx, 'Fire and Ice');
        pgApplyStatus(attacker, { id: 'FROZEN', turns: 1, chance: 1.0 }, defender, ctx, 'Fire and Ice');
      }
      if (defender.itemOnSelfHit && defender.itemOnSelfHit.length) {
        for (const st of defender.itemOnSelfHit) {
          if (st.target === 'attacker' && attacker.alive) {
            pgApplyStatus(attacker, st, defender, ctx, st._src);
          } else if (st.target === 'self') {
            pgApplyStatus(defender, st, defender, ctx, st._src);
          }
        }
      }
      if (defender.itemLunaHooks && totalDmg > 0) {
        for (const lh of defender.itemLunaHooks) {
          if (lh.onDamaged) {
            for (const st of lh.onDamaged) pgApplyStatus(defender, st, defender, ctx, lh.name);
          }
        }
      }
      if (!opts.skipCounter && attacker.alive) {
        if (defender.retaliationPhys > 0) {
          const rRes = pgApplyDirectDamage(attacker, defender.retaliationPhys, false, defender.armorIgnore || 0, false, ctx);
          defender.dmgDealt += rRes.totalDmg;
          if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ↳ ${defender.label} retaliates for ${rRes.hpDmg}${rRes.absorbed ? ` (${rRes.absorbed} shielded)` : ''} phys (${attacker.hp}/${attacker.maxHp} HP).` });
          if (attacker.hp <= 0) { attacker.alive = false; pgHandleUnitDeath(attacker, defender, ctx.heroes, ctx.enemies, ctx); }
        }
        if (defender.retaliationMag > 0 && attacker.alive) {
          const rRes = pgApplyDirectDamage(attacker, defender.retaliationMag, true, defender.armorIgnore || 0, false, ctx);
          defender.dmgDealt += rRes.totalDmg;
          if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ↳ ${defender.label} retaliates for ${rRes.hpDmg}${rRes.absorbed ? ` (${rRes.absorbed} shielded)` : ''} mag (${attacker.hp}/${attacker.maxHp} HP).` });
          if (attacker.hp <= 0) { attacker.alive = false; pgHandleUnitDeath(attacker, defender, ctx.heroes, ctx.enemies, ctx); }
        }
      }
    }
    // Counterattack (ElSalvador, Bushido, ElDiablo, HiddenPirateKing, HiddenRoyalRightHand, gear, Reactive)
    if (!opts.skipCounter && defender.alive && attacker.alive && !defender.statuses?.SLEEP) {
      let cc = defender.counterattack || 0;
      if (defender.passiveMeta?.hook === 'hidden_pirate_counter') {
        cc = (defender.passiveMeta.hookParams?.base || 0.5) + (defender.ascRank || 0) * (defender.passiveMeta.hookParams?.perRank || 0.1);
      } else if (defender.passiveMeta?.hook === 'hidden_royal_taunt' && defender.passiveMeta.hookParams?.counterBase) {
        cc = defender.passiveMeta.hookParams.counterBase + (defender.ascRank || 0) * (defender.passiveMeta.hookParams.counterPerRank || 0.1);
      }
      if (cc > 0 && rng() < cc) {
        if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${defender.label} counterattacks ${attacker.label}!` });
        pgDealHit(defender, attacker, 1.0, defender.isMagic, { label: 'Counter', skipCounter: true }, ctx);
        if (defender.orderlyArmor && defender.alive && attacker.alive && !defender.statuses?.SLEEP) {
          if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${defender.label} [Orderly Armor] counterattacks again!` });
          pgDealHit(defender, attacker, 1.0, defender.isMagic, { label: 'Orderly Counter', skipCounter: true }, ctx);
        }
      }
    }
  }

  return totalDmg;
}

function pgRollCritMultiplier(attacker, skillCritMult, ctx) {
  const rng = ctx.rng;
  if (!(rng() < attacker.critChance)) {
    return { isCrit: false, isDevastating: false, mult: 1.0 };
  }
  let effCritMult = attacker.critDamage * (skillCritMult || 1.0);
  let isDevastating = false;
  // Verified LunaV2.1 (10a L657-666, 11 L551-561, DEX Area.resolveDamage pc 059f-05d5):
  // Adventurer crits roll Party Pet Savage (pet.getSavage()/100 = 0.003 * traitLv) to square the crit multiplier.
  const savageChance = attacker.side === 'hero'
    ? (ctx.partyPet?.savageChance ?? attacker.savageChance ?? 0)
    : 0;
  if (effCritMult > 1.0 && savageChance > 0 && rng() < savageChance) {
    isDevastating = true;
    effCritMult *= effCritMult;
  }
  return { isCrit: true, isDevastating, mult: effCritMult };
}

function pgHealUnit(healer, target, amount, ctx, label, critTier = 0) {
  if (!target || !target.alive) return 0;
  if (target.statuses?.BLOODFLAME) return 0;
  const actual = Math.max(0, Math.min(target.maxHp - target.hp, Math.max(0, Math.round(amount))));
  target.hp += actual;
  if (healer) healer.healingDone += actual;
  if (ctx.recordLog && actual > 0) {
    const tag = label ? `[${label}] ` : '';
    const critTxt = critTier === 2 ? ' DEVASTATING HIT!' : (critTier === 1 ? ' CRIT!' : '');
    const lineCls = critTier === 2 ? 'pg-log-devastating' : (critTier === 1 ? 'pg-log-crit' : 'pg-log-heal');
    ctx.log.push({ cls: lineCls, text: `  + ${target.label} ${tag}healed for ${actual}${critTxt} (${target.hp}/${target.maxHp} HP).` });
  }
  if (healer?.yellowSilkRobes && target.alive && !target.statuses?.BLOODFLAME && actual > 0) {
    pgApplyStatus(target, { id: 'CLOAK_REGENERATION', turns: 1, chance: 1.0, regenPct: 0.05 }, healer, ctx, 'Yellow Silk Robes');
  }
  return actual;
}

function pgExecuteActiveSkill(unit, allies, foes, ctx) {
  const sk = unit.activeMeta;
  if (!sk || sk.none) return;
  const { rng, log, recordLog, localDarkness } = ctx;
  const rank = unit.ascRank || 0;
  const hp = sk.hookParams || {};

  const fbTag = sk.isFallback ? ' [MVP fallback]' : '';
  if (recordLog) log.push({ cls: 'pg-log-crit', text: `★ ${unit.label} casts ${sk.name}${fbTag}!` });

  // Self & Ally buffs
  if (sk.selfBuffs) for (const sb of sk.selfBuffs) pgApplyStatus(unit, sb, unit, ctx, sk.name);
  if (sk.allyBuffs) {
    for (const a of allies.filter(x => x.alive)) {
      for (const ab of sk.allyBuffs) pgApplyStatus(a, ab, unit, ctx, sk.name);
    }
  }

  // PriestOfDagon Ode to Dagon (09c seaHeal: 7 random allies healed for maxDamage/2, 25% Bloodlust 1..5t)
  if (sk.hook === 'priest_of_dagon_ode') {
    const livingAllies = allies.filter(x => x.alive);
    if (livingAllies.length) {
      const healAmt = Math.max(1, Math.floor(unit.maxDamage / 2));
      for (let k = 0; k < (sk.hits || 7); k++) {
        const a = livingAllies[Math.floor(rng() * livingAllies.length)];
        pgHealUnit(unit, a, healAmt, ctx, sk.name, 0);
        if (rng() < 0.25) {
          const blTurns = 1 + Math.floor(rng() * 5);
          pgApplyStatus(a, { id: 'BLOODLUST', turns: blTurns, chance: 1.0 }, unit, ctx, sk.name);
        }
      }
    }
    return;
  }

  // Heal / Restore skills (Archangel, TrueAngel, Archbomination, BleakDeacon: 10a L669-740 base healFraction = 0.5)
  if (sk.isHeal || (sk.target === 'all_allies' && sk.healMult)) {
    const darkMult = unit.darknessHealing ? (1 + localDarkness / 100) : 1;
    const targets = pgSelectTargets(unit, allies, foes, sk.target || 'all_allies', 1, rng);
    const baseAmt = (unit.minDamage + rng() * (unit.maxDamage - unit.minDamage)) * 0.5 * (sk.healMult || 1.5) * darkMult * unit.healingModifier;
    for (const a of targets) {
      const hCrit = pgRollCritMultiplier(unit, sk.critMult || 1.0, ctx);
      const hTier = hCrit.isDevastating ? 2 : (hCrit.isCrit ? 1 : 0);
      const rawHealAmt = Math.max(0, Math.round(baseAmt * hCrit.mult));
      pgHealUnit(unit, a, rawHealAmt, ctx, sk.name, hTier);
      if (sk.shieldFromHealing && rawHealAmt > 0 && !a.statuses?.BLOODFLAME) {
        const cap = sk.shieldMaxHpCap ? Math.round(a.maxHp * sk.shieldMaxHpCap) : Infinity;
        const addSh = Math.round(rawHealAmt * sk.shieldFromHealing);
        a.shield = Math.min(cap, a.shield + addSh);
        if (recordLog && addSh > 0) log.push({ cls: 'pg-log-heal', text: `  + ${a.label} gains +${addSh} shield (total ${a.shield}).` });
      }
      if (unit.cleanser) {
        if (unit.id === 'ChiefScientistAva') pgClearNegativeStatuses(a, ctx);
        else pgCleanseOneNegative(a, ctx);
      }
      if (unit.itemOnTargetHit && unit.itemOnTargetHit.length && a.alive) {
        for (const st of unit.itemOnTargetHit) pgApplyStatus(a, st, unit, ctx, st._src || sk.name);
      }
    }
    if (sk.reviveProb) {
      for (const dead of allies.filter(x => !x.alive)) {
        if (rng() < sk.reviveProb) {
          dead.alive = true;
          dead.hp = Math.max(1, Math.round(dead.maxHp * 0.5));
          if (recordLog) log.push({ cls: 'pg-log-heal', text: `  ✦ ${unit.label} revives ${dead.label} (${dead.hp}/${dead.maxHp} HP)!` });
        }
      }
    }
    return;
  }

  // Pure self/ally buff actives with no damage component (e.g., StoneShaman ACTIVE_FIRE_DANCE)
  if (sk.selfOnly || (sk.target === 'self' && !(Number(sk.mult) > 0))) {
    return;
  }

  // Special custom hook overrides
  let killedAny = false;
  const runTargets = (targets, mult, hitOpts, statusesToApply) => {
    let total = 0;
    const isAoe = targets.length > 1;
    for (const t of targets) {
      if (!t.alive) continue;
      if (statusesToApply) {
        for (const st of statusesToApply) {
          if (st.beforeHit && !(st.enemiesOnly && t.side === unit.side)) pgApplyStatus(t, st, unit, ctx, sk.name);
        }
      }
      const dealt = pgDealHit(unit, t, mult, hitOpts.forceMagic !== undefined ? hitOpts.forceMagic : unit.isMagic, { ...hitOpts, isAoe, applyEffectOnDodge: sk.applyEffectOnDodge, dodgeStatuses: statusesToApply }, ctx);
      total += dealt;
      if (!t.alive) killedAny = true;
      if (statusesToApply && t.alive) {
        for (const st of statusesToApply) {
          if (!st.beforeHit && !(st.enemiesOnly && t.side === unit.side)) pgApplyStatus(t, st, unit, ctx, sk.name);
        }
      }
    }
    return total;
  };

  let mult = sk.mult || 1.0;
  let statusesToApply = sk.statuses ? sk.statuses.slice() : [];
  let hits = Math.max(1, Number(sk.hits || 1));
  const baseHitOpts = {
    label: sk.name,
    ignoreDef: sk.ignoreDef || 0,
    executePct: sk.executePct || 0,
    inclusiveExecute: Boolean(sk.inclusiveExecute),
    critMult: sk.critMult || 1.0,
    bleedDamageDivisor: sk.bleedDamageDivisor || 0,
    forceMagic: sk.forceMagic
  };

  if (sk.hook === 'conditional_afflicted_statuses') {
    const afflicted = pgHasNegativeStatus(unit);
    if (afflicted) {
      statusesToApply = statusesToApply.concat(hp.statuses || []);
      if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${unit.label} is afflicted — bonus ${sk.name} statuses active!` });
    }
  } else if (sk.hook === 'feeble_tether_bonus') {
    mult = unit.statuses?.FEEBLE_TETHER ? (hp.tetherMult || mult) : (hp.baseMult || mult);
  } else if (sk.hook === 'darkness_amp_mult') {
    mult = (hp.baseMult || mult) * (1 + localDarkness * 0.01);
  } else if (sk.hook === 'hidden_ability_bonus') {
    mult = (hp.baseMult || mult) + rank * (hp.multPerRank || 0.5);
  } else if (sk.hook === 'hidden_tearing_sunder') {
    mult = (hp.baseMult || 1.75) + rank * (hp.multPerRank || 0.5);
    statusesToApply = [{ id: 'BLEED', stacks: (hp.bleedBase || 100) + rank * (hp.bleedPerRank || 25), chance: 1.0 }];
  } else if (sk.hook === 'hidden_daze') {
    mult = (hp.baseMult || 0.1) + rank * (hp.multPerRank || 0.15);
  } else if (sk.hook === 'hidden_install_terror') {
    mult = (hp.baseMult || 0.15) + rank * (hp.multPerRank || 0.5);
    statusesToApply = [{ id: 'STUN', turns: hp.stunTurns || 1, chance: Math.max(0, Math.min(1, localDarkness / 100)), beforeHit: true }];
  } else if (sk.hook === 'hidden_soul_tear') {
    mult = (hp.baseMult || 1.5) + rank * (hp.multPerRank || 0.5);
  } else if (sk.hook === 'hidden_tabula_rasa') {
    mult = (hp.baseMult || 0.5) + rank * (hp.multPerRank || 0.25);
  } else if (sk.hook === 'hidden_overdrive') {
    mult = (hp.baseMult || 0.7) + rank * (hp.multPerRank || 0.5);
  } else if (sk.hook === 'hidden_flintlock_shots') {
    mult = (hp.baseMult || 2.0) + rank * (hp.multPerRank || 0.5);
  } else if (sk.hook === 'hidden_arcane_order') {
    mult = (hp.aoeBase || 0.5) + rank * (hp.aoePerRank || 0.25);
  } else if (sk.hook === 'hidden_quicksand_grasp') {
    mult = (hp.baseMult || 2.0) + rank * (hp.multPerRank || 0.5);
    statusesToApply = [{ id: 'SILENCE', turns: (hp.silenceBase || 1) + Math.floor(rank / 2) * (hp.silencePerTwoRanks || 1), chance: 1.0 }];
  } else if (sk.hook === 'hidden_serpent_swipe') {
    mult = (hp.baseMult || 2.0) + rank * (hp.multPerRank || 0.5);
    statusesToApply = [{ id: 'THORNS', stacks: (hp.thornsBase || 4) + rank * (hp.thornsPerRank || 1), chance: 1.0 }];
  } else if (sk.hook === 'hidden_nurturing_feast') {
    mult = (hp.baseMult || 4.0) + rank * (hp.multPerRank || 0.5);
  } else if (sk.hook === 'corrosive_embodiment_barrage') {
    const tList = pgSelectTargets(unit, allies, foes, 'aoe_enemies', 1, rng);
    for (const t of tList) {
      if (!unit.alive) break;
      pgDealHit(unit, t, mult, unit.isMagic, { ...baseHitOpts, isAoe: true }, ctx);
      if (t.alive && unit.alive && rng() < (hp.repeatChance || 0.5)) {
        pgDealHit(unit, t, mult, unit.isMagic, { ...baseHitOpts, label: `${sk.name} (repeat)` }, ctx);
      }
    }
    return;
  }

  let primaryTargets = pgSelectTargets(unit, allies, foes, sk.target || 'single', hits, rng);
  let totalDealt = 0;
  if (sk.target === 'aoe_enemies' && hits > 1) {
    for (let h = 0; h < hits && unit.alive; h++) {
      const wave = pgSelectTargets(unit, allies, foes, 'aoe_enemies', 1, rng);
      totalDealt += runTargets(wave, mult, { ...baseHitOpts, label: hits > 1 ? `${sk.name} #${h + 1}` : sk.name }, statusesToApply);
    }
  } else {
    totalDealt += runTargets(primaryTargets, mult, baseHitOpts, statusesToApply);
  }

  // Post-hit hook effects
  if (sk.hook === 'avatar_of_victory_strike' && totalDealt > 0) {
    const healAmt = totalDealt * (hp.allyHealPct || 0.5);
    for (const a of allies.filter(x => x.alive && !x.statuses?.BLOODFLAME)) {
      pgHealUnit(unit, a, healAmt, ctx, sk.name);
    }
  } else if ((sk.hook === 'hidden_daze' && hp.stripPositiveBuffs) || sk.stripPositiveBuffs) {
    for (const t of primaryTargets.filter(x => x.alive)) pgClearPositiveStatuses(t, ctx);
  } else if (sk.hook === 'hidden_soul_tear' && unit.alive && totalDealt > 0) {
    const hPct = (hp.healPctBase || 0.1) + rank * (hp.healPctPerRank || 0.05);
    pgHealUnit(unit, unit, totalDealt * hPct, ctx, 'Soul Tear');
  } else if (sk.hook === 'hidden_nurturing_feast' && totalDealt > 0) {
    for (const a of allies.filter(x => x.alive && x !== unit)) pgHealUnit(unit, a, totalDealt, ctx, 'Nurturing Feast');
  } else if (sk.hook === 'hidden_arcane_order' && unit.alive) {
    const boltMult = (hp.boltBase || 2.0) + rank * (hp.boltPerRank || 0.5);
    const t2 = pgSelectTargets(unit, allies, foes, 'unweighted_enemy', 1, rng);
    runTargets(t2, boltMult, { ...baseHitOpts, forceMagic: true, label: `${sk.name} (bolt)` }, []);
  } else if (sk.hook === 'hidden_flintlock_shots' && unit.alive) {
    let ch = hp.initialRepeatChance || 0.5;
    while (unit.alive && rng() < ch) {
      const t2 = pgSelectTargets(unit, allies, foes, 'unweighted_enemy', 1, rng);
      if (!t2.length) break;
      totalDealt += runTargets(t2, mult, { ...baseHitOpts, label: `${sk.name} (bonus)` }, statusesToApply);
      ch *= (hp.decayFactor || 0.5);
    }
  } else if (sk.hook === 'chain_chance_repeats' && unit.alive) {
    for (const ch of (hp.chances || [])) {
      if (!unit.alive || rng() >= ch) break;
      const t2 = hp.sameTarget ? primaryTargets.filter(x => x.alive) : pgSelectTargets(unit, allies, foes, sk.target || 'single', 1, rng);
      if (!t2.length) break;
      totalDealt += runTargets(t2, mult, { ...baseHitOpts, label: `${sk.name} (chain)` }, []);
    }
  } else if (sk.hook === 'bonus_burst_hits' && unit.alive && rng() < (hp.bonusChance || 0.5)) {
    const extra = pgSelectTargets(unit, allies, foes, sk.target || 'single', hp.bonusHits || 2, rng);
    totalDealt += runTargets(extra, mult, { ...baseHitOpts, label: `${sk.name} (burst)` }, statusesToApply);
  } else if (sk.hook === 'independent_proc_repeats' && unit.alive) {
    const trials = hp.trials || 3;
    const ch = hp.chance || 0.5;
    for (let i = 0; i < trials && unit.alive; i++) {
      if (rng() < ch) {
        const extra = pgSelectTargets(unit, allies, foes, sk.target || 'single', 1, rng);
        totalDealt += runTargets(extra, mult, { ...baseHitOpts, label: `${sk.name} (proc)` }, []);
      }
    }
  } else if (sk.hook === 'eternal_general_warcry' && unit.alive && !ctx.inWarcry) {
    const ready = allies.filter(a => a.alive && a !== unit && a.activeMeta && !a.activeMeta.none && a.activeMeta.id !== sk.id);
    if (ready.length) {
      const pick = ready[Math.floor(rng() * ready.length)];
      if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ Warcry commands ${pick.label} to cast ${pick.activeMeta.name}!` });
      ctx.inWarcry = true;
      try { pgExecuteActiveSkill(pick, allies, foes, ctx); } finally { ctx.inWarcry = false; }
    }
  }

  // Follow-up execute steps
  if (sk.followUp && unit.alive) {
    for (const fu of sk.followUp) {
      const fuTargets = pgSelectTargets(unit, allies, foes, fu.target || 'single', fu.hits || 1, rng, primaryTargets);
      runTargets(fuTargets, fu.mult || 1.0, {
        label: fu.label || `${sk.name} (follow-up)`,
        forceMagic: fu.forceMagic !== undefined ? fu.forceMagic : unit.isMagic
      }, fu.statuses || []);
    }
  }

  // Shield from damage (e.g., PrimordialChampion)
  if (sk.shieldFromDamage && totalDealt > 0 && unit.alive) {
    const cap = sk.shieldMaxHpCap ? Math.round(unit.maxHp * sk.shieldMaxHpCap) : Infinity;
    const addSh = Math.round(totalDealt * sk.shieldFromDamage);
    unit.shield = Math.min(cap, unit.shield + addSh);
    if (recordLog && addSh > 0) log.push({ cls: 'pg-log-heal', text: `  + ${unit.label} gains +${addSh} shield (total ${unit.shield}).` });
  }

  // Self HP cost (e.g., Balgur 25% current HP)
  if (sk.selfHpCostPct && unit.alive) {
    const cost = Math.round(unit.hp * sk.selfHpCostPct);
    unit.hp = Math.max(1, unit.hp - cost);
    if (recordLog && cost > 0) log.push({ cls: 'pg-log-status', text: `  • ${unit.label} sacrifices ${cost} HP (${unit.hp}/${unit.maxHp} HP).` });
  }

  // Recast on kill (bounded to prevent infinite loops)
  if (sk.recastOnKill && killedAny && unit.alive && foes.some(f => f.alive)) {
    const depth = ctx._recastDepth || 0;
    if (depth < 8) {
      if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${unit.label} recasts ${sk.name} on kill!` });
      ctx._recastDepth = depth + 1;
      try {
        pgExecuteActiveSkill(unit, allies, foes, ctx);
      } finally {
        ctx._recastDepth = depth;
      }
    }
  }
}

function pgSnapshotUnit(u) {
  const active = {};
  for (const [k, v] of Object.entries(u.statuses || {})) {
    if (v.stacks !== undefined) active[k] = { stacks: v.stacks };
    else active[k] = { turns: v.turns };
  }
  return {
    id: u.id,
    name: u.side === 'enemy' ? u.label : u.name,
    sprite: u.sprite,
    alive: u.alive,
    hp: u.hp,
    maxHp: u.maxHp,
    shield: u.shield || 0,
    dmgDealt: u.dmgDealt,
    dmgTaken: u.dmgTaken,
    healingDone: u.healingDone,
    statuses: active,
    appliedStatuses: { ...(u.appliedStatuses || {}) }
  };
}

function pgSimulateFight(partySpecs, enemySpecs, opts = {}) {
  const rng = pgCreateRng(opts.seed ?? 1337);
  const recordLog = Boolean(opts.recordLog);
  const maxTurns = opts.maxTurns || 200;
  const log = [];

  const partyPet = opts.partyPet || null;
  const petDarkRed = Number(partyPet?.darknessReduction || 0);
  const totalDarkRed = partySpecs.reduce((s, h) => s + (h.darknessReduction || 0), 0) + petDarkRed;
  const localDarkness = Math.max(0, Number(opts.darkness || 0) - totalDarkRed);

  const mkUnit = (spec, idx, side) => ({
    ...spec,
    side,
    slotIdx: idx,
    label: `${spec.name}${side === 'enemy' ? ` #${idx + 1}` : ''}`,
    hp: spec.maxHp,
    shield: 0,
    mana: Math.max(0, Math.min(100, Number(spec.startMana || 0))),
    alive: true,
    statuses: {},
    appliedStatuses: {},
    dmgDealt: 0,
    dmgTaken: 0,
    healingDone: 0
  });

  const heroes = partySpecs.map((s, i) => mkUnit(s, i, 'hero'));
  const enemies = enemySpecs.map((s, i) => mkUnit(s, i, 'enemy'));
  const allUnits = [...heroes, ...enemies];
  const pgOrderBucket = (u) => u.aerodynamicGarb ? 0 : (u.hourglassOfRuin ? 2 : 1);
  allUnits.sort((a, b) => (pgOrderBucket(a) - pgOrderBucket(b)) || (Number(b.initiative) - Number(a.initiative)) || (b.dexterity - a.dexterity));

  const petStats = { actions: 0, dmgDealt: 0, healingDone: 0 };
  const ctx = { rng, log, recordLog, localDarkness, heroes, enemies, partyPet, petStats, actedThisTurn: new Set() };
  // Battle-start triggers: FORTIFIED (09a L1684) & HornOfTheCaller (LunaCombatItem.onCombatStart)
  for (const h of heroes) {
    if (h.startShieldPct > 0) {
      const sh = Math.round(h.maxHp * h.startShieldPct);
      h.shield = Math.max(h.shield, sh);
      if (recordLog) log.push({ cls: 'pg-log-heal', text: `  ✦ ${h.label} [Fortified] starts with +${sh} shield!` });
    }
    if (h.itemLunaHooks) {
      for (const lh of h.itemLunaHooks) {
        if (lh.onCombatStart) {
          for (const st of lh.onCombatStart) {
            if (st.target === 'all_foes') {
              for (const foe of enemies.filter(e => e.alive)) pgApplyStatus(foe, st, h, ctx, lh.name);
            }
          }
        }
      }
    }
  }
  let turn = 0;

  while (turn < maxTurns && heroes.some(u => u.alive) && enemies.some(u => u.alive)) {
    turn++;
    ctx.actedThisTurn = new Set();
    if (recordLog) log.push({ cls: 'pg-log-turn', text: `— Turn ${turn} (Darkness: ${localDarkness}) —` });

    for (const unit of allUnits) {
      if (!unit.alive) continue;
      if (!heroes.some(u => u.alive) || !enemies.some(u => u.alive)) break;

      const allies = unit.side === 'hero' ? heroes : enemies;
      const foes = unit.side === 'hero' ? enemies : heroes;

      // Turn-start item triggers (EarthenSpiritStaff, KingInYellow)
      if (unit.selfPoisonStartTurn) {
        pgApplyStatus(unit, { id: 'POISON', turns: 1, chance: 1.0 }, unit, ctx, 'Earthen Spirit Staff');
      }
      if (unit.kingInYellow && rng() < 0.1) {
        pgApplyStatus(unit, { id: 'MADNESS', turns: 1, chance: 1.0 }, unit, ctx, 'King in Yellow');
      }

      // Start-of-turn Regen / Decay / DoTs / Status ticks
      if (unit.statuses.REGENERATION && !unit.statuses.BLOODFLAME) {
        const regCause = unit.statuses.REGENERATION.cause;
        const rPct = unit.statuses.REGENERATION.regenPct || (0.06 + (regCause?.regenerationBonus || 0) * 0.01);
        pgHealUnit(unit, unit, Math.max(1, Math.round(unit.maxHp * rPct)), ctx, 'Regeneration');
      }
      if (unit.statuses.CLOAK_REGENERATION && !unit.statuses.BLOODFLAME) {
        const cloakPct = unit.statuses.CLOAK_REGENERATION.regenPct || 0.05;
        if (cloakPct > 0) {
          pgHealUnit(unit, unit, Math.max(1, Math.round(unit.maxHp * cloakPct)), ctx, 'Cloak Regen');
        }
      }
      if (unit.regenFlat > 0 && !unit.statuses.BLOODFLAME) {
        const actual = Math.min(unit.maxHp - unit.hp, unit.regenFlat);
        unit.hp += actual;
      }
      // Decay (CURSED 2%, CURSED_PLUS 1%, InfiniteDespair 60, MutualDespair 20)
      if (unit.decayPct > 0 || unit.decayFlat > 0) {
        let dec = unit.decayFlat || 0;
        if (unit.decayPct > 0) dec = Math.max(1, unit.maxHp * unit.decayPct + dec);
        const dd = Math.round(dec);
        if (dd > 0) {
          unit.hp = Math.max(0, unit.hp - dd);
          unit.dmgTaken += dd;
          if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label} loses ${dd} HP to decay (${unit.hp}/${unit.maxHp} HP).` });
          if (unit.hp <= 0) { unit.alive = false; pgHandleUnitDeath(unit, null, allies, foes, ctx); continue; }
        }
      }
      // DeadlyThrowingKnife poison damage (10a L103)
      if (unit.statuses.POISON && unit.statuses.POISON.cause?.deadlyThrowingKnife) {
        const pd = Math.max(0, Math.round((unit.statuses.POISON.turns + 1) * unit.maxHp * 0.01));
        if (pd > 0) {
          unit.hp = Math.max(0, unit.hp - pd);
          unit.dmgTaken += pd;
          if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label} ticks Poison [Deadly Throwing Knife] for ${pd} (${unit.hp}/${unit.maxHp} HP).` });
          if (unit.hp <= 0) { unit.alive = false; pgHandleUnitDeath(unit, unit.statuses.POISON.cause, allies, foes, ctx); continue; }
        }
      }
      if (unit.statuses.BLEED && unit.statuses.BLEED.stacks > 0) {
        const st = unit.statuses.BLEED.stacks;
        const cap = Math.max(1, Math.floor(unit.maxHp / 5));
        const bd = Math.min(cap, st);
        unit.hp = Math.max(0, unit.hp - bd);
        unit.dmgTaken += bd;
        unit.statuses.BLEED.stacks -= 1;
        if (unit.statuses.BLEED.stacks <= 0) delete unit.statuses.BLEED;
        if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label} ticks Bleed for ${bd} (${unit.statuses.BLEED?.stacks || 0} left) (${unit.hp}/${unit.maxHp} HP).` });
        if (unit.hp <= 0) { unit.alive = false; pgHandleUnitDeath(unit, null, allies, foes, ctx); continue; }
      }
      // Turn-start EVASION / GREATER_EVASION decrement (10a L77-79, L333-335) & FEEBLE_TETHER lethal check (10a L309-325)
      for (const ek of ['EVASION', 'GREATER_EVASION']) {
        if (unit.statuses[ek]) {
          unit.statuses[ek].turns -= 1;
          if (unit.statuses[ek].turns <= 0) {
            delete unit.statuses[ek];
            if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label}'s ${pgStatusLabel(ek)} expired.` });
          }
        }
      }
      if (unit.statuses.FEEBLE_TETHER && unit.mana < 100) {
        unit.hp = 0;
        unit.shield = 0;
        unit.alive = false;
        if (recordLog) log.push({ cls: 'pg-log-death', text: `  ☠ ${unit.label} succumbs to Feeble Tether (<100 mana)!` });
        pgHandleUnitDeath(unit, unit.statuses.FEEBLE_TETHER.cause || null, allies, foes, ctx);
        continue;
      }

      if (unit.statuses.ABLAZE) {
        const fireBonus = (unit.statuses.ABLAZE.cause?.onFireBonusDamage || 0) * 0.01;
        const aRes = pgApplyDirectDamage(unit, Math.max(1, Math.round(unit.maxHp * (0.05 + fireBonus))), true, 0, false, ctx);
        if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label} ticks Ablaze for ${aRes.hpDmg}${aRes.absorbed ? ` (${aRes.absorbed} shielded)` : ''} (${unit.hp}/${unit.maxHp} HP).` });
        if (unit.hp <= 0) { unit.alive = false; pgHandleUnitDeath(unit, null, allies, foes, ctx); continue; }
      }
      if (unit.statuses.BLOODFLAME) {
        const bfBonus = (unit.statuses.BLOODFLAME.cause?.bloodflameDamageBonus || 0) * 0.01;
        const bfRes = pgApplyDirectDamage(unit, Math.max(1, Math.round(unit.maxHp * 0.05 * (1 + bfBonus))), true, 0, false, ctx);
        if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label} ticks Bloodflame for ${bfRes.hpDmg}${bfRes.absorbed ? ` (${bfRes.absorbed} shielded)` : ''} (${unit.hp}/${unit.maxHp} HP).` });
        if (unit.hp <= 0) { unit.alive = false; pgHandleUnitDeath(unit, unit.statuses.BLOODFLAME.cause, allies, foes, ctx); continue; }
      }
      if (unit.statuses.ENTANGLE) {
        const ed = Math.min(unit.hp, Math.max(1, Math.round(unit.maxHp * 0.02)));
        unit.hp = Math.max(0, unit.hp - ed);
        unit.dmgTaken += ed;
        if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label} ticks Entangle for ${ed} (${unit.hp}/${unit.maxHp} HP).` });
        if (unit.hp <= 0) { unit.alive = false; pgHandleUnitDeath(unit, null, allies, foes, ctx); continue; }
      }
      if (unit.statuses.FROZEN) {
        const frzBonus = unit.statuses.FROZEN.cause?.freezeBonusDamage || 0;
        const fRes = pgApplyDirectDamage(unit, 10 + frzBonus, false, 0, false, ctx);
        if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label} ticks Frozen for ${fRes.hpDmg}${fRes.absorbed ? ` (${fRes.absorbed} shielded)` : ''} (${unit.hp}/${unit.maxHp} HP).` });
        if (unit.hp <= 0) { unit.alive = false; pgHandleUnitDeath(unit, null, allies, foes, ctx); continue; }
      }
      if (unit.statuses.LEECH && (unit.statuses.LEECH.turns || 0) > 0) {
        const lStacks = unit.statuses.LEECH.turns;
        const ld = Math.min(unit.hp, Math.max(1, Math.round(unit.maxHp * lStacks * 0.01)));
        unit.hp = Math.max(0, unit.hp - ld);
        unit.dmgTaken += ld;
        const cause = unit.statuses.LEECH.cause;
        if (cause && cause.alive && ld > 0) pgHealUnit(cause, cause, ld, ctx, 'Leech');
        if (rng() < Math.min(1, lStacks * 0.07)) {
          unit.statuses.LEECH.turns -= 1;
          if (unit.statuses.LEECH.turns <= 0) delete unit.statuses.LEECH;
        }
        if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label} ticks Leech for ${ld} (${unit.hp}/${unit.maxHp} HP).` });
        if (unit.hp <= 0) { unit.alive = false; pgHandleUnitDeath(unit, cause, allies, foes, ctx); continue; }
      }
      if (unit.statuses.TERRIFY) {
        const tRes = pgApplyDirectDamage(unit, Math.max(1, Math.round(unit.maxHp * 0.20)), true, 0, false, ctx);
        if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label} is Terrified, takes ${tRes.hpDmg}${tRes.absorbed ? ` (${tRes.absorbed} shielded)` : ''} magic dmg, and skips its turn (${unit.hp}/${unit.maxHp} HP).` });
        if (unit.hp <= 0) { unit.alive = false; pgHandleUnitDeath(unit, null, allies, foes, ctx); continue; }
      }
      if (unit.statuses.SLEEP) {
        if (rng() < 0.5) {
          delete unit.statuses.SLEEP;
          if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label} wakes from Sleep!` });
        }
      }

      const skipReason = (unit.statuses.STUN || unit.statuses.STUN_NOT_CLEANSABLE) ? 'Stunned'
        : (unit.statuses.PETRIFY ? 'Petrified'
        : (unit.statuses.TERRIFY ? 'Terrified'
        : (unit.statuses.SLEEP ? 'Asleep' : '')));

      if (skipReason && skipReason !== 'Terrified' && recordLog) {
        log.push({ cls: 'pg-log-status', text: `  • ${unit.label} is ${skipReason} and skips its turn.` });
      }

      if (!skipReason) {
        const p = unit.passiveMeta || {};

        // Luna V2.1 expansionBasic helper (10b L1706-1825):
        // Shared by basic attacks, attackSpeed extra attacks, and EXTRA_ATTACK / EXTRA_ATTACK_MELEE endOfTurnActions.
        const expansionBasic = (opts = {}) => {
          if (!unit.alive) return;
          const isExtra = Boolean(opts.isExtraAttack);
          const hitLabel = opts.label || null;
          const hitMagic = opts.forceMagic !== undefined ? opts.forceMagic : unit.isMagic;
          let firstTarget = null;

          if (unit.m1918) {
            // 10b L1767-1794: focus primary target while alive (random only on death), KeepersSkell at 0.33x per direct minion, return early
            const primary = pgPickSingleEnemy(unit, foes, 'threat', rng);
            for (let m = 0; m < 6 && unit.alive; m++) {
              const mt = (primary && primary.alive) ? primary : pgSelectTargets(unit, allies, foes, 'random', 1, rng)[0];
              if (!mt) break;
              if (!firstTarget) firstTarget = mt;
              pgDealHit(unit, mt, 0.33, hitMagic, {
                label: hitLabel ? `${hitLabel} (M1918)` : 'M1918',
                isFollowup: m > 0,
                isExtraAttack: isExtra || m > 0
              }, ctx);
            }
            if (unit.keepersSkell && unit.alive) {
              const directMinions = Number(unit.directMinions || 0);
              for (let km = 0; km < directMinions && unit.alive; km++) {
                const kt = pgSelectTargets(unit, allies, foes, 'random', 1, rng)[0];
                if (kt) pgDealHit(unit, kt, 0.33, hitMagic, { label: "Keeper's Skell", isFollowup: true, isExtraAttack: true }, ctx);
              }
            }
            return;
          }

          const bMult = (opts.mult !== undefined && opts.mult !== 1.0) ? opts.mult : (p.basicAttackMultiplier || 1.0);
          const bPokes = Math.max(1, Number(p.basicPokeCount || 1));
          const bTargets = p.basicAoeMultiplier
            ? pgSelectTargets(unit, allies, foes, 'aoe_enemies', 1, rng)
            : pgSelectTargets(unit, allies, foes, 'threat', bPokes, rng);
          firstTarget = bTargets[0] || null;
          for (const bt of bTargets) {
            if (!unit.alive || !bt.alive) continue;
            pgDealHit(unit, bt, p.basicAoeMultiplier ? p.basicAoeMultiplier : bMult, hitMagic, {
              label: hitLabel,
              isAoe: bTargets.length > 1,
              isExtraAttack: isExtra
            }, ctx);
          }
          if (p.basicAoeMultiplier) return;

          // KeepersSkell (1.0x per direct minion) + EyeOfTheKeeper (0-2 random strikes) (10b L1796-1804)
          if (unit.keepersSkell && unit.alive) {
            const directMinions = Number(unit.directMinions || 0);
            for (let km = 0; km < directMinions && unit.alive; km++) {
              const kt = pgSelectTargets(unit, allies, foes, 'random', 1, rng)[0];
              if (kt) pgDealHit(unit, kt, 1.0, hitMagic, { label: "Keeper's Skell", isFollowup: true, isExtraAttack: true }, ctx);
            }
          }
          if (unit.eyeOfTheKeeper && unit.alive) {
            const extraHits = Math.min(2, Math.floor(rng() * 3));
            for (let eh = 0; eh < extraHits && unit.alive; eh++) {
              const ft = pgSelectTargets(unit, allies, foes, 'random', 1, rng)[0];
              if (ft) pgDealHit(unit, ft, 1.0, hitMagic, { label: 'Eye of the Keeper', isFollowup: true, isExtraAttack: true }, ctx);
            }
          }

          // LunaCombatItem.onBasicAttack (AbyssalBow, AbyssalSlayer, BowOfOrder, TotemOfCthulhu) (10b L1805-1814)
          if (unit.itemLunaHooks && unit.alive) {
            for (const lh of unit.itemLunaHooks) {
              if (!lh.onBasicAttack) continue;
              for (const act of lh.onBasicAttack) {
                if (act.kind !== 'extra_strikes') continue;
                for (let sIdx = 0; sIdx < (act.count || 1) && unit.alive; sIdx++) {
                  if (act.chance < 1.0 && rng() >= act.chance) continue;
                  const bt = (act.sameFirst && firstTarget?.alive)
                    ? firstTarget
                    : pgSelectTargets(unit, allies, foes, act.randomFoe ? 'random' : 'threat', 1, rng)[0];
                  if (bt) pgDealHit(unit, bt, 1.0, hitMagic, { label: lh.name, isFollowup: true, isExtraAttack: true }, ctx);
                }
              }
            }
          }

          const followups = [...(Array.isArray(p.basicFollowupMultipliers) ? p.basicFollowupMultipliers : []), ...(unit.itemBasicFollowups || [])];
          if (followups.length && unit.alive) {
            for (const fm of followups) {
              const ft = pgSelectTargets(unit, allies, foes, 'threat', 1, rng)[0];
              if (ft) pgDealHit(unit, ft, fm, hitMagic, { label: 'Follow-up', isFollowup: true, isExtraAttack: true }, ctx);
            }
          }
          if (p.basicExtraStrikeChance && unit.alive && rng() < p.basicExtraStrikeChance) {
            const ft = pgSelectTargets(unit, allies, foes, 'threat', 1, rng)[0];
            if (ft) pgDealHit(unit, ft, 1.0, hitMagic, { label: 'Extra Strike', isExtraAttack: true }, ctx);
          }
        };

        // On-turn-start passive (e.g., AvatarOfWrath / GodOfWrath gains Rage before attack)
        if (p.gainsRageBeforeAttack && unit.hp <= unit.maxHp * (p.rageHealthThreshold || 0.75)) {
          pgApplyStatus(unit, { id: 'RAGE', turns: 2, chance: 1.0 }, unit, ctx, p.name);
        }

        const sk = unit.activeMeta;
        if (unit.mana >= 100 && sk && !sk.none && !unit.statuses.SILENCE) {
          unit.mana = 0;
          pgExecuteActiveSkill(unit, allies, foes, ctx);
        } else if (unit.healer) {
          const low = allies.filter(a => a.alive).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
          if (low) {
            let healFrac = 0.5;
            if (p.hook === 'hidden_healer_dryad') healFrac = (p.hookParams?.healBase || 0.5) + (unit.ascRank || 0) * (p.hookParams?.healPerRank || 0.25);
            else if (p.hook === 'hidden_healer_entropy') healFrac = (p.hookParams?.healBase || 0.5) + (unit.ascRank || 0) * (p.hookParams?.healPerRank || 0.1);
            else if (unit.passiveIds?.includes('PASSIVE_HIDDEN_HEALER_VI')) healFrac = 1.75;
            else if (unit.passiveIds?.includes('PASSIVE_HIDDEN_TECHNICAL_ENTROPY_VI')) {
              healFrac = (low.id === 'MagicArmor' || low.id === 'HiddenMagicArmor') ? 2.0 : 1.0;
            }
            const targetHealMult = (unit.increaseHealingAgainst && low.id === unit.increaseHealingAgainst.targetClass)
              ? Number(unit.increaseHealingAgainst.mult || 1)
              : 1;
            const rawHeal = (unit.minDamage + rng() * (unit.maxDamage - unit.minDamage)) * healFrac * (unit.healingModifier || 1) * targetHealMult * (unit.darknessHealing ? (1 + localDarkness / 100) : 1);
            const hCrit = pgRollCritMultiplier(unit, 1.0, ctx);
            const hTier = hCrit.isDevastating ? 2 : (hCrit.isCrit ? 1 : 0);
            pgHealUnit(unit, low, Math.max(1, rawHeal * hCrit.mult), ctx, 'Heal', hTier);
            if (unit.cleanser) {
              if (unit.id === 'ChiefScientistAva') pgClearNegativeStatuses(low, ctx);
              else pgCleanseOneNegative(low, ctx);
            }
            if (unit.itemOnTargetHit && unit.itemOnTargetHit.length && low.alive) {
              for (const st of unit.itemOnTargetHit) pgApplyStatus(low, st, unit, ctx, st._src || 'Heal');
            }
          }
          if (!unit.statuses.SILENCE) unit.mana = Math.max(0, Math.min(100, unit.mana + unit.manaPerTurn));
        } else {
          // Basic attack via Luna V2.1 expansionBasic helper
          expansionBasic();
          if (p.extraStrikeChance && unit.alive && rng() < p.extraStrikeChance) {
            const ft = pgSelectTargets(unit, allies, foes, 'threat', 1, rng)[0];
            if (ft) pgDealHit(unit, ft, 1.0, unit.isMagic, { label: 'Bonus Strike' }, ctx);
          }
          if (p.attackEvasionChance && p.attackEvasionTurns && unit.alive && rng() < p.attackEvasionChance) {
            pgApplyStatus(unit, { id: 'EVASION', turns: p.attackEvasionTurns, chance: 1.0 }, unit, ctx, p.name);
          }
          if (p.rageExtraAttackChance && unit.statuses?.RAGE && unit.alive && rng() < p.rageExtraAttackChance) {
            const ft = pgSelectTargets(unit, allies, foes, 'threat', 1, rng)[0];
            if (ft) pgDealHit(unit, ft, 1.0, unit.isMagic, { label: 'Rage Strike' }, ctx);
          }
          if (!unit.statuses.SILENCE) {
            unit.mana = Math.max(0, Math.min(100, unit.mana + unit.manaPerTurn));
          }
        }

        // EndOfTurnAction (RIDER_VII, RIDER_T10, SHIELD_EXALT_*; class EXTRA_ATTACK is folded into unit.attackSpeed)
        if (unit.alive && p.endOfTurnAction) {
          const ea = p.endOfTurnAction;
          if (ea.kind === 'damage') {
            const foe = pgPickSingleEnemy(unit, foes, 'random', rng);
            if (foe) {
              const fd = pgMitigateDamage(ea.flatDamage || 100, foe, Boolean(ea.isMagic), 0);
              foe.hp = Math.max(0, foe.hp - fd);
              unit.dmgDealt += fd;
              foe.dmgTaken += fd;
              if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${unit.label} [${ea.name}] strikes ${foe.label} for ${fd} (${foe.hp}/${foe.maxHp} HP).` });
              if (foe.hp <= 0) { foe.alive = false; pgHandleUnitDeath(foe, unit, allies, foes, ctx); }
            }
          } else if (ea.kind === 'extra_attack' && ea.id !== 'EXTRA_ATTACK') {
            expansionBasic({ isExtraAttack: true, label: ea.name, mult: ea.mult });
          } else if (ea.kind === 'heal_shield_buff') {
            const ally = allies.filter(a => a.alive).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0] || unit;
            if (ea.healFlat) pgHealUnit(unit, ally, ea.healFlat, ctx, ea.name);
            if (ea.shieldMaxHpPct) {
              const addSh = Math.round(ally.maxHp * ea.shieldMaxHpPct);
              ally.shield += addSh;
              if (recordLog && addSh > 0) log.push({ cls: 'pg-log-heal', text: `  + ${ally.label} [${ea.name}] gains +${addSh} shield.` });
            }
            if (ea.buffs) for (const b of ea.buffs) pgApplyStatus(ally, b, unit, ctx, ea.name);
          }
        }

        // Item endOfTurnActions + attackSpeed extra attacks (04a L8198-8208) + TotemOfCthulhu onTurnEnd
        if (unit.alive && unit.itemEndOfTurn && unit.itemEndOfTurn.length) {
          for (const ea of unit.itemEndOfTurn) {
            const reps = Math.max(1, Number(ea.repeats || 1));
            const prob = ea.probability !== undefined ? Number(ea.probability) : 1.0;
            for (let r = 0; r < reps && unit.alive; r++) {
              if (prob < 1.0 && rng() >= prob) continue;
              if (ea.kind === 'extra_attack') {
                if (ea.id === 'EXTRA_ATTACK' || ea.id === 'EXTRA_ATTACK_MELEE') {
                  expansionBasic({ isExtraAttack: true, label: `${ea._src}: ${ea.name}`, forceMagic: ea.forceMagic, mult: ea.mult });
                } else {
                  const foe = pgPickSingleEnemy(unit, foes, 'threat', rng);
                  if (foe) pgDealHit(unit, foe, ea.mult || 1.0, ea.forceMagic !== undefined ? ea.forceMagic : unit.isMagic, { label: `${ea._src}: ${ea.name}`, isExtraAttack: true }, ctx);
                }
              } else if (ea.kind === 'flat_damage_status') {
                const foe = pgPickSingleEnemy(unit, foes, 'threat', rng);
                if (foe) {
                  const fd = pgMitigateDamage(ea.flatDamage || 1, foe, Boolean(ea.isMagic), unit.armorIgnore || 0);
                  foe.hp = Math.max(0, foe.hp - fd);
                  unit.dmgDealt += fd;
                  foe.dmgTaken += fd;
                  if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${unit.label} [${ea._src}] deals ${fd} (${foe.hp}/${foe.maxHp} HP).` });
                  if (foe.hp <= 0) { foe.alive = false; pgHandleUnitDeath(foe, unit, allies, foes, ctx); }
                  else if (ea.status) pgApplyStatus(foe, ea.status, unit, ctx, ea._src);
                }
              } else if (ea.kind === 'hp_to_magic_damage') {
                const foe = pgPickSingleEnemy(unit, foes, 'threat', rng);
                if (foe) {
                  const fd = pgMitigateDamage(Math.max(1, unit.hp), foe, true, unit.armorIgnore || 0);
                  foe.hp = Math.max(0, foe.hp - fd);
                  unit.dmgDealt += fd;
                  foe.dmgTaken += fd;
                  if (recordLog) log.push({ cls: 'pg-log-passive', text: `  ✦ ${unit.label} [${ea._src}] blasts ${foe.label} for ${fd} mag (${foe.hp}/${foe.maxHp} HP).` });
                  if (foe.hp <= 0) { foe.alive = false; pgHandleUnitDeath(foe, unit, allies, foes, ctx); }
                }
              } else if (ea.kind === 'self_status' && ea.status) {
                pgApplyStatus(unit, ea.status, unit, ctx, ea._src);
              }
            }
          }
        }
        if (unit.alive && unit.attackSpeed > 100) {
          const extraAttacks = Math.floor((unit.attackSpeed - 100) / 100);
          const extraChance = (unit.attackSpeed - 100) % 100;
          const totalExtra = extraAttacks + (extraChance > 0 && rng() < extraChance * 0.01 ? 1 : 0);
          for (let ex = 0; ex < totalExtra && unit.alive; ex++) {
            expansionBasic({ isExtraAttack: true, label: 'Extra Attack' });
          }
        }
        if (unit.alive && unit.itemLunaHooks) {
          for (const lh of unit.itemLunaHooks) {
            if (lh.onTurnEndSelf) {
              for (const st of lh.onTurnEndSelf) pgApplyStatus(unit, st, unit, ctx, lh.name);
            }
          }
        }
      }

      ctx.actedThisTurn.add(unit);
      // Decrement turn-based statuses + THORNS (-1 stack/turn); EVASION/GREATER_EVASION decrement at turn start
      for (const k of Object.keys(unit.statuses)) {
        if (k === 'BLEED' || k === 'LEECH' || k === 'SLEEP' || k === 'DEFENSIVE_STANCE' || k === 'FALSE_LIFE' || k === 'FEEBLE_TETHER' || k === 'EVASION' || k === 'GREATER_EVASION') continue;
        if (k === 'THORNS') {
          unit.statuses.THORNS.stacks -= 1;
          if (unit.statuses.THORNS.stacks <= 0) {
            delete unit.statuses.THORNS;
            if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label}'s Thorns expired.` });
          }
          continue;
        }
        unit.statuses[k].turns -= 1;
        if (unit.statuses[k].turns <= 0 || (k === 'TAUNT' && (!unit.statuses[k].cause || !unit.statuses[k].cause.alive))) {
          const origDur = unit.statuses[k].originalDuration || 1;
          delete unit.statuses[k];
          if (recordLog) log.push({ cls: 'pg-log-status', text: `  • ${unit.label}'s ${pgStatusLabel(k)} expired.` });
          if (k === 'BLOODLUST' && unit.alive) {
            pgApplyStatus(unit, { id: 'TIRED', turns: origDur, chance: 1.0 }, unit, ctx, 'Bloodlust end');
          }
        }
      }
    }

    // Single shared Party Pet end-of-round actions (fires once per party per turn, not per hero)
    if (partyPet && partyPet.traits.length && heroes.some(u => u.alive) && enemies.some(u => u.alive)) {
      const petActor = { label: `Party Pet (${partyPet.name})`, healingModifier: 1, healingDone: 0 };
      for (const pt of partyPet.traits) {
        const livingHeroes = heroes.filter(x => x.alive);
        const livingEnemies = enemies.filter(x => x.alive);
        if (!livingHeroes.length || !livingEnemies.length) break;
        if (pt.id === 'HEALER') {
          const low = livingHeroes.slice().sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
          if (low && low.hp < low.maxHp) {
            const healed = pgHealUnit(petActor, low, Math.round(1 + 0.2 * pt.lv), ctx, 'Pet: Healer');
            petStats.actions++;
            petStats.healingDone += healed;
          }
        } else if (pt.id === 'REGENERATION') {
          const amt = Math.round(1 + 0.3 * pt.lv);
          let totalRegen = 0;
          for (const a of livingHeroes) {
            if (a.statuses?.BLOODFLAME) continue;
            const actual = Math.min(a.maxHp - a.hp, amt);
            a.hp += actual;
            totalRegen += actual;
          }
          petStats.actions++;
          petStats.healingDone += totalRegen;
          if (recordLog && totalRegen > 0) log.push({ cls: 'pg-log-heal', text: `  • ${petActor.label} [Soothing] restores ${amt} HP to living allies.` });
        } else if (pt.id === 'FIGHTER') {
          const foe = pgPickSingleEnemy(livingHeroes[0], livingEnemies, 'random', rng);
          if (foe) {
            const rawPd = Math.max(1, Math.round(1 + 0.5 * pt.lv));
            let pd = pgMitigateDamage(rawPd, foe, false, 0);
            if (foe.incorporeal || foe.massiveIncorporeal) pd = 1;
            let absorbed = 0;
            if (foe.shield > 0) {
              absorbed = Math.min(foe.shield, pd);
              foe.shield -= absorbed;
              pd -= absorbed;
            }
            const totalPd = pd + absorbed;
            foe.hp = Math.max(0, foe.hp - pd);
            foe.dmgTaken += pd;
            petStats.actions++;
            petStats.dmgDealt += totalPd;
            if (recordLog) log.push({ cls: 'pg-log-passive', text: `  • ${petActor.label} [Fighter] hits ${foe.label} for ${pd}${absorbed ? ` (${absorbed} shielded)` : ''} (${foe.hp}/${foe.maxHp} HP)` });
            if (foe.hp <= 0) {
              foe.alive = false;
              pgHandleUnitDeath(foe, livingHeroes[0], heroes, enemies, ctx);
            }
          }
        }
      }
    }
  }

  const partyAlive = heroes.some(u => u.alive);
  const enemiesAlive = enemies.some(u => u.alive);
  const winner = partyAlive && !enemiesAlive ? 'party' : (!partyAlive && enemiesAlive ? 'enemies' : 'draw');
  if (recordLog) {
    log.push({
      cls: winner === 'party' ? 'pg-log-heal' : 'pg-log-death',
      text: winner === 'party' ? `✔ VICTORY in ${turn} turns!` : (winner === 'enemies' ? `✖ DEFEAT on turn ${turn}.` : `⏱ TIMEOUT (Draw) after ${maxTurns} turns.`)
    });
  }

  return {
    winner,
    turns: turn,
    localDarkness,
    log,
    petStats,
    heroes: heroes.map(pgSnapshotUnit),
    enemies: enemies.map(pgSnapshotUnit)
  };
}

function pgSimulateBatch(partySpecs, enemySpecs, opts = {}) {
  const runs = opts.runs || 100;
  const baseSeed = Number(opts.seed ?? 1337);
  let wins = 0, losses = 0, draws = 0, totalTurns = 0;
  let minDealt = Infinity, maxDealt = 0, sumDealt = 0;
  let minTaken = Infinity, maxTaken = 0, sumTaken = 0;
  const heroStats = partySpecs.map(h => ({ name: h.name, survivals: 0, dmgDealt: 0, dmgTaken: 0, healingDone: 0 }));

  for (let i = 0; i < runs; i++) {
    const res = pgSimulateFight(partySpecs, enemySpecs, { ...opts, seed: baseSeed + i, recordLog: false });
    if (res.winner === 'party') wins++;
    else if (res.winner === 'enemies') losses++;
    else draws++;
    totalTurns += res.turns;
    const dealt = res.heroes.reduce((s, h) => s + h.dmgDealt, 0);
    const taken = res.heroes.reduce((s, h) => s + h.dmgTaken, 0);
    minDealt = Math.min(minDealt, dealt);
    maxDealt = Math.max(maxDealt, dealt);
    sumDealt += dealt;
    minTaken = Math.min(minTaken, taken);
    maxTaken = Math.max(maxTaken, taken);
    sumTaken += taken;
    res.heroes.forEach((h, idx) => {
      if (h.alive) heroStats[idx].survivals++;
      heroStats[idx].dmgDealt += h.dmgDealt;
      heroStats[idx].dmgTaken += h.dmgTaken;
      heroStats[idx].healingDone += h.healingDone;
    });
  }

  return {
    runs, wins, losses, draws,
    winRate: (wins / runs) * 100,
    avgTurns: totalTurns / runs,
    dealt: { min: minDealt === Infinity ? 0 : minDealt, avg: Math.round(sumDealt / runs), max: maxDealt },
    taken: { min: minTaken === Infinity ? 0 : minTaken, avg: Math.round(sumTaken / runs), max: maxTaken },
    heroStats: heroStats.map(h => ({
      name: h.name,
      survivalPct: (h.survivals / runs) * 100,
      avgDealt: Math.round(h.dmgDealt / runs),
      avgTaken: Math.round(h.dmgTaken / runs),
      avgHeal: Math.round(h.healingDone / runs)
    }))
  };
}

// ----------------------------------------------------------------------------
// SECTION 5: UI RENDERER, BUILD IMPORT/EXPORT & EVENT HANDLERS
// ----------------------------------------------------------------------------

function pgRenderDoctrinePickerHtml(slot, idx, maxSlots, budget, spent) {
  const remaining = Math.max(0, budget - spent);
  const activeSlots = [];
  for (let s = 0; s < maxSlots; s++) {
    const d = slot.doctrines?.[s];
    if (d && d.id) {
      const tree = pgDoctrineTreeById(d.id);
      if (tree) activeSlots.push({ slotNum: s, tree, ranks: d.ranks || {} });
    }
  }
  if (!activeSlots.length) {
    return `<div class="pg-doc-box"><div class="muted" style="font-size:11px">Select a Doctrine tree above to allocate skill points.</div></div>`;
  }
  return `<div class="pg-doc-box">
    <div class="pg-doc-head">
      <span>Points: <b style="color:#fff">${remaining}</b> / ${budget} remaining <span class="muted">(${spent} spent)</span></span>
      <div style="display:flex;gap:5px">
        <button class="pg-btn" data-doc-max="${idx}">Max Preset</button>
        <button class="pg-btn danger" data-doc-reset="${idx}">Reset</button>
      </div>
    </div>
    ${activeSlots.map(({ slotNum, tree, ranks }) => `
      <div class="pg-doc-tree-title">
        <span>Slot ${slotNum + 1}: ${esc(tree.name)}</span>
      </div>
      <div class="pg-doc-nodes">
        ${(tree.abilities || []).map(ab => {
          const rank = Math.max(0, Math.min(Number(ab.maxLevel || 1), Number(ranks[ab.id] || 0)));
          const maxR = Number(ab.maxLevel || 1);
          const cost = Number(ab.pointCost || 1);
          const isFallback = !PG_DOCTRINE_STAT_MAP[ab.id] && !PG_DOCTRINE_SPECIAL_SCRIPTED.has(ab.id);
          const canInc = rank < maxR && remaining >= cost;
          return `<div class="pg-doc-node ${rank > 0 ? 'active' : ''}">
            <div class="pg-doc-node-top">
              <div class="pg-doc-node-name">
                ${ab.sprite ? imgTag(ab.sprite, ab.name, 'thumb-sm') : ''}
                <span>${esc(ab.name)} <span class="muted" style="font-weight:400">T${ab.tier || 1}·${cost}pt</span></span>
              </div>
              <div class="pg-doc-ctrl">
                <button data-doc-dec="${idx}:${slotNum}:${esc(ab.id)}" ${rank <= 0 ? 'disabled' : ''}>−</button>
                <span>${rank}/${maxR}</span>
                <button data-doc-inc="${idx}:${slotNum}:${esc(ab.id)}" ${canInc ? '' : 'disabled'}>+</button>
              </div>
            </div>
            <div class="pg-doc-desc">${esc(ab.effectSummary || ab.description || '')}${isFallback && rank > 0 ? ' <span class="pg-badge-fb">MVP fallback</span>' : ''}</div>
          </div>`;
        }).join('')}
      </div>
    `).join('')}
  </div>`;
}

function pgRenderTraitOptionsHtml(slotType, selectedId) {
  const data = pgGearTraitsData();
  if (!data?.traits || !data?.traitOrder?.[slotType]) {
    return `<option value="">— None —</option>`;
  }
  const ids = data.traitOrder[slotType];
  const base = ids.filter(id => !data.traits[id]?.isPlus);
  const plus = ids.filter(id => data.traits[id]?.isPlus);
  const opt = id => {
    const t = data.traits[id];
    return `<option value="${esc(id)}" ${id === selectedId ? 'selected' : ''}>${esc(t.name)} (${esc(t.summary)})</option>`;
  };
  return `<option value="">— None —</option>
    <optgroup label="Base Traits">${base.map(opt).join('')}</optgroup>
    <optgroup label="Plus (+) Upgrades">${plus.map(opt).join('')}</optgroup>`;
}

function pgRenderGearSlotHtml(idx, field, label, itemId, disabled, emptyText) {
  const it = itemId ? byId.item.get(itemId) : null;
  const fx = it ? pgItemFx(it.id) : null;
  const statsTxt = it ? pgFormatItemStatsLine(it) : '';
  const effTxt = it ? (fx?.summary || (Array.isArray(it.effects) && it.effects.length ? it.effects.join('; ') : (it.description || ''))) : '';
  const badge = fx?.mode === 'fallback'
    ? ' <span class="pg-badge-fb" style="margin:0">Fallback</span>'
    : (fx?.mode === 'scripted' ? ' <span class="pg-badge-ok" style="margin:0">✓</span>' : '');
  const summaryHtml = it
    ? `<div class="pg-gear-summary">${statsTxt ? `<b>${esc(statsTxt)}</b>` : ''}${statsTxt && effTxt ? ' • ' : ''}${esc(effTxt)}</div>`
    : `<div class="pg-gear-summary"></div>`;
  return `<div class="pg-field">
    <label>${esc(label)}</label>
    <div style="display:flex;gap:4px;align-items:stretch">
      <button type="button" class="pg-gear-btn" data-open-gear="${idx}:${field}" ${disabled ? 'disabled' : ''}>
        ${it?.sprite ? `<img src="${esc(it.sprite)}" alt="${esc(it.name)}" loading="lazy">` : ''}
        <span class="pg-gear-btn-main"><span class="pg-gear-btn-name">${it ? esc(it.name) : esc(emptyText)}${badge}</span></span>
        <span class="muted" style="font-size:10px;flex:none">▾</span>
      </button>
      ${it && !disabled ? `<button type="button" class="pg-gear-clear" data-clear-gear="${idx}:${field}" title="Unequip">✕</button>` : ''}
    </div>
    ${summaryHtml}
  </div>`;
}

function pgRenderGearModalList(items, selectedId, filterText, emptyText) {
  const q = String(filterText || '').trim().toLowerCase();
  const clearOpt = `<button type="button" class="pg-gear-opt ${!selectedId ? 'selected' : ''}" data-pick-gear="">
    <div class="pg-gear-opt-body">
      <div class="pg-gear-opt-top"><b>${esc(emptyText)}</b></div>
      <div class="pg-gear-opt-desc">Clear this equipment slot.</div>
    </div>
  </button>`;
  const matched = [];
  for (const it of items) {
    const fx = pgItemFx(it.id);
    const statsLine = pgFormatItemStatsLine(it);
    const effLine = fx?.summary || (Array.isArray(it.effects) && it.effects.length ? it.effects.join('; ') : '');
    const descLine = it.description || '';
    if (q) {
      const hay = `${it.name} ${it.id} ${it.slot || ''} ${statsLine} ${effLine} ${descLine}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }
    matched.push({ it, fx, statsLine, effLine, descLine });
  }
  const rows = matched.map(({ it, fx, statsLine, effLine, descLine }) => {
    const badge = fx?.mode === 'fallback'
      ? '<span class="pg-badge-fb" style="margin:0">MVP fallback</span>'
      : (fx?.mode === 'scripted' ? '<span class="pg-badge-ok" style="margin:0">✓ Passive/Proc</span>' : '');
    const descShow = effLine && descLine && effLine !== descLine
      ? `${esc(effLine)} <span style="opacity:.75">— ${esc(descLine)}</span>`
      : esc(effLine || descLine);
    return `<button type="button" class="pg-gear-opt ${it.id === selectedId ? 'selected' : ''}" data-pick-gear="${esc(it.id)}">
      ${it.sprite ? `<img src="${esc(it.sprite)}" alt="${esc(it.name)}" loading="lazy">` : ''}
      <div class="pg-gear-opt-body">
        <div class="pg-gear-opt-top"><b>${esc(it.name)}</b><span class="tag soft">${esc(it.slot || it.category)}</span>${badge}</div>
        ${statsLine ? `<div class="pg-gear-opt-stats">${esc(statsLine)}</div>` : ''}
        ${descShow ? `<div class="pg-gear-opt-desc">${descShow}</div>` : ''}
      </div>
    </button>`;
  }).join('');
  return (q ? '' : clearOpt) + (rows || `<div class="empty" style="padding:18px">No matching items for "${esc(filterText)}".</div>`);
}

let pgManualOpen = false;

function pgCloseUserManual() {
  pgManualOpen = false;
  const el = document.getElementById('pg-manual-modal');
  if (el) el.remove();
}

function pgOpenUserManual() {
  pgCloseGearPicker();
  pgCloseUserManual();
  pgManualOpen = true;

  const wrap = document.createElement('div');
  wrap.id = 'pg-manual-modal';
  wrap.className = 'pg-modal-backdrop';
  wrap.innerHTML = `<div class="pg-modal pg-manual-modal" role="dialog" aria-modal="true" aria-labelledby="pg-manual-title">
    <div class="pg-modal-head">
      <h4 id="pg-manual-title">Playground User Manual</h4>
      <button type="button" class="pg-manual-close" id="pg-manual-close" aria-label="Close User Manual">&times;</button>
    </div>
    <div class="pg-manual-body">
      <p class="pg-manual-intro">Quick reference for <b>Playground-only</b> controls, seeding, and simulator output. Basic game rules (heroes, enemies, gear, traits) work the same as in-game.</p>
      <section class="pg-manual-section">
        <h5>Save, Reset &amp; Build Sharing</h5>
        <ul class="pg-manual-list">
          <li><b>Save Setup:</b> Saves your current party, gear, traits, doctrines, pets, enemy wave, darkness, and RNG seed to this browser&rsquo;s <code>localStorage</code>. It is restored automatically when you return and is not synced across devices.</li>
          <li><b>Clear Saved / Reset:</b> Deletes the saved browser setup (if any) and resets the Playground back to its default party and enemy wave.</li>
          <li><b>Import / Export Build:</b> Toggles a JSON panel so you can click <b>Copy JSON</b> to share your build or paste someone else&rsquo;s JSON and click <b>Import JSON</b> to load it.</li>
        </ul>
      </section>
      <section class="pg-manual-section">
        <h5>Deterministic RNG Seed</h5>
        <ul class="pg-manual-list">
          <li><b>RNG Seed:</b> Sets the starting value for the simulator&rsquo;s repeatable random generator (default <code>1337</code>). Using the same seed and setup always replays the exact same fight rolls (hits, crits, dodges, targeting, and procs).</li>
          <li>Change the seed to test different roll sequences. Batch simulations automatically run seeds <code>seed</code> through <code>seed + 99</code>.</li>
        </ul>
      </section>
      <section class="pg-manual-section">
        <h5>Simulation Controls &amp; Turn Cap</h5>
        <ul class="pg-manual-list">
          <li><b>Run 1x Fight:</b> Simulates one fight using your exact <b>RNG Seed</b>, displaying the full turn-by-turn combat log and ending status effect cards.</li>
          <li><b>Run 100 Fights:</b> Runs a 100-fight Monte Carlo batch (100 consecutive seeds) to report win rate, average turns, damage min&ndash;max/avg, and per-hero survival &amp; healing averages.</li>
          <li><b>Clear Log:</b> Wipes the current batch summary and/or single-fight combat log without altering your party or enemies.</li>
          <li><b>200-Turn Timeout:</b> Any fight still unresolved after <code>200</code> turns stops automatically and counts as a <b>Draw / Timeout</b>.</li>
        </ul>
      </section>
      <section class="pg-manual-section">
        <h5>Playground Shortcuts &amp; Badges</h5>
        <ul class="pg-manual-list">
          <li>${
            isPlaygroundHiddenEnabled()
              ? '<b>Hidden Heroes Enabled:</b> All Hidden Heroes are available directly in the class selector and can be loaded via JSON import.'
              : '<b>Hidden Heroes Locked (unlock):</b> Spoiler-gate badge in the header. Click <b>unlock</b> to jump to Hidden Heroes; once unlocked for your session, Hidden Heroes appear in the class selector and can be loaded via JSON import.'
          }</li>
          <li><b>Ascended &amp; Full Potions:</b> Tier 10 classes are always <b>Ascended</b> (+50% base HP/CON/DEX/INT, higher post-ascension potion caps, and Doctrine access). Tier 9 and Hidden Heroes include an <b>Ascended</b> toggle independent of <b>Promotion Rank</b> (Plus1&ndash;Plus5). <b>Full Potions</b> applies max drinkable potion bonuses for the hero&rsquo;s drinker type, max level, and ascended state.</li>
          <li><b>Load Dungeon / Raid Wave &amp; Area Darkness:</b> Preset picker fills the enemy wave (up to 4) and matching darkness value. Drag the <b>Area Darkness</b> slider to override darkness for testing.</li>
          <li><b>Allocate Doctrine Points:</b> Opens the shared-budget point allocator. <b>Max Preset</b> auto-fills selected trees up to your remaining points; <b>Reset</b> clears all allocated ranks.</li>
          <li><b>Stat Card Badges &amp; Battle Pills:</b> Green <code>&check;</code> badges mark formulas/effects modeled directly; amber <code>MVP fallback</code> badges flag simplified effects (e.g., persistent summons). In battle logs, <b>solid</b> pills are still active at fight end and <b>dashed</b> pills were applied earlier then expired or cleansed.</li>
        </ul>
      </section>
    </div>
  </div>`;

  wrap.addEventListener('click', e => {
    if (e.target === wrap) pgCloseUserManual();
  });
  wrap.querySelector('#pg-manual-close').addEventListener('click', pgCloseUserManual);

  if (!pgEscBound) {
    pgEscBound = true;
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (pgManualOpen) pgCloseUserManual();
        else if (pgGearPicker) pgCloseGearPicker();
      }
    });
  }

  document.body.appendChild(wrap);
  setTimeout(() => wrap.querySelector('#pg-manual-close')?.focus(), 10);
}

function pgCloseGearPicker() {
  pgGearPicker = null;
  const el = document.getElementById('pg-gear-modal');
  if (el) el.remove();
}

function pgOpenGearPicker(heroIdx, field) {
  const slot = pgState?.heroes?.[heroIdx];
  const hero = slot ? pgFindHero(slot.heroId) : null;
  if (!slot || !hero) return;
  const gear = pgFilterGear(hero);
  const meta = field === 'weaponId' ? { label: `Weapon (${gear.wType})`, items: gear.weapons, empty: '— Unarmed —' }
    : field === 'armorId' ? { label: `Armor (${gear.aType})`, items: gear.armors, empty: '— No Armor —' }
    : { label: field === 'acc1Id' ? 'Accessory 1' : 'Accessory 2', items: gear.accessories, empty: '— None —' };

  pgCloseGearPicker();
  pgGearPicker = { heroIdx, field };

  const wrap = document.createElement('div');
  wrap.id = 'pg-gear-modal';
  wrap.className = 'pg-modal-backdrop';
  wrap.innerHTML = `<div class="pg-modal" role="dialog" aria-modal="true" aria-label="Pick ${esc(meta.label)}">
    <div class="pg-modal-head">
      <h4>Pick ${esc(meta.label)} — ${esc(hero.name)} <span class="muted" style="font-size:12px;font-weight:400">(${meta.items.length})</span></h4>
      <button type="button" class="pg-btn" id="pg-gear-close">✕ Close</button>
    </div>
    <div class="pg-modal-search-wrap">
      <input type="text" id="pg-gear-search" class="pg-modal-search" placeholder="Search by name, stat (CON, Crit, Dodge, LS…), or effect (Stun, Ablaze, Leech…)…" autocomplete="off">
    </div>
    <div class="pg-gear-list" id="pg-gear-list">
      ${pgRenderGearModalList(meta.items, slot[field], '', meta.empty)}
    </div>
  </div>`;

  const bindListClicks = () => {
    wrap.querySelectorAll('[data-pick-gear]').forEach(btn => {
      btn.addEventListener('click', () => {
        slot[field] = btn.dataset.pickGear || '';
        pgCloseGearPicker();
        renderPlayground();
      });
    });
  };
  bindListClicks();

  wrap.addEventListener('click', e => {
    if (e.target === wrap) pgCloseGearPicker();
  });
  wrap.querySelector('#pg-gear-close').addEventListener('click', pgCloseGearPicker);
  const searchEl = wrap.querySelector('#pg-gear-search');
  searchEl.addEventListener('input', () => {
    wrap.querySelector('#pg-gear-list').innerHTML = pgRenderGearModalList(meta.items, slot[field], searchEl.value, meta.empty);
    bindListClicks();
  });

  if (!pgEscBound) {
    pgEscBound = true;
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (pgManualOpen) pgCloseUserManual();
        else if (pgGearPicker) pgCloseGearPicker();
      }
    });
  }

  document.body.appendChild(wrap);
  setTimeout(() => searchEl.focus(), 10);
}

function pgRenderPartyPetHtml() {
  const pets = (db?.pets || []).slice().sort((a, b) => a.name.localeCompare(b.name));
  const curPet = pgState.petId ? byId.pet.get(pgState.petId) : null;
  const curPetLv = Math.max(1, Math.min(100, Number(pgState.petLevel) || 50));
  const renderPetTraitOpts = (selectedId) =>
    Object.entries(PG_PET_TRAITS)
      .map(([id, t]) => `<option value="${esc(id)}" ${id === selectedId ? 'selected' : ''}>${esc(t.name)}</option>`)
      .join('');
  const petSpec = pgBuildPartyPetSpec(pgState);
  const summaryParts = [];
  if (petSpec) {
    for (const pt of petSpec.traits) {
      const meta = PG_PET_TRAITS[pt.id];
      if (meta) summaryParts.push(`<b>${esc(meta.name)}</b> (Lv.${pt.lv}): ${esc(meta.desc)}`);
    }
  }
  return `<div class="pg-pet-card" data-party-pet-card="1">
    <div class="pg-slot-head">
      <div class="pg-slot-title">
        ${curPet ? imgTag(curPet.sprite, curPet.name, 'thumb-sm') : ''}
        <span>Party Pet</span>
        <span class="tag gold">Shared (1 per Party)</span>
      </div>
      ${pgState.petId ? `<button type="button" class="pg-btn danger" id="pg-clear-pet">Clear Pet</button>` : ''}
    </div>
    <div class="pg-row">
      <div class="pg-field">
        <label>Active Party Pet</label>
        <select data-pfield="petId">
          <option value="">— No Party Pet —</option>
          ${pets.map(p => `<option value="${esc(p.id)}" ${p.id === pgState.petId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
        </select>
      </div>
      <div class="pg-field">
        <label>Pet Level (1–100)</label>
        <input type="number" min="1" max="100" value="${esc(curPetLv)}" data-pfield="petLevel" ${pgState.petId ? '' : 'disabled'}>
      </div>
    </div>
    ${pgState.petId ? `<div class="pg-row">
      <div class="pg-field">
        <label>Pet Trait 1 (100% Lv)</label>
        <select data-pfield="petTrait1"><option value="">— None —</option>${renderPetTraitOpts(pgState.petTrait1)}</select>
      </div>
      <div class="pg-field">
        <label>Pet Trait 2 (50% Lv)</label>
        <select data-pfield="petTrait2"><option value="">— None —</option>${renderPetTraitOpts(pgState.petTrait2)}</select>
      </div>
    </div>` : ''}
    ${summaryParts.length ? `<div class="pg-pet-summary">${summaryParts.join(' &nbsp;•&nbsp; ')}</div>` : ''}
  </div>`;
}

function pgRenderHeroSlotHtml(slot, idx, eligibleHeroes) {
  const hero = pgFindHero(slot.heroId);
  const gear = pgFilterGear(hero);
  const sg = hero?.statGrowth || {};
  const ascList = sg.ascensions || [];
  const safeAscRank = Math.max(0, Math.min(Number(slot.ascRank) || 0, ascList.length));
  const ascEntry = safeAscRank > 0 ? ascList[safeAscRank - 1] : null;
  const maxLv = Number(ascEntry?.maxLevel || hero?.baseStats?.maxLevel || 45);
  const curLv = Math.max(1, Math.min(Number(slot.level) || maxLv, maxLv));
  const alwaysAsc = pgIsAlwaysAscended(hero);
  const ascended = pgEffectiveAscended(hero, slot);
  const doctrines = (db?.doctrine?.trees || []).slice().sort((a, b) => a.name.localeCompare(b.name));
  const maxDocSlots = pgHasSecondDoctrineSlot(maxLv) ? 2 : 1;
  const docBudget = ascended ? pgDoctrinePointBudget(curLv, maxLv) : 0;
  const docSpent = ascended ? pgDoctrineSpent(slot, maxDocSlots) : 0;
  const d1 = slot.doctrines?.[0]?.id || '';
  const d2 = slot.doctrines?.[1]?.id || '';
  const fixedTraits = pgHiddenFixedTraits(hero);
  const ht1 = pgTraitById(fixedTraits ? fixedTraits.common : slot.trait1);
  const ht2 = pgTraitById(fixedTraits ? fixedTraits.rare : slot.trait2);
  const traitSummaryParts = [];
  if (ht1) traitSummaryParts.push(`<b>${esc(ht1.name)}:</b> ${esc(ht1.summary)}`);
  if (ht2) traitSummaryParts.push(`<b>${esc(ht2.name)}:</b> ${esc(ht2.summary)}`);
  const potPreview = pgComputeFullPotions(sg.potionDrinkerType, maxLv, ascended);

  return `<div class="pg-slot" data-hslot="${idx}">
    <div class="pg-slot-head">
      <div class="pg-slot-title">${hero ? imgTag(hero.sprite, hero.name, 'thumb-sm') : ''}<span>Hero #${idx + 1}</span>${hero ? `<span class="tag soft">${hero._isHidden ? 'Hidden' : 'T' + hero.tier}</span>` : ''}<span class="tag ${ascended ? (maxDocSlots === 2 ? 'gold' : 'soft') : 'soft'}">${ascended ? `${maxDocSlots} Doctrine${maxDocSlots === 2 ? 's' : ''}` : 'Unascended'}</span></div>
      ${pgState.heroes.length > 1 ? `<button class="pg-btn danger" data-remove-hero="${idx}">Remove</button>` : ''}
    </div>
    <div class="pg-row">
      <div class="pg-field">
        <label>Endgame Class (T9 / T10${isPlaygroundHiddenEnabled() ? ' / Hidden' : ''})</label>
        <select data-hfield="heroId" data-idx="${idx}">
          ${eligibleHeroes.map(h => `<option value="${esc(h.id)}" ${h.id === slot.heroId ? 'selected' : ''}>${esc(h._isHidden ? `[Hidden] ${h.name}` : `[T${h.tier} ${h.branch}] ${h.name}`)}</option>`).join('')}
        </select>
      </div>
      <div class="pg-field">
        <label>Promotion Rank (${ascList.length ? 'Plus1–Plus' + ascList.length : 'None'})</label>
        <select data-hfield="ascRank" data-idx="${idx}" ${ascList.length ? '' : 'disabled'}>
          <option value="0" ${safeAscRank === 0 ? 'selected' : ''}>Base (Max Lv.${hero?.baseStats?.maxLevel || 45})</option>
          ${ascList.map((a, i) => `<option value="${i + 1}" ${safeAscRank === i + 1 ? 'selected' : ''}>Plus${a.rank || (i + 1)} (Max Lv.${a.maxLevel})</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="pg-field" style="margin-top:6px">
      <label>Level: <b style="color:var(--accent-amber)">${curLv}</b> / ${maxLv}</label>
      <input type="range" min="1" max="${maxLv}" value="${curLv}" data-hfield="level" data-idx="${idx}">
    </div>
    <div class="pg-potion-row" title="${alwaysAsc ? 'Tier 10 classes are always Ascended (+50% base HP/CON/DEX/INT, post-ascension potion caps, Doctrines).' : 'Ascended grants +50% base HP/CON/DEX/INT, post-ascension potion caps, and Doctrine access.'}">
      <label class="pg-potion-toggle">
        <input type="checkbox" data-hfield="ascended" data-idx="${idx}" ${ascended ? 'checked' : ''} ${alwaysAsc ? 'disabled' : ''}>
        <span>${alwaysAsc ? 'Ascended (T10 Always)' : 'Ascended'}</span>
      </label>
      <span class="pg-potion-note">${ascended ? '+50% base HP/CON/DEX/INT, post-ascension potion caps & Doctrines' : 'Unascended (1.0× base stats, pre-ascension potion caps, no Doctrines)'}</span>
    </div>
    <div class="pg-potion-row" title="${esc(pgFormatPotionTooltip(potPreview))}">
      <label class="pg-potion-toggle">
        <input type="checkbox" data-hfield="fullPotions" data-idx="${idx}" ${slot.fullPotions ? 'checked' : ''}>
        <span>Full Potions</span>
      </label>
      <span class="pg-potion-note">${esc(pgFormatPotionSummary(potPreview))}</span>
    </div>
    <div class="pg-row">
      <div class="pg-field">
        <label>Trait 1 (Primary)${fixedTraits ? ' <span class="tag gold" style="padding:1px 5px;font-size:9px">Fixed</span>' : ''}</label>
        ${fixedTraits
          ? `<select disabled><option>${esc(ht1 ? `${ht1.name} (${ht1.summary})` : '— None —')}</option></select>`
          : `<select data-hfield="trait1" data-idx="${idx}">${pgRenderTraitOptionsHtml('common', slot.trait1)}</select>`}
      </div>
      <div class="pg-field">
        <label>Trait 2 (Secondary)${fixedTraits ? ' <span class="tag gold" style="padding:1px 5px;font-size:9px">Fixed</span>' : ''}</label>
        ${fixedTraits
          ? `<select disabled><option>${esc(ht2 ? `${ht2.name} (${ht2.summary})` : '— None —')}</option></select>`
          : `<select data-hfield="trait2" data-idx="${idx}">${pgRenderTraitOptionsHtml('rare', slot.trait2)}</select>`}
      </div>
    </div>
    ${traitSummaryParts.length ? `<div class="pg-trait-summary">${traitSummaryParts.join(' &nbsp;•&nbsp; ')}</div>` : ''}
    <div class="pg-row">
      ${pgRenderGearSlotHtml(idx, 'weaponId', `Weapon (${gear.wType})`, slot.weaponId, !gear.weapons.length, '— Unarmed —')}
      ${pgRenderGearSlotHtml(idx, 'armorId', `Armor (${gear.aType})`, slot.armorId, !gear.armors.length, '— No Armor —')}
    </div>
    <div class="pg-row">
      ${pgRenderGearSlotHtml(idx, 'acc1Id', 'Accessory 1', slot.acc1Id, gear.accSlots < 1, '— None —')}
      ${pgRenderGearSlotHtml(idx, 'acc2Id', `Accessory 2${gear.accSlots < 2 ? ' (Locked)' : ''}`, slot.acc2Id, gear.accSlots < 2, '— None —')}
    </div>
    <div class="pg-row">
      <div class="pg-field">
        <label>Doctrine Slot 1${ascended ? '' : ' (Requires Ascended)'}</label>
        <select data-doc-tree="${idx}:0" ${ascended ? '' : 'disabled'}>
          <option value="">— None —</option>
          ${doctrines.filter(d => d.id !== d2 || !d2).map(d => `<option value="${esc(d.id)}" ${d.id === d1 ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
        </select>
      </div>
      <div class="pg-field">
        <label>Doctrine Slot 2 ${!ascended ? '(Requires Ascended)' : (maxDocSlots < 2 ? '(Unlocks at Max Lv.50)' : '')}</label>
        ${(ascended && maxDocSlots >= 2) ? `<select data-doc-tree="${idx}:1">
          <option value="">— None —</option>
          ${doctrines.filter(d => d.id !== d1 || !d1).map(d => `<option value="${esc(d.id)}" ${d.id === d2 ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
        </select>` : `<select disabled><option>${!ascended ? 'Requires Ascended' : 'Requires Max Lv.50+'}</option></select>`}
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px;flex-wrap:wrap">
      <button class="pg-btn" data-doc-toggle="${idx}" ${ascended ? '' : 'disabled'}>⚙ Allocate Doctrine Points (${docSpent}/${docBudget} pts)</button>
    </div>
    ${(ascended && slot.docOpen) ? pgRenderDoctrinePickerHtml(slot, idx, maxDocSlots, docBudget, docSpent) : ''}
  </div>`;
}

function pgRenderStatCardHtml(st, avgEnemy, effectiveDarkness) {
  const hitVs = avgEnemy ? Math.round(pgHitChance(st, avgEnemy, st.isMagic, effectiveDarkness ?? pgState.darkness) * 100) : 100;
  return `<div class="pg-stat-card">
    <div style="display:flex;align-items:center;gap:9px">
      ${imgTag(st.sprite, st.name, 'thumb-sm')}
      <div style="min-width:0">
        <b style="color:var(--text-primary);display:block">${esc(st.name)} <span class="muted" style="font-weight:400;font-size:11px">Lv.${st.level}${st.ascRank ? ` +${st.ascRank}` : ''}</span></b>
        <small class="muted">${st.isMagic ? 'Magic' : 'Physical'} • CON ${st.constitution} / DEX ${st.dexterity} / INT ${st.intelligence}</small>
      </div>
    </div>
    <div class="pg-stat-nums">
      <div class="pg-mini"><span>Max HP</span><b>${st.maxHp.toLocaleString()}</b></div>
      <div class="pg-mini"><span>Damage</span><b>${st.minDamage}–${st.maxDamage}</b></div>
      <div class="pg-mini"><span>Crit</span><b>${(st.critChance * 100).toFixed(1)}% (${st.critDamage.toFixed(2)}x)</b>${st.savageChance > 0 ? `<small style="display:block;font-size:10px;color:#ff8f5c;font-weight:700">Dev ${(st.savageChance * 100).toFixed(1)}% (${(st.critDamage * st.critDamage).toFixed(2)}x)</small>` : ''}</div>
      <div class="pg-mini"><span>PDef</span><b>${st.defense} (${Math.round(st.pMit * 100)}%)</b></div>
      <div class="pg-mini"><span>MDef</span><b>${st.magicDefense} (${Math.round(st.mMit * 100)}%)</b></div>
      <div class="pg-mini"><span>Dodge / Hit</span><b>${Math.round(st.flatDodge * 100)}% / ${hitVs}%</b></div>
      <div class="pg-mini"><span>Mana / Turn</span><b>+${st.manaPerTurn}</b></div>
      <div class="pg-mini"><span>Threat</span><b>${st.threat}</b></div>
      <div class="pg-mini"><span>Phys / Mag EHP</span><b>${st.physEhp.toLocaleString()} / ${st.magEhp.toLocaleString()}</b></div>
    </div>
    <div style="margin-top:7px">
      ${st.ascended ? `<span class="pg-badge-ok">★ Ascended</span>` : `<span class="pg-badge-fb" style="background:rgba(148,163,184,.12);color:var(--text-muted);border-color:var(--border-slate)">Unascended</span>`}
      ${st.fullPotions ? `<span class="pg-badge-ok">✓ Full Potions</span>` : ''}
      ${st.savageChance > 0 ? `<span class="pg-badge-ok">✓ Savage: ${(st.savageChance * 100).toFixed(1)}% Devastating (${(st.critDamage * st.critDamage).toFixed(2)}x)</span>` : ''}
      ${st.attackSpeed > 100 ? `<span class="pg-badge-ok">✓ +${st.attackSpeed - 100}% ASPD</span>` : ''}
      ${st.trait1 ? `<span class="pg-badge-ok">✓ ${esc(st.trait1.name)}</span>` : ''}
      ${st.trait2 ? `<span class="pg-badge-ok">✓ ${esc(st.trait2.name)}</span>` : ''}
      ${st.activeMeta?.scripted ? `<span class="pg-badge-ok">✓ Active: ${esc(st.activeMeta.name)}</span>` : ''}
      ${st.passiveMeta && st.passiveMeta.mode !== 'fallback' ? `<span class="pg-badge-ok">✓ Passive: ${esc(st.passiveMeta.name)}</span>` : ''}
      ${(st.scriptedItems || []).map(n => `<span class="pg-badge-ok">✓ Item: ${esc(n)}</span>`).join('')}
      ${st.fallbacks.map(f => `<span class="pg-badge-fb">MVP fallback: ${esc(f)}</span>`).join('')}
    </div>
  </div>`;
}

function pgRenderStatusPillsHtml(unit) {
  const active = unit.statuses || {};
  const applied = unit.appliedStatuses || {};
  const activeKeys = Object.keys(active);
  const histKeys = Object.keys(applied).filter(k => !active[k]);
  if (!activeKeys.length && !histKeys.length) {
    return `<span class="muted" style="font-size:10px">No status effects</span>`;
  }
  const makePill = (id, text, isHist) => {
    const info = pgStatusInfo(id);
    const cls = `pg-status-pill ${info.negative ? 'neg' : 'pos'} ${isHist ? 'hist' : ''}`;
    const icon = info.sprite ? `<img src="${esc(info.sprite)}" alt="${esc(info.name || id)}" loading="lazy">` : '';
    const title = `${info.name || id}${info.description ? ' — ' + info.description : ''}`;
    return `<span class="${cls}" title="${esc(title)}">${icon}<span>${esc(text)}</span></span>`;
  };
  const activeHtml = activeKeys.map(k => {
    const v = active[k];
    const lbl = pgStatusLabel(k);
    const suffix = v.stacks !== undefined ? ` ×${v.stacks}` : (v.turns >= 900 ? '' : ` ${v.turns}t`);
    return makePill(k, `${lbl}${suffix}`, false);
  }).join('');
  const histHtml = histKeys.map(k => {
    const info = pgStatusInfo(k);
    const suffix = info.stackable ? ` ×${applied[k]}` : ` (${applied[k]}×)`;
    return makePill(k, `${pgStatusLabel(k)}${suffix}`, true);
  }).join('');
  return activeHtml + histHtml;
}

function pgRenderBattleUnitCard(u, isEnemy) {
  const pct = u.maxHp > 0 ? Math.max(0, Math.min(100, Math.round((u.hp / u.maxHp) * 100))) : 0;
  return `<div class="pg-unit-card ${u.alive ? '' : 'dead'}">
    <div class="pg-unit-top">
      <div class="pg-unit-name">${u.sprite ? imgTag(u.sprite, u.name, 'thumb-sm') : ''}<span>${esc(u.name)}</span>${u.alive ? '' : '<span class="tag boss">KO</span>'}${u.shield > 0 ? `<span class="tag soft">🛡 ${u.shield}</span>` : ''}</div>
      <span class="muted" style="font-size:11px;white-space:nowrap">${u.hp.toLocaleString()} / ${u.maxHp.toLocaleString()} HP</span>
    </div>
    <div class="pg-hp-bar"><div class="pg-hp-fill ${isEnemy ? 'enemy' : ''} ${u.alive ? '' : 'dead'}" style="width:${pct}%"></div></div>
    <div class="pg-status-row">${pgRenderStatusPillsHtml(u)}</div>
  </div>`;
}

function pgRenderResultsHtml() {
  const s = pgState.lastSingle;
  const b = pgState.lastBatch;
  if (!s && !b) {
    return `<div class="pg-card" style="margin-top:14px"><div class="empty">Configure your party &amp; enemies above, then click <b>Run 1x Fight</b> or <b>Run 100 Fights</b>.</div></div>`;
  }
  let html = '';
  if (b) {
    html += `<div class="pg-card" style="margin-top:14px">
      <h3>100x Batch Simulation Summary
        <span style="display:flex;gap:7px;align-items:center">
          <span class="tag ${b.winRate >= 50 ? '' : 'boss'}">${b.winRate.toFixed(1)}% Win Rate</span>
          ${!s ? '<button class="pg-btn danger" id="pg-clear-log">🧹 Clear Log</button>' : ''}
        </span>
      </h3>
      <div class="pg-summary">
        <div class="stat"><b>${b.wins} / ${b.losses} / ${b.draws}</b><span>WIN / LOSS / DRAW</span></div>
        <div class="stat"><b>${b.avgTurns.toFixed(1)}</b><span>AVG TURNS</span></div>
        <div class="stat"><b>${b.dealt.avg.toLocaleString()}</b><span>AVG DMG DEALT (${Math.round(b.dealt.avg / Math.max(1, b.avgTurns)).toLocaleString()}/t)</span></div>
        <div class="stat"><b>${b.taken.avg.toLocaleString()}</b><span>AVG DMG TAKEN (${b.taken.min}–${b.taken.max})</span></div>
      </div>
      <div class="tablewrap"><table>
        <thead><tr><th>Hero</th><th>Survival %</th><th>Avg Dmg Dealt</th><th>Avg Dmg / Turn</th><th>Avg Dmg Taken</th><th>Avg Healing</th></tr></thead>
        <tbody>${b.heroStats.map(h => `<tr><td><b>${esc(h.name)}</b></td><td>${h.survivalPct.toFixed(1)}%</td><td>${h.avgDealt.toLocaleString()}</td><td>${Math.round(h.avgDealt / Math.max(1, b.avgTurns)).toLocaleString()}</td><td>${h.avgTaken.toLocaleString()}</td><td>${h.avgHeal.toLocaleString()}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  }
  if (s) {
    const singleDealt = s.heroes.reduce((acc, h) => acc + (h.dmgDealt || 0), 0) + (s.petStats?.dmgDealt || 0);
    const singleDpt = Math.round(singleDealt / Math.max(1, s.turns));
    html += `<div class="pg-card" style="margin-top:14px">
      <h3>1x Turn-by-Turn Combat Log
        <span style="display:flex;gap:7px;align-items:center;flex-wrap:wrap">
          <span class="tag soft">${singleDealt.toLocaleString()} dmg (${singleDpt.toLocaleString()}/t)</span>
          <span class="tag ${s.winner === 'party' ? '' : 'boss'}">${s.winner.toUpperCase()} (${s.turns} turns)</span>
          <button class="pg-btn danger" id="pg-clear-log">🧹 Clear Log</button>
        </span>
      </h3>
      <div class="pg-battle-units">
        <div>
          <div class="pg-unit-group-title">Party Status Effects <span class="muted" style="font-weight:400">(solid = active, dashed = applied)</span></div>
          ${s.heroes.map(u => pgRenderBattleUnitCard(u, false)).join('')}
        </div>
        <div>
          <div class="pg-unit-group-title">Enemy Status Effects</div>
          ${s.enemies.map(u => pgRenderBattleUnitCard(u, true)).join('')}
        </div>
      </div>
      <div class="pg-log">${s.log.map(l => `<div class="pg-log-line ${l.cls || ''}">${esc(l.text)}</div>`).join('')}</div>
    </div>`;
  }
  return html;
}

function renderPlayground(mountEl, storeArg) {
  if (mountEl) pgMountEl = mountEl;
  const targetEl = pgMountEl || document.getElementById('lw-main') || document.getElementById('main');
  if (!targetEl) return;
  pgEnsureStyles();
  if (!pgSyncStore(storeArg) && !db) {
    targetEl.innerHTML = `<div class="lw-loading"><span class="lw-spinner" aria-hidden="true"></span><span>Loading Playground data…</span></div>`;
    pgEnsureData(storeArg)
      .then(() => renderPlayground(targetEl, pgStoreRef))
      .catch(err => {
        targetEl.innerHTML = `<div class="lw-empty-state"><strong class="lw-gold-text">Could not load Playground data</strong><span>${esc(err?.message || String(err))}</span></div>`;
      });
    return;
  }
  setActiveNav('playground');
  pgInitState();
  if (!Array.isArray(pgState.heroes) || !pgState.heroes.length) {
    pgState.heroes = [pgCreateHeroSlot()];
  } else {
    pgState.heroes = pgState.heroes.map(pgNormalizeHeroSlot);
  }

  const eligibleHeroes = pgGetEligibleHeroes();
  const allEnemies = [PG_TESTING_DUMMY_DEF, ...(db?.enemies || []).slice().sort((a, b) => a.name.localeCompare(b.name))];
  const dungeons = (db?.dungeons || []).slice().sort((a, b) => (a.order || 99) - (b.order || 99));

  const partyPetSpec = pgBuildPartyPetSpec(pgState);
  const heroSpecs = pgState.heroes.map(slot => pgComputeHeroStats(slot, partyPetSpec)).filter(Boolean);
  const enemySpecs = pgState.enemies.map(e => pgComputeEnemyStats(e.enemyId)).filter(Boolean);
  const avgEnemy = enemySpecs[0] || null;
  const totalDarkRed = heroSpecs.reduce((s, h) => s + (h.darknessReduction || 0), 0) + Number(partyPetSpec?.darknessReduction || 0);
  const effectiveDarkness = Math.max(0, Number(pgState.darkness || 0) - totalDarkRed);

  const spoilerNote = isPlaygroundHiddenEnabled()
    ? '<span class="tag gold">Hidden Heroes Enabled</span>'
    : '<span class="tag soft">Hidden Heroes Locked (<a href="#/hidden" style="color:var(--accent-amber);text-decoration:underline">unlock</a>)</span>';

  const ioHtml = pgState.ioOpen ? `<div class="pg-io-box">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
      <b style="font-size:12px;color:var(--accent-amber)">Build JSON Import / Export</b>
      <div style="display:flex;gap:6px">
        <button class="pg-btn" id="pg-copy-json">Copy JSON</button>
        <button class="pg-btn primary" id="pg-apply-json">Import JSON</button>
        <button class="pg-btn" id="pg-close-io">Close</button>
      </div>
    </div>
    <textarea id="pg-json-text" class="pg-textarea" rows="5">${esc(JSON.stringify({ heroes: pgState.heroes, enemies: pgState.enemies, petId: pgState.petId || '', petLevel: Number(pgState.petLevel || 50), petTrait1: pgState.petTrait1 || '', petTrait2: pgState.petTrait2 || '', darkness: pgState.darkness, seed: pgState.seed }, null, 2))}</textarea>
    ${pgState.ioMessage ? `<div style="margin-top:5px;font-size:12px;color:var(--accent-amber)">${esc(pgState.ioMessage)}</div>` : ''}
  </div>` : '';

  targetEl.innerHTML = `<div class="pg-root" data-view="playground">
    <div class="head">
      <div>
        <h2>Build &amp; Combat Playground</h2>
        <p>Endgame T9/T10 stat calculator &amp; deterministic LunaV2.1 combat simulator MVP. ${spoilerNote}</p>
      </div>
      <div class="pg-head-actions">
        ${pgState.saveMsg ? `<span class="pg-toast">${esc(pgState.saveMsg)}</span>` : ''}
        <button type="button" class="pg-btn pg-btn-save pg-tip" id="pg-save-setup" data-tip="Saves your current party, party pet, gear, doctrines, enemies, darkness, and RNG seed to this browser's local storage.">Save Setup</button>
        <button type="button" class="pg-btn pg-btn-reset pg-tip" id="pg-clear-saved" data-tip="Clears any saved browser setup and resets the Playground back to the default party and wave.">${pgHasSavedSetup() ? 'Clear Saved / Reset' : 'Reset'}</button>
        <button type="button" class="pg-btn pg-btn-io pg-tip" id="pg-toggle-io" data-tip="Opens the JSON panel to copy your build for sharing or paste and import a build JSON.">Import / Export Build</button>
        <button type="button" class="pg-btn pg-btn-manual pg-tip" id="pg-user-manual" data-tip="Open a quick guide to Playground-only controls, seeding, and simulation tools."><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 3.5h5a2 2 0 0 1 2 2v11a1.5 1.5 0 0 0-1.5-1.5H4z"/><path d="M16 3.5h-5a2 2 0 0 0-2 2v11a1.5 1.5 0 0 1 1.5-1.5H16z"/></svg><span>User Manual</span></button>
      </div>
    </div>
    ${ioHtml}
    <div class="pg-grid">
      <div class="pg-card">
        <h3>Party Builder (${pgState.heroes.length}/4)
          ${pgState.heroes.length < 4 ? '<button class="pg-btn" id="pg-add-hero">+ Add Hero</button>' : ''}
        </h3>
        ${pgRenderPartyPetHtml()}
        ${pgState.heroes.map((slot, i) => pgRenderHeroSlotHtml(slot, i, eligibleHeroes)).join('')}
      </div>
      <div class="pg-card">
        <h3>Enemy Wave (${pgState.enemies.length}/${PG_MAX_ENEMIES})
          <span class="pg-wave-actions">
            ${pgState.enemies.length < PG_MAX_ENEMIES ? '<button type="button" class="pg-btn" id="pg-add-dummy">+ Testing Dummy</button>' : ''}
            ${pgState.enemies.length < PG_MAX_ENEMIES ? '<button type="button" class="pg-btn" id="pg-add-enemy">+ Add Enemy</button>' : ''}
          </span>
        </h3>
        <div class="pg-row" style="margin-bottom:10px">
          <div class="pg-field">
            <label>Load Dungeon / Raid Wave</label>
            <select id="pg-dungeon-preset">
              <option value="">— Select Area Preset —</option>
              ${dungeons.map(d => `<option value="${esc(d.id)}" ${d.id === pgState.dungeonPreset ? 'selected' : ''}>${esc(d.name)} (${d.type}${d.darkness ? `, Dark ${d.darkness}` : ''})</option>`).join('')}
            </select>
          </div>
          <div class="pg-field">
            <label>Area Darkness: <b style="color:var(--accent-amber)">${pgState.darkness}</b>${totalDarkRed > 0 ? ` <span class="muted">(Eff. ${effectiveDarkness})</span>` : ''}</label>
            <input type="range" id="pg-darkness" min="0" max="100" value="${pgState.darkness}">
          </div>
        </div>
        <div class="pg-enemy-grid${pgState.enemies.length >= 5 ? ' dense' : ''}">
        ${pgState.enemies.map((es, idx) => {
          const en = pgGetEnemyEntry(es.enemyId);
          const est = pgComputeEnemyStats(es.enemyId);
          return `<div class="pg-slot" data-eslot="${idx}">
            <div class="pg-slot-head">
              <div class="pg-slot-title">${en && en.sprite ? imgTag(en.sprite, en.name, 'thumb-sm') : ''}<span>Enemy #${idx + 1}</span>${en?.isBoss ? '<span class="tag boss">BOSS</span>' : ''}${en?.isDummy ? '<span class="tag gold">DUMMY</span>' : ''}${est?.healer ? `<span class="tag soft">${est.cleanser ? 'HEALER / CLEANSER' : 'HEALER'}</span>` : ''}</div>
              ${pgState.enemies.length > 1 ? `<button type="button" class="pg-btn danger" data-remove-enemy="${idx}">Remove</button>` : ''}
            </div>
            <div class="pg-field">
              <select data-efield="${idx}">
                ${allEnemies.map(e => `<option value="${esc(e.id)}" ${e.id === es.enemyId ? 'selected' : ''}>${esc(e.name)}${e.isDummy ? ' [Playground Only]' : (e.isBoss ? ' [Boss]' : '')} — HP ${(e.stats?.maxHp || '?').toLocaleString()}</option>`).join('')}
              </select>
            </div>
            ${est ? `<div class="muted" style="font-size:11px;margin-top:5px">HP ${est.maxHp.toLocaleString()} • ${est.healer ? `HEAL ${Math.round(est.minDamage * 0.5)}–${Math.round(est.maxDamage * 0.5)} (Basic)` : `DMG ${est.minDamage}–${est.maxDamage} (${est.isMagic ? 'Mag' : 'Phys'})`} • PDef ${est.defense} / MDef ${est.magicDefense} • DEX ${est.dexterity}</div>` : ''}
          </div>`;
        }).join('')}
        </div>
      </div>
    </div>

    <div class="pg-card" style="margin-top:14px">
      <h3>Calculated Party Stat Sheet <span class="muted" style="font-size:12px;font-weight:400">Exact LunaV2.1 formulas (EHP = HP × (50 + Def) / 50)</span></h3>
      <div class="pg-stats-grid">
        ${heroSpecs.map(st => pgRenderStatCardHtml(st, avgEnemy, effectiveDarkness)).join('')}
      </div>
    </div>

    <div class="pg-bar">
      <button class="pg-btn primary" id="pg-run-1x">▶ Run 1x Fight</button>
      <button class="pg-btn primary" id="pg-run-100x">Run 100 Fights</button>
      <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
        <label for="pg-seed" style="font-size:11px;color:var(--text-muted);text-transform:uppercase">RNG Seed</label>
        <input id="pg-seed" type="number" value="${pgState.seed}" style="width:96px;padding:6px 8px;border-radius:8px;border:1px solid var(--border-slate);background:var(--bg-well);color:var(--text-primary)">
      </div>
    </div>

    ${pgRenderResultsHtml()}
    ${footer}
  </div>`;

  pgBindEvents(heroSpecs, enemySpecs, partyPetSpec);
}

if (typeof window !== 'undefined') {
  window.renderPlayground = renderPlayground;
}

function pgBindEvents(heroSpecs, enemySpecs, partyPetSpec) {
  const addHeroBtn = $('pg-add-hero');
  if (addHeroBtn) addHeroBtn.addEventListener('click', () => {
    if (pgState.heroes.length < 4) { pgState.heroes.push(pgCreateHeroSlot()); renderPlayground(); }
  });

  const addEnemyBtn = $('pg-add-enemy');
  if (addEnemyBtn) addEnemyBtn.addEventListener('click', () => {
    if (pgState.enemies.length < PG_MAX_ENEMIES && db?.enemies?.length) {
      const refId = pgState.enemies[0]?.enemyId || db.enemies[0].id;
      pgState.enemies.push({ enemyId: refId });
      renderPlayground();
    }
  });

  const addDummyBtn = $('pg-add-dummy');
  if (addDummyBtn) addDummyBtn.addEventListener('click', () => {
    if (pgState.enemies.length < PG_MAX_ENEMIES) {
      pgState.enemies.push({ enemyId: PG_TESTING_DUMMY_ID });
      renderPlayground();
    }
  });

  const clearPetBtn = $('pg-clear-pet');
  if (clearPetBtn) clearPetBtn.addEventListener('click', () => {
    pgState.petId = '';
    pgState.petTrait1 = '';
    pgState.petTrait2 = '';
    renderPlayground();
  });

  document.querySelectorAll('[data-pfield]').forEach(el => {
    el.addEventListener('change', () => {
      const field = el.dataset.pfield;
      if (field === 'petId') {
        pgState.petId = el.value;
        const pet = byId.pet.get(el.value);
        const firstTrait = pet?.guaranteedFirstAbilities?.[0]?.id || '';
        pgState.petTrait1 = PG_PET_TRAITS[firstTrait] ? firstTrait : '';
        pgState.petTrait2 = '';
      } else if (field === 'petLevel') {
        pgState.petLevel = Math.max(1, Math.min(100, Number(el.value) || 50));
      } else if (field === 'petTrait1' || field === 'petTrait2') {
        pgState[field] = el.value;
      }
      renderPlayground();
    });
  });

  document.querySelectorAll('[data-remove-hero]').forEach(btn => {
    btn.addEventListener('click', () => {
      pgState.heroes.splice(Number(btn.dataset.removeHero), 1);
      renderPlayground();
    });
  });

  document.querySelectorAll('[data-remove-enemy]').forEach(btn => {
    btn.addEventListener('click', () => {
      pgState.enemies.splice(Number(btn.dataset.removeEnemy), 1);
      renderPlayground();
    });
  });

  document.querySelectorAll('[data-hfield]').forEach(el => {
    const evt = el.type === 'range' || el.type === 'number' ? 'change' : 'change';
    el.addEventListener(evt, () => {
      const idx = Number(el.dataset.idx);
      const field = el.dataset.hfield;
      const slot = pgState.heroes[idx];
      if (!slot) return;
      if (field === 'heroId') {
        const fresh = pgCreateHeroSlot(el.value);
        pgState.heroes[idx] = fresh;
      } else if (field === 'ascRank') {
        slot.ascRank = Number(el.value);
        const h = pgFindHero(slot.heroId);
        const asc = (h?.statGrowth?.ascensions || [])[slot.ascRank - 1];
        slot.level = Number(asc?.maxLevel || h?.baseStats?.maxLevel || 45);
      } else if (el.type === 'checkbox') {
        slot[field] = Boolean(el.checked);
      } else if (field === 'level') {
        slot[field] = Number(el.value);
      } else {
        slot[field] = el.value;
      }
      renderPlayground();
    });
  });

  document.querySelectorAll('[data-open-gear]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [idxStr, field] = btn.dataset.openGear.split(':');
      pgOpenGearPicker(Number(idxStr), field);
    });
  });

  document.querySelectorAll('[data-clear-gear]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [idxStr, field] = btn.dataset.clearGear.split(':');
      const slot = pgState.heroes[Number(idxStr)];
      if (slot) { slot[field] = ''; renderPlayground(); }
    });
  });

  document.querySelectorAll('[data-doc-tree]').forEach(el => {
    el.addEventListener('change', () => {
      const [idxStr, slotNumStr] = el.dataset.docTree.split(':');
      const slot = pgState.heroes[Number(idxStr)];
      const sNum = Number(slotNumStr);
      if (!slot) return;
      if (!Array.isArray(slot.doctrines)) slot.doctrines = [{ id: '', ranks: {} }, { id: '', ranks: {} }];
      slot.doctrines[sNum] = { id: el.value, ranks: {} };
      if (el.value) slot.docOpen = true;
      renderPlayground();
    });
  });

  document.querySelectorAll('[data-doc-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const slot = pgState.heroes[Number(btn.dataset.docToggle)];
      if (slot) { slot.docOpen = !slot.docOpen; renderPlayground(); }
    });
  });

  document.querySelectorAll('[data-doc-inc]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [idxStr, slotNumStr, abId] = btn.dataset.docInc.split(':');
      const slot = pgState.heroes[Number(idxStr)];
      const sNum = Number(slotNumStr);
      if (!slot) return;
      const h = pgFindHero(slot.heroId);
      if (!pgEffectiveAscended(h, slot)) return;
      const asc = (h?.statGrowth?.ascensions || [])[slot.ascRank - 1];
      const maxLv = Number(asc?.maxLevel || h?.baseStats?.maxLevel || 45);
      const maxSlots = pgHasSecondDoctrineSlot(maxLv) ? 2 : 1;
      const budget = pgDoctrinePointBudget(slot.level || maxLv, maxLv);
      const spent = pgDoctrineSpent(slot, maxSlots);
      const tree = pgDoctrineTreeById(slot.doctrines[sNum]?.id);
      const ab = tree?.abilities?.find(a => a.id === abId);
      if (!ab) return;
      const cur = Number(slot.doctrines[sNum].ranks[abId] || 0);
      const cost = Number(ab.pointCost || 1);
      if (cur < Number(ab.maxLevel || 1) && (budget - spent) >= cost) {
        slot.doctrines[sNum].ranks[abId] = cur + 1;
        renderPlayground();
      }
    });
  });

  document.querySelectorAll('[data-doc-dec]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [idxStr, slotNumStr, abId] = btn.dataset.docDec.split(':');
      const slot = pgState.heroes[Number(idxStr)];
      const sNum = Number(slotNumStr);
      if (!slot) return;
      const cur = Number(slot.doctrines[sNum]?.ranks?.[abId] || 0);
      if (cur > 0) {
        slot.doctrines[sNum].ranks[abId] = cur - 1;
        if (slot.doctrines[sNum].ranks[abId] === 0) delete slot.doctrines[sNum].ranks[abId];
        renderPlayground();
      }
    });
  });

  document.querySelectorAll('[data-doc-reset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const slot = pgState.heroes[Number(btn.dataset.docReset)];
      if (!slot) return;
      for (const d of (slot.doctrines || [])) d.ranks = {};
      renderPlayground();
    });
  });

  document.querySelectorAll('[data-doc-max]').forEach(btn => {
    btn.addEventListener('click', () => {
      const slot = pgState.heroes[Number(btn.dataset.docMax)];
      if (!slot) return;
      const h = pgFindHero(slot.heroId);
      if (!pgEffectiveAscended(h, slot)) return;
      const asc = (h?.statGrowth?.ascensions || [])[slot.ascRank - 1];
      const maxLv = Number(asc?.maxLevel || h?.baseStats?.maxLevel || 45);
      const maxSlots = pgHasSecondDoctrineSlot(maxLv) ? 2 : 1;
      let rem = pgDoctrinePointBudget(slot.level || maxLv, maxLv);
      for (let s = 0; s < maxSlots; s++) {
        const d = slot.doctrines[s];
        if (!d || !d.id) continue;
        d.ranks = pgMaxPresetRanks(d.id, rem);
        const tree = pgDoctrineTreeById(d.id);
        for (const ab of (tree?.abilities || [])) {
          rem -= Number(d.ranks[ab.id] || 0) * Number(ab.pointCost || 1);
        }
      }
      renderPlayground();
    });
  });

  document.querySelectorAll('[data-efield]').forEach(el => {
    el.addEventListener('change', () => {
      const idx = Number(el.dataset.efield);
      if (pgState.enemies[idx]) pgState.enemies[idx].enemyId = el.value;
      renderPlayground();
    });
  });

  const dPreset = $('pg-dungeon-preset');
  if (dPreset) dPreset.addEventListener('change', () => {
    pgState.dungeonPreset = dPreset.value;
    const area = byId.dungeon.get(dPreset.value);
    if (area) {
      pgState.darkness = Number(area.darkness || 0);
      const pool = [...(area.enemies || []).map(x => x.enemyId), ...(area.bosses || []).map(x => x.enemyId)].filter(id => byId.enemy.has(id));
      if (pool.length) {
        pgState.enemies = pool.slice(0, Math.min(PG_MAX_ENEMIES, Math.max(1, area.partySize || 3))).map(id => ({ enemyId: id }));
      }
    }
    renderPlayground();
  });

  const darkEl = $('pg-darkness');
  if (darkEl) darkEl.addEventListener('change', () => {
    pgState.darkness = Number(darkEl.value);
    renderPlayground();
  });

  const seedEl = $('pg-seed');
  if (seedEl) seedEl.addEventListener('change', () => {
    pgState.seed = Number(seedEl.value) || 1337;
  });

  const run1 = $('pg-run-1x');
  if (run1) run1.addEventListener('click', () => {
    pgState.seed = Number($('pg-seed')?.value) || 1337;
    pgState.lastSingle = pgSimulateFight(heroSpecs, enemySpecs, { seed: pgState.seed, darkness: pgState.darkness, partyPet: partyPetSpec, recordLog: true });
    renderPlayground();
  });

  const run100 = $('pg-run-100x');
  if (run100) run100.addEventListener('click', () => {
    pgState.seed = Number($('pg-seed')?.value) || 1337;
    pgState.lastBatch = pgSimulateBatch(heroSpecs, enemySpecs, { seed: pgState.seed, darkness: pgState.darkness, partyPet: partyPetSpec, runs: 100 });
    renderPlayground();
  });

  const manualBtn = $('pg-user-manual');
  if (manualBtn) manualBtn.addEventListener('click', pgOpenUserManual);

  const saveBtn = $('pg-save-setup');
  if (saveBtn) saveBtn.addEventListener('click', () => {
    pgState.seed = Number($('pg-seed')?.value) || pgState.seed || 1337;
    const ok = pgSaveSetupToStorage();
    pgState.saveMsg = ok ? 'Setup saved to browser!' : 'Failed to save (storage full/blocked).';
    renderPlayground();
  });

  const clearSavedBtn = $('pg-clear-saved');
  if (clearSavedBtn) clearSavedBtn.addEventListener('click', () => {
    pgClearSavedSetup();
    pgState = null;
    pgInitState();
    pgState.saveMsg = 'Cleared saved setup & reset.';
    renderPlayground();
  });

  const clearLogBtn = $('pg-clear-log');
  if (clearLogBtn) clearLogBtn.addEventListener('click', () => {
    pgState.lastSingle = null;
    pgState.lastBatch = null;
    renderPlayground();
  });

  const toggleIo = $('pg-toggle-io');
  if (toggleIo) toggleIo.addEventListener('click', () => {
    pgState.ioOpen = !pgState.ioOpen;
    pgState.ioMessage = '';
    renderPlayground();
  });

  const closeIo = $('pg-close-io');
  if (closeIo) closeIo.addEventListener('click', () => {
    pgState.ioOpen = false;
    pgState.ioMessage = '';
    renderPlayground();
  });

  const copyBtn = $('pg-copy-json');
  if (copyBtn) copyBtn.addEventListener('click', () => {
    const txt = $('pg-json-text')?.value || '';
    if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
    pgState.ioMessage = 'Copied build JSON to clipboard.';
    renderPlayground();
  });

  const applyBtn = $('pg-apply-json');
  if (applyBtn) applyBtn.addEventListener('click', () => {
    try {
      const parsed = JSON.parse($('pg-json-text')?.value || '{}');
      if (!Array.isArray(parsed.heroes) || !parsed.heroes.length) throw new Error('Missing heroes array');
      if (!Array.isArray(parsed.enemies) || !parsed.enemies.length) throw new Error('Missing enemies array');
      const pet = pgNormalizePartyPet(parsed, parsed.heroes);
      const validHeroes = parsed.heroes.slice(0, 4).filter(h => pgFindHero(h.heroId)).map(pgNormalizeHeroSlot);
      if (!validHeroes.length) throw new Error('No eligible/unlocked heroes found in JSON');
      pgState.heroes = validHeroes;
      pgState.enemies = parsed.enemies.slice(0, PG_MAX_ENEMIES).filter(e => e && pgIsValidEnemyId(e.enemyId));
      if (!pgState.enemies.length) throw new Error('No valid enemies found in JSON');
      pgState.petId = pet.petId;
      pgState.petLevel = pet.petLevel;
      pgState.petTrait1 = pet.petTrait1;
      pgState.petTrait2 = pet.petTrait2;
      if (parsed.darkness !== undefined) pgState.darkness = Math.max(0, Math.min(100, Number(parsed.darkness) || 0));
      if (parsed.seed !== undefined) pgState.seed = Number(parsed.seed) || 1337;
      pgState.ioMessage = 'Build imported successfully!';
      pgState.lastSingle = null;
      pgState.lastBatch = null;
    } catch (err) {
      pgState.ioMessage = `Import error: ${err.message}`;
    }
    renderPlayground();
  });
}
