/* ==========================================================================
   Luna Wiki Systems & Reference Views (js/views_systems.js)
   - Pets (24 pets grouped by 8 families, traits/bonuses, clickable egg sprites)
   - Doctrines (8 trees / 40 unique abilities / 96 string records)
   - Achievements (68 records with category filter & search)
   - Status Effects (37 Toxicology statuses in authoritative in-game order)
   - HQ Upgrades (10 upgrades grouped/filterable by building category)
   - Changelog (#/changelog, dynamic safe Markdown parser for CHANGELOG.md)
   ========================================================================== */

import { esc } from './views_core.js';

const petState = {
  family: 'ALL',
  rarity: 'ALL',
  q: '',
};

const docState = {
  mode: 'trees', // 'trees' | 'abilities' | 'records'
  treeId: 'ALL',
  q: '',
};

const achState = {
  category: 'ALL',
  q: '',
};

const statusState = {
  filter: 'ALL', // 'ALL' | 'Buff' | 'Debuff' | 'Stackable' | 'Persists'
  q: '',
};

const upgradeState = {
  category: 'ALL',
  q: '',
};

let changelogCache = null;

function formatStatusName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function rarityBadgeClass(rarity) {
  const r = String(rarity || '').toLowerCase();
  if (r === 'epic') return 'lw-badge-epic';
  if (r === 'rare') return 'lw-badge-raid';
  return 'lw-badge-muted';
}

/* ==========================================================================
   1. PETS (24 pets grouped by 8 families)
   ========================================================================== */

export function renderPetsView(mainEl, store, selectedId) {
  mainEl.innerHTML = `
    <div data-view="pets">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">Pets &amp; Hatch Eggs</h1>
          <p class="lw-page-sub">All ${store.pets.length} companion pets grouped by ${store.petFamilies.length} hatch egg families, with hatch chances, ability slots, and guaranteed first-slot traits.</p>
        </div>
        <div class="lw-stat-strip">
          <span class="lw-stat-pill"><strong>${store.pets.length}</strong> Pets</span>
          <span class="lw-stat-pill"><strong>${store.petFamilies.length}</strong> Families</span>
        </div>
      </div>

      <div class="lw-controls">
        <div class="lw-control-row">
          <input type="search" id="lw-pet-q" class="lw-input lw-input-grow" placeholder="Search pets, families, eggs, traits…" value="${esc(petState.q)}" aria-label="Search pets">
          <div class="lw-chip-group" id="lw-pet-rarities" role="group" aria-label="Filter by rarity">
            ${['ALL', 'Common', 'Rare', 'Epic']
              .map((r) => `<button type="button" class="lw-chip" data-rarity="${r}">${r === 'ALL' ? 'All Rarities' : r}</button>`)
              .join('')}
          </div>
        </div>
        <div class="lw-chip-group" id="lw-pet-families" role="group" aria-label="Filter by family">
          <button type="button" class="lw-chip" data-family="ALL">All Families <span class="lw-chip-n">${store.petFamilies.length}</span></button>
          ${store.petFamilies
            .map(
              (f) => `<button type="button" class="lw-chip" data-family="${esc(f.family)}">${esc(f.family)} <span class="lw-chip-n">${f.pets.length}</span></button>`
            )
            .join('')}
        </div>
      </div>

      <div class="lw-result-meta" id="lw-pet-meta"></div>
      <div id="lw-pet-results"></div>
    </div>
  `;

  const qEl = mainEl.querySelector('#lw-pet-q');
  const famEl = mainEl.querySelector('#lw-pet-families');
  const rarEl = mainEl.querySelector('#lw-pet-rarities');
  const metaEl = mainEl.querySelector('#lw-pet-meta');
  const resEl = mainEl.querySelector('#lw-pet-results');

  const paint = () => {
    famEl.querySelectorAll('[data-family]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-family') === petState.family);
    });
    rarEl.querySelectorAll('[data-rarity]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-rarity') === petState.rarity);
    });

    const q = petState.q.trim().toLowerCase();
    const filtering = Boolean(q) || petState.family !== 'ALL' || petState.rarity !== 'ALL';
    let shownCount = 0;
    const sections = [];

    for (const fam of store.petFamilies) {
      if (petState.family !== 'ALL' && fam.family !== petState.family) continue;
      const members = fam.pets.filter((p) => {
        if (petState.rarity !== 'ALL' && p.rarity !== petState.rarity) return false;
        if (q && !store.petSearch.get(p.id).includes(q)) return false;
        return true;
      });
      if (!members.length) continue;
      shownCount += members.length;

      const eggLink = fam.eggItemId
        ? `<a class="lw-sys-egg-link" href="#/items/${encodeURIComponent(fam.eggItemId)}" title="View ${esc(fam.eggName)} in Items">
             ${fam.eggSprite ? `<img class="lw-sprite" src="${esc(fam.eggSprite)}" alt="${esc(fam.eggName)}" loading="lazy">` : ''}
             <span>${esc(fam.eggName)}</span>
           </a>`
        : '';

      sections.push(`
        <section class="lw-sys-group">
          <div class="lw-sys-group-head">
            <div class="lw-sys-group-title">
              <span class="lw-section-title">${esc(fam.family)}</span>
              <span class="lw-badge lw-badge-muted">${members.length}</span>
            </div>
            ${eggLink}
          </div>
          <div class="lw-grid">
            ${members
              .map((p) => {
                const selected = selectedId === p.id ? 'is-selected' : '';
                const traitBadges = (p.guaranteedFirstAbilities || [])
                  .map(
                    (a) =>
                      `<span class="lw-badge lw-badge-gold" title="${esc(a.scaling || a.description || '')}">${esc(a.name)}</span>`
                  )
                  .join('');
                return `
                  <a class="lw-card ${selected}" href="#/pets/${encodeURIComponent(p.id)}" data-entity-id="${esc(p.id)}">
                    <span class="lw-sprite-well">
                      <img class="lw-sprite" src="${esc(p.sprite)}" alt="${esc(p.name)}" loading="lazy">
                    </span>
                    <div class="lw-card-body">
                      <div class="lw-card-title">${esc(p.name)}</div>
                      <div class="lw-card-sub">${esc(p.hatchChance)}% hatch · ${esc(p.abilitySlots)} ability ${p.abilitySlots === 1 ? 'slot' : 'slots'}</div>
                      <div class="lw-card-tags">
                        <span class="lw-badge ${rarityBadgeClass(p.rarity)}">${esc(p.rarity)}</span>
                        ${traitBadges}
                      </div>
                    </div>
                  </a>`;
              })
              .join('')}
          </div>
        </section>
      `);
    }

    metaEl.innerHTML = `
      <span>Showing <strong>${shownCount}</strong> of ${store.pets.length} pets</span>
      ${filtering ? `<button type="button" class="lw-btn-link" id="lw-pet-reset">Reset filters</button>` : ''}
    `;
    metaEl.querySelector('#lw-pet-reset')?.addEventListener('click', () => {
      petState.family = 'ALL';
      petState.rarity = 'ALL';
      petState.q = '';
      qEl.value = '';
      paint();
    });

    resEl.innerHTML = sections.length
      ? sections.join('')
      : `<div class="lw-empty-state">No pets match your current filters.</div>`;
  };

  qEl.addEventListener('input', () => {
    petState.q = qEl.value;
    paint();
  });
  famEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-family]');
    if (!btn) return;
    petState.family = btn.getAttribute('data-family');
    paint();
  });
  rarEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-rarity]');
    if (!btn) return;
    petState.rarity = btn.getAttribute('data-rarity');
    paint();
  });

  paint();
}

