/* ==========================================================================
   Luna Wiki Hash Router & Global Search Controller (js/router.js)
   Routes:
     #/classes                 | #/classes/<heroId>
     #/hidden                  | #/hidden/<hiddenId>
     #/items                   | #/items/<itemId>
     #/areas                   | #/areas/<dungeonId>[?enemy=<enemyId>]
     #/pets                    | #/pets/<petId>
     #/doctrines               | #/doctrines/<treeId>
     #/achievements            | #/achievements/<achId>
     #/statuses                | #/statuses/<statusId>
     #/playground
     #/changelog
   ========================================================================== */

import { loadStore, getStore } from './store.js';
import {
  esc,
  renderClassesView,
  focusHeroInClassesTree,
  setClassesBranchToHidden,
  renderItemsView,
  syncItemsSelection,
  renderAreasView,
  renderAreaDetailView,
  renderHeroDetail,
  renderHiddenHeroDetail,
  renderItemDetail,
  closeDrawerUI,
  openDrawerUI,
} from './views_core.js';
import {
  renderPetsView,
  renderPetDetail,
  renderDoctrinesView,
  renderAchievementsView,
  renderStatusesView,
  renderChangelogView,
} from './views_systems.js';

const VALID_TABS = new Set([
  'classes',
  'hidden',
  'items',
  'areas',
  'pets',
  'doctrines',
  'achievements',
  'statuses',
  'playground',
  'changelog',
]);
const MORE_TABS = new Set(['pets', 'doctrines', 'achievements', 'statuses', 'changelog']);

const mainEl = document.getElementById('lw-main');
const drawerEl = document.getElementById('lw-drawer');
const backdropEl = document.getElementById('lw-backdrop');
const crumbEl = document.getElementById('lw-crumb');
const versionBadge = document.getElementById('lw-version-badge');
const dataMetaEl = document.getElementById('lw-data-meta');
const searchInput = document.getElementById('lw-global-search');
const searchResults = document.getElementById('lw-search-results');
const moreSheetEl = document.getElementById('lw-more-sheet');
const moreBtnEl = document.getElementById('lw-more-btn');
const moreCloseEl = document.getElementById('lw-more-close');
const langSwitcherEl = document.getElementById('lw-lang-switcher');

const LANG_STORAGE_KEY = 'lw_lang';
const SUPPORTED_LANGS = new Set(['en', 'ko', 'zh-CN']);
let gtScriptRequested = false;
let gtPendingLang = null;

function readCookieLang() {
  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  if (!match) return null;
  try {
    const val = decodeURIComponent(match[1]);
    const parts = val.split('/');
    const target = parts[parts.length - 1];
    return SUPPORTED_LANGS.has(target) ? target : null;
  } catch {
    return null;
  }
}

