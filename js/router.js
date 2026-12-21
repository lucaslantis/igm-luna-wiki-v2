/* ==========================================================================
   Luna Wiki Hash Router & Global Search Controller (js/router.js)
   Routes:
     #/classes                 | #/classes/<heroId>
     #/items                   | #/items/<itemId>
     #/areas                   | #/areas/<dungeonId>[?enemy=<enemyId>]
   ========================================================================== */

import { loadStore, getStore } from './store.js';
import {
  esc,
  renderClassesView,
  renderItemsView,
  renderAreasView,
  renderAreaDetailView,
  renderHeroDetail,
  renderItemDetail,
  closeDrawerUI,
  openDrawerUI,
} from './views_core.js';

const mainEl = document.getElementById('lw-main');
const drawerEl = document.getElementById('lw-drawer');
const backdropEl = document.getElementById('lw-backdrop');
const crumbEl = document.getElementById('lw-crumb');
const versionBadge = document.getElementById('lw-version-badge');
const dataMetaEl = document.getElementById('lw-data-meta');
const searchInput = document.getElementById('lw-global-search');
const searchResults = document.getElementById('lw-search-results');

let currentRoute = null;
let searchFlatItems = [];
let searchSelectedIdx = -1;

export function parseHash(hashStr = window.location.hash) {
  const cleaned = hashStr.replace(/^#/, '');
  const [rawPath = '', rawQuery = ''] = cleaned.split('?');
  const parts = rawPath.split('/').filter(Boolean).map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });
  const params = new URLSearchParams(rawQuery);
  const tab = parts[0] || 'classes';
  const id = parts[1] || null;

  if (tab !== 'classes' && tab !== 'items' && tab !== 'areas') {
    return { tab: 'classes', id: null, params };
  }
  return { tab, id, params };
}

