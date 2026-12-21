/* ==========================================================================
   Luna Wiki Core Views (js/views_core.js)
   - Classes / Ascensions (182 standard classes: 5 branches, Plus1..Plus5,
     T9 -> T10 Promotion Rune links)
   - Items & Recipes (735 default visible; 10 HQ Upgrades & 5 XP Books hidden
     behind toggle; Category, Slot, Rarity, Craftable/Dropped/Used filters)
   - Areas & Enemies (28 areas, 175 enemies, exact drop tables, boss badges)
   ========================================================================== */

import {
  isHiddenDefaultItem,
  formatChance,
  formatQty,
  humanizeKey,
  formatStatValue,
} from './store.js';

export function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* Persistent UI state across drawer opens/closes within each tab */
const classState = {
  branch: 'Footman',
  tier: 'ALL',
  runeOnly: false,
  q: '',
};

const itemState = {
  mode: 'items', // 'items' | 'recipes'
  category: 'ALL',
  slot: 'ALL',
  rarity: 'ALL',
  source: 'ALL', // 'ALL' | 'craftable' | 'dropped' | 'used'
  showHidden: false,
  q: '',
};

const areaState = {
  type: 'ALL', // 'ALL' | 'Dungeon' | 'Raid' | 'Epic'
  q: '',
};

/* ---------- Drawer Helpers ---------- */

export function openDrawerUI(drawerEl, backdropEl, html) {
  drawerEl.innerHTML = html;
  drawerEl.hidden = false;
  backdropEl.hidden = false;
  drawerEl.scrollTop = 0;
}

export function closeDrawerUI(drawerEl, backdropEl) {
  drawerEl.hidden = true;
  backdropEl.hidden = true;
}

/* ==========================================================================
   1. CLASSES & ASCENSIONS (182 standard classes strictly)
   ========================================================================== */

export function renderClassesView(mainEl, store, selectedId) {
  // Auto-switch branch if directly deep-linked to a hero in another branch
  if (selectedId && store.heroById.has(selectedId)) {
    const h = store.heroById.get(selectedId);
    if (classState.branch !== 'ALL' && classState.branch !== h.branch) {
      classState.branch = h.branch;
    }
  }

  mainEl.innerHTML = `
    <div data-view="classes">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">Classes &amp; Ascensions</h1>
          <p class="lw-page-sub">Standard class trees across 5 branches, T9 → T10 Promotion Rune upgrades, and Plus1–Plus5 ascension ranks.</p>
        </div>
        <div class="lw-stat-strip">
          <span class="lw-stat-pill"><strong>${store.heroes.length}</strong> Classes</span>
          <span class="lw-stat-pill"><strong>5</strong> Branches</span>
          <span class="lw-stat-pill"><strong>${store.tierCounts.get(10) || 40}</strong> T10 Rune</span>
        </div>
      </div>

      <div class="lw-controls">
        <div class="lw-control-row">
          <div class="lw-chip-group" id="lw-class-branches" role="group" aria-label="Branch filter">
            <button type="button" class="lw-chip" data-branch="ALL">All <span class="lw-chip-n">${store.heroes.length}</span></button>
            ${store.branches
              .map(
                (b) =>
                  `<button type="button" class="lw-chip" data-branch="${esc(b)}">${esc(b)} <span class="lw-chip-n">${store.branchCounts.get(b) || 0}</span></button>`
              )
              .join('')}
          </div>
        </div>
        <div class="lw-control-row">
          <input type="search" id="lw-class-q" class="lw-input lw-input-grow" placeholder="Filter by class name, skill, or tier…" value="${esc(classState.q)}">
          <select id="lw-class-tier" class="lw-select" aria-label="Tier filter">
            <option value="ALL">All Tiers (T1–T10)</option>
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
              .map((t) => `<option value="${t}">Tier ${t} (${store.tierCounts.get(t) || 0})</option>`)
              .join('')}
          </select>
          <button type="button" class="lw-chip" id="lw-class-rune-btn">Promotion Rune (T10)</button>
        </div>
      </div>

      <div class="lw-result-meta" id="lw-class-meta"></div>
      <div id="lw-class-results"></div>
    </div>
  `;

  const qInput = mainEl.querySelector('#lw-class-q');
  const tierSel = mainEl.querySelector('#lw-class-tier');
  const runeBtn = mainEl.querySelector('#lw-class-rune-btn');
  const branchesEl = mainEl.querySelector('#lw-class-branches');
  const metaEl = mainEl.querySelector('#lw-class-meta');
  const resultsEl = mainEl.querySelector('#lw-class-results');

  tierSel.value = classState.tier;

  const paint = () => {
    branchesEl.querySelectorAll('[data-branch]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-branch') === classState.branch);
    });
    runeBtn.classList.toggle('is-active', classState.runeOnly);

    const q = classState.q.trim().toLowerCase();
    const list = store.heroes.filter((h) => {
      if (classState.branch !== 'ALL' && h.branch !== classState.branch) return false;
      if (classState.tier !== 'ALL' && h.tier !== Number(classState.tier)) return false;
      if (classState.runeOnly && h.promotionType !== 'PromotionRune') return false;
      if (q && !store.heroSearch.get(h.id).includes(q)) return false;
      return true;
    });

    const hasFilters = classState.tier !== 'ALL' || classState.runeOnly || Boolean(q);
    metaEl.innerHTML = `
      <span>Showing <strong>${list.length}</strong> of ${store.heroes.length} classes</span>
      ${hasFilters ? `<button type="button" class="lw-btn-link" id="lw-class-reset">Reset filters</button>` : ''}
    `;
    metaEl.querySelector('#lw-class-reset')?.addEventListener('click', () => {
      classState.tier = 'ALL';
      classState.runeOnly = false;
      classState.q = '';
      qInput.value = '';
      tierSel.value = 'ALL';
      paint();
    });

    if (!list.length) {
      resultsEl.innerHTML = `<div class="lw-empty-state">No classes match your current filters.</div>`;
      return;
    }

    // Group by Tier ascending
    const byTier = new Map();
    for (const h of list) {
      if (!byTier.has(h.tier)) byTier.set(h.tier, []);
      byTier.get(h.tier).push(h);
    }
    const tiers = [...byTier.keys()].sort((a, b) => a - b);

    resultsEl.innerHTML = tiers
      .map((tier) => {
        const group = byTier.get(tier).sort((a, b) => a.branch.localeCompare(b.branch) || a.name.localeCompare(b.name));
        const maxLv = group[0]?.statGrowth?.maxLevel;
        const note =
          tier === 10
            ? `Promotion Rune · Ascended Lv. ${maxLv || 50} → Plus5 Lv. 75`
            : maxLv
              ? `Max Lv. ${maxLv}`
              : '';
        return `
          <section class="lw-tier-group">
            <div class="lw-tier-head">
              <span class="lw-tier-title">Tier ${tier}</span>
              <span class="lw-tier-note">${group.length} ${group.length === 1 ? 'class' : 'classes'}${note ? ` · ${esc(note)}` : ''}</span>
            </div>
            <div class="lw-grid">
              ${group.map((h) => renderHeroCard(h, store, selectedId)).join('')}
            </div>
          </section>`;
      })
      .join('');
  };

  branchesEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-branch]');
    if (!btn) return;
    classState.branch = btn.getAttribute('data-branch');
    paint();
  });

  qInput.addEventListener('input', () => {
    classState.q = qInput.value;
    paint();
  });

  tierSel.addEventListener('change', () => {
    classState.tier = tierSel.value;
    paint();
  });

  runeBtn.addEventListener('click', () => {
    classState.runeOnly = !classState.runeOnly;
    paint();
  });

  paint();
}

