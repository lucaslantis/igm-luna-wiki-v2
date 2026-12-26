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
  isSpoilerUnlocked,
  tryUnlockSpoilers,
  lockSpoilers,
  SPOILER_UNLOCK_UI_HIDDEN,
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
  runeOnly: false,
  t910Only: false,
  q: '',
  hiddenQ: '',
};
let classViewApi = null;
let classMatrixResizeObserver = null;

export function setClassesBranchToHidden() {
  classState.branch = 'HIDDEN';
}

const itemState = {
  mode: 'items', // 'items' | 'recipes'
  category: 'ALL',
  slot: 'ALL',
  rarity: 'ALL',
  showHidden: false,
  q: '',
};
let activeItemSelectedId = null;

export function syncItemsSelection(mainEl, store, selectedId) {
  activeItemSelectedId = selectedId || null;
  if (selectedId && isHiddenDefaultItem(store.itemById.get(selectedId)) && !itemState.showHidden) {
    renderItemsView(mainEl, store, selectedId);
    return;
  }
  mainEl.querySelectorAll('[data-entity-id]').forEach((el) => {
    el.classList.toggle('is-selected', Boolean(activeItemSelectedId) && el.getAttribute('data-entity-id') === activeItemSelectedId);
  });
}

const INLINE_SUBCAT_ORDERS = {
  Weapon: ['Bow', 'Axe', 'Staff', 'Dagger', 'Sword'],
  Armor: ['Light Armor', 'Medium Armor', 'Heavy Armor'],
};

const areaState = {
  type: 'Dungeon', // 'Dungeon' | 'Raid' | 'Epic' | 'ALL'
  q: '',
};

/* ---------- Drawer Helpers ---------- */

export function openDrawerUI(drawerEl, backdropEl, html) {
  if (!drawerEl.dataset.craftBound) {
    drawerEl.dataset.craftBound = '1';
    drawerEl.addEventListener('click', (e) => {
      const dropLink = e.target.closest('.lw-craft-drop-link');
      if (dropLink) {
        e.stopPropagation();
        return;
      }
      const craftRow = e.target.closest('.lw-craft-row[data-href]');
      if (craftRow) {
        window.location.hash = craftRow.dataset.href;
      }
    });
    drawerEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest('.lw-craft-drop-link')) return;
      const craftRow = e.target.closest('.lw-craft-row[data-href]');
      if (craftRow && e.target === craftRow) {
        e.preventDefault();
        window.location.hash = craftRow.dataset.href;
      }
    });
  }
  drawerEl.innerHTML = html;
  drawerEl.hidden = false;
  backdropEl.hidden = false;
  drawerEl.scrollTop = 0;
}

export function closeDrawerUI(drawerEl, backdropEl) {
  drawerEl.hidden = true;
  backdropEl.hidden = true;
  classViewApi?.clearSelection?.();
}

/* ==========================================================================
   1. CLASSES & ASCENSIONS (182 standard classes + spoiler-gated Hidden Heroes)
   ========================================================================== */