function getSavedLang() {
  const fromCookie = readCookieLang();
  if (fromCookie) return fromCookie;
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (stored && SUPPORTED_LANGS.has(stored)) return stored;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function setGoogTransCookie(lang) {
  const host = window.location.hostname;
  const domainParts = [];
  if (host && host.includes('.') && !/^\d+(?:\.\d+)+$/.test(host)) {
    domainParts.push(`; domain=${host}`, `; domain=.${host}`);
  }
  if (lang === 'en') {
    const expired = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax';
    document.cookie = expired;
    domainParts.forEach((d) => {
      document.cookie = `${expired}${d}`;
    });
  } else {
    const value = `googtrans=/en/${lang}; path=/; SameSite=Lax`;
    document.cookie = value;
    domainParts.forEach((d) => {
      document.cookie = `${value}${d}`;
    });
  }
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

function updateLangButtons(lang) {
  if (!langSwitcherEl) return;
  langSwitcherEl.querySelectorAll('.lw-lang-btn[data-lang]').forEach((btn) => {
    const active = btn.getAttribute('data-lang') === lang;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function triggerGoogleCombo(lang, retries = 25) {
  const combo = document.querySelector('.goog-te-combo');
  if (combo) {
    combo.value = lang === 'en' ? '' : lang;
    combo.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  if (retries > 0) {
    window.setTimeout(() => triggerGoogleCombo(lang, retries - 1), 160);
  }
}

function ensureGoogleTranslateScript() {
  if (gtScriptRequested || document.getElementById('lw-gt-script')) return;
  gtScriptRequested = true;
  window.lwGoogleTranslateInit = () => {
    if (!window.google?.translate?.TranslateElement) return;
    new window.google.translate.TranslateElement(
      {
        pageLanguage: 'en',
        includedLanguages: 'en,ko,zh-CN',
        autoDisplay: false,
      },
      'google_translate_element'
    );
    if (gtPendingLang && gtPendingLang !== 'en') {
      triggerGoogleCombo(gtPendingLang);
    }
  };
  const script = document.createElement('script');
  script.id = 'lw-gt-script';
  script.src = 'https://translate.google.com/translate_a/element.js?cb=lwGoogleTranslateInit';
  script.async = true;
  script.defer = true;
  script.onerror = () => {
    gtScriptRequested = false;
    script.remove();
  };
  document.head.appendChild(script);
}

function applyLanguage(lang) {
  const next = SUPPORTED_LANGS.has(lang) ? lang : 'en';
  const prev = getSavedLang();
  updateLangButtons(next);
  setGoogTransCookie(next);

  if (next === 'en') {
    gtPendingLang = null;
    const isTranslated =
      prev !== 'en' ||
      document.documentElement.classList.contains('translated-ltr') ||
      document.documentElement.classList.contains('translated-rtl');
    if (isTranslated) {
      window.location.reload();
    }
    return;
  }

  gtPendingLang = next;
  if (document.querySelector('.goog-te-combo')) {
    triggerGoogleCombo(next);
  } else {
    ensureGoogleTranslateScript();
  }
}

function initLanguageSwitcher() {
  const saved = getSavedLang();
  updateLangButtons(saved);
  if (saved !== 'en') {
    setGoogTransCookie(saved);
    gtPendingLang = saved;
    ensureGoogleTranslateScript();
  }
  langSwitcherEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('.lw-lang-btn[data-lang]');
    if (!btn) return;
    applyLanguage(btn.getAttribute('data-lang'));
  });
}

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
  const tab = parts[0] || 'changelog';
  const id = parts[1] || null;

  if (!VALID_TABS.has(tab)) {
    return { tab: 'changelog', id: null, params };
  }
  return { tab, id, params };
}

function setMoreSheetOpen(open) {
  if (!moreSheetEl || !moreBtnEl) return;
  moreSheetEl.hidden = !open;
  moreBtnEl.setAttribute('aria-expanded', String(open));
}

function updateNavActive(tab) {
  const navKey = tab === 'hidden' ? 'classes' : tab;
  document.querySelectorAll('[data-nav]').forEach((el) => {
    const key = el.getAttribute('data-nav');
    const active = key === 'more' ? MORE_TABS.has(navKey) : key === navKey;
    el.classList.toggle('is-active', active);
    if (active && key !== 'more') el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}

function updateBreadcrumb(store, route) {
  const labels = {
    classes: 'Classes',
    hidden: 'Hidden Heroes',
    items: 'Items & Recipes',
    areas: 'Areas & Enemies',
    pets: 'Pets',
    doctrines: 'Doctrines',
    achievements: 'Achievements',
    statuses: 'Status Effects',
    playground: 'Playground',
    changelog: 'Changelog',
  };
  let html =
    route.tab === 'hidden'
      ? `<a class="lw-crumb-link" href="#/classes">Classes</a><span class="lw-crumb-sep">/</span><a class="lw-crumb-link" href="#/hidden">Hidden Heroes</a>`
      : `<a class="lw-crumb-link" href="#/${route.tab}">${esc(labels[route.tab])}</a>`;
  let title = `${labels[route.tab]} — Luna Wiki`;

  if (route.id) {
    let entityName = route.id;
    if (route.tab === 'classes' || route.tab === 'hidden') {
      if (store.hiddenById.has(route.id)) {
        const hh = store.hiddenById.get(route.id);
        entityName = hh.name;
      } else {
        entityName = store.heroById.get(route.id)?.name || route.id;
      }
    } else if (route.tab === 'items') {
      entityName = store.itemById.get(route.id)?.name || route.id;
    } else if (route.tab === 'areas') {
      entityName = store.dungeonById.get(route.id)?.name || route.id;
    } else if (route.tab === 'pets') {
      entityName = store.petById.get(route.id)?.name || route.id;
    } else if (route.tab === 'doctrines') {
      entityName = store.doctrineTreeById.get(route.id)?.name || route.id;
    } else if (route.tab === 'achievements') {
      entityName = store.achievementById.get(route.id)?.name || route.id;
    } else if (route.tab === 'statuses') {
      entityName = store.statusById.get(route.id)?.name || route.id;
    }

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
  if (/^#\/?upgrades(\/|$|\?)/i.test(window.location.hash)) {
    window.history.replaceState(null, '', '#/classes');
  }
  const route = parseHash();
  currentRoute = route;

  setMoreSheetOpen(false);
  updateNavActive(route.tab);
  updateBreadcrumb(store, route);

  const tabChanged = !prev || prev.tab !== route.tab;

  if (route.tab === 'classes' || route.tab === 'hidden') {
    const isHiddenId = Boolean(route.id && store.hiddenById.has(route.id));
    const wantHiddenBranch = route.tab === 'hidden' || isHiddenId;
    const onClassesView = Boolean(mainEl.querySelector('[data-view="classes"]'));
    const onSpoilerChange = () => renderRoute();

    if (!onClassesView || tabChanged) {
      if (wantHiddenBranch) setClassesBranchToHidden();
      renderClassesView(mainEl, store, route.id, { forceHidden: wantHiddenBranch, onSpoilerChange });
      if (!wantHiddenBranch && route.id && store.heroById.has(route.id)) {
        focusHeroInClassesTree(mainEl, store, route.id, { pulse: true });
      }
    } else if (wantHiddenBranch) {
      setClassesBranchToHidden();
      renderClassesView(mainEl, store, route.id, { forceHidden: true, onSpoilerChange });
    } else if (route.id && store.heroById.has(route.id)) {
      focusHeroInClassesTree(mainEl, store, route.id, { pulse: prev?.id !== route.id });
    } else {
      syncSelectedCard(mainEl, route.id);
    }

    if (isHiddenId) {
      openDrawerUI(drawerEl, backdropEl, renderHiddenHeroDetail(store, route.id));
    } else if (route.id && store.heroById.has(route.id)) {
      openDrawerUI(drawerEl, backdropEl, renderHeroDetail(store, route.id));
    } else {
      closeDrawerUI(drawerEl, backdropEl);
    }
  } else if (route.tab === 'items') {
    if (tabChanged || !mainEl.querySelector('[data-view="items"]')) {
      renderItemsView(mainEl, store, route.id);
    } else {
      syncItemsSelection(mainEl, store, route.id);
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
  } else if (route.tab === 'pets') {
    if (tabChanged || !mainEl.querySelector('[data-view="pets"]') || prev?.id !== route.id) {
      renderPetsView(mainEl, store, route.id);
    } else {
      syncSelectedCard(mainEl, route.id);
    }
    if (route.id && store.petById.has(route.id)) {
      openDrawerUI(drawerEl, backdropEl, renderPetDetail(store, route.id));
    } else {
      closeDrawerUI(drawerEl, backdropEl);
    }
  } else if (route.tab === 'doctrines') {
    closeDrawerUI(drawerEl, backdropEl);
    renderDoctrinesView(mainEl, store, route.id);
    if (route.id) {
      requestAnimationFrame(() => {
        document.getElementById(`doc-${route.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  } else if (route.tab === 'achievements') {
    closeDrawerUI(drawerEl, backdropEl);
    renderAchievementsView(mainEl, store, route.id);
    if (route.id) {
      requestAnimationFrame(() => {
        document.getElementById(`ach-${route.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  } else if (route.tab === 'statuses') {
    closeDrawerUI(drawerEl, backdropEl);
    renderStatusesView(mainEl, store, route.id);
    if (route.id) {
      requestAnimationFrame(() => {
        document.getElementById(`status-${route.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  } else if (route.tab === 'playground') {
    closeDrawerUI(drawerEl, backdropEl);
    if (typeof window.renderPlayground === 'function') {
      window.renderPlayground(mainEl, store);
    } else {
      mainEl.innerHTML = `<div class="lw-empty-state"><strong class="lw-gold-text">Playground module not loaded</strong><span>Check that playground.js is included.</span></div>`;
    }
  } else if (route.tab === 'changelog') {
    closeDrawerUI(drawerEl, backdropEl);
    renderChangelogView(mainEl);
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
            ${item.sprite ? `<img class="lw-sprite" src="${esc(item.sprite)}" alt="" loading="lazy">` : `<span class="lw-mono" style="font-size:11px;color:var(--accent-gold)">★</span>`}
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
    } else if (e.key === 'Escape' && moreSheetEl && !moreSheetEl.hidden) {
      setMoreSheetOpen(false);
    } else if (e.key === 'Escape' && !drawerEl.hidden) {
      const route = parseHash();
      if (route.id && (route.tab === 'classes' || route.tab === 'hidden' || route.tab === 'items' || route.tab === 'pets')) {
        window.location.hash = `#/${route.tab}`;
      }
    }
  });

  moreBtnEl?.addEventListener('click', () => {
    setMoreSheetOpen(moreSheetEl.hidden);
  });
  moreCloseEl?.addEventListener('click', () => setMoreSheetOpen(false));
  moreSheetEl?.addEventListener('click', (e) => {
    if (e.target.closest('a')) setMoreSheetOpen(false);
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
  initLanguageSwitcher();
  try {
    const store = await loadStore();
    versionBadge.textContent = store.gameVersion;
    dataMetaEl.textContent = `${store.heroes.length} classes · ${store.visibleItems.length} items · ${store.dungeons.length} areas`;

    const counts = {
      classes: store.heroes.length,
      items: store.visibleItems.length,
      areas: store.dungeons.length,
      pets: store.pets.length,
      doctrines: store.doctrineTrees.length,
      achievements: store.achievements.length,
      statuses: store.statusEffects.length,
    };
    for (const [key, val] of Object.entries(counts)) {
      document.querySelectorAll(`[data-count="${key}"]`).forEach((el) => {
        el.textContent = String(val);
      });
    }

    if (!window.location.hash || window.location.hash === '#') {
      window.history.replaceState(null, '', '#/changelog');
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