function renderHeroCard(h, store, selectedId) {
  const isT10 = h.tier === 10 || h.promotionType === 'PromotionRune';
  const hasRuneNext = (h.promotesTo || []).some((id) => store.heroById.get(id)?.promotionType === 'PromotionRune');
  const eq = h.equipmentRules || {};
  const isSel = h.id === selectedId;
  const subParts = [h.branch];
  if (eq.weaponType) subParts.push(humanizeKey(eq.weaponType.toLowerCase()));
  if (h.statGrowth?.maxLevel) subParts.push(`Lv.${h.statGrowth.maxLevel}`);

  return `
    <a class="lw-card${isT10 ? ' is-t10' : ''}${isSel ? ' is-selected' : ''}" href="#/classes/${encodeURIComponent(h.id)}" data-entity-id="${esc(h.id)}">
      <span class="lw-sprite-well">
        <img class="lw-sprite" src="${esc(h.sprite)}" alt="${esc(h.name)}" loading="lazy">
      </span>
      <span class="lw-card-body">
        <span class="lw-card-title">${esc(h.name)}</span>
        <span class="lw-card-sub">${esc(subParts.join(' · '))}</span>
        <span class="lw-card-tags">
          <span class="lw-badge ${isT10 ? 'lw-badge-gold' : 'lw-badge-muted'}">T${h.tier}</span>
          ${isT10 ? `<span class="lw-badge lw-badge-ultra">Rune · +1..+5</span>` : ''}
          ${hasRuneNext ? `<span class="lw-badge lw-badge-gold">→ T10 Rune</span>` : ''}
        </span>
      </span>
    </a>`;
}

