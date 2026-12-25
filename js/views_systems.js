/* ==========================================================================
   Luna Wiki Systems & Reference Views (js/views_systems.js)
   - Pets (24 pets grouped by 8 families, traits/bonuses, clickable egg sprites)
   - Doctrines (8 trees / 40 unique abilities)
   - Achievements (68 records with category filter & search)
   - Status Effects (37 Toxicology statuses in authoritative in-game order)
   - Changelog (#/changelog, Wiki Changelog + Game Changelog landing view)
   ========================================================================== */

import { esc } from './views_core.js';
import { getStore, SPOILER_UNLOCK_UI_HIDDEN } from './store.js';

const petState = {
  family: 'Avian',
  rarity: 'ALL',
  q: '',
};

const docState = {
  treeId: 'ALL',
  q: '',
};

const achState = {
  category: 'General', // 'General' | 'Hidden Hero' | 'ALL'
  q: '',
};

const statusState = {
  filter: 'Buff', // 'Buff' | 'Debuff' | 'Stackable' | 'Persists' | 'ALL'
  q: '',
};

let changelogCache = null;
const changelogState = {
  tab: 'wiki', // 'wiki' | 'game'
  expanded: new Set(),
};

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

const PET_ABILITY_INFO = {
  DECOY: {
    cardDesc: "1% × level chance; raises threat & can't be hit.",
    scaling: 'Decoy trigger chance: 1% × level',
    detailDesc: "Raises threat and can't be hit when Decoy triggers (1% × level).",
  },
  MAGIC: {
    cardDesc: '0.3% × level on ally turns; applies random status.',
    scaling: 'Status chance: 0.3% × level; turns: round(1 + 0.028 × level)',
    detailDesc: 'On 0.3% × level of allies turns, applies a random status for round(1 + 0.028 × level) turns.',
  },
  BRIGHT: {
    cardDesc: 'Reduces darkness by round(1 + 0.5 × level).',
    scaling: 'Darkness reduction: round(1 + 0.5 × level)',
    detailDesc: 'Reduces darkness by round(1 + 0.5 × level).',
  },
  EXPERIENCE: {
    cardDesc: 'Boosts experience gained by 0.4% × level.',
    scaling: 'XP bonus: +0.4% × level',
    detailDesc: 'Boosts experience gained by +0.4% × level.',
  },
  DROPS: {
    cardDesc: '0.3% × level chance to roll drops twice.',
    scaling: 'Double-drop chance: +0.3% × level',
    detailDesc: '0.3% × level chance to roll drops twice.',
  },
  FIGHTER: {
    cardDesc: 'Attacks on ally turns (1 + 0.5 × level dmg).',
    scaling: 'Attack damage: 1 + 0.5 × level',
    detailDesc: 'On allies turns, attacks for 1 + 0.5 × level damage.',
  },
  BARRIER: {
    cardDesc: 'Blocks round(1 + 0.1 × level) damage from any source.',
    scaling: 'Shield/barrier: round(1 + 0.1 × level)',
    detailDesc: 'Blocks round(1 + 0.1 × level) damage from any source.',
  },
  SAVAGE: {
    cardDesc: '0.3% × level on crit to apply multiplier twice.',
    scaling: 'Crit multiplier proc: +0.3% × level',
    detailDesc: 'Critical hits have a 0.3% × level chance to apply the multiplier twice.',
  },
  OPPORTUNIST: {
    cardDesc: 'Executes enemies below 0.2% × level HP.',
    scaling: 'Execute threshold: 0.2% × level HP',
    detailDesc: 'Executes enemies below 0.2% × level HP.',
  },
  BLOODCRAVE: {
    cardDesc: 'Increases bleed damage by floor(0.5 × level)%.',
    scaling: 'Bleed damage bonus: +floor(0.5 × level)%',
    detailDesc: 'Increases bleed damage dealt by floor(0.5 × level)%.',
  },
  LACERATE: {
    cardDesc: '0.6% × level chance for bleed to tick twice.',
    scaling: 'Bleed double-tick chance: 0.6% × level',
    detailDesc: 'Bleed has a 0.6% × level chance to deal damage twice in a turn.',
  },
  SERRATED: {
    cardDesc: '0.6% × level chance to inflict bleed twice.',
    scaling: 'Double-bleed chance: 0.6% × level',
    detailDesc: 'Bleed infliction has a 0.6% × level chance to inflict bleed twice.',
  },
  LIFESTEAL: {
    cardDesc: 'Grants +0.15% × level lifesteal.',
    scaling: 'Lifesteal: +0.15% × level',
    detailDesc: 'Grants +0.15% × level lifesteal.',
  },
  COUNTERATTACK: {
    cardDesc: 'Counterattack chance +0.35% × level.',
    scaling: 'Counterattack chance: +0.35% × level',
    detailDesc: 'Increases counterattack chance by +0.35% × level.',
  },
  REGENERATION: {
    cardDesc: 'Allies regen round(1 + 0.3 × level) HP/turn.',
    scaling: 'HP regen/turn: round(1 + 0.3 × level)',
    detailDesc: 'Allies regenerate round(1 + 0.3 × level) HP per turn.',
  },
  HEALER: {
    cardDesc: 'Heals on ally turns (1 + 0.2 × level HP).',
    scaling: 'Heal amount: 1 + 0.2 × level',
    detailDesc: 'On allies turns, heals for 1 + 0.2 × level HP.',
  },
};

