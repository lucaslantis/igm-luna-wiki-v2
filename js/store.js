/* ==========================================================================
   Luna Wiki Data Store (js/store.js)
   Loads data/wiki_data.json once and builds fast lookup indices.
   NOTE: Hidden Heroes are visible and searchable by default; only their
   exact unlock conditions and area/enemy links stay behind the spoiler gate.
   ========================================================================== */

const BRANCH_ORDER = ['Footman', 'Archer', 'Apprentice', 'Rogue', 'Outlander'];
const CATEGORY_ORDER = ['Weapon', 'Armor', 'Accessory', 'Material', 'Food', 'Potion', 'Egg', 'Evo Vial', 'Consumable', 'Upgrade'];
const PET_FAMILY_ORDER = ['Avian', 'Construct', 'Esoteric', 'Insect', 'Reptile', 'Serpent', 'Wild', 'Wooden'];
const ACH_CATEGORY_ORDER = ['Vanilla', 'Luna Boss', 'Luna Area', 'Hidden Hero'];
const SPOILER_STORAGE_KEY = 'lw_hidden_unlocked';
const GATE_HASH_A = 0xb9c8d46d;
const GATE_HASH_B = 0x6f74e577;

// Temporary flags: hide the Hidden Hero lock/key UI without deleting gate logic,
// keep true unlock conditions hidden, and allow Hidden Heroes in Playground.
export const SPOILER_UNLOCK_UI_HIDDEN = true;
export const PLAYGROUND_HIDDEN_HEROES_OPEN = true;

let storeInstance = null;
let loadPromise = null;

export function isSpoilerUnlocked() {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(SPOILER_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function tryUnlockSpoilers(input) {
  const normalized = String(input ?? '').trim().toLowerCase();
  if (!normalized) return false;
  let h1 = 0x811c9dc5 | 0;
  let h2 = 0x9e3779b9 | 0;
  const payload = `lw_gate_v1::${normalized}`;
  for (let i = 0; i < payload.length; i += 1) {
    const c = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + 17), 0x85ebca6b) >>> 0;
  }
  if (h1 === GATE_HASH_A && h2 === GATE_HASH_B) {
    try {
      sessionStorage.setItem(SPOILER_STORAGE_KEY, '1');
    } catch {
      return false;
    }
    return true;
  }
  return false;
}

export function lockSpoilers() {
  try {
    sessionStorage.removeItem(SPOILER_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

if (typeof window !== 'undefined') {
  window.isSpoilerUnlocked = isSpoilerUnlocked;
  window.PLAYGROUND_HIDDEN_HEROES_OPEN = PLAYGROUND_HIDDEN_HEROES_OPEN;
}

export function isHiddenDefaultItem(item) {
  if (!item) return false;
  return item.category === 'Upgrade' || (typeof item.id === 'string' && item.id.startsWith('XPBook'));
}

export function formatChance(chance) {
  if (chance === null || chance === undefined) return 'Event';
  const pct = chance * 100;
  if (pct >= 10) return `${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`;
  if (pct >= 1) return `${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}%`;
  return `${Number(pct.toFixed(3))}%`;
}

export function formatQty(minQty, maxQty) {
  const min = minQty ?? 1;
  const max = maxQty ?? min;
  return min === max ? `${min}` : `${min}–${max}`;
}

export function humanizeKey(key) {
  return String(key)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bHp\b/g, 'HP')
    .replace(/\bXp\b/g, 'XP')
    .replace(/\bCon\b/g, 'CON')
    .replace(/\bDex\b/g, 'DEX')
    .replace(/\bInt\b/g, 'INT');
}

export function formatStatValue(key, val) {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') {
    if (key === 'outgoingDamageMultiplier') {
      return `${Number.isInteger(val) ? val : Number(val.toFixed(2))}×`;
    }
    if (key === 'lifesteal' || key === 'bonusExperience' || key === 'attackSpeed') {
      return `${Number.isInteger(val) ? val : Number(val.toFixed(2))}%`;
    }
    if (
      key === 'immunityToStatus' ||
      key === 'flatDodgeChance' ||
      key === 'criticalChance' ||
      key === 'criticalDamage' ||
      key === 'counterattack' ||
      key === 'darknessDamageAmplification' ||
      key === 'healingModifier' ||
      key === 'endOfTurnActionProbability' ||
      key === 'dodgeCounterattack'
    ) {
      return `${Math.round(val * 1000) / 10}%`;
    }
    return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(2)));
  }
  return String(val);
}