export function renderHeroDetail(store, heroId) {
  const h = store.heroById.get(heroId);
  if (!h) return '';

  const isT10 = h.tier === 10 || h.promotionType === 'PromotionRune';
  const bs = h.baseStats || {};
  const sg = h.statGrowth || {};
  const eq = h.equipmentRules || {};
  const ascensions = sg.ascensions || [];

  const promoItem = h.promotionItemId ? store.itemById.get(h.promotionItemId) : null;
  const prevHeroes = (h.promotesFrom || []).map((id) => store.heroById.get(id)).filter(Boolean);
  const nextHeroes = (h.promotesTo || []).map((id) => store.heroById.get(id)).filter(Boolean);

  const statRows = [
    ['Max HP', bs.maxHp],
    ['Constitution', bs.constitution],
    ['Dexterity', bs.dexterity],
    ['Intelligence', bs.intelligence],
    ['Defense', bs.defense],
    ['Magic Def', bs.magicDefense],
    ['Threat', bs.threat],
    ['Max Level', sg.maxLevel ?? bs.maxLevel],
    ['HP / Level', sg.hpPerLevel],
    ['Ascended Mult', sg.ascendedStatMultiplier ? `${sg.ascendedStatMultiplier}×` : null],
  ].filter(([, v]) => v !== null && v !== undefined);

  const scalingParts = [];
  if (bs.attackConScaling) scalingParts.push(`CON ×${bs.attackConScaling}`);
  if (bs.attackDexScaling) scalingParts.push(`DEX ×${bs.attackDexScaling}`);
  if (bs.attackIntScaling) scalingParts.push(`INT ×${bs.attackIntScaling}`);

  return `
    <div class="lw-drawer-head">
      <span class="lw-drawer-kicker">${esc(h.branch)} · Tier ${h.tier}</span>
      <button type="button" class="lw-drawer-close" data-drawer-close aria-label="Close detail">&times;</button>
    </div>
    <div class="lw-drawer-body">
      <div class="lw-detail-hero">
        <span class="lw-sprite-well is-lg">
          <img class="lw-sprite" src="${esc(h.sprite)}" alt="${esc(h.name)}">
        </span>
        <div>
          <h2 class="lw-detail-title">${esc(h.name)}</h2>
          <div class="lw-card-tags" style="margin-top:6px">
            <span class="lw-badge ${isT10 ? 'lw-badge-gold' : 'lw-badge-muted'}">Tier ${h.tier}</span>
            ${isT10 ? `<span class="lw-badge lw-badge-ultra">Promotion Rune</span>` : ''}
            ${sg.potionDrinkerType ? `<span class="lw-badge lw-badge-muted">${esc(humanizeKey(sg.potionDrinkerType.toLowerCase()))}</span>` : ''}
          </div>
        </div>
      </div>

      ${h.description ? `<p class="lw-detail-desc">${esc(h.description)}</p>` : ''}

      ${
        isT10 || promoItem
          ? `
        <div class="lw-callout">
          <div class="lw-callout-title">T9 → T10 Promotion Rune</div>
          ${h.promotionRequirement ? `<div class="lw-callout-text">${esc(h.promotionRequirement)}</div>` : ''}
          ${h.reversionNote ? `<div class="lw-muted-note">${esc(h.reversionNote)}</div>` : ''}
          ${
            promoItem
              ? `
            <a class="lw-link-row" href="#/items/${encodeURIComponent(promoItem.id)}">
              <span class="lw-sprite-well is-sm"><img class="lw-sprite" src="${esc(promoItem.sprite)}" alt=""></span>
              <span class="lw-link-row-main">
                <div class="lw-link-row-title">${esc(promoItem.name)}</div>
                <div class="lw-link-row-sub">View exact boss drops &amp; sources</div>
              </span>
              <span class="lw-link-row-end">Inspect →</span>
            </a>`
              : ''
          }
        </div>`
          : ''
      }

      ${
        prevHeroes.length || nextHeroes.length
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Promotion Path</div>
          ${
            prevHeroes.length
              ? `
            <div class="lw-muted-note">Promotes from:</div>
            <div class="lw-inline-links">
              ${prevHeroes
                .map(
                  (p) => `
                <a class="lw-pill-btn" href="#/classes/${encodeURIComponent(p.id)}">
                  <img src="${esc(p.sprite)}" alt="">
                  <span>${esc(p.name)} <span class="lw-muted-note">T${p.tier}</span></span>
                </a>`
                )
                .join('')}
            </div>`
              : ''
          }
          ${
            nextHeroes.length
              ? `
            <div class="lw-muted-note" style="margin-top:4px">Promotes to:</div>
            <div class="lw-link-list">
              ${nextHeroes
                .map((n) => {
                  const runeNext = n.promotionType === 'PromotionRune';
                  return `
                    <a class="lw-link-row" href="#/classes/${encodeURIComponent(n.id)}">
                      <span class="lw-sprite-well is-sm"><img class="lw-sprite" src="${esc(n.sprite)}" alt=""></span>
                      <span class="lw-link-row-main">
                        <div class="lw-link-row-title">${esc(n.name)}</div>
                        <div class="lw-link-row-sub">Tier ${n.tier}${runeNext ? ' · Requires 1× Promotion Rune' : ''}</div>
                      </span>
                      <span class="lw-link-row-end">${runeNext ? 'Rune →' : '→'}</span>
                    </a>`;
                })
                .join('')}
            </div>
            ${
              nextHeroes.some((n) => n.promotionType === 'PromotionRune') && store.itemById.has('PromotionScroll')
                ? `<a class="lw-pill-btn" href="#/items/PromotionScroll" style="align-self:flex-start;margin-top:2px">
                    <img src="${esc(store.itemById.get('PromotionScroll').sprite)}" alt="">
                    <span>Where to get Promotion Rune →</span>
                  </a>`
                : ''
            }`
              : ''
          }
        </div>`
          : ''
      }

      ${
        ascensions.length
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Ascension Ranks (Plus1 – Plus${ascensions.length})</div>
          <div class="lw-table-wrap">
            <table class="lw-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Max Lv</th>
                  <th>Stat Bonuses</th>
                </tr>
              </thead>
              <tbody>
                ${ascensions
                  .map((a) => {
                    const deltas = Object.entries(a.statDeltas || {})
                      .map(([k, v]) => `+${v} ${shortStatLabel(k)}`)
                      .join(', ');
                    return `
                      <tr>
                        <td><span class="lw-gold-text">Plus${a.rank}</span></td>
                        <td class="lw-mono">${a.maxLevel}</td>
                        <td>${esc(deltas || '—')}</td>
                      </tr>`;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>`
          : ''
      }

      <div class="lw-detail-block">
        <div class="lw-detail-label">Base Stats</div>
        <div class="lw-stat-grid">
          ${statRows.map(([lbl, val]) => `<div class="lw-stat-box"><span>${esc(lbl)}</span><strong>${esc(val)}</strong></div>`).join('')}
        </div>
        ${scalingParts.length ? `<div class="lw-muted-note lw-mono">Attack scaling: ${esc(scalingParts.join(' + '))}</div>` : ''}
      </div>

      ${
        eq.weaponType || eq.armorType || eq.accessorySlots
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Equipment Rules</div>
          <div class="lw-stat-grid">
            ${eq.weaponType ? `<div class="lw-stat-box"><span>Weapon</span><strong>${esc(humanizeKey(eq.weaponType.toLowerCase()))}</strong></div>` : ''}
            ${eq.armorType ? `<div class="lw-stat-box"><span>Armor</span><strong>${esc(humanizeKey(eq.armorType.toLowerCase()))}</strong></div>` : ''}
            ${eq.accessorySlots ? `<div class="lw-stat-box"><span>Accessories</span><strong>${esc(eq.accessorySlots)}</strong></div>` : ''}
          </div>
        </div>`
          : ''
      }

      ${
        h.activeSkill || (h.passiveSkills && h.passiveSkills.length)
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Skills</div>
          ${
            h.activeSkill
              ? `
            <div class="lw-skill-box">
              <div class="lw-skill-name">Active · ${esc(h.activeSkill.name)}</div>
              <div class="lw-skill-desc">${esc(h.activeSkill.description || '')}</div>
            </div>`
              : ''
          }
          ${(h.passiveSkills || [])
            .map(
              (p) => `
            <div class="lw-skill-box is-passive">
              <div class="lw-skill-name">Passive · ${esc(p.name)}</div>
              <div class="lw-skill-desc">${esc(p.description || '')}</div>
            </div>`
            )
            .join('')}
        </div>`
          : ''
      }
    </div>
  `;
}

function shortStatLabel(key) {
  const map = {
    maxHp: 'HP',
    constitution: 'CON',
    dexterity: 'DEX',
    intelligence: 'INT',
    defense: 'DEF',
    magicDefense: 'MDEF',
  };
  return map[key] || humanizeKey(key);
}

/* ==========================================================================
   2. ITEMS & RECIPES
   ========================================================================== */

export function renderItemsView(mainEl, store, selectedId) {
  // If user directly deep-links to an HQ Upgrade or XP Book, auto-reveal hidden items
  if (selectedId && isHiddenDefaultItem(store.itemById.get(selectedId))) {
    itemState.showHidden = true;
  }

  mainEl.innerHTML = `
    <div data-view="items">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">Items &amp; Recipes</h1>
          <p class="lw-page-sub">Equipment, materials, consumables, and workshop crafting trees linked directly to enemy and area drops.</p>
        </div>
        <div class="lw-stat-strip">
          <span class="lw-stat-pill"><strong>${store.visibleItems.length}</strong> Items</span>
          <span class="lw-stat-pill"><strong>${store.recipes.length}</strong> Recipes</span>
        </div>
      </div>

      <div class="lw-controls">
        <div class="lw-control-row" style="justify-content:space-between">
          <div class="lw-toggle-group" id="lw-item-mode" role="tablist" aria-label="View mode">
            <button type="button" class="lw-toggle-btn" data-mode="items">Items</button>
            <button type="button" class="lw-toggle-btn" data-mode="recipes">Recipes (${store.recipes.length})</button>
          </div>
          <label class="lw-check" title="Include the 10 HQ Upgrade items and 5 XP Books hidden by default">
            <input type="checkbox" id="lw-item-hidden">
            <span>Show HQ Upgrades &amp; XP Books (${store.hiddenDefaultItemsCount})</span>
          </label>
        </div>

        <div class="lw-control-row">
          <input type="search" id="lw-item-q" class="lw-input lw-input-grow" placeholder="Search items, stats, effects, or recipe ingredients…" value="${esc(itemState.q)}">
          <select id="lw-item-slot" class="lw-select" aria-label="Slot filter"></select>
          <select id="lw-item-rarity" class="lw-select" aria-label="Rarity filter">
            <option value="ALL">All Rarities</option>
            <option value="Standard">Standard</option>
            <option value="Ultra Rare">Ultra Rare</option>
          </select>
        </div>

        <div class="lw-control-row">
          <div class="lw-chip-group" id="lw-item-cats" role="group" aria-label="Category filter"></div>
        </div>

        <div class="lw-control-row">
          <div class="lw-chip-group" id="lw-item-sources" role="group" aria-label="Source filter">
            <span class="lw-muted-note" style="margin-right:2px">Source:</span>
            <button type="button" class="lw-chip" data-source="ALL">Any</button>
            <button type="button" class="lw-chip" data-source="craftable">Craftable</button>
            <button type="button" class="lw-chip" data-source="dropped">Dropped</button>
            <button type="button" class="lw-chip" data-source="used">Used in Recipe</button>
          </div>
        </div>
      </div>

      <div class="lw-result-meta" id="lw-item-meta"></div>
      <div id="lw-item-results"></div>
    </div>
  `;

  const modeEl = mainEl.querySelector('#lw-item-mode');
  const hiddenCb = mainEl.querySelector('#lw-item-hidden');
  const qInput = mainEl.querySelector('#lw-item-q');
  const slotSel = mainEl.querySelector('#lw-item-slot');
  const raritySel = mainEl.querySelector('#lw-item-rarity');
  const catsEl = mainEl.querySelector('#lw-item-cats');
  const sourcesEl = mainEl.querySelector('#lw-item-sources');
  const metaEl = mainEl.querySelector('#lw-item-meta');
  const resultsEl = mainEl.querySelector('#lw-item-results');

  hiddenCb.checked = itemState.showHidden;
  raritySel.value = itemState.rarity;

  const getPool = () => (itemState.showHidden ? store.items : store.visibleItems);

  const rebuildCategoryAndSlot = () => {
    const pool = getPool();
    const catCounts = new Map();
    for (const i of pool) {
      catCounts.set(i.category, (catCounts.get(i.category) || 0) + 1);
    }
    const cats = store.categories.filter((c) => catCounts.has(c));
    if (itemState.category !== 'ALL' && !catCounts.has(itemState.category)) {
      itemState.category = 'ALL';
    }

    catsEl.innerHTML =
      `<button type="button" class="lw-chip" data-cat="ALL">All <span class="lw-chip-n">${pool.length}</span></button>` +
      cats
        .map(
          (c) =>
            `<button type="button" class="lw-chip" data-cat="${esc(c)}">${esc(c)} <span class="lw-chip-n">${catCounts.get(c)}</span></button>`
        )
        .join('');

    const slotPool = itemState.category === 'ALL' ? pool : pool.filter((i) => i.category === itemState.category);
    const slots = [...new Set(slotPool.map((i) => i.slot).filter(Boolean))].sort();
    if (itemState.slot !== 'ALL' && !slots.includes(itemState.slot)) {
      itemState.slot = 'ALL';
    }
    slotSel.innerHTML =
      `<option value="ALL">All Slots (${slots.length})</option>` +
      slots.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
    slotSel.value = itemState.slot;
  };

  const paint = () => {
    modeEl.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-mode') === itemState.mode));
    catsEl.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-cat') === itemState.category));
    sourcesEl.querySelectorAll('[data-source]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-source') === itemState.source));

    const q = itemState.q.trim().toLowerCase();
    const hasFilters =
      itemState.category !== 'ALL' ||
      itemState.slot !== 'ALL' ||
      itemState.rarity !== 'ALL' ||
      itemState.source !== 'ALL' ||
      Boolean(q);

    if (itemState.mode === 'items') {
      const pool = getPool();
      const filtered = pool
        .filter((i) => {
          if (itemState.category !== 'ALL' && i.category !== itemState.category) return false;
          if (itemState.slot !== 'ALL' && i.slot !== itemState.slot) return false;
          if (itemState.rarity !== 'ALL' && i.rarity !== itemState.rarity) return false;
          if (itemState.source === 'craftable' && !(i.craftedFrom && i.craftedFrom.length)) return false;
          if (itemState.source === 'dropped' && !(i.droppedBy && i.droppedBy.length)) return false;
          if (itemState.source === 'used' && !(i.usedIn && i.usedIn.length)) return false;
          if (q && !store.itemSearch.get(i.id).includes(q)) return false;
          return true;
        })
        .sort((a, b) => a.name.localeCompare(b.name));

      metaEl.innerHTML = `
        <span>Showing <strong>${filtered.length}</strong> of ${pool.length} items${!itemState.showHidden ? ` (${store.hiddenDefaultItemsCount} HQ/XP hidden)` : ''}</span>
        ${hasFilters ? `<button type="button" class="lw-btn-link" id="lw-item-reset">Reset filters</button>` : ''}
      `;
      metaEl.querySelector('#lw-item-reset')?.addEventListener('click', resetFilters);

      if (!filtered.length) {
        resultsEl.innerHTML = `<div class="lw-empty-state">No items match your filters.</div>`;
        return;
      }

      resultsEl.innerHTML = `<div class="lw-grid is-items">${filtered.map((i) => renderItemCard(i, selectedId)).join('')}</div>`;
    } else {
      const filtered = store.recipes
        .filter((r) => {
          const out = store.itemById.get(r.outputItemId);
          if (!itemState.showHidden && isHiddenDefaultItem(out)) return false;
          if (itemState.category !== 'ALL' && out?.category !== itemState.category) return false;
          if (itemState.slot !== 'ALL' && out?.slot !== itemState.slot) return false;
          if (itemState.rarity !== 'ALL' && out?.rarity !== itemState.rarity) return false;
          if (itemState.source === 'dropped' && !(out?.droppedBy && out.droppedBy.length)) return false;
          if (itemState.source === 'used' && !(out?.usedIn && out.usedIn.length)) return false;
          if (q && !store.recipeSearch.get(r.id).includes(q)) return false;
          return true;
        })
        .sort((a, b) => (a.outputName || a.name).localeCompare(b.outputName || b.name));

      metaEl.innerHTML = `
        <span>Showing <strong>${filtered.length}</strong> of ${store.recipes.length} recipes</span>
        ${hasFilters ? `<button type="button" class="lw-btn-link" id="lw-item-reset">Reset filters</button>` : ''}
      `;
      metaEl.querySelector('#lw-item-reset')?.addEventListener('click', resetFilters);

      if (!filtered.length) {
        resultsEl.innerHTML = `<div class="lw-empty-state">No recipes match your filters.</div>`;
        return;
      }

      resultsEl.innerHTML = `<div class="lw-recipe-list">${filtered.map((r) => renderRecipeCard(r, store, selectedId)).join('')}</div>`;
    }
  };

  const resetFilters = () => {
    itemState.category = 'ALL';
    itemState.slot = 'ALL';
    itemState.rarity = 'ALL';
    itemState.source = 'ALL';
    itemState.q = '';
    qInput.value = '';
    raritySel.value = 'ALL';
    rebuildCategoryAndSlot();
    paint();
  };

  modeEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mode]');
    if (!btn) return;
    itemState.mode = btn.getAttribute('data-mode');
    paint();
  });

  hiddenCb.addEventListener('change', () => {
    itemState.showHidden = hiddenCb.checked;
    rebuildCategoryAndSlot();
    paint();
  });

  qInput.addEventListener('input', () => {
    itemState.q = qInput.value;
    paint();
  });

  slotSel.addEventListener('change', () => {
    itemState.slot = slotSel.value;
    paint();
  });

  raritySel.addEventListener('change', () => {
    itemState.rarity = raritySel.value;
    paint();
  });

  catsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    itemState.category = btn.getAttribute('data-cat');
    rebuildCategoryAndSlot();
    paint();
  });

  sourcesEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-source]');
    if (!btn) return;
    itemState.source = btn.getAttribute('data-source');
    paint();
  });

  rebuildCategoryAndSlot();
  paint();
}