export function renderPetDetail(store, petId) {
  const p = store.petById.get(petId);
  if (!p) return `<div class="lw-empty-state">Pet not found.</div>`;

  const eggItem = p.eggItemId ? store.itemById.get(p.eggItemId) : null;
  const siblings = store.pets.filter((x) => x.family === p.family && x.id !== p.id);

  return `
    <div class="lw-drawer-head">
      <div>
        <div class="lw-drawer-kicker">Pet · ${esc(p.family)} Family</div>
        <h2 class="lw-detail-title">${esc(p.name)}</h2>
      </div>
      <button type="button" class="lw-drawer-close" data-drawer-close aria-label="Close detail">&times;</button>
    </div>
    <div class="lw-drawer-body">
      <div class="lw-detail-hero">
        <span class="lw-sprite-well is-lg">
          <img class="lw-sprite" src="${esc(p.sprite)}" alt="${esc(p.name)}">
        </span>
        <div>
          <div class="lw-card-tags" style="margin-bottom:6px">
            <span class="lw-badge ${rarityBadgeClass(p.rarity)}">${esc(p.rarity)}</span>
            <span class="lw-badge lw-badge-gold">${esc(p.hatchChance)}% Hatch</span>
            <span class="lw-badge lw-badge-muted">${esc(p.abilitySlots)} Slots</span>
          </div>
          ${p.description ? `<p class="lw-detail-desc" style="margin:0">${esc(p.description)}</p>` : ''}
        </div>
      </div>

      <div class="lw-detail-block">
        <div class="lw-detail-label">Hatched From</div>
        ${
          eggItem
            ? `<div class="lw-link-list">
                <a class="lw-link-row" href="#/items/${encodeURIComponent(eggItem.id)}">
                  <span class="lw-sprite-well is-sm"><img class="lw-sprite" src="${esc(eggItem.sprite)}" alt=""></span>
                  <span class="lw-link-row-main">
                    <span class="lw-link-row-title">${esc(eggItem.name)}</span>
                    <span class="lw-link-row-sub">${esc(p.hatchChance)}% chance inside ${esc(p.family)} Egg pool</span>
                  </span>
                  <span class="lw-link-row-end">Item →</span>
                </a>
              </div>`
            : `<div class="lw-muted-note">${esc(p.eggName || `${p.family} Egg`)}</div>`
        }
      </div>

      <div class="lw-detail-block">
        <div class="lw-detail-label">Guaranteed First Ability Pool</div>
        ${
          (p.guaranteedFirstAbilities || []).length
            ? (p.guaranteedFirstAbilities || [])
                .map(
                  (a) => `
                  <div class="lw-skill-box">
                    <div class="lw-skill-name">${esc(a.name)}</div>
                    ${a.scaling ? `<div class="lw-gold-text" style="font-size:12px;margin-top:2px">${esc(a.scaling)}</div>` : ''}
                    ${a.description ? `<div class="lw-skill-desc">${esc(a.description)}</div>` : ''}
                  </div>`
                )
                .join('')
            : `<div class="lw-muted-note">No guaranteed first-slot ability recorded.</div>`
        }
      </div>

      ${
        p.scalingNote
          ? `<div class="lw-detail-block">
               <div class="lw-detail-label">Level Scaling</div>
               <div class="lw-muted-note">${esc(p.scalingNote)}</div>
             </div>`
          : ''
      }

      ${
        siblings.length
          ? `<div class="lw-detail-block">
               <div class="lw-detail-label">Other ${esc(p.family)} Pets</div>
               <div class="lw-link-list">
                 ${siblings
                   .map(
                     (s) => `
                     <a class="lw-link-row" href="#/pets/${encodeURIComponent(s.id)}">
                       <span class="lw-sprite-well is-sm"><img class="lw-sprite" src="${esc(s.sprite)}" alt=""></span>
                       <span class="lw-link-row-main">
                         <span class="lw-link-row-title">${esc(s.name)}</span>
                         <span class="lw-link-row-sub">${esc(s.rarity)} · ${esc(s.hatchChance)}% hatch · ${esc(s.abilitySlots)} slots</span>
                       </span>
                       <span class="lw-link-row-end">→</span>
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

/* ==========================================================================
   2. DOCTRINES (8 trees / 40 unique abilities / 96 string records)
   ========================================================================== */

export function renderDoctrinesView(mainEl, store, selectedId) {
  if (selectedId && store.doctrineTreeById.has(selectedId)) {
    docState.mode = 'trees';
    docState.treeId = selectedId;
  }

  mainEl.innerHTML = `
    <div data-view="doctrines">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">Ascension Doctrines</h1>
          <p class="lw-page-sub">All ${store.doctrineTrees.length} Doctrine paths, ${store.doctrineAbilities.length} unique abilities, and ${store.doctrineRecords.length} localized skill records. Tier 10 classes and Lv.50+ Hidden Heroes unlock dual Doctrine slots sharing one point pool.</p>
        </div>
        <div class="lw-stat-strip">
          <span class="lw-stat-pill"><strong>${store.doctrineTrees.length}</strong> Trees</span>
          <span class="lw-stat-pill"><strong>${store.doctrineAbilities.length}</strong> Abilities</span>
          <span class="lw-stat-pill"><strong>${store.doctrineRecords.length}</strong> Records</span>
        </div>
      </div>

      <div class="lw-controls">
        <div class="lw-control-row">
          <div class="lw-toggle-group" id="lw-doc-modes" role="tablist" aria-label="Doctrine view mode">
            <button type="button" class="lw-toggle-btn" data-mode="trees">Trees (${store.doctrineTrees.length})</button>
            <button type="button" class="lw-toggle-btn" data-mode="abilities">Abilities (${store.doctrineAbilities.length})</button>
            <button type="button" class="lw-toggle-btn" data-mode="records">Records (${store.doctrineRecords.length})</button>
          </div>
          <input type="search" id="lw-doc-q" class="lw-input lw-input-grow" placeholder="Search doctrine trees, abilities, effects…" value="${esc(docState.q)}" aria-label="Search doctrines">
        </div>
        <div class="lw-chip-group" id="lw-doc-trees" role="group" aria-label="Filter by Doctrine tree">
          <button type="button" class="lw-chip" data-tree="ALL">All Trees</button>
          ${store.doctrineTrees
            .map(
              (t) =>
                `<button type="button" class="lw-chip" data-tree="${esc(t.id)}">${esc(t.name.replace(/^Doctrine of\s+/i, ''))}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="lw-result-meta" id="lw-doc-meta"></div>
      <div id="lw-doc-results"></div>
    </div>
  `;

  const modesEl = mainEl.querySelector('#lw-doc-modes');
  const qEl = mainEl.querySelector('#lw-doc-q');
  const treesEl = mainEl.querySelector('#lw-doc-trees');
  const metaEl = mainEl.querySelector('#lw-doc-meta');
  const resEl = mainEl.querySelector('#lw-doc-results');

  const paint = () => {
    modesEl.querySelectorAll('[data-mode]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-mode') === docState.mode);
    });
    treesEl.hidden = docState.mode !== 'trees';
    treesEl.querySelectorAll('[data-tree]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-tree') === docState.treeId);
    });

    const q = docState.q.trim().toLowerCase();

    if (docState.mode === 'trees') {
      const list = store.doctrineTrees.filter((t) => {
        if (docState.treeId !== 'ALL' && t.id !== docState.treeId) return false;
        if (q && !store.doctrineTreeSearch.get(t.id).includes(q)) return false;
        return true;
      });
      metaEl.innerHTML = `
        <span>Showing <strong>${list.length}</strong> of ${store.doctrineTrees.length} Doctrine trees</span>
        ${q || docState.treeId !== 'ALL' ? `<button type="button" class="lw-btn-link" id="lw-doc-reset">Reset filters</button>` : ''}
      `;
      metaEl.querySelector('#lw-doc-reset')?.addEventListener('click', () => {
        docState.treeId = 'ALL';
        docState.q = '';
        qEl.value = '';
        paint();
      });

      if (!list.length) {
        resEl.innerHTML = `<div class="lw-empty-state">No Doctrine trees match your search.</div>`;
        return;
      }

      resEl.innerHTML = list
        .map(
          (t) => `
          <section class="lw-sys-doc-card ${selectedId === t.id ? 'is-selected' : ''}" id="doc-${esc(t.id)}">
            <div class="lw-sys-doc-head">
              <span class="lw-sprite-well is-lg">
                ${t.sprite ? `<img class="lw-sprite" src="${esc(t.sprite)}" alt="${esc(t.name)}" loading="lazy">` : ''}
              </span>
              <div class="lw-sys-doc-copy">
                <div class="lw-sys-doc-title-row">
                  <h2 class="lw-sys-doc-title">${esc(t.name)}</h2>
                  <span class="lw-badge lw-badge-gold">${(t.abilities || []).length} Abilities</span>
                </div>
                ${t.shortDescription ? `<div class="lw-gold-text" style="font-size:13px;font-weight:600">${esc(t.shortDescription)}</div>` : ''}
                ${t.description ? `<p class="lw-detail-desc" style="margin:6px 0 0">${esc(t.description)}</p>` : ''}
                ${t.unlockRequirement ? `<div class="lw-muted-note" style="margin-top:6px"><strong>Unlock:</strong> ${esc(t.unlockRequirement)}</div>` : ''}
              </div>
            </div>
            <div class="lw-sys-ab-grid">
              ${(t.abilities || [])
                .slice()
                .sort((a, b) => (a.tier || 0) - (b.tier || 0) || (a.pointCost || 0) - (b.pointCost || 0))
                .map(
                  (ab) => `
                  <div class="lw-sys-ab-card">
                    <div class="lw-sys-ab-top">
                      ${ab.sprite ? `<span class="lw-sprite-well is-sm"><img class="lw-sprite" src="${esc(ab.sprite)}" alt="${esc(ab.name)}" loading="lazy"></span>` : ''}
                      <div class="lw-sys-ab-title">
                        <div class="lw-skill-name">${esc(ab.name)}</div>
                        <div class="lw-card-tags" style="margin-top:3px">
                          <span class="lw-badge lw-badge-muted">T${esc(ab.tier || 1)}</span>
                          <span class="lw-badge lw-badge-gold">${esc(ab.pointCost || 1)} pt</span>
                          ${ab.maxLevel ? `<span class="lw-badge lw-badge-craft">Max Lv.${esc(ab.maxLevel)}</span>` : ''}
                        </div>
                      </div>
                    </div>
                    <div class="lw-skill-desc">${esc(ab.effectSummary || ab.description || '')}</div>
                  </div>`
                )
                .join('')}
            </div>
          </section>`
        )
        .join('');
      return;
    }

    if (docState.mode === 'abilities') {
      const list = store.doctrineAbilities
        .filter((ab) => {
          if (!q) return true;
          const hay = [ab.name, ab.id, ab.effectSummary, ab.description, ...(ab.doctrines || [])].join(' ').toLowerCase();
          return hay.includes(q);
        })
        .slice()
        .sort((a, b) => (a.tier || 0) - (b.tier || 0) || a.name.localeCompare(b.name));

      metaEl.innerHTML = `<span>Showing <strong>${list.length}</strong> of ${store.doctrineAbilities.length} unique Doctrine abilities</span>`;
      if (!list.length) {
        resEl.innerHTML = `<div class="lw-empty-state">No abilities match your search.</div>`;
        return;
      }

      resEl.innerHTML = `
        <div class="lw-sys-ab-grid is-wide">
          ${list
            .map(
              (ab) => `
              <div class="lw-sys-ab-card">
                <div class="lw-sys-ab-top">
                  ${ab.sprite ? `<span class="lw-sprite-well is-sm"><img class="lw-sprite" src="${esc(ab.sprite)}" alt="${esc(ab.name)}" loading="lazy"></span>` : ''}
                  <div class="lw-sys-ab-title">
                    <div class="lw-skill-name">${esc(ab.name)}</div>
                    <div class="lw-card-tags" style="margin-top:3px">
                      <span class="lw-badge lw-badge-muted">T${esc(ab.tier || 1)}</span>
                      <span class="lw-badge lw-badge-gold">${esc(ab.pointCost || 1)} pt</span>
                      ${ab.maxLevel ? `<span class="lw-badge lw-badge-craft">Max Lv.${esc(ab.maxLevel)}</span>` : ''}
                    </div>
                  </div>
                </div>
                <div class="lw-skill-desc">${esc(ab.effectSummary || ab.description || '')}</div>
                ${
                  (ab.doctrines || []).length
                    ? `<div class="lw-muted-note" style="margin-top:6px;font-size:11.5px">${(ab.doctrines || []).map(esc).join(' · ')}</div>`
                    : ''
                }
              </div>`
            )
            .join('')}
        </div>`;
      return;
    }

    // String Records table
    const list = store.doctrineRecords.filter((rec) => {
      if (!q) return true;
      const hay = [rec.id, rec.name, rec.abilityId, rec.kind, rec.stringValue, rec.effectSummary].join(' ').toLowerCase();
      return hay.includes(q);
    });
    metaEl.innerHTML = `<span>Showing <strong>${list.length}</strong> of ${store.doctrineRecords.length} Doctrine string records</span>`;
    if (!list.length) {
      resEl.innerHTML = `<div class="lw-empty-state">No records match your search.</div>`;
      return;
    }
    resEl.innerHTML = `
      <div class="lw-table-wrap">
        <table class="lw-table">
          <thead>
            <tr>
              <th>Ability</th>
              <th>Kind</th>
              <th>Key</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map(
                (r) => `
                <tr>
                  <td><strong>${esc(r.name || r.abilityId || '—')}</strong></td>
                  <td><span class="lw-badge lw-badge-muted">${esc(r.kind || 'record')}</span></td>
                  <td class="lw-mono" style="font-size:11.5px;color:var(--text-dim)">${esc(r.id)}</td>
                  <td>${esc(r.stringValue || r.effectSummary || r.description || '')}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`;
  };

  modesEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mode]');
    if (!btn) return;
    docState.mode = btn.getAttribute('data-mode');
    paint();
  });
  treesEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tree]');
    if (!btn) return;
    docState.treeId = btn.getAttribute('data-tree');
    paint();
  });
  qEl.addEventListener('input', () => {
    docState.q = qEl.value;
    paint();
  });

  paint();
}

/* ==========================================================================
   3. ACHIEVEMENTS (68 records with filter & search)
   ========================================================================== */

export function renderAchievementsView(mainEl, store, selectedId) {
  const totalGems = store.achievements.reduce((sum, a) => sum + (Number(a.gemReward) || 0), 0);

  mainEl.innerHTML = `
    <div data-view="achievements">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">Achievements</h1>
          <p class="lw-page-sub">All ${store.achievements.length} in-game achievements including Hidden Hero clues, Luna Boss milestones, and Luna Area clears.</p>
        </div>
        <div class="lw-stat-strip">
          <span class="lw-stat-pill"><strong>${store.achievements.length}</strong> Total</span>
          <span class="lw-stat-pill"><strong>${totalGems.toLocaleString()}</strong> Gems</span>
        </div>
      </div>

      <div class="lw-controls">
        <div class="lw-control-row">
          <input type="search" id="lw-ach-q" class="lw-input lw-input-grow" placeholder="Search achievements or unlock conditions…" value="${esc(achState.q)}" aria-label="Search achievements">
        </div>
        <div class="lw-chip-group" id="lw-ach-cats" role="group" aria-label="Filter by achievement category">
          <button type="button" class="lw-chip" data-cat="ALL">All <span class="lw-chip-n">${store.achievements.length}</span></button>
          ${store.achievementCategories
            .map((c) => {
              const cnt = store.achievements.filter((a) => a.category === c).length;
              return `<button type="button" class="lw-chip" data-cat="${esc(c)}">${esc(c)} <span class="lw-chip-n">${cnt}</span></button>`;
            })
            .join('')}
        </div>
      </div>

      <div class="lw-result-meta" id="lw-ach-meta"></div>
      <div id="lw-ach-results"></div>
    </div>
  `;

  const qEl = mainEl.querySelector('#lw-ach-q');
  const catsEl = mainEl.querySelector('#lw-ach-cats');
  const metaEl = mainEl.querySelector('#lw-ach-meta');
  const resEl = mainEl.querySelector('#lw-ach-results');

  const catBadge = (cat) => {
    if (cat === 'Luna Boss') return 'lw-badge-boss';
    if (cat === 'Luna Area') return 'lw-badge-raid';
    if (cat === 'Hidden Hero') return 'lw-badge-epic';
    return 'lw-badge-muted';
  };

  const paint = () => {
    catsEl.querySelectorAll('[data-cat]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-cat') === achState.category);
    });

    const q = achState.q.trim().toLowerCase();
    const list = store.achievements.filter((a) => {
      if (achState.category !== 'ALL' && a.category !== achState.category) return false;
      if (q && !store.achievementSearch.get(a.id).includes(q)) return false;
      return true;
    });
    const shownGems = list.reduce((sum, a) => sum + (Number(a.gemReward) || 0), 0);

    metaEl.innerHTML = `
      <span>Showing <strong>${list.length}</strong> of ${store.achievements.length} achievements · <strong class="lw-gold-text">${shownGems.toLocaleString()}</strong> Gems</span>
      ${q || achState.category !== 'ALL' ? `<button type="button" class="lw-btn-link" id="lw-ach-reset">Reset filters</button>` : ''}
    `;
    metaEl.querySelector('#lw-ach-reset')?.addEventListener('click', () => {
      achState.category = 'ALL';
      achState.q = '';
      qEl.value = '';
      paint();
    });

    if (!list.length) {
      resEl.innerHTML = `<div class="lw-empty-state">No achievements match your current filter.</div>`;
      return;
    }

    resEl.innerHTML = `
      <div class="lw-table-wrap">
        <table class="lw-table lw-sys-ach-table">
          <thead>
            <tr>
              <th>Achievement</th>
              <th>Category</th>
              <th>Unlock Condition / Clue</th>
              <th style="text-align:right">Reward</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map(
                (a) => `
                <tr class="${selectedId === a.id ? 'is-selected' : ''}" id="ach-${esc(a.id)}">
                  <td>
                    <div class="lw-sys-ach-name">${esc(a.name)}</div>
                    <div class="lw-mono" style="font-size:11px;color:var(--text-dim)">${esc(a.id)}</div>
                  </td>
                  <td><span class="lw-badge ${catBadge(a.category)}">${esc(a.category)}</span></td>
                  <td style="color:var(--text-secondary)">${esc(a.unlockCondition || a.description || '')}</td>
                  <td style="text-align:right;white-space:nowrap"><span class="lw-badge lw-badge-gold">${esc(a.gemReward ?? 0)} Gems</span></td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  };

  qEl.addEventListener('input', () => {
    achState.q = qEl.value;
    paint();
  });
  catsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    achState.category = btn.getAttribute('data-cat');
    paint();
  });

  paint();
}

/* ==========================================================================
   4. STATUS EFFECTS (37 Toxicology statuses)
   ========================================================================== */

export function renderStatusesView(mainEl, store, selectedId) {
  const buffCount = store.statusEffects.filter((s) => s.type === 'Buff').length;
  const debuffCount = store.statusEffects.filter((s) => s.type === 'Debuff').length;
  const stackCount = store.statusEffects.filter((s) => s.stackable).length;
  const persistCount = store.statusEffects.filter((s) => s.serialized).length;

  mainEl.innerHTML = `
    <div data-view="statuses">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">Status Effects (Toxicology)</h1>
          <p class="lw-page-sub">All ${store.statusEffects.length} combat status effects in exact in-game Toxicology order, including stackability, persistence, log labels, and mechanics.</p>
        </div>
        <div class="lw-stat-strip">
          <span class="lw-stat-pill"><strong>${store.statusEffects.length}</strong> Total</span>
          <span class="lw-stat-pill"><strong>${buffCount}</strong> Buffs</span>
          <span class="lw-stat-pill"><strong>${debuffCount}</strong> Debuffs</span>
        </div>
      </div>

      <div class="lw-controls">
        <div class="lw-control-row">
          <input type="search" id="lw-status-q" class="lw-input lw-input-grow" placeholder="Search status name, log label, or effect…" value="${esc(statusState.q)}" aria-label="Search status effects">
        </div>
        <div class="lw-chip-group" id="lw-status-filters" role="group" aria-label="Filter status effects">
          <button type="button" class="lw-chip" data-filter="ALL">All <span class="lw-chip-n">${store.statusEffects.length}</span></button>
          <button type="button" class="lw-chip" data-filter="Buff">Buff <span class="lw-chip-n">${buffCount}</span></button>
          <button type="button" class="lw-chip" data-filter="Debuff">Debuff <span class="lw-chip-n">${debuffCount}</span></button>
          <button type="button" class="lw-chip" data-filter="Stackable">Stackable <span class="lw-chip-n">${stackCount}</span></button>
          <button type="button" class="lw-chip" data-filter="Persists">Persists <span class="lw-chip-n">${persistCount}</span></button>
        </div>
      </div>

      <div class="lw-result-meta" id="lw-status-meta"></div>
      <div id="lw-status-results"></div>
    </div>
  `;

  const qEl = mainEl.querySelector('#lw-status-q');
  const filtersEl = mainEl.querySelector('#lw-status-filters');
  const metaEl = mainEl.querySelector('#lw-status-meta');
  const resEl = mainEl.querySelector('#lw-status-results');

  const paint = () => {
    filtersEl.querySelectorAll('[data-filter]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-filter') === statusState.filter);
    });

    const q = statusState.q.trim().toLowerCase();
    const list = store.statusEffects.filter((s) => {
      if (statusState.filter === 'Buff' && s.type !== 'Buff') return false;
      if (statusState.filter === 'Debuff' && s.type !== 'Debuff') return false;
      if (statusState.filter === 'Stackable' && !s.stackable) return false;
      if (statusState.filter === 'Persists' && !s.serialized) return false;
      if (q && !store.statusSearch.get(s.id).includes(q)) return false;
      return true;
    });

    metaEl.innerHTML = `
      <span>Showing <strong>${list.length}</strong> of ${store.statusEffects.length} status effects</span>
      ${q || statusState.filter !== 'ALL' ? `<button type="button" class="lw-btn-link" id="lw-status-reset">Reset filters</button>` : ''}
    `;
    metaEl.querySelector('#lw-status-reset')?.addEventListener('click', () => {
      statusState.filter = 'ALL';
      statusState.q = '';
      qEl.value = '';
      paint();
    });

    if (!list.length) {
      resEl.innerHTML = `<div class="lw-empty-state">No status effects match your current filter.</div>`;
      return;
    }

    resEl.innerHTML = `
      <div class="lw-sys-status-grid">
        ${list
          .map(
            (s) => `
            <article class="lw-sys-status-card ${selectedId === s.id ? 'is-selected' : ''}" id="status-${esc(s.id)}">
              <div class="lw-sys-status-top">
                <span class="lw-sprite-well">
                  ${s.sprite ? `<img class="lw-sprite" src="${esc(s.sprite)}" alt="${esc(s.name)}" loading="lazy">` : ''}
                </span>
                <div class="lw-card-body">
                  <div class="lw-sys-status-title-row">
                    <span class="lw-card-title">${esc(formatStatusName(s.name))}</span>
                    <span class="lw-mono" style="font-size:11px;color:var(--text-dim)">#${esc(s.order ?? '—')}</span>
                  </div>
                  <div class="lw-card-tags" style="margin-top:4px">
                    <span class="lw-badge ${s.type === 'Buff' ? 'lw-badge-craft' : 'lw-badge-boss'}">${esc(s.type)}</span>
                    ${s.stackable ? `<span class="lw-badge lw-badge-gold">Stackable</span>` : ''}
                    ${s.serialized ? `<span class="lw-badge lw-badge-raid">Persists</span>` : ''}
                  </div>
                </div>
              </div>
              <p class="lw-sys-status-desc">${esc(s.description || '')}</p>
              ${s.logLabel ? `<div class="lw-muted-note" style="font-size:11.5px">Combat log: <span class="lw-mono" style="color:var(--text-secondary)">${esc(s.logLabel)}</span></div>` : ''}
            </article>`
          )
          .join('')}
      </div>
    `;
  };

  qEl.addEventListener('input', () => {
    statusState.q = qEl.value;
    paint();
  });
  filtersEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    statusState.filter = btn.getAttribute('data-filter');
    paint();
  });

  paint();
}

/* ==========================================================================
   5. HQ UPGRADES (10 upgrades)
   ========================================================================== */

export function renderUpgradesView(mainEl, store, selectedId) {
  const maxTotalGems = store.upgrades.reduce((sum, u) => sum + (Number(u.gemPrice) || 0) * (Number(u.maxPurchases) || 1), 0);

  mainEl.innerHTML = `
    <div data-view="upgrades">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">HQ Upgrades</h1>
          <p class="lw-page-sub">All ${store.upgrades.length} permanent gem-shop Headquarters upgrades for Market, Quarters, Shelter, Storage, Tavern, and Workshop.</p>
        </div>
        <div class="lw-stat-strip">
          <span class="lw-stat-pill"><strong>${store.upgrades.length}</strong> Upgrades</span>
          <span class="lw-stat-pill"><strong>${maxTotalGems.toLocaleString()}</strong> Max Gems</span>
        </div>
      </div>

      <div class="lw-controls">
        <div class="lw-control-row">
          <input type="search" id="lw-upg-q" class="lw-input lw-input-grow" placeholder="Search HQ upgrades…" value="${esc(upgradeState.q)}" aria-label="Search HQ upgrades">
        </div>
        <div class="lw-chip-group" id="lw-upg-cats" role="group" aria-label="Filter by building">
          <button type="button" class="lw-chip" data-cat="ALL">All <span class="lw-chip-n">${store.upgrades.length}</span></button>
          ${store.upgradeCategories
            .map((c) => {
              const cnt = store.upgrades.filter((u) => u.category === c).length;
              return `<button type="button" class="lw-chip" data-cat="${esc(c)}">${esc(c)} <span class="lw-chip-n">${cnt}</span></button>`;
            })
            .join('')}
        </div>
      </div>

      <div class="lw-result-meta" id="lw-upg-meta"></div>
      <div id="lw-upg-results"></div>
    </div>
  `;

  const qEl = mainEl.querySelector('#lw-upg-q');
  const catsEl = mainEl.querySelector('#lw-upg-cats');
  const metaEl = mainEl.querySelector('#lw-upg-meta');
  const resEl = mainEl.querySelector('#lw-upg-results');

  const paint = () => {
    catsEl.querySelectorAll('[data-cat]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-cat') === upgradeState.category);
    });

    const q = upgradeState.q.trim().toLowerCase();
    const list = store.upgrades.filter((u) => {
      if (upgradeState.category !== 'ALL' && u.category !== upgradeState.category) return false;
      if (q && !store.upgradeSearch.get(u.id).includes(q)) return false;
      return true;
    });

    metaEl.innerHTML = `
      <span>Showing <strong>${list.length}</strong> of ${store.upgrades.length} HQ upgrades</span>
      ${q || upgradeState.category !== 'ALL' ? `<button type="button" class="lw-btn-link" id="lw-upg-reset">Reset filters</button>` : ''}
    `;
    metaEl.querySelector('#lw-upg-reset')?.addEventListener('click', () => {
      upgradeState.category = 'ALL';
      upgradeState.q = '';
      qEl.value = '';
      paint();
    });

    if (!list.length) {
      resEl.innerHTML = `<div class="lw-empty-state">No HQ upgrades match your current filter.</div>`;
      return;
    }

    resEl.innerHTML = `
      <div class="lw-sys-upg-grid">
        ${list
          .map((u) => {
            const maxP = Number(u.maxPurchases) || 1;
            const unitPrice = Number(u.gemPrice) || 0;
            const totalPrice = unitPrice * maxP;
            return `
              <article class="lw-sys-upg-card ${selectedId === u.id ? 'is-selected' : ''}" id="upg-${esc(u.id)}">
                <div class="lw-sys-status-top">
                  <span class="lw-sprite-well is-lg">
                    ${u.sprite ? `<img class="lw-sprite" src="${esc(u.sprite)}" alt="${esc(u.name)}" loading="lazy">` : ''}
                  </span>
                  <div class="lw-card-body">
                    <div class="lw-card-title">${esc(u.name)}</div>
                    <div class="lw-card-tags" style="margin-top:5px">
                      <span class="lw-badge lw-badge-raid">${esc(u.category)}</span>
                      <span class="lw-badge lw-badge-gold">${unitPrice.toLocaleString()} Gems</span>
                      <span class="lw-badge lw-badge-muted">Max ${maxP}${maxP > 1 ? ` (${totalPrice.toLocaleString()} total)` : ''}</span>
                    </div>
                  </div>
                </div>
                <p class="lw-sys-status-desc">${esc(u.description || '')}</p>
              </article>`;
          })
          .join('')}
      </div>
    `;
  };

  qEl.addEventListener('input', () => {
    upgradeState.q = qEl.value;
    paint();
  });
  catsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    upgradeState.category = btn.getAttribute('data-cat');
    paint();
  });

  paint();
}

/* ==========================================================================
   6. CHANGELOG (#/changelog — dynamically loads & parses CHANGELOG.md)
   ========================================================================== */

function formatInlineMarkdown(raw) {
  let s = esc(raw);
  // Links [text](url) — allow only http/https/# relative URLs
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|#[^\s)]*)\)/g, (_, label, url) => {
    const isExt = /^https?:\/\//i.test(url);
    return `<a class="lw-md-link" href="${url}"${isExt ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
  });
  // Inline code
  s = s.replace(/`([^`]+)`/g, '<code class="lw-md-code">$1</code>');
  // Bold
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return s;
}

function parseChangelogMarkdown(md) {
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  let title = 'Changelog';
  const metaQuotes = [];
  const releases = [];
  let curRelease = null;
  let curSub = null;

  const ensureSub = (heading) => {
    if (!curRelease) {
      curRelease = { title: 'Notes', subs: [] };
      releases.push(curRelease);
    }
    curSub = { heading: heading || '', items: [], paragraphs: [] };
    curRelease.subs.push(curSub);
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line === '---') continue;

    if (line.startsWith('# ')) {
      title = line.slice(2).trim();
    } else if (line.startsWith('>')) {
      const text = line.replace(/^>\s?/, '').trim();
      if (text) metaQuotes.push(text);
    } else if (line.startsWith('## ')) {
      curRelease = { title: line.slice(3).trim(), subs: [] };
      releases.push(curRelease);
      curSub = null;
    } else if (line.startsWith('### ')) {
      ensureSub(line.slice(4).trim());
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!curSub) ensureSub('');
      curSub.items.push(line.slice(2).trim());
    } else {
      if (!curSub) ensureSub('');
      curSub.paragraphs.push(line);
    }
  }

  return { title, metaQuotes, releases };
}

export function renderChangelogView(mainEl) {
  mainEl.innerHTML = `
    <div data-view="changelog">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">Changelog</h1>
          <p class="lw-page-sub">Release history loaded live from <code>CHANGELOG.md</code>.</p>
        </div>
      </div>
      <div id="lw-changelog-body">
        <div class="lw-loading"><span class="lw-spinner" aria-hidden="true"></span><span>Loading CHANGELOG.md…</span></div>
      </div>
    </div>
  `;

  const bodyEl = mainEl.querySelector('#lw-changelog-body');

  const renderParsed = (md) => {
    const parsed = parseChangelogMarkdown(md);
    const metaHtml = parsed.metaQuotes.length
      ? `<div class="lw-callout" style="margin-bottom:16px">
           <div class="lw-callout-title">${esc(parsed.metaQuotes[0].replace(/\*\*/g, ''))}</div>
           ${parsed.metaQuotes
             .slice(1)
             .map((q) => `<div class="lw-callout-text">${formatInlineMarkdown(q.replace(/^[-*]\s+/, ''))}</div>`)
             .join('')}
         </div>`
      : '';

    const relHtml = parsed.releases
      .map(
        (rel, idx) => `
        <article class="lw-sys-cl-card ${idx === 0 ? 'is-latest' : ''}">
          <div class="lw-sys-cl-head">
            <h2 class="lw-sys-cl-title">${formatInlineMarkdown(rel.title)}</h2>
            ${idx === 0 ? '<span class="lw-badge lw-badge-gold">Latest</span>' : ''}
          </div>
          ${rel.subs
            .map(
              (sub) => `
              <div class="lw-sys-cl-sub">
                ${sub.heading ? `<h3 class="lw-sys-cl-subhead">${formatInlineMarkdown(sub.heading)}</h3>` : ''}
                ${sub.paragraphs.map((p) => `<p class="lw-sys-cl-p">${formatInlineMarkdown(p)}</p>`).join('')}
                ${
                  sub.items.length
                    ? `<ul class="lw-sys-cl-list">${sub.items.map((it) => `<li>${formatInlineMarkdown(it)}</li>`).join('')}</ul>`
                    : ''
                }
              </div>`
            )
            .join('')}
        </article>`
      )
      .join('');

    bodyEl.innerHTML = metaHtml + (relHtml || `<div class="lw-empty-state">No changelog entries found.</div>`);
  };

  if (changelogCache) {
    renderParsed(changelogCache);
    return;
  }

  fetch('CHANGELOG.md')
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.text();
    })
    .then((text) => {
      changelogCache = text;
      if (mainEl.querySelector('[data-view="changelog"]')) {
        renderParsed(text);
      }
    })
    .catch((err) => {
      if (!mainEl.querySelector('[data-view="changelog"]')) return;
      bodyEl.innerHTML = `
        <div class="lw-empty-state">
          <strong class="lw-gold-text">Could not load CHANGELOG.md</strong>
          <span>${esc(err?.message || String(err))}</span>
          <button type="button" class="lw-tool-btn" id="lw-cl-retry">Retry</button>
        </div>`;
      bodyEl.querySelector('#lw-cl-retry')?.addEventListener('click', () => renderChangelogView(mainEl));
    });
}