function cleanPetAbilityDesc(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  s = s.replace(/^Threat:\s*%s;\s*/i, '');
  s = s.replace(/%s-%s/g, 'scaling amount');
  s = s.replace(/%s%%/g, 'scaling value');
  s = s.replace(/%s/g, 'scaling value');
  s = s.replace(/\s{2,}/g, ' ').trim();
  return s;
}

function getPetAbilityInfo(a) {
  if (!a) return null;
  const id = String(a.id || '').toUpperCase();
  if (PET_ABILITY_INFO[id]) return PET_ABILITY_INFO[id];
  return null;
}

function getPetAbilityCardDesc(a) {
  const info = getPetAbilityInfo(a);
  if (info?.cardDesc) return info.cardDesc;
  const cleaned = cleanPetAbilityDesc(a?.description);
  if (cleaned) return cleaned;
  return String(a?.scaling || '').trim();
}

function getPetAbilityScaling(a) {
  const info = getPetAbilityInfo(a);
  if (info?.scaling) return info.scaling;
  return String(a?.scaling || '').trim();
}

function getPetAbilityDetailDesc(a) {
  const info = getPetAbilityInfo(a);
  if (info?.detailDesc) return info.detailDesc;
  return cleanPetAbilityDesc(a?.description);
}

function getAchievementDisplayCategory(a) {
  return a?.category === 'Hidden Hero' ? 'Hidden Hero' : 'General';
}

/* ==========================================================================
   1. PETS (24 pets grouped by 8 families)
   ========================================================================== */