function renderItemCard(item, selectedId) {
  const isUltra = item.rarity === 'Ultra Rare';
  const statPreview = Object.entries(item.stats || {})
    .slice(0, 2)
    .map(([k, v]) => `${humanizeKey(k)} ${formatStatValue(k, v)}`)
    .join(' · ');
  const sub = [item.category, item.slot && item.slot !== item.category ? item.slot : null, statPreview]
    .filter(Boolean)
    .join(' · ');

  return `
    <a class="lw-card${selectedId === item.id ? ' is-selected' : ''}" href="#/items/${encodeURIComponent(item.id)}" data-entity-id="${esc(item.id)}">
      <span class="lw-sprite-well">
        <img class="lw-sprite" src="${esc(item.sprite)}" alt="${esc(item.name)}" loading="lazy">
      </span>
      <span class="lw-card-body">
        <span class="lw-card-title">${esc(item.name)}</span>
        <span class="lw-card-sub">${esc(sub)}</span>
        <span class="lw-card-tags">
          ${isUltra ? `<span class="lw-badge lw-badge-ultra">Ultra Rare</span>` : ''}
          ${item.craftedFrom?.length ? `<span class="lw-badge lw-badge-craft">Craft</span>` : ''}
          ${item.droppedBy?.length ? `<span class="lw-badge lw-badge-raid">${item.droppedBy.length} ${item.droppedBy.length === 1 ? 'Drop' : 'Drops'}</span>` : ''}
          ${item.usedIn?.length ? `<span class="lw-badge lw-badge-muted">Mat ×${item.usedIn.length}</span>` : ''}
        </span>
      </span>
    </a>`;
}