function updateNavActive(tab) {
  document.querySelectorAll('[data-nav]').forEach((el) => {
    const active = el.getAttribute('data-nav') === tab;
    el.classList.toggle('is-active', active);
    if (active) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}

function updateBreadcrumb(store, route) {
  const labels = {
    classes: 'Classes',
    items: 'Items & Recipes',
    areas: 'Areas & Enemies',
  };
  let html = `<a class="lw-crumb-link" href="#/${route.tab}">${esc(labels[route.tab])}</a>`;
  let title = `${labels[route.tab]} — Luna Wiki`;

  if (route.id) {
    let entityName = route.id;
    if (route.tab === 'classes') entityName = store.heroById.get(route.id)?.name || route.id;
    else if (route.tab === 'items') entityName = store.itemById.get(route.id)?.name || route.id;
    else if (route.tab === 'areas') entityName = store.dungeonById.get(route.id)?.name || route.id;

    html += `<span class="lw-crumb-sep">/</span><span>${esc(entityName)}</span>`;
    title = `${entityName} — ${labels[route.tab]} · Luna Wiki`;
  }

  crumbEl.innerHTML = html;
  document.title = title;
}

function renderRoute() {
  const store = getStore();
  if (!store) return;

  const prev = currentRoute;
  const route = parseHash();
  currentRoute = route;

  updateNavActive(route.tab);
  updateBreadcrumb(store, route);

  const tabChanged = !prev || prev.tab !== route.tab;

  if (route.tab === 'classes') {
    if (tabChanged || !mainEl.querySelector('[data-view="classes"]')) {
      renderClassesView(mainEl, store, route.id);
    } else {
      syncSelectedCard(mainEl, route.id);
    }
    if (route.id && store.heroById.has(route.id)) {
      openDrawerUI(drawerEl, backdropEl, renderHeroDetail(store, route.id));
    } else {
      closeDrawerUI(drawerEl, backdropEl);
    }
  } else if (route.tab === 'items') {
    if (tabChanged || !mainEl.querySelector('[data-view="items"]')) {
      renderItemsView(mainEl, store, route.id);
    } else {
      syncSelectedCard(mainEl, route.id);
    }
    if (route.id && store.itemById.has(route.id)) {
      openDrawerUI(drawerEl, backdropEl, renderItemDetail(store, route.id));
    } else {
      closeDrawerUI(drawerEl, backdropEl);
    }
  } else if (route.tab === 'areas') {
    closeDrawerUI(drawerEl, backdropEl);
    if (route.id && store.dungeonById.has(route.id)) {
      const highlightEnemy = route.params.get('enemy') || null;
      renderAreaDetailView(mainEl, store, route.id, highlightEnemy);
      if (highlightEnemy) {
        requestAnimationFrame(() => {
          const target = document.getElementById(`enemy-${highlightEnemy}`);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      } else if (tabChanged || prev?.id !== route.id) {
        window.scrollTo({ top: 0 });
      }
    } else {
      renderAreasView(mainEl, store);
      if (tabChanged || prev?.id) window.scrollTo({ top: 0 });
    }
  }

  if (tabChanged && route.tab !== 'areas') {
    window.scrollTo({ top: 0 });
  }
}

function syncSelectedCard(root, id) {
  root.querySelectorAll('[data-entity-id]').forEach((el) => {
    el.classList.toggle('is-selected', Boolean(id) && el.getAttribute('data-entity-id') === id);
  });
}

/* ---------- Global Quick Search ---------- */

function hideSearchResults() {
  searchResults.hidden = true;
  searchInput.setAttribute('aria-expanded', 'false');
  searchSelectedIdx = -1;
}

function renderSearchDropdown(query) {
  const store = getStore();
  if (!store) return;

  const q = query.trim();
  if (!q) {
    hideSearchResults();
    return;
  }

  const groups = store.searchAll(q, 5);
  searchFlatItems = [];
  searchSelectedIdx = -1;

  if (!groups.length) {
    searchResults.innerHTML = `<div class="lw-sr-empty">No matches for <strong>${esc(q)}</strong></div>`;
    searchResults.hidden = false;
    searchInput.setAttribute('aria-expanded', 'true');
    return;
  }

  let html = '';
  for (const g of groups) {
    html += `<div class="lw-sr-group">${esc(g.label)}</div>`;
    for (const item of g.items) {
      const idx = searchFlatItems.length;
      searchFlatItems.push(item);
      html += `
        <a class="lw-sr-item" href="${esc(item.href)}" role="option" data-sr-idx="${idx}">
          <span class="lw-sprite-well is-sm">
            <img class="lw-sprite" src="${esc(item.sprite)}" alt="" loading="lazy">
          </span>
          <span class="lw-sr-meta">
            <div class="lw-sr-name">${esc(item.name)}</div>
            <div class="lw-sr-sub">${esc(item.sub)}</div>
          </span>
        </a>`;
    }
  }

  searchResults.innerHTML = html;
  searchResults.hidden = false;
  searchInput.setAttribute('aria-expanded', 'true');
}

function updateSearchSelection() {
  searchResults.querySelectorAll('.lw-sr-item').forEach((el) => {
    const idx = Number(el.getAttribute('data-sr-idx'));
    const active = idx === searchSelectedIdx;
    el.classList.toggle('is-selected', active);
    if (active) el.scrollIntoView({ block: 'nearest' });
  });
}

function wireGlobalUI() {
  searchInput.addEventListener('input', () => renderSearchDropdown(searchInput.value));
  searchInput.addEventListener('focus', () => {
    if (searchInput.value.trim()) renderSearchDropdown(searchInput.value);
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hideSearchResults();
      searchInput.blur();
      return;
    }
    if (searchResults.hidden || !searchFlatItems.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      searchSelectedIdx = (searchSelectedIdx + 1) % searchFlatItems.length;
      updateSearchSelection();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      searchSelectedIdx = searchSelectedIdx <= 0 ? searchFlatItems.length - 1 : searchSelectedIdx - 1;
      updateSearchSelection();
    } else if (e.key === 'Enter' && searchSelectedIdx >= 0) {
      e.preventDefault();
      const target = searchFlatItems[searchSelectedIdx];
      window.location.hash = target.href;
      hideSearchResults();
      searchInput.blur();
    }
  });

  searchResults.addEventListener('click', (e) => {
    if (e.target.closest('.lw-sr-item')) {
      hideSearchResults();
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#lw-search-wrap')) hideSearchResults();
  });

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    } else if (e.key === '/' && !typing) {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === 'Escape' && !drawerEl.hidden) {
      const route = parseHash();
      if (route.id && (route.tab === 'classes' || route.tab === 'items')) {
        window.location.hash = `#/${route.tab}`;
      }
    }
  });

  backdropEl.addEventListener('click', () => {
    const route = parseHash();
    window.location.hash = `#/${route.tab}`;
  });

  drawerEl.addEventListener('click', (e) => {
    if (e.target.closest('[data-drawer-close]')) {
      const route = parseHash();
      window.location.hash = `#/${route.tab}`;
    }
  });

  window.addEventListener('hashchange', renderRoute);
}

/* ---------- Boot ---------- */

async function init() {
  wireGlobalUI();
  try {
    const store = await loadStore();
    versionBadge.textContent = store.gameVersion;
    dataMetaEl.textContent = `${store.heroes.length} classes · ${store.visibleItems.length} items · ${store.dungeons.length} areas`;

    const cClasses = document.querySelector('[data-count="classes"]');
    const cItems = document.querySelector('[data-count="items"]');
    const cAreas = document.querySelector('[data-count="areas"]');
    if (cClasses) cClasses.textContent = store.heroes.length;
    if (cItems) cItems.textContent = store.visibleItems.length;
    if (cAreas) cAreas.textContent = store.dungeons.length;

    if (!window.location.hash || window.location.hash === '#') {
      window.history.replaceState(null, '', '#/classes');
    }
    renderRoute();
  } catch (err) {
    mainEl.innerHTML = `
      <div class="lw-empty-state">
        <strong style="color:#f0c665">Could not load game data</strong>
        <span>${esc(err?.message || String(err))}</span>
        <span class="lw-muted-note">Make sure this app is served over HTTP (e.g. <code>python -m http.server 8000</code>).</span>
      </div>`;
  }
}

init();