export async function loadStore() {
  if (storeInstance) return storeInstance;
  if (loadPromise) return loadPromise;

  loadPromise = fetch('data/wiki_data.json')
    .then((res) => {
      if (!res.ok) throw new Error(`Failed to load wiki_data.json (HTTP ${res.status})`);
      return res.json();
    })
    .then((raw) => {
      storeInstance = buildStore(raw);
      if (typeof window !== 'undefined') {
        window.LW_STORE = storeInstance;
      }
      return storeInstance;
    });

  return loadPromise;
}

export function getStore() {
  return storeInstance;
}

function buildStore(raw) {
  const heroes = Array.isArray(raw.heroes) ? raw.heroes : [];
  const hiddenHeroes = Array.isArray(raw.hiddenHeroes) ? raw.hiddenHeroes : [];
  const items = Array.isArray(raw.items) ? raw.items : [];
  const recipes = Array.isArray(raw.recipes) ? raw.recipes : [];
  const enemies = Array.isArray(raw.enemies) ? raw.enemies : [];
  const dungeons = Array.isArray(raw.dungeons) ? raw.dungeons : [];
  const pets = Array.isArray(raw.pets) ? raw.pets : [];
  const doctrine = raw.doctrine && typeof raw.doctrine === 'object' ? raw.doctrine : { trees: [], abilities: [], records: [], levels: [] };
  const doctrineTrees = Array.isArray(doctrine.trees) ? doctrine.trees : [];
  const doctrineAbilities = Array.isArray(doctrine.abilities) ? doctrine.abilities : [];
  const doctrineRecords = Array.isArray(doctrine.records) ? doctrine.records : [];
  const achievementsRaw = raw.achievements && typeof raw.achievements === 'object' ? raw.achievements : {};
  const achievements = Array.isArray(achievementsRaw.records) ? achievementsRaw.records : [];
  const statusEffects = (Array.isArray(raw.statusEffects) ? raw.statusEffects : [])
    .slice()
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  const upgrades = Array.isArray(raw.upgrades) ? raw.upgrades : [];

  const heroById = new Map(heroes.map((h) => [h.id, h]));
  const hiddenById = new Map(hiddenHeroes.map((h) => [h.id, h]));
  const itemById = new Map(items.map((i) => [i.id, i]));
  const recipeById = new Map(recipes.map((r) => [r.id, r]));
  const recipeByOutputId = new Map(recipes.map((r) => [r.outputItemId, r]));
  const enemyById = new Map(enemies.map((e) => [e.id, e]));
  const dungeonById = new Map(dungeons.map((d) => [d.id, d]));
  const dungeonByName = new Map(dungeons.map((d) => [d.name, d]));
  const petById = new Map(pets.map((p) => [p.id, p]));
  const doctrineTreeById = new Map(doctrineTrees.map((t) => [t.id, t]));
  const doctrineAbilityById = new Map(doctrineAbilities.map((a) => [a.id, a]));
  const achievementById = new Map(achievements.map((a) => [a.id, a]));
  const statusById = new Map(statusEffects.map((s) => [s.id, s]));
  const upgradeById = new Map(upgrades.map((u) => [u.id, u]));

  const petFamilySet = PET_FAMILY_ORDER.filter((f) => pets.some((p) => p.family === f));
  for (const p of pets) {
    if (p.family && !petFamilySet.includes(p.family)) petFamilySet.push(p.family);
  }
  const petFamilies = petFamilySet.map((family) => {
    const members = pets
      .filter((p) => p.family === family)
      .slice()
      .sort((a, b) => (b.hatchChance || 0) - (a.hatchChance || 0) || a.name.localeCompare(b.name));
    const sample = members[0] || {};
    const eggItem = sample.eggItemId ? itemById.get(sample.eggItemId) : null;
    return {
      family,
      eggItemId: sample.eggItemId || null,
      eggName: sample.eggName || `${family} Egg`,
      eggSprite: eggItem?.sprite || '',
      pets: members,
    };
  });

  const achievementCategories = ACH_CATEGORY_ORDER.filter((c) => achievements.some((a) => a.category === c));
  for (const a of achievements) {
    if (a.category && !achievementCategories.includes(a.category)) achievementCategories.push(a.category);
  }

  const upgradeCategories = [...new Set(upgrades.map((u) => u.category).filter(Boolean))].sort();

  // Branches ordered cleanly
  const branches = BRANCH_ORDER.filter((b) => heroes.some((h) => h.branch === b));
  for (const h of heroes) {
    if (h.branch && !branches.includes(h.branch)) branches.push(h.branch);
  }

  const branchCounts = new Map();
  const tierCounts = new Map();
  for (const h of heroes) {
    branchCounts.set(h.branch, (branchCounts.get(h.branch) || 0) + 1);
    tierCounts.set(h.tier, (tierCounts.get(h.tier) || 0) + 1);
  }

  // Promotion tree adjacency maps (promotesTo / promotesFrom)
  const heroChildrenById = new Map();
  const heroParentsById = new Map();
  for (const h of heroes) {
    heroChildrenById.set(h.id, []);
    heroParentsById.set(h.id, []);
  }
  const addUnique = (map, key, val) => {
    const arr = map.get(key);
    if (arr && !arr.includes(val)) arr.push(val);
  };
  for (const h of heroes) {
    for (const tid of h.promotesTo || []) {
      if (heroById.has(tid)) {
        addUnique(heroChildrenById, h.id, tid);
        addUnique(heroParentsById, tid, h.id);
      }
    }
    for (const pid of h.promotesFrom || []) {
      if (heroById.has(pid)) {
        addUnique(heroChildrenById, pid, h.id);
        addUnique(heroParentsById, h.id, pid);
      }
    }
  }
  for (const [, kids] of heroChildrenById) {
    kids.sort((a, b) => {
      const ha = heroById.get(a);
      const hb = heroById.get(b);
      return (ha.tier - hb.tier) || ha.name.localeCompare(hb.name);
    });
  }

  const heroRootsByBranch = new Map();
  const branchRootHero = new Map();
  for (const b of branches) {
    const inBranch = heroes.filter((h) => h.branch === b);
    const roots = inBranch
      .filter((h) => (heroParentsById.get(h.id) || []).length === 0)
      .sort((a, b2) => (a.tier - b2.tier) || a.name.localeCompare(b2.name));
    heroRootsByBranch.set(b, roots);
    if (roots.length) branchRootHero.set(b, roots[0]);
  }

  // Gracefully capture any unlinked branch nodes (e.g. if a Summon branch ever appears)
  const reachable = new Set();
  const markReachable = (id) => {
    if (reachable.has(id)) return;
    reachable.add(id);
    for (const c of heroChildrenById.get(id) || []) markReachable(c);
  };
  for (const roots of heroRootsByBranch.values()) {
    for (const r of roots) markReachable(r.id);
  }
  const unlinkedHeroes = heroes.filter((h) => !reachable.has(h.id));

  function getHeroAncestors(heroId) {
    const ancestors = [];
    const seen = new Set([heroId]);
    let cur = heroId;
    while (cur) {
      const parents = heroParentsById.get(cur) || [];
      const next = parents.find((p) => !seen.has(p));
      if (!next) break;
      seen.add(next);
      ancestors.push(next);
      cur = next;
    }
    return ancestors;
  }

  // Default visible items exclude 10 HQ Upgrades + 5 XP Books
  const visibleItems = items.filter((i) => !isHiddenDefaultItem(i));
  const hiddenDefaultItemsCount = items.length - visibleItems.length;

  // Categories ordered consistently
  const categories = CATEGORY_ORDER.filter((c) => items.some((i) => i.category === c));
  for (const i of items) {
    if (i.category && !categories.includes(i.category)) categories.push(i.category);
  }

  // Precompute lowercase search blobs for fast interactive filtering
  const heroSearch = new Map(
    heroes.map((h) => [
      h.id,
      [
        h.name,
        h.id,
        h.branch,
        `t${h.tier}`,
        `tier ${h.tier}`,
        h.promotionType,
        h.description,
        h.activeSkill?.name,
        ...(h.passiveSkills || []).map((p) => p.name),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    ])
  );

  const hiddenSearch = new Map(
    hiddenHeroes.map((h) => [
      h.id,
      [
        h.name,
        h.id,
        h.achievementTitle,
        h.clue,
        h.traits?.common,
        h.traits?.rare,
        h.activeSkill?.name,
        ...(h.passiveSkills || []).map((p) => p.name),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    ])
  );

  const hiddenSpoilerSearch = new Map(
    hiddenHeroes.map((h) => [
      h.id,
      [h.area, h.enemyId, h.unlockCondition]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    ])
  );

  const itemSearch = new Map(
    items.map((i) => [
      i.id,
      [
        i.name,
        i.id,
        i.category,
        i.slot,
        i.rarity,
        i.description,
        ...(i.effects || []),
        ...Object.keys(i.stats || {}).map(humanizeKey),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    ])
  );

  const recipeSearch = new Map(
    recipes.map((r) => {
      const out = itemById.get(r.outputItemId);
      return [
        r.id,
        [
          r.name,
          r.outputName,
          out?.category,
          out?.slot,
          out?.rarity,
          ...(r.ingredients || []).map((ing) => ing.name),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      ];
    })
  );

  // Sorted dungeons (Dungeon first, then Raid, then Epic Raid, by order)
  const areaGroupOrder = (d) => (d.type === 'Dungeon' ? 0 : d.isEpic ? 2 : 1);
  const sortedDungeons = [...dungeons].sort((a, b) => {
    const ga = areaGroupOrder(a);
    const gb = areaGroupOrder(b);
    if (ga !== gb) return ga - gb;
    return (a.order || 999) - (b.order || 999);
  });

  // Area search blob includes enemy names and drop item names!
  const dungeonSearch = new Map(
    sortedDungeons.map((dg) => {
      const tokens = [dg.name, dg.type, dg.isEpic ? 'epic raid' : '', dg.unlockCondition];
      for (const dd of dg.directDrops || []) tokens.push(dd.name);
      for (const ref of [...(dg.bosses || []), ...(dg.enemies || [])]) {
        const en = enemyById.get(ref.enemyId);
        tokens.push(ref.name);
        if (en) {
          for (const dr of en.drops || []) tokens.push(dr.name);
        }
      }
      return [dg.id, tokens.filter(Boolean).join(' ').toLowerCase()];
    })
  );

  const petSearch = new Map(
    pets.map((p) => [
      p.id,
      [
        p.name,
        p.id,
        p.family,
        p.rarity,
        p.eggName,
        p.description,
        ...(p.guaranteedFirstAbilities || []).flatMap((a) => [a.name, a.id, a.description, a.scaling]),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    ])
  );

  const doctrineTreeSearch = new Map(
    doctrineTrees.map((t) => [
      t.id,
      [
        t.name,
        t.id,
        t.shortDescription,
        t.description,
        ...(t.abilities || []).flatMap((a) => [a.name, a.id, a.effectSummary, a.description]),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    ])
  );

  const statusSearch = new Map(
    statusEffects.map((s) => [
      s.id,
      [s.name, s.id, s.logLabel, s.type, s.description, s.stackable ? 'stackable' : '', s.serialized ? 'persists' : '']
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    ])
  );

  const achievementSearch = new Map(
    achievements.map((a) => [
      a.id,
      [a.name, a.id, a.category, a.unlockCondition, a.description].filter(Boolean).join(' ').toLowerCase(),
    ])
  );

  const upgradeSearch = new Map(
    upgrades.map((u) => [
      u.id,
      [u.name, u.id, u.category, u.description].filter(Boolean).join(' ').toLowerCase(),
    ])
  );

  // Global Quick Search (always includes Hidden Heroes; spoiler area/condition only when unlocked)
  function searchAll(query, limitPerGroup = 5) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];
    const groups = [];
    const spoilersUnlocked = isSpoilerUnlocked();

    const matchedHeroes = [];
    for (const h of heroes) {
      if (heroSearch.get(h.id).includes(q)) {
        matchedHeroes.push({
          type: 'class',
          id: h.id,
          name: h.name,
          sub: `${h.branch} · T${h.tier}${h.promotionType === 'PromotionRune' ? ' · Promotion Rune' : ''}`,
          sprite: h.sprite,
          href: `#/classes/${encodeURIComponent(h.id)}`,
          score: h.name.toLowerCase().startsWith(q) ? 0 : 1,
        });
      }
    }
    if (matchedHeroes.length) {
      matchedHeroes.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
      groups.push({ label: 'Classes', items: matchedHeroes.slice(0, limitPerGroup) });
    }

    const matchedHidden = [];
    for (const hh of hiddenHeroes) {
      const publicHit = hiddenSearch.get(hh.id).includes(q);
      const spoilerHit = spoilersUnlocked && hiddenSpoilerSearch.get(hh.id).includes(q);
      if (publicHit || spoilerHit) {
        matchedHidden.push({
          type: 'hidden',
          id: hh.id,
          name: hh.name,
          sub: `Hidden Hero · ${hh.achievementTitle}${spoilersUnlocked && hh.area ? ` · ${hh.area}` : ''}`,
          sprite: hh.sprite,
          href: `#/hidden/${encodeURIComponent(hh.id)}`,
          score: hh.name.toLowerCase().startsWith(q) ? 0 : 1,
        });
      }
    }
    if (matchedHidden.length) {
      matchedHidden.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
      groups.push({ label: 'Hidden Heroes', items: matchedHidden.slice(0, limitPerGroup) });
    }

    const matchedItems = [];
    for (const i of visibleItems) {
      if (itemSearch.get(i.id).includes(q)) {
        matchedItems.push({
          type: 'item',
          id: i.id,
          name: i.name,
          sub: `${i.category}${i.slot && i.slot !== i.category ? ` · ${i.slot}` : ''}${i.rarity === 'Ultra Rare' ? ' · Ultra Rare' : ''}`,
          sprite: i.sprite,
          href: `#/items/${encodeURIComponent(i.id)}`,
          score: i.name.toLowerCase().startsWith(q) ? 0 : 1,
        });
      }
    }
    if (matchedItems.length) {
      matchedItems.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
      groups.push({ label: 'Items', items: matchedItems.slice(0, limitPerGroup) });
    }

    const matchedRecipes = [];
    for (const r of recipes) {
      if (recipeSearch.get(r.id).includes(q)) {
        matchedRecipes.push({
          type: 'recipe',
          id: r.id,
          name: r.outputName || r.name,
          sub: (r.ingredients || []).map((ing) => `${ing.qty}× ${ing.name}`).join(', '),
          sprite: r.sprite,
          href: `#/items/${encodeURIComponent(r.outputItemId)}`,
          score: (r.outputName || r.name).toLowerCase().startsWith(q) ? 0 : 1,
        });
      }
    }
    if (matchedRecipes.length) {
      matchedRecipes.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
      groups.push({ label: 'Recipes', items: matchedRecipes.slice(0, limitPerGroup) });
    }

    const matchedAreas = [];
    for (const dg of sortedDungeons) {
      if (dg.name.toLowerCase().includes(q) || (dg.type || '').toLowerCase().includes(q)) {
        matchedAreas.push({
          type: 'area',
          id: dg.id,
          name: dg.name,
          sub: `${dg.isEpic ? 'Epic Raid' : dg.type} · Party ${dg.partySize} · ${(dg.bosses || []).length} bosses`,
          sprite: dg.sprite,
          href: `#/areas/${encodeURIComponent(dg.id)}`,
          score: dg.name.toLowerCase().startsWith(q) ? 0 : 1,
        });
      }
    }
    if (matchedAreas.length) {
      matchedAreas.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
      groups.push({ label: 'Areas', items: matchedAreas.slice(0, limitPerGroup) });
    }

    const matchedEnemies = [];
    for (const en of enemies) {
      if (en.name.toLowerCase().includes(q) || en.id.toLowerCase().includes(q)) {
        const loc = en.locations?.[0];
        const href = loc
          ? `#/areas/${encodeURIComponent(loc.dungeonId)}?enemy=${encodeURIComponent(en.id)}`
          : `#/areas`;
        matchedEnemies.push({
          type: 'enemy',
          id: en.id,
          name: en.name,
          sub: `${en.isBoss ? 'BOSS · ' : ''}${loc ? loc.name : 'Unknown area'}`,
          sprite: en.sprite,
          href,
          score: en.name.toLowerCase().startsWith(q) ? 0 : 1,
        });
      }
    }
    if (matchedEnemies.length) {
      matchedEnemies.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
      groups.push({ label: 'Enemies', items: matchedEnemies.slice(0, limitPerGroup) });
    }

    const matchedPets = [];
    for (const p of pets) {
      if (petSearch.get(p.id).includes(q)) {
        matchedPets.push({
          type: 'pet',
          id: p.id,
          name: p.name,
          sub: `${p.family} · ${p.rarity} · ${p.hatchChance}% hatch`,
          sprite: p.sprite,
          href: `#/pets/${encodeURIComponent(p.id)}`,
          score: p.name.toLowerCase().startsWith(q) ? 0 : 1,
        });
      }
    }
    if (matchedPets.length) {
      matchedPets.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
      groups.push({ label: 'Pets', items: matchedPets.slice(0, limitPerGroup) });
    }

    const matchedDoctrines = [];
    for (const t of doctrineTrees) {
      if (doctrineTreeSearch.get(t.id).includes(q)) {
        matchedDoctrines.push({
          type: 'doctrine',
          id: t.id,
          name: t.name,
          sub: t.shortDescription || `${(t.abilities || []).length} abilities`,
          sprite: t.sprite,
          href: `#/doctrines/${encodeURIComponent(t.id)}`,
          score: t.name.toLowerCase().startsWith(q) ? 0 : 1,
        });
      }
    }
    if (matchedDoctrines.length) {
      matchedDoctrines.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
      groups.push({ label: 'Doctrines', items: matchedDoctrines.slice(0, limitPerGroup) });
    }

    const matchedStatuses = [];
    for (const s of statusEffects) {
      if (statusSearch.get(s.id).includes(q)) {
        matchedStatuses.push({
          type: 'status',
          id: s.id,
          name: s.name,
          sub: `${s.type}${s.stackable ? ' · Stackable' : ''}${s.logLabel ? ` · ${s.logLabel}` : ''}`,
          sprite: s.sprite,
          href: `#/statuses/${encodeURIComponent(s.id)}`,
          score: s.name.toLowerCase().startsWith(q) ? 0 : 1,
        });
      }
    }
    if (matchedStatuses.length) {
      matchedStatuses.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
      groups.push({ label: 'Status Effects', items: matchedStatuses.slice(0, limitPerGroup) });
    }

    const matchedAchievements = [];
    for (const a of achievements) {
      if (achievementSearch.get(a.id).includes(q)) {
        matchedAchievements.push({
          type: 'achievement',
          id: a.id,
          name: a.name,
          sub: `${a.category} · ${a.gemReward} Gems`,
          sprite: '',
          href: `#/achievements/${encodeURIComponent(a.id)}`,
          score: a.name.toLowerCase().startsWith(q) ? 0 : 1,
        });
      }
    }
    if (matchedAchievements.length) {
      matchedAchievements.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
      groups.push({ label: 'Achievements', items: matchedAchievements.slice(0, limitPerGroup) });
    }

    return groups;
  }

  return {
    version: raw.version || '1.0.0',
    gameVersion: raw.gameVersion || 'LunaV2.1',
    generatedAt: raw.generatedAt || '',
    heroes,
    hiddenHeroes,
    items,
    visibleItems,
    hiddenDefaultItemsCount,
    recipes,
    enemies,
    dungeons: sortedDungeons,
    pets,
    petFamilies,
    petById,
    doctrine,
    doctrineTrees,
    doctrineTreeById,
    doctrineAbilities,
    doctrineAbilityById,
    doctrineRecords,
    achievements,
    achievementStatus: achievementsRaw.status || '',
    achievementById,
    achievementCategories,
    statusEffects,
    statusById,
    upgrades,
    upgradeById,
    upgradeCategories,
    branches,
    branchCounts,
    tierCounts,
    categories,
    heroById,
    hiddenById,
    heroChildrenById,
    heroParentsById,
    heroRootsByBranch,
    branchRootHero,
    unlinkedHeroes,
    getHeroAncestors,
    itemById,
    recipeById,
    recipeByOutputId,
    enemyById,
    dungeonById,
    dungeonByName,
    heroSearch,
    hiddenSearch,
    hiddenSpoilerSearch,
    itemSearch,
    recipeSearch,
    dungeonSearch,
    petSearch,
    doctrineTreeSearch,
    statusSearch,
    achievementSearch,
    upgradeSearch,
    searchAll,
  };
}