function renderRecipeCard(recipe, store, selectedId) {
  const out = store.itemById.get(recipe.outputItemId);
  const isSel = selectedId === recipe.outputItemId;
  const sub = out ? `${out.category}${out.slot && out.slot !== out.category ? ` · ${out.slot}` : ''}` : 'Crafted Item';

  return `
    <article class="lw-recipe-card${isSel ? ' is-selected' : ''}" data-entity-id="${esc(recipe.outputItemId)}">
      <a class="lw-recipe-out" href="#/items/${encodeURIComponent(recipe.outputItemId)}">
        <span class="lw-sprite-well">
          <img class="lw-sprite" src="${esc(recipe.sprite)}" alt="${esc(recipe.outputName || recipe.name)}" loading="lazy">
        </span>
        <span class="lw-card-body">
          <span class="lw-card-title">${esc(recipe.outputName || recipe.name)}</span>
          <span class="lw-card-sub">${esc(sub)}${out?.rarity === 'Ultra Rare' ? ' · Ultra Rare' : ''}</span>
        </span>
        <span class="lw-badge lw-badge-craft">Output</span>
      </a>
      <div class="lw-recipe-ings">
        ${(recipe.ingredients || [])
          .map((ing) => {
            const ingItem = store.itemById.get(ing.itemId);
            return `
              <a class="lw-ing-chip" href="#/items/${encodeURIComponent(ing.itemId)}" title="Inspect ${esc(ing.name)}">
                ${ingItem?.sprite ? `<img src="${esc(ingItem.sprite)}" alt="" loading="lazy">` : ''}
                <span class="lw-ing-qty">${ing.qty}×</span>
                <span>${esc(ing.name)}</span>
              </a>`;
          })
          .join('')}
      </div>
    </article>`;
}