const LOCK_SVG = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="9" width="11" height="7.5" rx="2"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9"/></svg>`;
const UNLOCK_SVG = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="9" width="11" height="7.5" rx="2"/><path d="M7 9V6.8a3 3 0 0 1 5.6-1.5"/></svg>`;

export function renderClassesView(mainEl, store, selectedId, options = {}) {
  const { forceHidden = false, onSpoilerChange = null } = options;

  if (classMatrixResizeObserver) {
    classMatrixResizeObserver.disconnect();
    classMatrixResizeObserver = null;
  }

  // Auto-switch branch if directly deep-linked
  if (forceHidden || (selectedId && store.hiddenById.has(selectedId))) {
    classState.branch = 'HIDDEN';
  } else if (selectedId && store.heroById.has(selectedId)) {
    const h = store.heroById.get(selectedId);
    if (classState.branch !== 'ALL' && classState.branch !== h.branch) {
      classState.branch = h.branch;
    }
    if (classState.t910Only && h.tier < 9) {
      classState.t910Only = false;
    }
  } else if (!forceHidden && classState.branch === 'HIDDEN') {
    classState.branch = store.branches[0] || 'Footman';
  }

  let activeSelectedId = selectedId || null;
  let hoveredHeroId = null;
  let gateError = '';
  const searchPlaceholder = () =>
    classState.branch === 'ALL'
      ? 'Search all classes or skills…'
      : `Search ${classState.branch} classes or skills…`;

  mainEl.innerHTML = `
    <div data-view="classes">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">Classes &amp; Ascensions</h1>
          <p class="lw-page-sub">Interactive T1–T10 promotion matrix across 5 branches, T9 → T10 Promotion Rune upgrades, and Plus1–Plus5 ascension ranks.</p>
        </div>
        <div class="lw-stat-strip">
          <span class="lw-stat-pill"><strong>${store.heroes.length}</strong> Classes</span>
          <span class="lw-stat-pill"><strong>${store.branches.length}</strong> Branches</span>
          <span class="lw-stat-pill"><strong>${store.tierCounts.get(10) || 40}</strong> T10 Rune</span>
        </div>
      </div>

      <div class="lw-branch-tabs" id="lw-class-branches" role="tablist" aria-label="Class branch tabs">
        ${store.branches
          .map((b) => {
            const root = store.branchRootHero.get(b);
            return `
              <button type="button" class="lw-branch-tab" role="tab" data-branch="${esc(b)}">
                <span class="lw-branch-icon">${root?.sprite ? `<img src="${esc(root.sprite)}" alt="" loading="lazy">` : ''}</span>
                <span class="lw-branch-name">${esc(b)}</span>
                <span class="lw-chip-n">${store.branchCounts.get(b) || 0}</span>
              </button>`;
          })
          .join('')}
        <button type="button" class="lw-branch-tab is-hidden" role="tab" data-branch="HIDDEN" id="lw-hidden-tab">
          <span class="lw-branch-lock" id="lw-hidden-tab-icon"${SPOILER_UNLOCK_UI_HIDDEN ? ' hidden' : ''}>${isSpoilerUnlocked() ? UNLOCK_SVG : LOCK_SVG}</span>
          <span class="lw-branch-name">Hidden Heroes</span>
          <span class="lw-chip-n">${store.hiddenHeroes.length}</span>
        </button>
        <button type="button" class="lw-branch-tab" role="tab" data-branch="ALL">
          <span class="lw-branch-name">All</span>
          <span class="lw-chip-n">${store.heroes.length}</span>
        </button>
      </div>

      <div class="lw-controls" id="lw-class-toolbar">
        <div class="lw-control-row">
          <input type="search" id="lw-class-q" class="lw-input lw-input-grow" placeholder="${esc(searchPlaceholder())}" value="${esc(classState.q)}" aria-label="Search classes or skills">
          <button type="button" class="lw-chip" id="lw-class-t910-btn" aria-pressed="false">T9–T10 Only</button>
          <button type="button" class="lw-chip" id="lw-class-rune-btn" aria-pressed="false">Promotion Rune (T10)</button>
          <div class="lw-matrix-jump-group" role="group" aria-label="Tier matrix scroll shortcuts">
            <button type="button" class="lw-tool-btn lw-matrix-jump" id="lw-matrix-jump-t1" aria-label="Scroll tier matrix to Early T1">&laquo; Early (T1)</button>
            <button type="button" class="lw-tool-btn lw-matrix-jump" id="lw-matrix-jump-t10" aria-label="Scroll tier matrix to Endgame T10">Endgame (T10) &raquo;</button>
          </div>
        </div>
      </div>

      <div class="lw-result-meta" id="lw-class-meta"></div>
      <div id="lw-class-results"></div>
    </div>
  `;

  const toolbarEl = mainEl.querySelector('#lw-class-toolbar');
  const qInput = mainEl.querySelector('#lw-class-q');
  const t910Btn = mainEl.querySelector('#lw-class-t910-btn');
  const runeBtn = mainEl.querySelector('#lw-class-rune-btn');
  const jumpT1Btn = mainEl.querySelector('#lw-matrix-jump-t1');
  const jumpT10Btn = mainEl.querySelector('#lw-matrix-jump-t10');
  const branchesEl = mainEl.querySelector('#lw-class-branches');
  const hiddenTabIcon = mainEl.querySelector('#lw-hidden-tab-icon');
  const metaEl = mainEl.querySelector('#lw-class-meta');
  const resultsEl = mainEl.querySelector('#lw-class-results');

  const getVisibleBranches = () =>
    classState.branch === 'ALL' ? store.branches : [classState.branch];

  const getHeroDescendants = (heroId) => {
    const out = [];
    const seen = new Set([heroId]);
    const queue = [heroId];
    while (queue.length) {
      const cur = queue.shift();
      for (const cid of store.heroChildrenById.get(cur) || []) {
        if (!seen.has(cid)) {
          seen.add(cid);
          out.push(cid);
          queue.push(cid);
        }
      }
    }
    return out;
  };

  const getBranchTierColumns = (branch, visibleIds, minTier) => {
    const tiers = new Map();
    const visited = new Set();
    const visit = (id) => {
      if (visited.has(id)) return;
      visited.add(id);
      const h = store.heroById.get(id);
      if (h && visibleIds.has(id) && h.tier >= minTier) {
        if (!tiers.has(h.tier)) tiers.set(h.tier, []);
        tiers.get(h.tier).push(h);
      }
      for (const cid of store.heroChildrenById.get(id) || []) {
        visit(cid);
      }
    };
    for (const root of store.heroRootsByBranch.get(branch) || []) {
      visit(root.id);
    }
    // Include any branch hero not reached from roots
    for (const h of store.heroes) {
      if (h.branch === branch && !visited.has(h.id) && visibleIds.has(h.id) && h.tier >= minTier) {
        if (!tiers.has(h.tier)) tiers.set(h.tier, []);
        tiers.get(h.tier).push(h);
      }
    }
    return [...tiers.entries()].sort((a, b) => a[0] - b[0]);
  };

  const getBranchArchetypeLines = (branch, visibleIds, minTier) => {
    const lines = [];
    const visitedRoots = new Set();

    const walk = (id, path) => {
      const h = store.heroById.get(id);
      if (!h) return;
      const nextPath = visibleIds.has(id) && h.tier >= minTier ? [...path, h] : path;
      const kids = (store.heroChildrenById.get(id) || []).filter((cid) => store.heroById.has(cid));
      const visibleKids = kids.filter((cid) => {
        // Check if this subtree contains any visible node >= minTier
        const stack = [cid];
        const seen = new Set();
        while (stack.length) {
          const cur = stack.pop();
          if (seen.has(cur)) continue;
          seen.add(cur);
          const ch = store.heroById.get(cur);
          if (ch && visibleIds.has(cur) && ch.tier >= minTier) return true;
          for (const k of store.heroChildrenById.get(cur) || []) stack.push(k);
        }
        return false;
      });

      if (visibleKids.length === 0) {
        if (nextPath.length) {
          lines.push(nextPath);
        }
        return;
      }

      for (const cid of visibleKids) {
        walk(cid, nextPath);
      }
    };

    for (const root of store.heroRootsByBranch.get(branch) || []) {
      visitedRoots.add(root.id);
      walk(root.id, []);
    }

    // Fallback for any branch hero not reached from roots
    const covered = new Set(lines.flat().map((h) => h.id));
    for (const h of store.heroes) {
      if (h.branch === branch && visibleIds.has(h.id) && h.tier >= minTier && !covered.has(h.id)) {
        lines.push([h]);
      }
    }

    return lines;
  };

  const computeStageLineage = (stageEl, focusId) => {
    if (!focusId || !stageEl.querySelector(`[data-entity-id="${CSS.escape(focusId)}"]`)) {
      return null;
    }
    const ancestors = new Set(store.getHeroAncestors(focusId));
    const descendants = new Set(getHeroDescendants(focusId));
    const all = new Set([focusId, ...ancestors, ...descendants]);
    return { focusId, ancestors, descendants, all };
  };

  const drawStageConnectors = (stageEl) => {
    const svg = stageEl.querySelector('.lw-matrix-svg');
    if (!svg || stageEl.offsetParent === null) return;
    const cards = [...stageEl.querySelectorAll('.lw-matrix-card[data-entity-id]')];
    const stageRect = stageEl.getBoundingClientRect();
    const width = Math.ceil(stageEl.scrollWidth);
    const height = Math.ceil(stageEl.scrollHeight);
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const cardRects = new Map();
    for (const card of cards) {
      const id = card.getAttribute('data-entity-id');
      const r = card.getBoundingClientRect();
      cardRects.set(id, {
        left: r.left - stageRect.left,
        right: r.right - stageRect.left,
        cy: r.top - stageRect.top + r.height / 2,
      });
    }

    const focusId = hoveredHeroId || activeSelectedId;
    const lineage = computeStageLineage(stageEl, focusId);
    stageEl.classList.toggle('has-lineage', Boolean(lineage));

    for (const card of cards) {
      const id = card.getAttribute('data-entity-id');
      card.classList.toggle('is-selected', Boolean(activeSelectedId) && id === activeSelectedId);
      if (lineage) {
        card.classList.toggle('is-lineage-focus', id === lineage.focusId);
        card.classList.toggle('is-lineage-ancestor', lineage.ancestors.has(id));
        card.classList.toggle('is-lineage-descendant', lineage.descendants.has(id));
        card.classList.toggle('is-lineage-dim', !lineage.all.has(id));
      } else {
        card.classList.remove('is-lineage-focus', 'is-lineage-ancestor', 'is-lineage-descendant', 'is-lineage-dim');
      }
    }

    const basePaths = [];
    const activePaths = [];
    const activeDots = [];

    for (const [parentId, pRect] of cardRects) {
      const kids = store.heroChildrenById.get(parentId) || [];
      for (const childId of kids) {
        const cRect = cardRects.get(childId);
        if (!cRect) continue;
        const x1 = pRect.right;
        const y1 = pRect.cy;
        const x2 = cRect.left;
        const y2 = cRect.cy;
        const dx = Math.max(7, (x2 - x1) * 0.52);
        const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

        let kind = 'base';
        if (lineage) {
          const parentIsAncOrFocus = lineage.ancestors.has(parentId) || parentId === lineage.focusId;
          const childIsAncOrFocus = lineage.ancestors.has(childId) || childId === lineage.focusId;
          const parentIsFocusOrDesc = parentId === lineage.focusId || lineage.descendants.has(parentId);
          const childIsDesc = lineage.descendants.has(childId);
          if (parentIsAncOrFocus && childIsAncOrFocus) {
            kind = 'ancestor';
          } else if (parentIsFocusOrDesc && childIsDesc) {
            kind = 'descendant';
          } else {
            kind = 'dim';
          }
        }

        if (kind === 'ancestor' || kind === 'descendant') {
          activePaths.push(`<path class="lw-matrix-edge is-${kind}" d="${d}"/>`);
          activeDots.push(
            `<circle class="lw-matrix-dot is-${kind}" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="2.2"/>`,
            `<circle class="lw-matrix-dot is-${kind}" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="2.2"/>`
          );
        } else {
          basePaths.push(`<path class="lw-matrix-edge is-${kind}" d="${d}"/>`);
        }
      }
    }

    svg.innerHTML = basePaths.join('') + activePaths.join('') + activeDots.join('');
  };

  const syncMobileSelection = () => {
    resultsEl.querySelectorAll('.lw-arch-head[data-entity-id], .lw-arch-pill[data-entity-id]').forEach((el) => {
      el.classList.toggle('is-selected', Boolean(activeSelectedId) && el.getAttribute('data-entity-id') === activeSelectedId);
    });
  };

  let redrawRaf = 0;
  const scheduleRedrawAll = () => {
    syncMobileSelection();
    if (redrawRaf) cancelAnimationFrame(redrawRaf);
    redrawRaf = requestAnimationFrame(() => {
      redrawRaf = 0;
      resultsEl.querySelectorAll('.lw-matrix-stage').forEach(drawStageConnectors);
    });
  };

  const scrollMatricesToEdge = (edge, behavior = 'auto') => {
    resultsEl.querySelectorAll('.lw-matrix-scroll').forEach((scrollEl) => {
      const target = edge === 'right' ? Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth) : 0;
      if (behavior === 'smooth' && typeof scrollEl.scrollTo === 'function') {
        scrollEl.scrollTo({ left: target, behavior: 'smooth' });
      } else {
        scrollEl.scrollLeft = target;
      }
    });
  };

  const applyDefaultMatrixScroll = (mode) => {
    if (!mode || mode === 'none') return;
    const isMobile = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
    if (isMobile) return;

    if (mode === 'init' && activeSelectedId) {
      const selHero = store.heroById.get(activeSelectedId);
      if (selHero && selHero.tier <= 5) {
        const card = resultsEl.querySelector(`.lw-matrix-card[data-entity-id="${CSS.escape(activeSelectedId)}"]`);
        const scrollEl = card?.closest('.lw-matrix-scroll');
        if (card && scrollEl) {
          const cardRect = card.getBoundingClientRect();
          const scrollRect = scrollEl.getBoundingClientRect();
          const targetLeft =
            scrollEl.scrollLeft + (cardRect.left - scrollRect.left) - (scrollRect.width - cardRect.width) / 2;
          scrollEl.scrollLeft = Math.max(0, Math.min(targetLeft, scrollEl.scrollWidth - scrollEl.clientWidth));
          return;
        }
      }
    }

    scrollMatricesToEdge('right', 'auto');
  };

  const paintHiddenBranch = () => {
    const unlocked = isSpoilerUnlocked();
    toolbarEl.hidden = true;
    hiddenTabIcon.innerHTML = unlocked ? UNLOCK_SVG : LOCK_SVG;

    const q = classState.hiddenQ.trim().toLowerCase();
    const list = store.hiddenHeroes.filter((h) => {
      if (!q) return true;
      if (store.hiddenSearch.get(h.id).includes(q)) return true;
      return unlocked && store.hiddenSpoilerSearch.get(h.id).includes(q);
    });

    metaEl.innerHTML = unlocked
      ? `<span>Showing <strong>${list.length}</strong> of ${store.hiddenHeroes.length} Hidden Heroes · <span class="lw-gold-text">Unlock Conditions Revealed</span></span>`
      : SPOILER_UNLOCK_UI_HIDDEN
        ? `<span>Showing <strong>${list.length}</strong> of ${store.hiddenHeroes.length} Hidden Heroes</span>`
        : `<span>Showing <strong>${list.length}</strong> of ${store.hiddenHeroes.length} Hidden Heroes · Exact unlock conditions hidden</span>`;

    const bannerHtml = unlocked
      ? `
        <div class="lw-spoiler-banner is-unlocked">
          <div class="lw-spoiler-copy">
            <span class="lw-spoiler-icon">${UNLOCK_SVG}</span>
            <div>
              <div class="lw-spoiler-title">Unlock Conditions Revealed</div>
              <div class="lw-muted-note">Exact code-verified unlock conditions and area/enemy links are visible for this session.</div>
            </div>
          </div>
          <div class="lw-spoiler-actions">
            <input type="search" id="lw-hidden-q" class="lw-input" placeholder="Search hidden heroes, areas, traits…" value="${esc(classState.hiddenQ)}" aria-label="Search hidden heroes">
            <button type="button" class="lw-tool-btn is-lock" id="lw-lock-spoilers">Lock Spoilers</button>
          </div>
        </div>`
      : `
        <div class="lw-spoiler-banner${SPOILER_UNLOCK_UI_HIDDEN ? ' is-search-only' : ''}">
          <div class="lw-spoiler-copy"${SPOILER_UNLOCK_UI_HIDDEN ? ' hidden' : ''}>
            <span class="lw-spoiler-icon"${SPOILER_UNLOCK_UI_HIDDEN ? ' hidden' : ''}>${LOCK_SVG}</span>
            <div>
              <div class="lw-spoiler-title">Unlock Conditions Hidden</div>
              <div class="lw-muted-note">All Hidden Hero names, stats, traits, equipment rules, skills, and Plus1–Plus5 ascensions are shown below. Only exact unlock conditions stay hidden until unlocked for this session.</div>
            </div>
          </div>
          <div class="lw-spoiler-actions">
            <input type="search" id="lw-hidden-q" class="lw-input${SPOILER_UNLOCK_UI_HIDDEN ? ' lw-input-grow' : ''}" placeholder="Search hidden heroes, traits, skills…" value="${esc(classState.hiddenQ)}" aria-label="Search hidden heroes">
            <form class="lw-spoiler-form" id="lw-unlock-form" autocomplete="off"${SPOILER_UNLOCK_UI_HIDDEN ? ' hidden' : ''}>
              <input type="password" id="lw-spoiler-input" class="lw-input" placeholder="Enter unlock phrase…" autocomplete="off" aria-label="Spoiler unlock phrase">
              <button type="submit" class="lw-unlock-btn" id="lw-unlock-submit">Unlock</button>
            </form>
          </div>
          ${gateError ? `<div class="lw-spoiler-error" role="alert">${esc(gateError)}</div>` : ''}
        </div>`;

    const cardsHtml = list.length
      ? `<div class="lw-hidden-grid">${list
          .map((hh, idx) => renderHiddenCard(hh, idx + 1, store, unlocked, activeSelectedId))
          .join('')}</div>`
      : `<div class="lw-empty-state">No Hidden Heroes match your search.</div>`;

    resultsEl.innerHTML = bannerHtml + cardsHtml;

    const form = resultsEl.querySelector('#lw-unlock-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = resultsEl.querySelector('#lw-spoiler-input')?.value || '';
        if (tryUnlockSpoilers(val)) {
          gateError = '';
          paintHiddenBranch();
          if (onSpoilerChange) onSpoilerChange();
        } else {
          gateError = 'Incorrect phrase. Spoilers remain locked.';
          paintHiddenBranch();
          resultsEl.querySelector('#lw-spoiler-input')?.focus();
        }
      });
    }

    const lockBtn = resultsEl.querySelector('#lw-lock-spoilers');
    if (lockBtn) {
      lockBtn.addEventListener('click', () => {
        lockSpoilers();
        classState.hiddenQ = '';
        gateError = '';
        paintHiddenBranch();
        if (onSpoilerChange) onSpoilerChange();
      });
    }

    const hq = resultsEl.querySelector('#lw-hidden-q');
    if (hq) {
      hq.addEventListener('input', () => {
        classState.hiddenQ = hq.value;
        const pos = hq.selectionStart;
        paintHiddenBranch();
        const nextHq = resultsEl.querySelector('#lw-hidden-q');
        if (nextHq) {
          nextHq.focus();
          nextHq.setSelectionRange(pos, pos);
        }
      });
    }
  };

  const paint = (scrollMode = 'none') => {
    branchesEl.querySelectorAll('[data-branch]').forEach((btn) => {
      const active = btn.getAttribute('data-branch') === classState.branch;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    hiddenTabIcon.innerHTML = isSpoilerUnlocked() ? UNLOCK_SVG : LOCK_SVG;

    if (classState.branch === 'HIDDEN') {
      paintHiddenBranch();
      return;
    }

    toolbarEl.hidden = false;
    t910Btn.classList.toggle('is-active', classState.t910Only);
    t910Btn.setAttribute('aria-pressed', String(classState.t910Only));
    runeBtn.classList.toggle('is-active', classState.runeOnly);
    runeBtn.setAttribute('aria-pressed', String(classState.runeOnly));
    qInput.placeholder = searchPlaceholder();

    const q = classState.q.trim().toLowerCase();
    const minTier = classState.t910Only ? 9 : 1;
    const isFiltering = Boolean(q) || classState.runeOnly || classState.t910Only;
    const visBranches = getVisibleBranches();

    // Determine direct matches + ancestor keep-visible set so lineage stays intact
    const matchIds = new Set();
    const visibleIds = new Set();
    const scopeHeroes = store.heroes.filter((h) => visBranches.includes(h.branch));

    for (const h of scopeHeroes) {
      let ok = true;
      if (classState.t910Only && h.tier < 9) ok = false;
      if (ok && classState.runeOnly && h.promotionType !== 'PromotionRune') ok = false;
      if (ok && q && !store.heroSearch.get(h.id).includes(q)) ok = false;
      if (ok) {
        matchIds.add(h.id);
        visibleIds.add(h.id);
        for (const anc of store.getHeroAncestors(h.id)) {
          const ancHero = store.heroById.get(anc);
          if (ancHero && ancHero.tier >= minTier) visibleIds.add(anc);
        }
      }
    }

    const totalInScope = scopeHeroes.length;
    metaEl.innerHTML = `
      <span>${
        isFiltering
          ? `Showing <strong>${matchIds.size}</strong> matching ${matchIds.size === 1 ? 'class' : 'classes'}${visibleIds.size > matchIds.size ? ` (${visibleIds.size} with lineage)` : ''} in ${classState.branch === 'ALL' ? 'all branches' : esc(classState.branch)}`
          : `Showing <strong>${totalInScope}</strong> ${totalInScope === 1 ? 'class' : 'classes'} · ${classState.branch === 'ALL' ? 'All 5 branches' : `${esc(classState.branch)} tier matrix`} · <span class="lw-matrix-hint">Hover or select any class to trace lineage</span>`
      }</span>
      ${isFiltering ? `<button type="button" class="lw-btn-link" id="lw-class-reset">Reset filters</button>` : ''}
    `;
    metaEl.querySelector('#lw-class-reset')?.addEventListener('click', () => {
      classState.runeOnly = false;
      classState.t910Only = false;
      classState.q = '';
      qInput.value = '';
      paint();
    });

    if (isFiltering && matchIds.size === 0) {
      resultsEl.innerHTML = `<div class="lw-empty-state">No classes match your current filter in ${classState.branch === 'ALL' ? 'any branch' : esc(classState.branch)}.</div>`;
      return;
    }

    const sectionsHtml = [];
    for (const b of visBranches) {
      const tierCols = getBranchTierColumns(b, visibleIds, minTier);
      if (!tierCols.length) continue;
      const archLines = getBranchArchetypeLines(b, visibleIds, minTier);
      const rootHero = store.branchRootHero.get(b);
      const branchMatchCount = store.heroes.filter((h) => h.branch === b && matchIds.has(h.id)).length;
      const branchTotal = store.branchCounts.get(b) || 0;
      sectionsHtml.push(`
        <section class="lw-matrix-section" data-branch-section="${esc(b)}">
          ${
            classState.branch === 'ALL'
              ? `
            <div class="lw-tier-head">
              <span class="lw-tier-title">${esc(b)}</span>
              <span class="lw-tier-note">${
                isFiltering ? `${branchMatchCount} matching · ${branchTotal} total` : `${branchTotal} classes`
              }${rootHero ? ` · starts at ${esc(rootHero.name)}` : ''}</span>
            </div>`
              : ''
          }
          <div class="lw-matrix-scroll">
            <div class="lw-matrix-stage${classState.t910Only ? ' is-t910-only' : ''}" data-branch-stage="${esc(b)}">
              <svg class="lw-matrix-svg" aria-hidden="true"></svg>
              <div class="lw-matrix-grid">
                ${tierCols
                  .map(([tier, heroes]) => {
                    const isT10Col = tier === 10;
                    return `
                      <div class="lw-matrix-col${isT10Col ? ' is-t10-col' : ''}" data-tier="${tier}">
                        <div class="lw-matrix-col-head">
                          <span class="lw-matrix-col-tier">${isT10Col ? 'T10' : `T${tier}`}</span>
                          <span class="lw-matrix-col-count">${heroes.length}</span>
                        </div>
                        <div class="lw-matrix-col-body">
                          ${heroes
                            .map((h) =>
                              renderMatrixCard(h, store, {
                                selectedId: activeSelectedId,
                                matchIds,
                                isFiltering: Boolean(q) || classState.runeOnly,
                              })
                            )
                            .join('')}
                        </div>
                      </div>`;
                  })
                  .join('')}
              </div>
            </div>
          </div>
          <div class="lw-arch-cards" data-branch-mobile="${esc(b)}">
            ${archLines
              .map((line) =>
                renderArchetypeCard(line, store, {
                  selectedId: activeSelectedId,
                  matchIds,
                  isFiltering: Boolean(q) || classState.runeOnly,
                })
              )
              .join('')}
          </div>
        </section>`);
    }

    // Graceful fallback if any unlinked branch nodes exist
    const unlinkedVisible = (store.unlinkedHeroes || []).filter((h) => visibleIds.has(h.id) && h.tier >= minTier);
    if (unlinkedVisible.length) {
      sectionsHtml.push(`
        <section class="lw-matrix-section">
          <div class="lw-tier-head">
            <span class="lw-tier-title">Unlinked</span>
            <span class="lw-tier-note">${unlinkedVisible.length} ${unlinkedVisible.length === 1 ? 'unit' : 'units'}</span>
          </div>
          <div class="lw-matrix-scroll">
            <div class="lw-matrix-stage">
              <svg class="lw-matrix-svg" aria-hidden="true"></svg>
              <div class="lw-matrix-grid">
                <div class="lw-matrix-col">
                  <div class="lw-matrix-col-body">
                    ${unlinkedVisible
                      .map((h) =>
                        renderMatrixCard(h, store, {
                          selectedId: activeSelectedId,
                          matchIds,
                          isFiltering: Boolean(q) || classState.runeOnly,
                        })
                      )
                      .join('')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>`);
    }

    resultsEl.innerHTML = sectionsHtml.join('');
    applyDefaultMatrixScroll(scrollMode);
    scheduleRedrawAll();
  };

  branchesEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-branch]');
    if (!btn) return;
    const nextBranch = btn.getAttribute('data-branch');
    classState.branch = nextBranch;
    hoveredHeroId = null;
    if (nextBranch === 'HIDDEN' && window.location.hash !== '#/hidden') {
      window.location.hash = '#/hidden';
      return;
    }
    if (nextBranch !== 'HIDDEN' && window.location.hash.startsWith('#/hidden')) {
      window.location.hash = '#/classes';
      return;
    }
    paint('right');
  });

  qInput.addEventListener('input', () => {
    classState.q = qInput.value;
    paint();
  });

  t910Btn.addEventListener('click', () => {
    classState.t910Only = !classState.t910Only;
    paint(classState.t910Only ? 'none' : 'right');
  });

  runeBtn.addEventListener('click', () => {
    classState.runeOnly = !classState.runeOnly;
    paint();
  });

  jumpT1Btn?.addEventListener('click', () => {
    scrollMatricesToEdge('left', 'smooth');
  });

  jumpT10Btn?.addEventListener('click', () => {
    scrollMatricesToEdge('right', 'smooth');
  });

  // Dynamic hover & keyboard focus lineage highlighting
  resultsEl.addEventListener('pointerover', (e) => {
    const card = e.target.closest('.lw-matrix-card[data-entity-id]');
    if (!card) return;
    const id = card.getAttribute('data-entity-id');
    if (id === hoveredHeroId) return;
    hoveredHeroId = id;
    const stage = card.closest('.lw-matrix-stage');
    if (stage) drawStageConnectors(stage);
  });

  resultsEl.addEventListener('pointerout', (e) => {
    const card = e.target.closest('.lw-matrix-card[data-entity-id]');
    if (!card) return;
    const nextCard = e.relatedTarget?.closest?.('.lw-matrix-card[data-entity-id]');
    if (nextCard) return;
    hoveredHeroId = null;
    const stage = card.closest('.lw-matrix-stage');
    if (stage) drawStageConnectors(stage);
  });

  resultsEl.addEventListener('focusin', (e) => {
    const card = e.target.closest('.lw-matrix-card[data-entity-id]');
    if (!card) return;
    hoveredHeroId = card.getAttribute('data-entity-id');
    const stage = card.closest('.lw-matrix-stage');
    if (stage) drawStageConnectors(stage);
  });

  resultsEl.addEventListener('focusout', (e) => {
    const card = e.target.closest('.lw-matrix-card[data-entity-id]');
    if (!card) return;
    if (e.relatedTarget?.closest?.('.lw-matrix-card[data-entity-id]')) return;
    hoveredHeroId = null;
    const stage = card.closest('.lw-matrix-stage');
    if (stage) drawStageConnectors(stage);
  });

  if (typeof ResizeObserver !== 'undefined') {
    classMatrixResizeObserver = new ResizeObserver(() => {
      scheduleRedrawAll();
    });
    classMatrixResizeObserver.observe(resultsEl);
  }

  classViewApi = {
    clearSelection() {
      if (!activeSelectedId) return;
      activeSelectedId = null;
      scheduleRedrawAll();
    },
    setSelectedAndReveal(heroId, pulse) {
      const h = store.heroById.get(heroId);
      if (!h) return;
      activeSelectedId = heroId;
      hoveredHeroId = null;
      let needsPaint = false;
      if (classState.branch !== 'ALL' && classState.branch !== h.branch) {
        classState.branch = h.branch;
        needsPaint = true;
      }
      if (classState.t910Only && h.tier < 9) {
        classState.t910Only = false;
        needsPaint = true;
      }
      if (needsPaint) {
        paint();
      }
      const isMobile = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
      const findTarget = () =>
        isMobile
          ? resultsEl.querySelector(`.lw-arch-pill[data-entity-id="${CSS.escape(heroId)}"], .lw-arch-head[data-entity-id="${CSS.escape(heroId)}"]`)
          : resultsEl.querySelector(`.lw-matrix-card[data-entity-id="${CSS.escape(heroId)}"]`);
      let card = findTarget();
      if (!card && (classState.q || classState.runeOnly || classState.t910Only)) {
        classState.q = '';
        classState.runeOnly = false;
        classState.t910Only = false;
        qInput.value = '';
        paint();
        card = findTarget();
      }
      scheduleRedrawAll();
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        if (pulse) {
          card.classList.remove('is-target-flash');
          void card.offsetWidth;
          card.classList.add('is-target-flash');
        }
      }
    },
  };

  paint('init');
}

export function focusHeroInClassesTree(mainEl, store, heroId, { pulse = true } = {}) {
  if (!mainEl.querySelector('[data-view="classes"]')) return;
  if (classViewApi) {
    classViewApi.setSelectedAndReveal(heroId, pulse);
  }
}

function buildHeroSkillTooltip(h, isT10) {
  const parts = [`${h.name} (T${h.tier}${isT10 ? ' Rune' : ''})`];
  if (h.activeSkill?.name) parts.push(`Active: ${h.activeSkill.name}`);
  const passives = h.passiveSkills || [];
  if (passives.length) parts.push(`Passive: ${passives.map((p) => p.name).join(', ')}`);
  return parts.join('\n');
}

function renderCompactSkillBadges(h, { maxPassives = 1, compact = true } = {}) {
  const pills = [];
  const compactCls = compact ? ' is-compact' : '';
  if (h.activeSkill?.name) {
    pills.push(
      `<span class="lw-skill-pill is-active${compactCls}" title="Active: ${esc(h.activeSkill.name)}"><span class="lw-skill-dot"></span><span class="lw-skill-label">${esc(h.activeSkill.name)}</span></span>`
    );
  }
  const passives = h.passiveSkills || [];
  const shownPassives = maxPassives > 0 ? passives.slice(0, maxPassives) : passives;
  const extraCount = passives.length - shownPassives.length;
  for (let i = 0; i < shownPassives.length; i += 1) {
    const p = shownPassives[i];
    const isLast = i === shownPassives.length - 1;
    const moreBadge = isLast && extraCount > 0 ? `<span class="lw-skill-more">+${extraCount}</span>` : '';
    pills.push(
      `<span class="lw-skill-pill is-passive${compactCls}" title="Passive: ${esc(p.name)}"><span class="lw-skill-dot"></span><span class="lw-skill-label">${esc(p.name)}</span>${moreBadge}</span>`
    );
  }
  return pills.join('');
}

function renderMatrixCard(h, store, ctx) {
  const isT10 = h.tier === 10 || h.promotionType === 'PromotionRune';
  const isSel = h.id === ctx.selectedId;
  const isAncestorOnly = ctx.isFiltering && !ctx.matchIds.has(h.id);
  const tooltip = buildHeroSkillTooltip(h, isT10);
  const skillsHtml = renderCompactSkillBadges(h, { maxPassives: 1, compact: true });
  const cardClasses = [
    'lw-matrix-card',
    isT10 ? 'is-t10' : '',
    isSel ? 'is-selected' : '',
    isAncestorOnly ? 'is-ancestor-only' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return `
    <a class="${cardClasses}" href="#/classes/${encodeURIComponent(h.id)}" data-entity-id="${esc(h.id)}" data-tier="${h.tier}" title="${esc(tooltip)}">
      <div class="lw-matrix-card-top">
        <span class="lw-sprite-well is-matrix">
          <img class="lw-sprite" src="${esc(h.sprite)}" alt="${esc(h.name)}" loading="lazy">
        </span>
        <div class="lw-matrix-card-title">
          <span class="lw-matrix-card-name">${esc(h.name)}</span>
          ${isT10 ? `<span class="lw-matrix-rune-tag">Rune</span>` : ''}
        </div>
      </div>
      ${skillsHtml ? `<div class="lw-matrix-skills">${skillsHtml}</div>` : ''}
    </a>`;
}

function renderArchetypeCard(line, store, ctx) {
  const endHero = line[line.length - 1];
  const isT10 = endHero.tier === 10 || endHero.promotionType === 'PromotionRune';
  const parentId = (endHero.promotesFrom || [])[0];
  const parentHero = parentId ? store.heroById.get(parentId) : null;
  const headSelected = endHero.id === ctx.selectedId;
  const headTooltip = buildHeroSkillTooltip(endHero, isT10);
  const skillsHtml = renderCompactSkillBadges(endHero, { maxPassives: 0, compact: false });

  return `
    <article class="lw-arch-card${isT10 ? ' is-t10' : ''}">
      <a class="lw-arch-head${headSelected ? ' is-selected' : ''}" href="#/classes/${encodeURIComponent(endHero.id)}" data-entity-id="${esc(endHero.id)}" title="${esc(headTooltip)}">
        <span class="lw-sprite-well is-arch">
          <img class="lw-sprite" src="${esc(endHero.sprite)}" alt="${esc(endHero.name)}" loading="lazy">
        </span>
        <div class="lw-arch-head-info">
          <div class="lw-arch-title-row">
            <span class="lw-arch-name">${esc(endHero.name)}</span>
            <span class="lw-tier-badge${isT10 ? ' is-t10' : ''}">${isT10 ? 'T10 Rune' : `T${endHero.tier}`}</span>
          </div>
          <div class="lw-arch-sub">
            ${parentHero ? `T${parentHero.tier} ${esc(parentHero.name)} → T${endHero.tier}` : `${esc(endHero.branch)} · T${endHero.tier}`}
          </div>
        </div>
      </a>
      ${skillsHtml ? `<div class="lw-arch-skills">${skillsHtml}</div>` : ''}
      <div class="lw-arch-lineage" aria-label="${esc(endHero.name)} promotion lineage">
        ${line
          .map((step) => {
            const stepT10 = step.tier === 10 || step.promotionType === 'PromotionRune';
            const stepSel = step.id === ctx.selectedId;
            const stepMatch = ctx.isFiltering && ctx.matchIds.has(step.id);
            const stepAncOnly = ctx.isFiltering && !ctx.matchIds.has(step.id);
            const cls = [
              'lw-arch-pill',
              stepT10 ? 'is-t10' : '',
              stepSel ? 'is-selected' : '',
              stepMatch ? 'is-match' : '',
              stepAncOnly ? 'is-ancestor-only' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return `
              <a class="${cls}" href="#/classes/${encodeURIComponent(step.id)}" data-entity-id="${esc(step.id)}" data-tier="${step.tier}" title="${esc(buildHeroSkillTooltip(step, stepT10))}">
                <span class="lw-arch-pill-tier">T${step.tier}</span>
                <span class="lw-arch-pill-name">${esc(step.name)}</span>
              </a>`;
          })
          .join('')}
      </div>
    </article>`;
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
    </div>
  `;
}

function renderHiddenCard(hh, num, store, unlocked, selectedId) {
  const isSel = hh.id === selectedId;
  const dg = store.dungeonByName.get(hh.area);
  const traits = hh.traits || {};
  const passives = hh.passiveSkills || [];
  const areaHref = unlocked && dg && hh.enemyId
    ? `#/areas/${encodeURIComponent(dg.id)}?enemy=${encodeURIComponent(hh.enemyId)}`
    : unlocked && dg
      ? `#/areas/${encodeURIComponent(dg.id)}`
      : null;

  const unlockSectionHtml = unlocked
    ? `<div class="lw-hidden-unlock">${esc(hh.unlockCondition || hh.clue || '')}</div>`
    : `
      <div class="lw-hidden-clue">
        <span class="lw-hidden-clue-label">Clue</span>
        <p class="lw-hidden-clue-text">${esc(hh.clue || 'No clue recorded.')}</p>
        <div class="lw-unlock-locked-note"${SPOILER_UNLOCK_UI_HIDDEN ? ' hidden' : ''}>Exact unlock condition is hidden — enter unlock phrase above to reveal.</div>
      </div>`;

  return `
    <a class="lw-hidden-card ${unlocked ? 'is-unlocked' : 'is-locked'}${isSel ? ' is-selected' : ''}" href="#/hidden/${encodeURIComponent(hh.id)}" data-entity-id="${esc(hh.id)}">
      <div class="lw-hidden-top">
        <span class="lw-sprite-well is-lg">
          <img class="lw-sprite" src="${esc(hh.sprite)}" alt="${esc(hh.name)}" loading="lazy">
        </span>
        <div class="lw-card-body">
          <div class="lw-card-tags">
            <span class="lw-badge lw-badge-gold">Hidden Hero</span>
            <span class="lw-badge lw-badge-ultra">+1..+5</span>
          </div>
          <div class="lw-card-title" style="font-size:15px;margin-top:2px">${esc(hh.name)}</div>
          <div class="lw-card-sub">${esc(hh.achievementTitle || '')}</div>
        </div>
      </div>
      ${unlockSectionHtml}
      <div class="lw-card-tags">
        ${areaHref ? `<span class="lw-badge lw-badge-raid">${esc(hh.area)}</span>` : ''}
        ${traits.common ? `<span class="lw-badge lw-badge-muted">${esc(humanizeKey(traits.common.toLowerCase()))}</span>` : ''}
        ${traits.rare ? `<span class="lw-badge lw-badge-epic">${esc(humanizeKey(traits.rare.toLowerCase()))}</span>` : ''}
      </div>
      <div class="lw-tree-skills">
        ${hh.activeSkill?.name ? `<span class="lw-skill-pill is-active"><span class="lw-skill-dot" aria-hidden="true"></span>${esc(hh.activeSkill.name)}</span>` : ''}
        ${passives.map((p) => `<span class="lw-skill-pill is-passive"><span class="lw-skill-dot" aria-hidden="true"></span>${esc(p.name)}</span>`).join('')}
      </div>
    </a>`;
}

export function renderHiddenHeroDetail(store, hiddenId) {
  const hh = store.hiddenById.get(hiddenId);
  if (!hh) return '';
  const unlocked = isSpoilerUnlocked();

  const bs = hh.baseStats || {};
  const sg = hh.statGrowth || {};
  const eq = hh.equipmentRules || {};
  const traits = hh.traits || {};
  const ascensions = sg.ascensions || [];
  const dg = store.dungeonByName.get(hh.area);
  const en = hh.enemyId ? store.enemyById.get(hh.enemyId) : null;
  const enemyHref = unlocked && dg && hh.enemyId
    ? `#/areas/${encodeURIComponent(dg.id)}?enemy=${encodeURIComponent(hh.enemyId)}`
    : unlocked && dg
      ? `#/areas/${encodeURIComponent(dg.id)}`
      : null;

  const statRows = [
    ['Max HP', bs.maxHp],
    ['Constitution', bs.constitution],
    ['Dexterity', bs.dexterity],
    ['Intelligence', bs.intelligence],
    ['Defense', bs.defense],
    ['Magic Def', bs.magicDefense],
    ['Base Max Lv', sg.baseMaxLevel ?? bs.maxLevel],
    ['Max Ascended Lv', sg.maxAscendedLevel],
    ['HP / Level', sg.hpPerLevel],
    ['Attrs / Rank', sg.attributesPerRank],
  ].filter(([, v]) => v !== null && v !== undefined);

  const scalingParts = [];
  if (bs.attackConScaling) scalingParts.push(`CON ×${bs.attackConScaling}`);
  if (bs.attackDexScaling) scalingParts.push(`DEX ×${bs.attackDexScaling}`);
  if (bs.attackIntScaling) scalingParts.push(`INT ×${bs.attackIntScaling}`);

  const unlockCalloutHtml = unlocked
    ? `
      <div class="lw-callout">
        <div class="lw-callout-title">Unlock Condition</div>
        <div class="lw-callout-text">${esc(hh.unlockCondition || '')}</div>
        ${hh.clue ? `<div class="lw-muted-note">Clue: ${esc(hh.clue)}</div>` : ''}
        ${
          enemyHref
            ? `
          <a class="lw-link-row" href="${enemyHref}">
            <span class="lw-sprite-well is-sm">${en?.sprite ? `<img class="lw-sprite" src="${esc(en.sprite)}" alt="">` : ''}</span>
            <span class="lw-link-row-main">
              <div class="lw-link-row-title">${esc(en?.name || hh.enemyId)}</div>
              <div class="lw-link-row-sub">${esc(hh.area)}</div>
            </span>
            <span class="lw-link-row-end">View Area →</span>
          </a>`
            : ''
        }
      </div>`
    : `
      <div class="lw-callout lw-callout-locked">
        <div class="lw-callout-title">Unlock Clue</div>
        <div class="lw-callout-text">${esc(hh.clue || 'No clue recorded.')}</div>
        <div class="lw-unlock-locked-note"${SPOILER_UNLOCK_UI_HIDDEN ? ' hidden' : ''}>Exact unlock condition is hidden — enter unlock phrase above to reveal.</div>
      </div>`;

  return `
    <div class="lw-drawer-head">
      <span class="lw-drawer-kicker">Hidden Hero${unlocked ? ' · Unlock Revealed' : ''}</span>
      <button type="button" class="lw-drawer-close" data-drawer-close aria-label="Close detail">&times;</button>
    </div>
    <div class="lw-drawer-body">
      <div class="lw-detail-hero">
        <span class="lw-sprite-well is-lg">
          <img class="lw-sprite" src="${esc(hh.sprite)}" alt="${esc(hh.name)}">
        </span>
        <div>
          <h2 class="lw-detail-title">${esc(hh.name)}</h2>
          <div class="lw-muted-note" style="margin-top:2px">${esc(hh.achievementTitle || '')}</div>
          <div class="lw-card-tags" style="margin-top:6px">
            <span class="lw-badge lw-badge-gold">Hidden Hero</span>
            ${sg.potionDrinkerType ? `<span class="lw-badge lw-badge-muted">${esc(humanizeKey(sg.potionDrinkerType.toLowerCase()))}</span>` : ''}
          </div>
        </div>
      </div>

      ${hh.note ? `<p class="lw-detail-desc">${esc(hh.note)}</p>` : ''}

      ${unlockCalloutHtml}

      ${
        hh.activeSkill || (hh.passiveSkills && hh.passiveSkills.length)
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Skills</div>
          ${
            hh.activeSkill
              ? `
            <div class="lw-skill-box">
              <div class="lw-skill-name">Active · ${esc(hh.activeSkill.name)}</div>
              <div class="lw-skill-desc">${esc(hh.activeSkill.description || '')}</div>
            </div>`
              : ''
          }
          ${(hh.passiveSkills || [])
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

      ${
        traits.common || traits.rare
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Fixed Traits</div>
          <div class="lw-stat-grid">
            ${traits.common ? `<div class="lw-stat-box"><span>Common</span><strong>${esc(humanizeKey(traits.common.toLowerCase()))}</strong></div>` : ''}
            ${traits.rare ? `<div class="lw-stat-box"><span>Rare</span><strong>${esc(humanizeKey(traits.rare.toLowerCase()))}</strong></div>` : ''}
          </div>
        </div>`
          : ''
      }

      ${
        ascensions.length
          ? `
        <div class="lw-detail-block">
          <div class="lw-detail-label">Ascension Upgrades (Plus1 – Plus${ascensions.length})</div>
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
    criticalChance: 'CRIT',
    criticalDamage: 'CRIT DMG',
    flatDodgeChance: 'DODGE',
    lifesteal: 'LIFESTEAL',
    immunityToStatus: 'STATUS IMM',
    healingModifier: 'HEALING',
    bonusExperience: 'BONUS XP',
    feedPower: 'FEED',
    gemPrice: 'GEMS',
    counterattack: 'COUNTER',
    alwaysHits: 'ALWAYS HITS',
    threat: 'THREAT',
    initiative: 'INIT',
    regeneration: 'REGEN',
    manaRegen: 'MANA REGEN',
    attackSpeed: 'ATK SPD',
    forcesMagic: 'MAGIC ATK',
  };
  return map[key] || humanizeKey(key);
}

/* ==========================================================================
   2. ITEMS & RECIPES
   ========================================================================== */

export function renderItemsView(mainEl, store, selectedId) {
  activeItemSelectedId = selectedId || null;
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

        <div class="lw-control-row lw-subcat-row" id="lw-item-subcats-row" hidden>
          <div class="lw-chip-group" id="lw-item-subcats" role="group" aria-label="Sub-category filter"></div>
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
  const subcatsRow = mainEl.querySelector('#lw-item-subcats-row');
  const subcatsEl = mainEl.querySelector('#lw-item-subcats');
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
    const slotCounts = new Map();
    for (const i of slotPool) {
      if (i.slot) slotCounts.set(i.slot, (slotCounts.get(i.slot) || 0) + 1);
    }
    const slots = [...slotCounts.keys()].sort();
    if (itemState.slot !== 'ALL' && !slotCounts.has(itemState.slot)) {
      itemState.slot = 'ALL';
    }

    const preferredOrder = INLINE_SUBCAT_ORDERS[itemState.category];
    if (preferredOrder && slots.length > 1) {
      const ordered = [
        ...preferredOrder.filter((s) => slotCounts.has(s)),
        ...slots.filter((s) => !preferredOrder.includes(s)),
      ];
      subcatsEl.innerHTML =
        `<span class="lw-muted-note lw-subcat-label">${esc(itemState.category)} type:</span>` +
        `<button type="button" class="lw-chip lw-chip-sub" data-slot="ALL">All <span class="lw-chip-n">${slotPool.length}</span></button>` +
        ordered
          .map(
            (s) =>
              `<button type="button" class="lw-chip lw-chip-sub" data-slot="${esc(s)}">${esc(s)} <span class="lw-chip-n">${slotCounts.get(s)}</span></button>`
          )
          .join('');
      subcatsRow.hidden = false;
      slotSel.hidden = true;
    } else {
      subcatsRow.hidden = true;
      subcatsEl.innerHTML = '';
      slotSel.hidden = slots.length <= 1;
    }

    slotSel.innerHTML =
      `<option value="ALL">All Slots (${slots.length})</option>` +
      slots.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
    slotSel.value = itemState.slot;
  };

  const paint = () => {
    modeEl.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-mode') === itemState.mode));
    catsEl.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-cat') === itemState.category));
    subcatsEl.querySelectorAll('[data-slot]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-slot') === itemState.slot));

    const q = itemState.q.trim().toLowerCase();
    const hasFilters =
      itemState.category !== 'ALL' ||
      itemState.slot !== 'ALL' ||
      itemState.rarity !== 'ALL' ||
      Boolean(q);

    if (itemState.mode === 'items') {
      const pool = getPool();
      const filtered = pool
        .filter((i) => {
          if (itemState.category !== 'ALL' && i.category !== itemState.category) return false;
          if (itemState.slot !== 'ALL' && i.slot !== itemState.slot) return false;
          if (itemState.rarity !== 'ALL' && i.rarity !== itemState.rarity) return false;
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

      resultsEl.innerHTML = `<div class="lw-grid is-items">${filtered.map((i) => renderItemCard(i, activeItemSelectedId)).join('')}</div>`;
    } else {
      const filtered = store.recipes
        .filter((r) => {
          const out = store.itemById.get(r.outputItemId);
          if (!itemState.showHidden && isHiddenDefaultItem(out)) return false;
          if (itemState.category !== 'ALL' && out?.category !== itemState.category) return false;
          if (itemState.slot !== 'ALL' && out?.slot !== itemState.slot) return false;
          if (itemState.rarity !== 'ALL' && out?.rarity !== itemState.rarity) return false;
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

      resultsEl.innerHTML = `<div class="lw-recipe-list">${filtered.map((r) => renderRecipeCard(r, store, activeItemSelectedId)).join('')}</div>`;
    }
  };

  const resetFilters = () => {
    itemState.category = 'ALL';
    itemState.slot = 'ALL';
    itemState.rarity = 'ALL';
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

  subcatsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-slot]');
    if (!btn) return;
    itemState.slot = btn.getAttribute('data-slot');
    slotSel.value = itemState.slot;
    paint();
  });

  rebuildCategoryAndSlot();
  paint();
}

function renderItemCard(item, selectedId) {
  const isUltra = item.rarity === 'Ultra Rare';
  const sub = [item.category, item.slot && item.slot !== item.category ? item.slot : null]
    .filter(Boolean)
    .join(' · ');

  const statPills = Object.entries(item.stats || {})
    .filter(([, v]) => v !== null && v !== undefined && v !== false)
    .map(([k, v]) => {
      const label = shortStatLabel(k);
      if (v === true) {
        return `<span class="lw-item-stat"><span class="lw-item-stat-k">${esc(label)}</span></span>`;
      }
      return `<span class="lw-item-stat"><span class="lw-item-stat-k">${esc(label)}</span> <strong>${esc(formatStatValue(k, v))}</strong></span>`;
    })
    .join('');

  const effects = (item.effects || [])
    .map((e) => String(e ?? '').trim())
    .filter((e) => e && !/^(none|n\/a|-|—)$/i.test(e));
  const effectText = effects.join(' · ');

  return `
    <a class="lw-card lw-item-card${selectedId === item.id ? ' is-selected' : ''}" href="#/items/${encodeURIComponent(item.id)}" data-entity-id="${esc(item.id)}">
      <span class="lw-sprite-well">
        <img class="lw-sprite" src="${esc(item.sprite)}" alt="${esc(item.name)}" loading="lazy">
      </span>
      <span class="lw-card-body">
        <span class="lw-item-head">
          <span class="lw-card-title">${esc(item.name)}</span>
          ${isUltra ? `<span class="lw-badge lw-badge-ultra lw-badge-subtle">Ultra Rare</span>` : ''}
        </span>
        <span class="lw-card-sub">${esc(sub)}</span>
        ${statPills ? `<span class="lw-item-stats">${statPills}</span>` : ''}
        ${effectText ? `<span class="lw-item-effect" title="${esc(effectText)}">${esc(effectText)}</span>` : ''}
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
                  const dropSub = renderCraftedIngredientDrops(ingItem, store);
                  return `
                    <div class="lw-link-row lw-craft-row" role="link" tabindex="0" data-href="#/items/${encodeURIComponent(ing.itemId)}">
                      <span class="lw-sprite-well is-sm">${ingItem?.sprite ? `<img class="lw-sprite" src="${esc(ingItem.sprite)}" alt="">` : ''}</span>
                      <span class="lw-link-row-main">
                        <div class="lw-link-row-title">${esc(ing.name)}</div>
                        <div class="lw-link-row-sub">${esc(ingItem?.category || 'Material')}</div>
                        ${dropSub}
                      </span>
                      <span class="lw-link-row-end">${ing.qty}×</span>
                    </div>`;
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

function renderCraftedIngredientDrops(ingItem, store) {
  const drops = Array.isArray(ingItem?.droppedBy) ? ingItem.droppedBy : [];
  if (!drops.length) return '';

  const entries = [];
  const seen = new Set();
  for (const dr of drops) {
    if (!dr) continue;
    if (dr.dropType === 'enemy') {
      const locs = Array.isArray(dr.locations) ? dr.locations.filter((l) => l && l.dungeonId) : [];
      if (locs.length) {
        for (const loc of locs) {
          const href = `#/areas/${encodeURIComponent(loc.dungeonId)}?enemy=${encodeURIComponent(dr.enemyId)}`;
          const key = `e:${dr.enemyId}:${loc.dungeonId}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const locLabel = loc.type ? `${loc.name} (${loc.type})` : loc.name;
          entries.push({ href, label: `${dr.enemyName} · ${locLabel}` });
        }
      } else if (dr.enemyName) {
        const key = `e:${dr.enemyId || dr.enemyName}`;
        if (!seen.has(key)) {
          seen.add(key);
          entries.push({ href: null, label: `${dr.enemyName} (Enemy drop)` });
        }
      }
    } else if (dr.dropType === 'dungeon' || dr.dropType === 'raid') {
      const dg = store.dungeonById.get(dr.dungeonId);
      const areaName = dr.dungeonName || dg?.name || 'Area reward';
      const areaLabel = dg?.type ? `${areaName} (${dg.type})` : areaName;
      const href = dg ? `#/areas/${encodeURIComponent(dg.id)}` : '#/areas';
      const key = `a:${dr.dungeonId || areaName}`;
      if (!seen.has(key)) {
        seen.add(key);
        entries.push({ href, label: areaLabel });
      }
    }
  }

  if (!entries.length) return '';
  const MAX_SHOW = 3;
  const shown = entries.slice(0, MAX_SHOW);
  const extra = entries.length - shown.length;

  return `<div class="lw-craft-drops">${shown
    .map((en) =>
      en.href
        ? `<a class="lw-craft-drop-link" href="${en.href}"><span aria-hidden="true">↳</span> <span>${esc(en.label)}</span> <span class="lw-link-arrow" aria-hidden="true">→</span></a>`
        : `<span class="lw-craft-drop-static"><span aria-hidden="true">↳</span> ${esc(en.label)}</span>`
    )
    .join('')}${extra > 0 ? `<span class="lw-craft-drop-more">+${extra} more</span>` : ''}</div>`;
}

function renderDropSourceRow(dr, store) {
  if (dr.dropType === 'enemy') {
    const locs = Array.isArray(dr.locations) ? dr.locations.filter((l) => l && l.dungeonId) : [];
    const en = store.enemyById.get(dr.enemyId);
    const qty = formatQty(dr.minQty, dr.maxQty);
    const locLinks = locs.length
      ? `<div class="lw-drop-locs">${locs
          .map((loc) => {
            const href = `#/areas/${encodeURIComponent(loc.dungeonId)}?enemy=${encodeURIComponent(dr.enemyId)}`;
            const label = loc.type ? `${loc.name} (${loc.type})` : loc.name;
            return `<a class="lw-drop-loc-link" href="${href}">${esc(label)} <span class="lw-link-arrow" aria-hidden="true">→</span></a>`;
          })
          .join('')}</div>`
      : `<div class="lw-link-row-sub">Enemy drop</div>`;
    return `
      <div class="lw-link-row lw-drop-row">
        <span class="lw-sprite-well is-sm">${en?.sprite ? `<img class="lw-sprite" src="${esc(en.sprite)}" alt="">` : ''}</span>
        <span class="lw-link-row-main">
          <div class="lw-link-row-title">
            ${esc(dr.enemyName)}
            ${dr.isBoss ? `<span class="lw-badge lw-badge-boss" style="margin-left:5px">Boss</span>` : ''}
          </div>
          ${locLinks}
          ${dr.note ? `<div class="lw-link-row-sub lw-drop-note">${esc(dr.note)}</div>` : ''}
        </span>
        <span class="lw-link-row-end">${esc(formatChance(dr.chance))} ×${esc(qty)}</span>
      </div>`;
  }

  if (dr.dropType === 'dungeon' || dr.dropType === 'raid') {
    const dg = store.dungeonById.get(dr.dungeonId);
    const href = dg ? `#/areas/${encodeURIComponent(dg.id)}` : '#/areas';
    const areaLabel = dr.dungeonName || dg?.name || 'Area reward';
    return `
      <a class="lw-link-row lw-drop-area-link" href="${href}">
        <span class="lw-sprite-well is-sm">${dg?.sprite ? `<img class="lw-sprite" src="${esc(dg.sprite)}" alt="">` : ''}</span>
        <span class="lw-link-row-main">
          <div class="lw-link-row-title lw-drop-area-title">
            <span>${esc(areaLabel)}</span>
            <span class="lw-link-arrow" aria-hidden="true">→</span>
          </div>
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
            <button type="button" class="lw-chip" data-type="Dungeon">Dungeons <span class="lw-chip-n">${dungeonCount}</span></button>
            <button type="button" class="lw-chip" data-type="Raid">Raids <span class="lw-chip-n">${raidCount}</span></button>
            <button type="button" class="lw-chip" data-type="Epic">Epic Raids <span class="lw-chip-n">${epicCount}</span></button>
            <button type="button" class="lw-chip" data-type="ALL">All <span class="lw-chip-n">${store.dungeons.length}</span></button>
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
      ${areaState.type !== 'Dungeon' || q ? `<button type="button" class="lw-btn-link" id="lw-area-reset">Reset filters</button>` : ''}
    `;
    metaEl.querySelector('#lw-area-reset')?.addEventListener('click', () => {
      areaState.type = 'Dungeon';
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
          ${bossCount ? `<span style="color:var(--tag-boss)">${bossCount} ${bossCount === 1 ? 'boss' : 'bosses'}</span>` : ''}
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
