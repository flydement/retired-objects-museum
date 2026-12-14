import { bindFavoriteClicks, fillExhibitList } from './cards.js';
import { escapeHtml } from './html.js';
import { Catalog, SORT_KEYS, commitArchive, findExhibit, savePrefs, serviceYears, state, todayIsoDate, toggleFavorite } from './store.js';
import { showToast } from './toast.js';

const PAGE_SIZE = 9;
const DEST_VALUES = Catalog.DESTINATIONS.map((item) => item.value);

const ORIGIN_VALUES = ['all', 'custom', 'builtin'];

const query = {
  cat: '全部',
  dest: '全部',
  origin: 'all',
  q: '',
  sort: 'display',
  view: 'grid',
  fav: false,
  page: 1
};

let freshId = null;
let filtersOpen = false;
let searchHashTimer = 0;
let batchMode = false;
const selectedIds = new Set();

function hashParts() {
  const raw = location.hash.startsWith('#') ? location.hash.slice(1) : '';
  const splitAt = raw.indexOf('?');
  const name = splitAt >= 0 ? raw.slice(0, splitAt) : raw;
  const qs = splitAt >= 0 ? raw.slice(splitAt + 1) : '';
  let view = name;
  try {
    view = decodeURIComponent(name);
  } catch (err) {
    view = name;
  }
  return { view, params: new URLSearchParams(qs) };
}

export function galleryHash() {
  const params = new URLSearchParams();
  if (query.cat !== '全部') params.set('cat', query.cat);
  if (query.dest !== '全部') params.set('dest', query.dest);
  if (query.origin !== 'all') params.set('origin', query.origin);
  const keyword = query.q.trim();
  if (keyword) params.set('q', keyword);
  if (query.sort !== 'display') params.set('sort', query.sort);
  if (query.view !== 'grid') params.set('view', query.view);
  if (query.fav) params.set('fav', '1');
  if (query.page > 1) params.set('page', String(query.page));
  const qs = params.toString();
  return qs ? `#gallery?${qs}` : '#gallery';
}

export function applyGalleryHash() {
  const { view, params } = hashParts();
  if (view !== 'gallery') return;
  const cat = params.get('cat');
  query.cat = Catalog.CATEGORIES.includes(cat) ? cat : '全部';
  const dest = params.get('dest');
  query.dest = DEST_VALUES.includes(dest) ? dest : '全部';
  const origin = params.get('origin');
  query.origin = ORIGIN_VALUES.includes(origin) ? origin : 'all';
  query.q = params.get('q') || '';
  if (params.has('sort')) {
    const sort = params.get('sort');
    query.sort = SORT_KEYS.includes(sort) ? sort : 'display';
  } else {
    query.sort = SORT_KEYS.includes(state.sortKey) ? state.sortKey : 'display';
  }
  if (params.has('view')) {
    query.view = params.get('view') === 'timeline' ? 'timeline' : 'grid';
  } else {
    query.view = state.viewMode === 'timeline' ? 'timeline' : 'grid';
  }
  query.fav = params.get('fav') === '1';
  query.page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);
}

function sameHash(current, next) {
  try {
    return decodeURIComponent(current) === decodeURIComponent(next);
  } catch (err) {
    return current === next;
  }
}

function writeQuery(push) {
  const panel = document.getElementById('view-gallery');
  if (!panel || !panel.classList.contains('is-active')) return;
  const next = galleryHash();
  if (sameHash(location.hash, next)) return;
  const data = { view: 'gallery' };
  if (push) history.pushState(data, '', next);
  else history.replaceState(data, '', next);
}