export function renderItemDetail(store, itemId) {
  const item = store.itemById.get(itemId);
  if (!item) return '';

  const isUltra = item.rarity === 'Ultra Rare';
  const statEntries = Object.entries(item.stats || {});
  const isPromoRune = item.id === 'PromotionScroll';
  const t10Classes = isPromoRune
    ? store.heroes.filter((h) => h.promotionItemId === 'PromotionScroll')
    : [];

  return `
    <div class="lw-drawer-head">
      <span class="lw-drawer-kicker">${esc(item.category)}${item.slot && item.slot !== item.category ? ` · ${esc(item.slot)}` : ''}</span>
      <button type="button" class="lw-drawer-close" data-drawer-close aria-label="Close detail">&times;</button>
    </div>
    <div class="lw-drawer-body">
      <div class="lw-detail-hero">
        <span class="lw-sprite-well is-lg">
          <img class="lw-sprite" src="${esc(item.sprite)}" alt="${esc(item.name)}">
        </span>
        <div>
          <h2 class="lw-detail-title">${esc(item.name)}</h2>
          <div class="lw-card-tags" style="margin-top:6px">
            <span class="lw-badge ${isUltra ? 'lw-badge-ultra' : 'lw-badge-muted'}">${esc(item.rarity || 'Standard')}</span>
            ${item.sellValue ? `<span class="lw-badge lw-badge-gold">Sell ${esc(item.sellValue)}g</span>` : ''}
            ${isHiddenDefaultItem(item) ? `<span class="lw-badge lw-badge-muted">${item.category === 'Upgrade' ? 'HQ Upgrade' : 'XP Book'}</span>` : ''}
          </div>
        </div>
      </div>

      ${item.description ? `<p class="lw-detail-desc">${esc(item.description)}</p>` : ''}

      ${
        statEntries.length
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Stats</div>
          <div class="lw-stat-grid">
            ${statEntries
              .map(([k, v]) => `<div class="lw-stat-box"><span>${esc(humanizeKey(k))}</span><strong>${esc(formatStatValue(k, v))}</strong></div>`)
              .join('')}
          </div>
        </div>`
          : ''
      }

      ${
        item.effects && item.effects.length
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Special Effects</div>
          <div class="lw-inline-links">
            ${item.effects.map((ef) => `<span class="lw-badge lw-badge-gold">${esc(ef)}</span>`).join('')}
          </div>
        </div>`
          : ''
      }

      ${
        item.droppedBy && item.droppedBy.length
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Sources &amp; Drops (${item.droppedBy.length})</div>
          <div class="lw-link-list">
            ${item.droppedBy.map((dr) => renderDropSourceRow(dr, store)).join('')}
          </div>
        </div>`
          : ''
      }

      ${
        item.craftedFrom && item.craftedFrom.length
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Crafted From</div>
          ${item.craftedFrom
            .map(
              (rec) => `
            <div class="lw-link-list">
              ${(rec.ingredients || [])
                .map((ing) => {
                  const ingItem = store.itemById.get(ing.itemId);
                  return `
                    <a class="lw-link-row" href="#/items/${encodeURIComponent(ing.itemId)}">
                      <span class="lw-sprite-well is-sm">${ingItem?.sprite ? `<img class="lw-sprite" src="${esc(ingItem.sprite)}" alt="">` : ''}</span>
                      <span class="lw-link-row-main">
                        <div class="lw-link-row-title">${esc(ing.name)}</div>
                        <div class="lw-link-row-sub">${esc(ingItem?.category || 'Material')}</div>
                      </span>
                      <span class="lw-link-row-end">${ing.qty}×</span>
                    </a>`;
                })
                .join('')}
            </div>`
            )
            .join('')}
        </div>`
          : ''
      }

      ${
        item.usedIn && item.usedIn.length
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Used In Recipes (${item.usedIn.length})</div>
          <div class="lw-link-list">
            ${item.usedIn
              .map((u) => {
                const out = store.itemById.get(u.outputItemId);
                return `
                  <a class="lw-link-row" href="#/items/${encodeURIComponent(u.outputItemId)}">
                    <span class="lw-sprite-well is-sm">${out?.sprite ? `<img class="lw-sprite" src="${esc(out.sprite)}" alt="">` : ''}</span>
                    <span class="lw-link-row-main">
                      <div class="lw-link-row-title">${esc(u.outputName)}</div>
                      <div class="lw-link-row-sub">${esc(out?.category || 'Recipe output')}</div>
                    </span>
                    <span class="lw-link-row-end">Needs ${u.qtyNeeded}×</span>
                  </a>`;
              })
              .join('')}
          </div>
        </div>`
          : ''
      }

      ${
        isPromoRune && t10Classes.length
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Unlocks Tier 10 Classes (${t10Classes.length})</div>
          <div class="lw-muted-note">Consumes 1× Promotion Rune on an ascended Lv. 45 T9 unit.</div>
          <div class="lw-inline-links">
            ${t10Classes
              .map(
                (h) => `
              <a class="lw-pill-btn" href="#/classes/${encodeURIComponent(h.id)}">
                <img src="${esc(h.sprite)}" alt="" loading="lazy">
                <span>${esc(h.name)}</span>
              </a>`
              )
              .join('')}
          </div>
        </div>`
          : ''
      }
    </div>
  `;
}

function renderDropSourceRow(dr, store) {
  if (dr.dropType === 'enemy') {
    const loc = dr.locations?.[0];
    const en = store.enemyById.get(dr.enemyId);
    const href = loc
      ? `#/areas/${encodeURIComponent(loc.dungeonId)}?enemy=${encodeURIComponent(dr.enemyId)}`
      : '#/areas';
    const qty = formatQty(dr.minQty, dr.maxQty);
    return `
      <a class="lw-link-row" href="${href}">
        <span class="lw-sprite-well is-sm">${en?.sprite ? `<img class="lw-sprite" src="${esc(en.sprite)}" alt="">` : ''}</span>
        <span class="lw-link-row-main">
          <div class="lw-link-row-title">
            ${esc(dr.enemyName)}
            ${dr.isBoss ? `<span class="lw-badge lw-badge-boss" style="margin-left:5px">Boss</span>` : ''}
          </div>
          <div class="lw-link-row-sub">${esc(loc ? `${loc.name} (${loc.type})` : 'Enemy drop')}${dr.note ? ` · ${esc(dr.note)}` : ''}</div>
        </span>
        <span class="lw-link-row-end">${esc(formatChance(dr.chance))} ×${esc(qty)}</span>
      </a>`;
  }

  if (dr.dropType === 'dungeon' || dr.dropType === 'raid') {
    const dg = store.dungeonById.get(dr.dungeonId);
    const href = dg ? `#/areas/${encodeURIComponent(dg.id)}` : '#/areas';
    return `
      <a class="lw-link-row" href="${href}">
        <span class="lw-sprite-well is-sm">${dg?.sprite ? `<img class="lw-sprite" src="${esc(dg.sprite)}" alt="">` : ''}</span>
        <span class="lw-link-row-main">
          <div class="lw-link-row-title">${esc(dr.dungeonName || dg?.name || 'Area reward')}</div>
          <div class="lw-link-row-sub">${esc(dr.note || 'Area drop')}</div>
        </span>
        <span class="lw-link-row-end">${esc(formatChance(dr.chance))}</span>
      </a>`;
  }

  // starterPack, iap, redeemCode
  const kindLabel =
    dr.dropType === 'starterPack' ? 'Starter Pack' : dr.dropType === 'redeemCode' ? 'Redeem Code' : 'Shop Pack';
  return `
    <div class="lw-link-row">
      <span class="lw-badge lw-badge-gold">${esc(kindLabel)}</span>
      <span class="lw-link-row-main">
        <div class="lw-link-row-title">${esc(dr.originName || kindLabel)}</div>
        <div class="lw-link-row-sub">${esc(dr.note || '')}</div>
      </span>
      <span class="lw-link-row-end">×${esc(formatQty(dr.minQty, dr.maxQty))}</span>
    </div>`;
}

/* ==========================================================================
   3. AREAS & ENEMIES (with Exact Drop Tables & Boss Badges)
   ========================================================================== */

