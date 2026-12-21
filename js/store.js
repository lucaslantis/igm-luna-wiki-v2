/* ==========================================================================
   Luna Wiki Data Store (js/store.js)
   Loads data/wiki_data.json once and builds fast lookup indices.
   NOTE: Hidden Heroes are intentionally excluded from Classes and Global Search
   (they will live in their own spoiler-gated #/hidden tab in a later step).
   ========================================================================== */

const BRANCH_ORDER = ['Footman', 'Archer', 'Apprentice', 'Rogue', 'Outlander'];
const CATEGORY_ORDER = ['Weapon', 'Armor', 'Accessory', 'Material', 'Food', 'Potion', 'Egg', 'Evo Vial', 'Consumable', 'Upgrade'];

let storeInstance = null;
let loadPromise = null;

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
    if (
      key === 'immunityToStatus' ||
      key === 'flatDodgeChance' ||
      key === 'criticalChance' ||
      key === 'lifesteal' ||
      key === 'darknessDamageAmplification' ||
      key === 'outgoingDamageMultiplier' ||
      key === 'healingModifier' ||
      key === 'bonusExperience' ||
      key === 'endOfTurnActionProbability' ||
      key === 'dodgeCounterattack'
    ) {
      if (val > 0 && val <= 2) return `${Math.round(val * 1000) / 10}%`;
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
      return storeInstance;
    });

  return loadPromise;
}

export function getStore() {
  return storeInstance;
}

function buildStore(raw) {
  const heroes = Array.isArray(raw.heroes) ? raw.heroes : [];
  const items = Array.isArray(raw.items) ? raw.items : [];
  const recipes = Array.isArray(raw.recipes) ? raw.recipes : [];
  const enemies = Array.isArray(raw.enemies) ? raw.enemies : [];
  const dungeons = Array.isArray(raw.dungeons) ? raw.dungeons : [];

  const heroById = new Map(heroes.map((h) => [h.id, h]));
  const itemById = new Map(items.map((i) => [i.id, i]));
  const recipeById = new Map(recipes.map((r) => [r.id, r]));
  const recipeByOutputId = new Map(recipes.map((r) => [r.outputItemId, r]));
  const enemyById = new Map(enemies.map((e) => [e.id, e]));
  const dungeonById = new Map(dungeons.map((d) => [d.id, d]));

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

  // Global Quick Search (strictly NO Hidden Heroes)
  function searchAll(query, limitPerGroup = 5) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];
    const groups = [];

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

    return groups;
  }

  return {
    version: raw.version || '1.0.0',
    gameVersion: raw.gameVersion || 'LunaV2.1',
    generatedAt: raw.generatedAt || '',
    heroes,
    items,
    visibleItems,
    hiddenDefaultItemsCount,
    recipes,
    enemies,
    dungeons: sortedDungeons,
    branches,
    branchCounts,
    tierCounts,
    categories,
    heroById,
    itemById,
    recipeById,
    recipeByOutputId,
    enemyById,
    dungeonById,
    heroSearch,
    itemSearch,
    recipeSearch,
    dungeonSearch,
    searchAll,
  };
}