function visibleItems() {
  const q = query.q.trim().toLowerCase();
  let items = state.exhibits.filter((item) => {
    if (query.cat !== '全部' && item.category !== query.cat) return false;
    if (query.dest !== '全部' && item.destination !== query.dest) return false;
    if (query.origin === 'custom' && item.isBuiltIn) return false;
    if (query.origin === 'builtin' && !item.isBuiltIn) return false;
    if (query.fav && !state.favorites.includes(item.id)) return false;
    if (!q) return true;
    return [item.catalogNo, item.name, item.category, item.destination, item.highlight, item.eulogy, item.startYear, item.endYear]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
  const sorters = {
    years: (a, b) => serviceYears(b) - serviceYears(a),
    tributes: (a, b) => b.tributes - a.tributes,
    end: (a, b) => b.endYear - a.endYear || b.startYear - a.startYear,
    start: (a, b) => a.startYear - b.startYear || a.endYear - b.endYear,
    name: (a, b) => a.name.localeCompare(b.name, 'zh')
  };
  const effectiveSort = query.view === 'timeline' && query.sort === 'display' ? 'end' : query.sort;
  if (sorters[effectiveSort]) items = items.slice().sort(sorters[effectiveSort]);
  return items;
}

function currentPageItems() {
  const items = visibleItems();
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const start = (page - 1) * PAGE_SIZE;
  return items.slice(start, start + PAGE_SIZE);
}

function findGalleryCard(id) {
  const grid = document.getElementById('exhibit-grid');
  if (!grid || !id) return null;
  return grid.querySelector(`[data-exhibit-id="${CSS.escape(id)}"]`);
}

export function galleryVisibleIds() {
  return visibleItems().map((item) => item.id);
}

function pruneSelection() {
  const existing = new Set(state.exhibits.map((item) => item.id));
  [...selectedIds].forEach((id) => {
    if (!existing.has(id)) selectedIds.delete(id);
  });
}

function syncBatchBar() {
  pruneSelection();
  const bar = document.getElementById('batch-bar');
  const toggleBtn = document.getElementById('gallery-batch-btn');
  if (toggleBtn) {
    toggleBtn.classList.toggle('is-on', batchMode);
    toggleBtn.setAttribute('aria-pressed', batchMode ? 'true' : 'false');
  }
  if (!bar) return;
  bar.hidden = !batchMode;
  if (!batchMode) return;
  const countEl = document.getElementById('batch-count');
  if (countEl) countEl.textContent = `已选 ${selectedIds.size} 件`;
  const hasSelection = selectedIds.size > 0;
  ['batch-fav-add', 'batch-fav-remove', 'batch-export-md'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.disabled = !hasSelection;
  });
  const pageItems = currentPageItems();
  const allSelected = pageItems.length > 0 && pageItems.every((item) => selectedIds.has(item.id));
  const selectPageBtn = document.getElementById('batch-select-page');
  if (selectPageBtn) selectPageBtn.textContent = allSelected ? '取消全选本页' : '全选本页';
}

function exportSelectedMarkdown() {
  const chosen = state.exhibits.filter((item) => selectedIds.has(item.id));
  if (!chosen.length) return;
  const today = todayIsoDate();
  const lines = [
    '# 旧物退役博物馆 · 精选馆藏手账',
    '',
    `> 导出日期：${today} · 精选 ${chosen.length} 件`,
    ''
  ];
  chosen.forEach((item) => {
    const dur = Catalog.computeServiceDuration(item.startYear, item.endYear);
    lines.push(`## ${item.catalogNo} · ${item.name}`);
    lines.push('');
    lines.push(`- **分类与去向**：${item.category} · ${item.destination}`);
    lines.push(`- **服役时长**：${item.startYear} — ${item.endYear}（${dur.yearsLabel}，${dur.daysLabel}）`);
    lines.push(`- **高光瞬间**：${item.highlight}`);
    lines.push('');
    lines.push(`> ${item.eulogy}`);
    if (Array.isArray(item.notes) && item.notes.length) {
      lines.push('');
      item.notes.forEach((n) => lines.push(`- 追记（${n.date}）：${n.text}`));
    }
    lines.push('');
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `旧物退役精选手账-${today.replace(/-/g, '')}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`已导出 ${chosen.length} 件旧物的 Markdown 手账。`);
}

function renderTabs() {
  const host = document.getElementById('category-tabs');
  host.innerHTML = '';
  Catalog.CATEGORIES.forEach((cat) => {
    const count = cat === '全部' ? state.exhibits.length : state.exhibits.filter((item) => item.category === cat).length;
    if (cat !== '全部' && count === 0 && query.cat !== cat) return;
    const active = query.cat === cat;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'category-tab' + (active ? ' is-active' : '');
    btn.dataset.cat = cat;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
    btn.tabIndex = active ? 0 : -1;
    btn.innerHTML = `<span>${escapeHtml(cat)}</span><em>${count}</em>`;
    btn.addEventListener('click', () => {
      query.cat = cat;
      query.page = 1;
      writeQuery(true);
      render();
    });
    host.appendChild(btn);
  });
}

function fillDestinations() {
  const select = document.getElementById('gallery-dest');
  if (!select) return;
  select.innerHTML = '<option value="全部">全部去向</option>'
    + Catalog.DESTINATIONS.map((dest) => `<option value="${escapeHtml(dest.value)}">${escapeHtml(dest.label)}</option>`).join('');
}

function renderPager(total) {
  const pager = document.getElementById('gallery-pager');
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (query.page > pages) query.page = pages;
  if (pages <= 1) {
    pager.hidden = true;
    pager.innerHTML = '';
    return;
  }
  pager.hidden = false;
  const wanted = new Set([1, pages, query.page - 1, query.page, query.page + 1].filter((page) => page >= 1 && page <= pages));
  const sequence = [];
  let previous = 0;
  for (let page = 1; page <= pages; page += 1) {
    if (!wanted.has(page)) continue;
    if (previous && page - previous > 1) sequence.push('gap');
    sequence.push(page);
    previous = page;
  }
  const parts = [];
  parts.push(query.page > 1
    ? `<button type="button" data-page="${query.page - 1}" aria-label="上一页">上一页</button>`
    : '<span class="is-disabled">上一页</span>');
  sequence.forEach((item) => {
    if (item === 'gap') parts.push('<span class="pager-gap" aria-hidden="true">…</span>');
    else if (item === query.page) parts.push(`<span class="is-current" aria-current="page">${item}</span>`);
    else parts.push(`<button type="button" data-page="${item}" aria-label="第 ${item} 页">${item}</button>`);
  });
  parts.push(query.page < pages
    ? `<button type="button" data-page="${query.page + 1}" aria-label="下一页">下一页</button>`
    : '<span class="is-disabled">下一页</span>');
  pager.innerHTML = parts.join('');
}

function syncFiltersToggle() {
  const bar = document.getElementById('curatorial-bar');
  const toggle = document.getElementById('gallery-filters-toggle');
  if (!bar || !toggle) return;
  const activeFilters = query.cat !== '全部' || query.dest !== '全部' || query.origin !== 'all' || query.fav || query.sort !== 'display' || query.view !== 'grid' || batchMode;
  bar.classList.toggle('is-filters-open', filtersOpen);
  toggle.setAttribute('aria-expanded', filtersOpen ? 'true' : 'false');
  toggle.classList.toggle('is-on', activeFilters || filtersOpen);
  const mark = toggle.querySelector('[data-filter-mark]');
  if (mark) mark.hidden = !activeFilters;
}

function render() {
  const items = visibleItems();
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  if (query.page > pages) {
    query.page = pages;
    writeQuery(false);
  }
  const start = (query.page - 1) * PAGE_SIZE;
  const pageItems = items.slice(start, start + PAGE_SIZE);
  const label = document.getElementById('gallery-count-label');
  const tags = [];
  if (query.fav) tags.push('心头藏品');
  if (query.origin === 'custom') tags.push('个人入馆');
  if (query.origin === 'builtin') tags.push('常设馆藏');
  if (query.dest !== '全部') tags.push(query.dest);
  if (query.q.trim()) tags.push(`「${query.q.trim()}」`);
  const prefix = tags.length ? `${tags.join(' · ')} · ` : '';
  label.textContent = pages > 1
    ? `${prefix}第 ${query.page} / ${pages} 页 · 本页 ${pageItems.length} 件 · 共 ${items.length} 件`
    : `${prefix}共 ${items.length} 件`;
  const galleryOpen = document.getElementById('view-gallery').classList.contains('is-active');
  if (galleryOpen) {
    const keyword = query.q.trim();
    document.title = keyword
      ? `「${keyword}」· 策展厅 · 旧物退役博物馆`
      : '策展厅 · 旧物退役博物馆';
  }
  document.getElementById('btn-clear-filters').hidden = query.cat === '全部' && query.dest === '全部' && query.origin === 'all' && !query.q.trim() && !query.fav;

  const grid = document.getElementById('exhibit-grid');
  if (!pageItems.length) {
    grid.className = 'exhibit-grid';
    const reason = query.fav
      ? '心头还空着。在展签或卡片上点一下心形，就能把旧物留在这里。'
      : query.origin === 'custom'
        ? '还没有你亲手登记的旧物。去「退役仪式」为第一件旧物办场告别吧。'
        : `没有找到和「${query.q.trim() || (query.dest !== '全部' ? query.dest : query.cat)}」有关的旧物。`;
    grid.innerHTML = `<div class="empty-gallery"><p>${escapeHtml(reason)}</p><button type="button" class="btn btn-outline btn-sm js-reset-filters">显示全部馆藏</button></div>`;
  } else {
    const groupByYear = query.view === 'timeline' && (query.sort === 'display' || query.sort === 'end');
    fillExhibitList(grid, pageItems, query.view, {
      highlight: query.q.trim(),
      groupByYear,
      batchMode,
      selectedIds
    });
    if (freshId) {
      const card = findGalleryCard(freshId);
      if (card) card.classList.add('is-fresh');
    }
  }
  renderPager(items.length);
  renderTabs();
  syncControls();
  syncBatchBar();
  syncFiltersToggle();
}

export function revealFreshExhibit(id) {
  if (!id || !findExhibit(id)) return;
  freshId = id;
  query.cat = '全部';
  query.dest = '全部';
  query.origin = 'all';
  query.q = '';
  query.fav = false;
  query.page = 1;
  const items = visibleItems();
  const index = items.findIndex((item) => item.id === id);
  if (index >= 0) query.page = Math.floor(index / PAGE_SIZE) + 1;
  writeQuery(false);
  render();
  requestAnimationFrame(() => {
    const card = findGalleryCard(id);
    if (!card) return;
    card.classList.add('is-fresh');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    const target = card.querySelector('.card-open-btn') || card;
    try {
      target.focus({ preventScroll: true });
    } catch (err) {
      target.focus();
    }
  });
  window.setTimeout(() => {
    if (freshId !== id) return;
    const card = findGalleryCard(id);
    if (card) card.classList.remove('is-fresh');
    freshId = null;
  }, 5200);
}

function syncControls() {
  const search = document.getElementById('gallery-search-input');
  if (search.value !== query.q) search.value = query.q;
  document.getElementById('gallery-search-clear').hidden = query.q.length === 0;
  const destSelect = document.getElementById('gallery-dest');
  if (destSelect) destSelect.value = query.dest;
  const originSelect = document.getElementById('gallery-origin');
  if (originSelect) originSelect.value = query.origin;
  document.getElementById('gallery-sort').value = query.sort;
  const gridBtn = document.getElementById('view-grid-btn');
  const timeBtn = document.getElementById('view-timeline-btn');
  const grid = query.view === 'grid';
  gridBtn.classList.toggle('is-active', grid);
  timeBtn.classList.toggle('is-active', !grid);
  gridBtn.setAttribute('aria-pressed', grid ? 'true' : 'false');
  timeBtn.setAttribute('aria-pressed', grid ? 'false' : 'true');
  const favBtn = document.getElementById('favorites-only-btn');
  favBtn.classList.toggle('is-on', query.fav);
  favBtn.setAttribute('aria-pressed', query.fav ? 'true' : 'false');
}

export function openGalleryCategory(cat) {
  window.clearTimeout(searchHashTimer);
  query.cat = Catalog.CATEGORIES.includes(cat) ? cat : '全部';
  query.dest = '全部';
  query.origin = 'all';
  query.q = '';
  query.fav = false;
  query.page = 1;
  writeQuery(false);
  render();
}

export function openGalleryDestination(dest) {
  window.clearTimeout(searchHashTimer);
  query.cat = '全部';
  query.dest = DEST_VALUES.includes(dest) ? dest : '全部';
  query.origin = 'all';
  query.q = '';
  query.fav = false;
  query.page = 1;
  writeQuery(false);
  render();
}

export function openGalleryPreset(preset) {
  window.clearTimeout(searchHashTimer);
  query.cat = '全部';
  query.dest = '全部';
  query.origin = 'all';
  query.q = '';
  query.fav = preset === 'fav';
  if (preset === 'years' || preset === 'tributes') {
    query.sort = preset;
    state.sortKey = preset;
    savePrefs();
  }
  query.page = 1;
  writeQuery(false);
  render();
}

export function refreshGallery() {
  render();
}

export function mountGallery(hooks = {}) {
  fillDestinations();
  query.sort = state.sortKey;
  query.view = state.viewMode;
  if (hashParts().view === 'gallery') applyGalleryHash();
  render();

  const filtersToggle = document.getElementById('gallery-filters-toggle');
  if (filtersToggle) {
    filtersToggle.addEventListener('click', () => {
      filtersOpen = !filtersOpen;
      syncFiltersToggle();
    });
  }

  const batchBtn = document.getElementById('gallery-batch-btn');
  const exitBatch = () => {
    batchMode = false;
    selectedIds.clear();
    render();
  };
  if (batchBtn) {
    batchBtn.addEventListener('click', () => {
      batchMode = !batchMode;
      if (!batchMode) selectedIds.clear();
      render();
    });
  }
  document.getElementById('batch-exit')?.addEventListener('click', exitBatch);
  document.getElementById('batch-select-page')?.addEventListener('click', () => {
    const pageItems = currentPageItems();
    const allSelected = pageItems.length > 0 && pageItems.every((item) => selectedIds.has(item.id));
    pageItems.forEach((item) => {
      if (allSelected) selectedIds.delete(item.id);
      else selectedIds.add(item.id);
    });
    render();
  });
  document.getElementById('batch-fav-add')?.addEventListener('click', () => {
    if (!selectedIds.size) return;
    let added = 0;
    const saved = commitArchive(() => {
      selectedIds.forEach((id) => {
        if (!state.favorites.includes(id)) {
          state.favorites.push(id);
          added += 1;
        }
      });
    });
    if (!saved) return;
    showToast(added ? `已将 ${added} 件旧物收入心头。` : '所选旧物都已在心头。');
    render();
    if (hooks.onChanged) hooks.onChanged();
  });
  document.getElementById('batch-fav-remove')?.addEventListener('click', () => {
    if (!selectedIds.size) return;
    let removed = 0;
    const saved = commitArchive(() => {
      const before = state.favorites.length;
      state.favorites = state.favorites.filter((id) => !selectedIds.has(id));
      removed = before - state.favorites.length;
    });
    if (!saved) return;
    showToast(removed ? `已将 ${removed} 件旧物移出心头。` : '所选旧物不在心头列表里。');
    render();
    if (hooks.onChanged) hooks.onChanged();
  });
  document.getElementById('batch-export-md')?.addEventListener('click', exportSelectedMarkdown);

  document.getElementById('category-tabs').addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = [...document.querySelectorAll('#category-tabs .category-tab')];
    const index = tabs.indexOf(document.activeElement);
    if (index < 0 || !tabs.length) return;
    event.preventDefault();
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    const nextCat = tabs[next].dataset.cat;
    if (!nextCat) return;
    query.cat = nextCat;
    query.page = 1;
    writeQuery(true);
    render();
    const target = document.querySelector(`#category-tabs .category-tab[data-cat="${CSS.escape(nextCat)}"]`);
    if (target) target.focus();
  });

  const searchInput = document.getElementById('gallery-search-input');
  searchInput.addEventListener('input', (event) => {
    query.q = event.target.value;
    query.page = 1;
    render();
    window.clearTimeout(searchHashTimer);
    searchHashTimer = window.setTimeout(() => writeQuery(false), 220);
  });
  searchInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (query.q) {
      event.preventDefault();
      window.clearTimeout(searchHashTimer);
      query.q = '';
      query.page = 1;
      writeQuery(false);
      render();
    } else {
      searchInput.blur();
    }
  });
  document.getElementById('gallery-search-clear').addEventListener('click', () => {
    window.clearTimeout(searchHashTimer);
    query.q = '';
    query.page = 1;
    writeQuery(false);
    render();
    searchInput.focus();
  });
  document.getElementById('gallery-tour-btn')?.addEventListener('click', () => {
    if (hooks.onStartTour) hooks.onStartTour(galleryVisibleIds());
  });
  const originSelect = document.getElementById('gallery-origin');
  if (originSelect) {
    originSelect.addEventListener('change', (event) => {
      query.origin = ORIGIN_VALUES.includes(event.target.value) ? event.target.value : 'all';
      query.page = 1;
      writeQuery(true);
      render();
    });
  }
  const destSelect = document.getElementById('gallery-dest');
  if (destSelect) {
    destSelect.addEventListener('change', (event) => {
      query.dest = DEST_VALUES.includes(event.target.value) ? event.target.value : '全部';
      query.page = 1;
      writeQuery(true);
      render();
    });
  }
  document.getElementById('gallery-sort').addEventListener('change', (event) => {
    query.sort = SORT_KEYS.includes(event.target.value) ? event.target.value : 'display';
    query.page = 1;
    state.sortKey = query.sort;
    savePrefs();
    writeQuery(true);
    render();
  });
  document.getElementById('view-grid-btn').addEventListener('click', () => setView('grid'));
  document.getElementById('view-timeline-btn').addEventListener('click', () => setView('timeline'));
  document.getElementById('favorites-only-btn').addEventListener('click', () => {
    query.fav = !query.fav;
    query.page = 1;
    writeQuery(true);
    render();
  });
  document.getElementById('btn-clear-filters').addEventListener('click', () => {
    window.clearTimeout(searchHashTimer);
    query.cat = '全部';
    query.dest = '全部';
    query.origin = 'all';
    query.q = '';
    query.fav = false;
    query.page = 1;
    writeQuery(true);
    render();
  });

  function setView(view) {
    query.view = view;
    state.viewMode = view;
    savePrefs();
    writeQuery(true);
    render();
  }

  const gridEl = document.getElementById('exhibit-grid');
  bindFavoriteClicks(gridEl, (id) => {
    if (!findExhibit(id)) return;
    toggleFavorite(id);
    render();
    if (hooks.onChanged) hooks.onChanged();
  });

  gridEl.addEventListener('click', (event) => {
    const batchToggle = event.target.closest('[data-batch-toggle]');
    if (batchToggle) {
      event.preventDefault();
      const id = batchToggle.dataset.batchToggle;
      if (selectedIds.has(id)) selectedIds.delete(id);
      else selectedIds.add(id);
      render();
      return;
    }
    if (!event.target.closest('.js-reset-filters')) return;
    window.clearTimeout(searchHashTimer);
    query.cat = '全部';
    query.dest = '全部';
    query.origin = 'all';
    query.q = '';
    query.fav = false;
    query.page = 1;
    writeQuery(true);
    render();
  });

  document.getElementById('gallery-pager').addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (!button) return;
    query.page = Number(button.dataset.page);
    writeQuery(true);
    render();
    const heading = document.getElementById('gallery-heading');
    if (!heading) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    heading.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });
}