export function renderAreasView(mainEl, store) {
  const dungeonCount = store.dungeons.filter((d) => d.type === 'Dungeon').length;
  const raidCount = store.dungeons.filter((d) => d.type === 'Raid' && !d.isEpic).length;
  const epicCount = store.dungeons.filter((d) => d.type === 'Raid' && d.isEpic).length;

  mainEl.innerHTML = `
    <div data-view="areas">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">Areas &amp; Enemies</h1>
          <p class="lw-page-sub">Browse all dungeons, raids, and epic raids with boss badges and exact item drop tables.</p>
        </div>
        <div class="lw-stat-strip">
          <span class="lw-stat-pill"><strong>${store.dungeons.length}</strong> Areas</span>
          <span class="lw-stat-pill"><strong>${store.enemies.length}</strong> Enemies</span>
        </div>
      </div>

      <div class="lw-controls">
        <div class="lw-control-row">
          <div class="lw-chip-group" id="lw-area-types" role="group" aria-label="Area type filter">
            <button type="button" class="lw-chip" data-type="ALL">All <span class="lw-chip-n">${store.dungeons.length}</span></button>
            <button type="button" class="lw-chip" data-type="Dungeon">Dungeons <span class="lw-chip-n">${dungeonCount}</span></button>
            <button type="button" class="lw-chip" data-type="Raid">Raids <span class="lw-chip-n">${raidCount}</span></button>
            <button type="button" class="lw-chip" data-type="Epic">Epic Raids <span class="lw-chip-n">${epicCount}</span></button>
          </div>
        </div>
        <div class="lw-control-row">
          <input type="search" id="lw-area-q" class="lw-input lw-input-grow" placeholder="Search area, enemy, or dropped item (e.g. Promotion Rune)…" value="${esc(areaState.q)}">
        </div>
      </div>

      <div class="lw-result-meta" id="lw-area-meta"></div>
      <div id="lw-area-results"></div>
    </div>
  `;

  const typesEl = mainEl.querySelector('#lw-area-types');
  const qInput = mainEl.querySelector('#lw-area-q');
  const metaEl = mainEl.querySelector('#lw-area-meta');
  const resultsEl = mainEl.querySelector('#lw-area-results');

  const paint = () => {
    typesEl.querySelectorAll('[data-type]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-type') === areaState.type));

    const q = areaState.q.trim().toLowerCase();
    const list = store.dungeons.filter((dg) => {
      if (areaState.type === 'Dungeon' && dg.type !== 'Dungeon') return false;
      if (areaState.type === 'Raid' && (dg.type !== 'Raid' || dg.isEpic)) return false;
      if (areaState.type === 'Epic' && !dg.isEpic) return false;
      if (q && !store.dungeonSearch.get(dg.id).includes(q)) return false;
      return true;
    });

    metaEl.innerHTML = `
      <span>Showing <strong>${list.length}</strong> of ${store.dungeons.length} areas</span>
      ${areaState.type !== 'ALL' || q ? `<button type="button" class="lw-btn-link" id="lw-area-reset">Reset filters</button>` : ''}
    `;
    metaEl.querySelector('#lw-area-reset')?.addEventListener('click', () => {
      areaState.type = 'ALL';
      areaState.q = '';
      qInput.value = '';
      paint();
    });

    if (!list.length) {
      resultsEl.innerHTML = `<div class="lw-empty-state">No areas match your search.</div>`;
      return;
    }

    resultsEl.innerHTML = `<div class="lw-grid is-areas">${list.map((dg) => renderAreaCard(dg)).join('')}</div>`;
  };

  typesEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-type]');
    if (!btn) return;
    areaState.type = btn.getAttribute('data-type');
    paint();
  });

  qInput.addEventListener('input', () => {
    areaState.q = qInput.value;
    paint();
  });

  paint();
}

function renderAreaCard(dg) {
  const badgeClass = dg.isEpic ? 'lw-badge-epic' : dg.type === 'Raid' ? 'lw-badge-raid' : 'lw-badge-muted';
  const badgeText = dg.isEpic ? 'Epic Raid' : dg.type;
  const enemyCount = (dg.enemies || []).length;
  const bossCount = (dg.bosses || []).length;

  return `
    <a class="lw-area-card${dg.isEpic ? ' is-epic' : ''}" href="#/areas/${encodeURIComponent(dg.id)}">
      <div class="lw-sprite-well is-wide">
        <img class="lw-sprite" src="${esc(dg.sprite)}" alt="${esc(dg.name)}" loading="lazy">
      </div>
      <div class="lw-card-body">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <span class="lw-card-title">${esc(dg.name)}</span>
          <span class="lw-badge ${badgeClass}">${esc(badgeText)}</span>
        </div>
        <div class="lw-area-meta">
          <span>Party ${dg.partySize}</span>
          ${dg.darkness > 0 ? `<span>Dark ${dg.darkness}</span>` : ''}
          <span>${enemyCount} enemies</span>
          ${bossCount ? `<span style="color:#f3b56a">${bossCount} ${bossCount === 1 ? 'boss' : 'bosses'}</span>` : ''}
        </div>
      </div>
    </a>`;
}