export function renderPetsView(mainEl, store, selectedId) {
  if (selectedId && store.petById.has(selectedId)) {
    const selPet = store.petById.get(selectedId);
    if (petState.family !== 'ALL' && petState.family !== selPet.family) {
      petState.family = selPet.family;
    }
  }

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
            ${['Common', 'Rare', 'Epic', 'ALL']
              .map((r) => `<button type="button" class="lw-chip" data-rarity="${r}">${r === 'ALL' ? 'All Rarities' : r}</button>`)
              .join('')}
          </div>
        </div>
        <div class="lw-chip-group" id="lw-pet-families" role="group" aria-label="Filter by family">
          ${store.petFamilies
            .map(
              (f) => `<button type="button" class="lw-chip" data-family="${esc(f.family)}">${esc(f.family)} <span class="lw-chip-n">${f.pets.length}</span></button>`
            )
            .join('')}
          <button type="button" class="lw-chip" data-family="ALL">All Families <span class="lw-chip-n">${store.petFamilies.length}</span></button>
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
    const filtering = Boolean(q) || petState.family !== 'Avian' || petState.rarity !== 'ALL';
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
                const abilities = p.guaranteedFirstAbilities || [];
                const abilitiesHtml = abilities.length
                  ? `<ul class="lw-pet-abilities">
                      ${abilities
                        .map((a) => {
                          const shortDesc = getPetAbilityCardDesc(a);
                          return `
                            <li class="lw-pet-ability-item">
                              <strong class="lw-pet-ability-name">${esc(a.name)}</strong>${shortDesc ? `<span class="lw-pet-ability-desc"> — ${esc(shortDesc)}</span>` : ''}
                            </li>`;
                        })
                        .join('')}
                    </ul>`
                  : '';
                return `
                  <a class="lw-card lw-pet-card ${selected}" href="#/pets/${encodeURIComponent(p.id)}" data-entity-id="${esc(p.id)}">
                    <span class="lw-sprite-well">
                      <img class="lw-sprite" src="${esc(p.sprite)}" alt="${esc(p.name)}" loading="lazy">
                    </span>
                    <div class="lw-card-body">
                      <div class="lw-card-title">${esc(p.name)}</div>
                      <div class="lw-card-sub">${esc(p.hatchChance)}% hatch · ${esc(p.abilitySlots)} ability ${p.abilitySlots === 1 ? 'slot' : 'slots'}</div>
                      <div class="lw-card-tags">
                        <span class="lw-badge ${rarityBadgeClass(p.rarity)}">${esc(p.rarity)}</span>
                      </div>
                      ${abilitiesHtml}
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
      petState.family = 'Avian';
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
                .map((a) => {
                  const scaling = getPetAbilityScaling(a);
                  const detailDesc = getPetAbilityDetailDesc(a);
                  return `
                  <div class="lw-skill-box">
                    <div class="lw-skill-name">${esc(a.name)}</div>
                    ${scaling ? `<div class="lw-gold-text" style="font-size:12px;margin-top:2px">${esc(scaling)}</div>` : ''}
                    ${detailDesc ? `<div class="lw-skill-desc">${esc(detailDesc)}</div>` : ''}
                  </div>`;
                })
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
   2. DOCTRINES (8 trees / 40 unique abilities)
   ========================================================================== */

export function renderDoctrinesView(mainEl, store, selectedId) {
  if (selectedId && store.doctrineTreeById.has(selectedId)) {
    docState.treeId = selectedId;
  }

  mainEl.innerHTML = `
    <div data-view="doctrines">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">Ascension Doctrines</h1>
          <p class="lw-page-sub">All ${store.doctrineTrees.length} Doctrine paths and ${store.doctrineAbilities.length} unique abilities. Tier 10 classes and Lv.50+ Hidden Heroes unlock dual Doctrine slots sharing one point pool.</p>
        </div>
        <div class="lw-stat-strip">
          <span class="lw-stat-pill"><strong>${store.doctrineTrees.length}</strong> Trees</span>
          <span class="lw-stat-pill"><strong>${store.doctrineAbilities.length}</strong> Abilities</span>
        </div>
      </div>

      <div class="lw-controls">
        <div class="lw-control-row">
          <input type="search" id="lw-doc-q" class="lw-input lw-input-grow" placeholder="Search doctrine trees, abilities, effects…" value="${esc(docState.q)}" aria-label="Search doctrines">
        </div>
        <div class="lw-chip-group" id="lw-doc-trees" role="group" aria-label="Filter by Doctrine tree">
          ${store.doctrineTrees
            .map(
              (t) =>
                `<button type="button" class="lw-chip" data-tree="${esc(t.id)}">${esc(t.name.replace(/^Doctrine of\s+/i, ''))}</button>`
            )
            .join('')}
          <button type="button" class="lw-chip" data-tree="ALL">All Trees</button>
        </div>
      </div>

      <div class="lw-result-meta" id="lw-doc-meta"></div>
      <div id="lw-doc-results"></div>
    </div>
  `;

  const qEl = mainEl.querySelector('#lw-doc-q');
  const treesEl = mainEl.querySelector('#lw-doc-trees');
  const metaEl = mainEl.querySelector('#lw-doc-meta');
  const resEl = mainEl.querySelector('#lw-doc-results');

  const paint = () => {
    treesEl.querySelectorAll('[data-tree]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-tree') === docState.treeId);
    });

    const q = docState.q.trim().toLowerCase();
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
  };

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
  if (selectedId && store.achievementById.has(selectedId)) {
    const selAch = store.achievementById.get(selectedId);
    const selCat = getAchievementDisplayCategory(selAch);
    if (achState.category !== 'ALL' && achState.category !== selCat) {
      achState.category = selCat;
    }
  }

  const totalGems = store.achievements.reduce((sum, a) => sum + (Number(a.gemReward) || 0), 0);
  const generalCount = store.achievements.filter((a) => getAchievementDisplayCategory(a) === 'General').length;
  const hiddenCount = store.achievements.filter((a) => getAchievementDisplayCategory(a) === 'Hidden Hero').length;

  mainEl.innerHTML = `
    <div data-view="achievements">
      <div class="lw-page-head">
        <div>
          <h1 class="lw-page-title">Achievements</h1>
          <p class="lw-page-sub">All ${store.achievements.length} in-game achievements including general milestones and Hidden Hero clues.</p>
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
          <button type="button" class="lw-chip" data-cat="General">General <span class="lw-chip-n">${generalCount}</span></button>
          <button type="button" class="lw-chip" data-cat="Hidden Hero">Hidden Hero <span class="lw-chip-n">${hiddenCount}</span></button>
          <button type="button" class="lw-chip" data-cat="ALL">All <span class="lw-chip-n">${store.achievements.length}</span></button>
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

  const catBadge = (cat) => (cat === 'Hidden Hero' ? 'lw-badge-epic' : 'lw-badge-muted');

  const paint = () => {
    catsEl.querySelectorAll('[data-cat]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-cat') === achState.category);
    });

    const q = achState.q.trim().toLowerCase();
    const list = store.achievements.filter((a) => {
      if (achState.category !== 'ALL' && getAchievementDisplayCategory(a) !== achState.category) return false;
      if (q && !store.achievementSearch.get(a.id).includes(q)) return false;
      return true;
    });
    const shownGems = list.reduce((sum, a) => sum + (Number(a.gemReward) || 0), 0);

    metaEl.innerHTML = `
      <span>Showing <strong>${list.length}</strong> of ${store.achievements.length} achievements · <strong class="lw-gold-text">${shownGems.toLocaleString()}</strong> Gems</span>
      ${q || achState.category !== 'General' ? `<button type="button" class="lw-btn-link" id="lw-ach-reset">Reset filters</button>` : ''}
    `;
    metaEl.querySelector('#lw-ach-reset')?.addEventListener('click', () => {
      achState.category = 'General';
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
              .map((a) => {
                const displayCat = getAchievementDisplayCategory(a);
                return `
                <tr class="${selectedId === a.id ? 'is-selected' : ''}" id="ach-${esc(a.id)}">
                  <td>
                    <div class="lw-sys-ach-name">${esc(a.name)}</div>
                  </td>
                  <td><span class="lw-badge ${catBadge(displayCat)}">${esc(displayCat)}</span></td>
                  <td style="color:var(--text-secondary)">${esc(a.unlockCondition || a.description || '')}</td>
                  <td style="text-align:right;white-space:nowrap"><span class="lw-badge lw-badge-gold">${esc(a.gemReward ?? 0)} Gems</span></td>
                </tr>`;
              })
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
  if (selectedId && store.statusById.has(selectedId)) {
    const selStatus = store.statusById.get(selectedId);
    if (statusState.filter === 'Buff' && selStatus.type !== 'Buff') {
      statusState.filter = selStatus.type === 'Debuff' ? 'Debuff' : 'ALL';
    } else if (statusState.filter === 'Debuff' && selStatus.type !== 'Debuff') {
      statusState.filter = selStatus.type === 'Buff' ? 'Buff' : 'ALL';
    }
  }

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
          <button type="button" class="lw-chip" data-filter="Buff">Buff <span class="lw-chip-n">${buffCount}</span></button>
          <button type="button" class="lw-chip" data-filter="Debuff">Debuff <span class="lw-chip-n">${debuffCount}</span></button>
          <button type="button" class="lw-chip" data-filter="Stackable">Stackable <span class="lw-chip-n">${stackCount}</span></button>
          <button type="button" class="lw-chip" data-filter="Persists">Persists <span class="lw-chip-n">${persistCount}</span></button>
          <button type="button" class="lw-chip" data-filter="ALL">All <span class="lw-chip-n">${store.statusEffects.length}</span></button>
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
      ${q || statusState.filter !== 'Buff' ? `<button type="button" class="lw-btn-link" id="lw-status-reset">Reset filters</button>` : ''}
    `;
    metaEl.querySelector('#lw-status-reset')?.addEventListener('click', () => {
      statusState.filter = 'Buff';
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
   5. CHANGELOG (#/changelog — dynamically loads & parses CHANGELOG.md)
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

function getReleaseHighlights(rel) {
  const highlights = [];
  for (const sub of rel.subs || []) {
    if (sub.heading) highlights.push(sub.heading);
    if (highlights.length >= 3) return highlights;
  }
  if (highlights.length < 2) {
    for (const sub of rel.subs || []) {
      for (const item of sub.items || []) {
        const lead = item.match(/^\*\*([^*]+?):?\*\*/)?.[1]?.replace(/:$/, '') || item;
        if (lead && !highlights.includes(lead)) highlights.push(lead);
        if (highlights.length >= 3) return highlights;
      }
    }
  }
  return highlights;
}

function getReleaseItemCount(rel) {
  return (rel.subs || []).reduce((sum, sub) => sum + (sub.items?.length || 0), 0);
}

const MOD_DISCORD_URL = 'https://discord.gg/QX7DCdetn';

const LUNA_DUNGEON_IDS = ['SnakePits', 'MetropolisBathedInYellow'];
const LUNA_RAID_IDS = ['ChurchOfTheFalseGod', 'SunkenMonolith', 'SorrowfulSeas'];

const LOCK_ICON_SVG = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.6"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>`;

function renderAreaMiniCard(area) {
  if (!area) return '';
  const typeLabel = area.type === 'Raid' ? (area.isEpic ? 'Epic Raid' : 'Raid') : 'Dungeon';
  const typeClass = area.type === 'Raid' ? (area.isEpic ? 'lw-badge-epic' : 'lw-badge-raid') : 'lw-badge-craft';
  const metaParts = [];
  if (area.partySize) metaParts.push(`Party ${area.partySize}`);
  if (area.darkness) metaParts.push(`Dark ${area.darkness}`);
  if (area.bosses?.length) metaParts.push(`${area.bosses.length} ${area.bosses.length === 1 ? 'boss' : 'bosses'}`);
  return `
    <a class="lw-wn-area-card" href="#/areas/${encodeURIComponent(area.id)}">
      <div class="lw-wn-area-thumb">
        <img class="lw-wn-area-img" src="${esc(area.sprite)}" alt="${esc(area.name)}">
        <span class="lw-badge ${typeClass} lw-wn-area-badge">${esc(typeLabel)}</span>
      </div>
      <div class="lw-wn-area-body">
        <div class="lw-wn-area-name">${esc(area.name)}</div>
        ${metaParts.length ? `<div class="lw-wn-area-meta">${esc(metaParts.join(' · '))}</div>` : ''}
      </div>
    </a>`;
}

function renderWhatsNewLeft(store) {
  const heroes = store?.heroes || [];
  const t9Count = heroes.filter((h) => h.tier === 9).length || 20;
  const t10Count = heroes.filter((h) => h.tier === 10 && h.promotionType === 'PromotionRune').length || 40;
  const outlanderHeroes = heroes.filter((h) => h.branch === 'Outlander');
  const outlanderTotal = outlanderHeroes.length || 39;
  const outlanderT10 = outlanderHeroes.filter((h) => h.tier === 10).length || 8;
  const outlanderRoot = store?.heroById?.get('Outlander');
  const outlanderSprite = outlanderRoot?.sprite || 'assets/unit_outlander.png';
  const hiddenCount = store?.hiddenHeroes?.length || 12;

  const hiddenPortraits = [
    store?.hiddenById?.get('HiddenGhostKnight')?.sprite || 'assets/unit_hero_deathknight.png',
    store?.hiddenById?.get('HiddenLesserPhoenix')?.sprite || 'assets/unit_hero_phoenix.png',
    store?.hiddenById?.get('HiddenDireWolf')?.sprite || 'assets/unit_hero_wolf.png',
  ];

  const newDungeons = LUNA_DUNGEON_IDS.map((id) => store?.dungeonById?.get(id)).filter(Boolean);
  const lunaRaids = LUNA_RAID_IDS.map((id) => store?.dungeonById?.get(id)).filter(Boolean);

  return `
    <section class="lw-wn-showcase" aria-labelledby="lw-wn-heading">
      <div class="lw-wn-hero">
        <div class="lw-wn-hero-copy">
          <div class="lw-wn-kicker">
            <span class="lw-wn-dot" aria-hidden="true"></span>
            Idle Guild Master · LunaV2.1 Mod
          </div>
          <h1 class="lw-wn-title" id="lw-wn-heading">What&rsquo;s New in LunaV2.1 <span class="lw-wn-vs">(vs. Vanilla)</span></h1>
          <p class="lw-wn-sub">Key mod expansions, endgame progression, and quality-of-life upgrades added on top of vanilla <em>Idle Guild Master</em>.</p>
        </div>
        <div class="lw-wn-hero-stats">
          <span class="lw-wn-stat"><strong>${t10Count}</strong> T10 Classes</span>
          <span class="lw-wn-stat"><strong>${newDungeons.length}</strong> Dungeons &middot; <strong>${lunaRaids.length}</strong> Raids</span>
          <span class="lw-wn-stat"><strong>${hiddenCount}</strong> Hidden Heroes</span>
        </div>
      </div>

      <div class="lw-wn-grid">
        <article class="lw-wn-card is-gold">
          <div class="lw-wn-card-head">
            <span class="lw-wn-icon-well is-gold">
              <img class="lw-wn-sprite" src="assets/promotion_scroll.png" alt="Promotion Rune">
            </span>
            <div class="lw-wn-card-heading">
              <span class="lw-wn-pill is-gold">2&times; T10 per T9</span>
              <h2 class="lw-wn-card-title">${t10Count} Promotion Rune T10 Classes</h2>
            </div>
          </div>
          <p class="lw-wn-card-desc">Every vanilla Tier 9 class branches into <strong>two</strong> Tier 10 evolutions via Promotion Runes (<strong>${t10Count}</strong> T10s from <strong>${t9Count}</strong> T9s).</p>
          <a class="lw-wn-cta" href="#/classes">Explore Classes &rarr;</a>
        </article>

        <article class="lw-wn-card">
          <div class="lw-wn-card-head">
            <span class="lw-wn-icon-well">
              <img class="lw-wn-sprite" src="${esc(outlanderSprite)}" alt="Outlander">
            </span>
            <div class="lw-wn-card-heading">
              <span class="lw-wn-pill">New Class Branch</span>
              <h2 class="lw-wn-card-title">Outlander Tree</h2>
            </div>
          </div>
          <p class="lw-wn-card-desc">A brand-new 5th class branch starting from <strong>Outlander</strong>, spanning <strong>${outlanderTotal}</strong> classes and <strong>${outlanderT10}</strong> Tier 10 evolutions.</p>
          <a class="lw-wn-cta" href="#/classes/Outlander">Open Outlander Branch &rarr;</a>
        </article>

        <article class="lw-wn-card">
          <div class="lw-wn-card-head">
            <div class="lw-wn-portrait-stack">
              ${hiddenPortraits
                .map(
                  (src) => `
                  <span class="lw-wn-mini-well">
                    <img class="lw-wn-sprite" src="${esc(src)}" alt="Hidden Hero portrait">
                  </span>`
                )
                .join('')}
              <span class="lw-wn-lock-badge" title="Unlock conditions are spoiler-gated"${SPOILER_UNLOCK_UI_HIDDEN ? ' hidden' : ''}>${LOCK_ICON_SVG}</span>
            </div>
            <div class="lw-wn-card-heading">
              <span class="lw-wn-pill is-epic">${SPOILER_UNLOCK_UI_HIDDEN ? 'Secret Heroes' : 'Spoiler-Safe'}</span>
              <h2 class="lw-wn-card-title">${hiddenCount} Unique Hidden Heroes</h2>
            </div>
          </div>
          <p class="lw-wn-card-desc">${
            SPOILER_UNLOCK_UI_HIDDEN
              ? 'Playable secret heroes with fixed traits, Plus1&ndash;Plus5 ascensions, and full Playground access.'
              : 'Playable secret heroes with fixed traits and Plus1&ndash;Plus5 ascensions. Exact unlock triggers remain safely behind the spoiler gate.'
          }</p>
          <a class="lw-wn-cta" href="#/hidden">View Hidden Heroes &rarr;</a>
        </article>

        <article class="lw-wn-card is-gold">
          <div class="lw-wn-card-head">
            <div class="lw-wn-exchange-icons" aria-hidden="true">
              <span class="lw-wn-icon-well is-sm is-gold">
                <img class="lw-wn-sprite is-coin" src="assets/coin_diamond.png" alt="">
              </span>
              <span class="lw-wn-swap">&harr;</span>
              <span class="lw-wn-icon-well is-sm is-gold">
                <img class="lw-wn-sprite is-coin" src="assets/coin_gold.png" alt="">
              </span>
            </div>
            <div class="lw-wn-card-heading">
              <span class="lw-wn-pill is-gold">Quality of Life</span>
              <h2 class="lw-wn-card-title">Easy Gems &amp; Gem &harr; Gold Exchange</h2>
            </div>
          </div>
          <p class="lw-wn-card-desc">Faster gem earning paired with a two-way <strong>Gem &harr; Gold</strong> exchange to keep guild upgrades, slots, and progression moving smoothly.</p>
          <a class="lw-wn-cta" href="#/achievements">See Gem Rewards &rarr;</a>
        </article>
      </div>
    </section>
  `;
}

function renderWhatsNewAreas(store) {
  const newDungeons = LUNA_DUNGEON_IDS.map((id) => store?.dungeonById?.get(id)).filter(Boolean);
  const lunaRaids = LUNA_RAID_IDS.map((id) => store?.dungeonById?.get(id)).filter(Boolean);

  return `
    <section class="lw-wn-card is-wide lw-wn-areas-strip" aria-labelledby="lw-wn-areas-heading">
      <div class="lw-wn-wide-head">
        <div>
          <span class="lw-wn-pill is-gold">New Endgame Zones</span>
          <h2 class="lw-wn-card-title" id="lw-wn-areas-heading">${newDungeons.length} New Dungeons &amp; ${lunaRaids.length} Luna Boss Raids</h2>
          <p class="lw-wn-card-desc" style="margin:3px 0 0">High-tier mod dungeons and raids with unique bosses, drops, and Promotion Rune sources.</p>
        </div>
        <a class="lw-wn-cta is-inline" href="#/areas">Browse All Areas &rarr;</a>
      </div>
      <div class="lw-wn-areas-grid">
        ${[...newDungeons, ...lunaRaids].map(renderAreaMiniCard).join('')}
      </div>
    </section>
  `;
}

export function renderChangelogView(mainEl) {
  const store = getStore();
  mainEl.innerHTML = `
    <div data-view="changelog" class="lw-cl-landing">
      <div class="lw-cl-split">
        <div class="lw-cl-split-left">
          ${renderWhatsNewLeft(store)}
        </div>

        <aside class="lw-cl-split-right" aria-label="Changelog">
          <div class="lw-cl-panel">
            <div class="lw-cl-panel-head">
              <div class="lw-cl-panel-copy">
                <h2 class="lw-cl-panel-title">Changelog</h2>
                <p class="lw-cl-panel-sub">Wiki &amp; LunaV2.1 patch notes.</p>
              </div>
              <div class="lw-cl-tabs">
                <div class="lw-toggle-group" id="lw-cl-tabs" role="tablist" aria-label="Changelog section">
                  <button type="button" class="lw-toggle-btn" role="tab" data-cl-tab="wiki">Wiki Changelog</button>
                  <button type="button" class="lw-toggle-btn" role="tab" data-cl-tab="game">Game Changelog</button>
                </div>
              </div>
            </div>

            <div id="lw-changelog-body" class="lw-cl-scroll">
              <div class="lw-loading"><span class="lw-spinner" aria-hidden="true"></span><span>Loading updates…</span></div>
            </div>
          </div>
        </aside>
      </div>

      ${renderWhatsNewAreas(store)}
    </div>
  `;

  const tabsEl = mainEl.querySelector('#lw-cl-tabs');
  const bodyEl = mainEl.querySelector('#lw-changelog-body');

  const syncTabs = () => {
    tabsEl.querySelectorAll('[data-cl-tab]').forEach((btn) => {
      const active = btn.getAttribute('data-cl-tab') === changelogState.tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  };

  const renderGameTab = () => {
    bodyEl.innerHTML = `<article class="lw-sys-cl-card lw-sys-cl-external">
        <div class="lw-sys-cl-external-head">
          <div>
            <h2 class="lw-sys-cl-title">Idle Guild Master LunaV2.1 — Mod Patch Notes</h2>
            <p class="lw-sys-cl-p" style="margin:6px 0 0">Official LunaV2.1 game balance and mod patch notes are posted on the Mod Discord until added directly to the wiki.</p>
          </div>
          <span class="lw-badge lw-badge-raid">External</span>
        </div>
        <div class="lw-sys-cl-external-actions">
          <a class="lw-cl-discord-btn" href="${MOD_DISCORD_URL}" target="_blank" rel="noopener noreferrer">Join the Mod Discord →</a>
        </div>
      </article>`;
  };

  const renderWikiTab = (md) => {
    const parsed = parseChangelogMarkdown(md);
    const relHtml = parsed.releases
      .map((rel, idx) => {
        const isExpanded = changelogState.expanded.has(idx);
        const highlights = getReleaseHighlights(rel);
        const itemCount = getReleaseItemCount(rel);
        return `
        <article class="lw-sys-cl-card ${idx === 0 ? 'is-latest' : ''} ${isExpanded ? 'is-expanded' : ''}" data-cl-card="${idx}">
          <button type="button" class="lw-sys-cl-summary" data-cl-toggle="${idx}" aria-expanded="${isExpanded}" aria-controls="lw-cl-panel-${idx}">
            <div class="lw-sys-cl-summary-top">
              <div class="lw-sys-cl-title-wrap">
                <h2 class="lw-sys-cl-title">${formatInlineMarkdown(rel.title)}</h2>
                ${idx === 0 ? '<span class="lw-badge lw-badge-gold">Latest</span>' : ''}
              </div>
              <div class="lw-sys-cl-meta">
                ${itemCount ? `<span class="lw-badge lw-badge-muted">${itemCount} ${itemCount === 1 ? 'note' : 'notes'}</span>` : ''}
                <svg class="lw-sys-cl-chevron" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 6l4 4 4-4"/>
                </svg>
              </div>
            </div>
            ${
              highlights.length
                ? `<ul class="lw-sys-cl-highlights">${highlights
                    .map((h) => `<li>${formatInlineMarkdown(h)}</li>`)
                    .join('')}</ul>`
                : ''
            }
          </button>
          <div class="lw-sys-cl-panel" id="lw-cl-panel-${idx}" ${isExpanded ? '' : 'hidden'}>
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
          </div>
        </article>`;
      })
      .join('');

    bodyEl.innerHTML = relHtml || `<div class="lw-empty-state">No changelog entries found.</div>`;
  };

  const paintTab = () => {
    syncTabs();
    if (changelogState.tab === 'game') {
      renderGameTab();
      return;
    }
    if (changelogCache) {
      renderWikiTab(changelogCache);
      return;
    }
    bodyEl.innerHTML = `<div class="lw-loading"><span class="lw-spinner" aria-hidden="true"></span><span>Loading updates…</span></div>`;
  };

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cl-tab]');
    if (!btn) return;
    const next = btn.getAttribute('data-cl-tab');
    if (next === changelogState.tab) return;
    changelogState.tab = next;
    paintTab();
  });

  bodyEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cl-toggle]');
    if (!btn) return;
    const idx = Number(btn.getAttribute('data-cl-toggle'));
    const card = bodyEl.querySelector(`[data-cl-card="${idx}"]`);
    const panel = bodyEl.querySelector(`#lw-cl-panel-${idx}`);
    if (!card || !panel) return;
    const expand = !changelogState.expanded.has(idx);
    if (expand) changelogState.expanded.add(idx);
    else changelogState.expanded.delete(idx);
    card.classList.toggle('is-expanded', expand);
    btn.setAttribute('aria-expanded', String(expand));
    panel.hidden = !expand;
  });

  syncTabs();

  if (changelogState.tab === 'game') {
    renderGameTab();
  }
  if (changelogCache) {
    if (changelogState.tab === 'wiki') renderWikiTab(changelogCache);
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
        paintTab();
      }
    })
    .catch((err) => {
      if (!mainEl.querySelector('[data-view="changelog"]')) return;
      if (changelogState.tab === 'game') return;
      bodyEl.innerHTML = `
        <div class="lw-empty-state">
          <strong class="lw-gold-text">Could not load updates</strong>
          <span>${esc(err?.message || String(err))}</span>
          <button type="button" class="lw-tool-btn" id="lw-cl-retry">Retry</button>
        </div>`;
      bodyEl.querySelector('#lw-cl-retry')?.addEventListener('click', () => renderChangelogView(mainEl));
    });
}