export function renderAreaDetailView(mainEl, store, dungeonId, highlightEnemyId) {
  const dg = store.dungeonById.get(dungeonId);
  if (!dg) return;

  const badgeClass = dg.isEpic ? 'lw-badge-epic' : dg.type === 'Raid' ? 'lw-badge-raid' : 'lw-badge-muted';
  const badgeText = dg.isEpic ? 'Epic Raid' : dg.type;

  const bossRefs = dg.bosses || [];
  const bossIds = new Set(bossRefs.map((b) => b.enemyId));
  const regularRefs = (dg.enemies || []).filter((e) => !bossIds.has(e.enemyId));
  const directDrops = dg.directDrops || [];

  mainEl.innerHTML = `
    <div data-view="area-detail">
      <a class="lw-back-link" href="#/areas">← Back to all areas</a>

      <div class="lw-area-hero">
        <div class="lw-area-hero-img">
          <img src="${esc(dg.sprite)}" alt="${esc(dg.name)}">
        </div>
        <div class="lw-area-hero-copy">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
            <h1 class="lw-page-title" style="margin:0">${esc(dg.name)}</h1>
            <span class="lw-badge ${badgeClass}">${esc(badgeText)}</span>
          </div>
          <div class="lw-stat-strip" style="margin-top:8px">
            <span class="lw-stat-pill">Party Size <strong>${dg.partySize}</strong></span>
            ${dg.darkness > 0 ? `<span class="lw-stat-pill">Darkness <strong>${dg.darkness}</strong></span>` : ''}
            <span class="lw-stat-pill"><strong>${bossRefs.length}</strong> ${bossRefs.length === 1 ? 'Boss' : 'Bosses'}</span>
            <span class="lw-stat-pill"><strong>${regularRefs.length}</strong> Enemies</span>
          </div>
          ${dg.unlockCondition ? `<p class="lw-muted-note" style="margin:8px 0 0">Unlock: ${esc(dg.unlockCondition)}</p>` : ''}
        </div>
      </div>

      ${
        directDrops.length
          ? `
        <div class="lw-section-head">
          <h2 class="lw-section-title">Room &amp; Event Drops (${directDrops.length})</h2>
        </div>
        <div class="lw-table-wrap">
          <table class="lw-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Chance</th>
                <th>Qty</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              ${directDrops
                .map((dd) => {
                  const item = store.itemById.get(dd.itemId);
                  return `
                    <tr>
                      <td>
                        <a class="lw-item-link" href="#/items/${encodeURIComponent(dd.itemId)}">
                          ${item?.sprite ? `<img src="${esc(item.sprite)}" alt="" loading="lazy">` : ''}
                          <span>${esc(dd.name)}</span>
                        </a>
                      </td>
                      <td class="lw-mono">${esc(formatChance(dd.chance))}</td>
                      <td class="lw-mono">${esc(formatQty(dd.minQty, dd.maxQty))}</td>
                      <td class="lw-muted-note">${esc(dd.note || '')}</td>
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>`
          : ''
      }

      ${
        bossRefs.length
          ? `
        <div class="lw-section-head">
          <h2 class="lw-section-title">Bosses (${bossRefs.length})</h2>
        </div>
        <div class="lw-enemy-list">
          ${bossRefs.map((ref) => renderEnemyCard(store, ref.enemyId, true, ref.name, highlightEnemyId)).join('')}
        </div>`
          : ''
      }

      ${
        regularRefs.length
          ? `
        <div class="lw-section-head">
          <h2 class="lw-section-title">Enemies (${regularRefs.length})</h2>
        </div>
        <div class="lw-enemy-list">
          ${regularRefs.map((ref) => renderEnemyCard(store, ref.enemyId, Boolean(ref.isBoss), ref.name, highlightEnemyId)).join('')}
        </div>`
          : ''
      }
    </div>
  `;
}

function renderEnemyCard(store, enemyId, isBossFlag, fallbackName, highlightEnemyId) {
  const en = store.enemyById.get(enemyId);
  if (!en) {
    return `<div class="lw-enemy-card"><div class="lw-enemy-name">${esc(fallbackName || enemyId)}</div></div>`;
  }

  const isBoss = isBossFlag || Boolean(en.isBoss);
  const st = en.stats || {};
  const isHi = highlightEnemyId === en.id;
  const dmgText =
    st.minDamage !== undefined && st.maxDamage !== undefined
      ? `${st.minDamage}–${st.maxDamage}${st.isMagic ? ' Mag' : st.isRanged ? ' Rng' : ' Phys'}`
      : null;
  const drops = en.drops || [];

  return `
    <article class="lw-enemy-card${isBoss ? ' is-boss' : ''}${isHi ? ' is-highlighted' : ''}" id="enemy-${esc(en.id)}">
      <div class="lw-enemy-top">
        <span class="lw-sprite-well is-lg">
          <img class="lw-sprite" src="${esc(en.sprite)}" alt="${esc(en.name)}" loading="lazy">
        </span>
        <div class="lw-enemy-info">
          <div class="lw-enemy-name-row">
            <span class="lw-enemy-name">${esc(en.name)}</span>
            ${isBoss ? `<span class="lw-badge lw-badge-boss">Boss</span>` : ''}
            ${st.isMagic ? `<span class="lw-badge lw-badge-raid">Magic</span>` : ''}
            ${st.isRanged ? `<span class="lw-badge lw-badge-muted">Ranged</span>` : ''}
          </div>
          <div class="lw-enemy-stats-line">
            ${st.maxHp !== undefined ? `<span><b>HP</b> ${esc(st.maxHp.toLocaleString())}</span>` : ''}
            ${dmgText ? `<span><b>DMG</b> ${esc(dmgText)}</span>` : ''}
            ${st.defense ? `<span><b>DEF</b> ${esc(st.defense)}</span>` : ''}
            ${st.magicDefense ? `<span><b>MDEF</b> ${esc(st.magicDefense)}</span>` : ''}
            ${st.dexterity !== undefined ? `<span><b>DEX</b> ${esc(st.dexterity)}</span>` : ''}
            ${st.xp !== undefined ? `<span><b>XP</b> ${esc(st.xp.toLocaleString())}</span>` : ''}
            ${st.regeneration ? `<span><b>REGEN</b> ${esc(st.regeneration)}</span>` : ''}
          </div>
          ${en.description ? `<p class="lw-enemy-desc">${esc(en.description)}</p>` : ''}
        </div>
      </div>

      ${
        en.activeSkill || (en.passiveSkills && en.passiveSkills.length)
          ? `
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">
          ${
            en.activeSkill
              ? `<div class="lw-skill-box"><div class="lw-skill-name">Active · ${esc(en.activeSkill.name)}</div><div class="lw-skill-desc">${esc(en.activeSkill.description || '')}</div></div>`
              : ''
          }
          ${(en.passiveSkills || [])
            .map(
              (p) => `<div class="lw-skill-box is-passive"><div class="lw-skill-name">Passive · ${esc(p.name)}</div><div class="lw-skill-desc">${esc(p.description || '')}</div></div>`
            )
            .join('')}
        </div>`
          : ''
      }

      ${
        drops.length
          ? `
        <div class="lw-table-wrap">
          <table class="lw-table">
            <thead>
              <tr>
                <th>Drop</th>
                <th>Chance</th>
                <th>Qty</th>
                <th>Roll / Note</th>
              </tr>
            </thead>
            <tbody>
              ${drops
                .map((dr) => {
                  const item = store.itemById.get(dr.itemId);
                  return `
                    <tr>
                      <td>
                        <a class="lw-item-link" href="#/items/${encodeURIComponent(dr.itemId)}">
                          ${item?.sprite ? `<img src="${esc(item.sprite)}" alt="" loading="lazy">` : ''}
                          <span>${esc(dr.name)}</span>
                          ${item?.rarity === 'Ultra Rare' ? `<span class="lw-badge lw-badge-ultra">Ultra</span>` : ''}
                        </a>
                      </td>
                      <td class="lw-mono"><span class="${dr.chance >= 1 ? 'lw-gold-text' : ''}">${esc(formatChance(dr.chance))}</span></td>
                      <td class="lw-mono">${esc(formatQty(dr.minQty, dr.maxQty))}</td>
                      <td class="lw-muted-note">${esc(dr.note || '')}</td>
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>`
          : `<div class="lw-muted-note" style="margin-top:10px">No item drops recorded.</div>`
      }
    </article>`;
}
