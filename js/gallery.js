import { bindFavoriteClicks, fillExhibitList } from './cards.js';
import { escapeHtml } from './html.js';
import { initShell } from './shell.js';
import { Catalog, SORT_KEYS, findExhibit, loadArchive, savePrefs, serviceYears, state, toggleFavorite } from './store.js';
import { showToast } from './toast.js';

const PAGE_SIZE = 9;

const query = {
  cat: '全部',
  q: '',
  sort: 'display',
  view: 'grid',
  fav: false,
  page: 1
};

function readQuery() {
  const params = new URLSearchParams(location.search);
  query.cat = Catalog.CATEGORIES.includes(params.get('cat')) ? params.get('cat') : '全部';
  query.q = params.get('q') || '';
  query.sort = SORT_KEYS.includes(params.get('sort')) ? params.get('sort') : state.sortKey;
  query.view = params.get('view') === 'timeline' || params.get('view') === 'grid' ? params.get('view') : state.viewMode;
  query.fav = params.get('fav') === '1';
  query.page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);
}

function writeQuery(push) {
  const params = new URLSearchParams();
  if (query.cat !== '全部') params.set('cat', query.cat);
  if (query.q) params.set('q', query.q);
  if (query.sort !== 'display') params.set('sort', query.sort);
  if (query.view !== 'grid') params.set('view', query.view);
  if (query.fav) params.set('fav', '1');
  if (query.page > 1) params.set('page', String(query.page));
  const next = params.toString() ? `./gallery.html?${params.toString()}` : './gallery.html';
  const current = `${location.pathname.split('/').pop() || 'gallery.html'}${location.search}`;
  const target = next.replace('./', '');
  if (current !== target) {
    if (push) history.pushState(null, '', next);
    else history.replaceState(null, '', next);
  }
}

function visibleItems() {
  const q = query.q.trim().toLowerCase();
  let items = state.exhibits.filter((item) => {
    if (query.cat !== '全部' && item.category !== query.cat) return false;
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
  if (sorters[query.sort]) items = items.slice().sort(sorters[query.sort]);
  return items;
}

function renderTabs() {
  const host = document.getElementById('category-tabs');
  host.innerHTML = '';
  Catalog.CATEGORIES.forEach((cat) => {
    const count = cat === '全部' ? state.exhibits.length : state.exhibits.filter((item) => item.category === cat).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'category-tab' + (query.cat === cat ? ' is-active' : '');
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', query.cat === cat ? 'true' : 'false');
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
  const link = (page, label, extra = '') => {
    const params = new URLSearchParams();
    if (query.cat !== '全部') params.set('cat', query.cat);
    if (query.q) params.set('q', query.q);
    if (query.sort !== 'display') params.set('sort', query.sort);
    if (query.view !== 'grid') params.set('view', query.view);
    if (query.fav) params.set('fav', '1');
    if (page > 1) params.set('page', String(page));
    const href = params.toString() ? `./gallery.html?${params.toString()}` : './gallery.html';
    return `<a href="${href}" ${extra}>${label}</a>`;
  };
  const parts = [];
  parts.push(query.page > 1 ? link(query.page - 1, '上一页') : '<span class="is-disabled">上一页</span>');
  for (let page = 1; page <= pages; page += 1) {
    if (page === query.page) parts.push(`<span class="is-current" aria-current="page">${page}</span>`);
    else if (page === 1 || page === pages || Math.abs(page - query.page) <= 1) parts.push(link(page, String(page)));
    else if (page === 2 || page === pages - 1) parts.push('<span class="pager-gap">…</span>');
  }
  parts.push(query.page < pages ? link(query.page + 1, '下一页') : '<span class="is-disabled">下一页</span>');
  pager.innerHTML = parts.join('');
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
  const prefix = query.fav ? '心头藏品 · ' : '';
  const quoted = query.q.trim() ? `「${query.q.trim()}」· ` : '';
  label.textContent = pages > 1
    ? `${prefix}${quoted}第 ${query.page} / ${pages} 页 · 本页 ${pageItems.length} 件 · 共 ${items.length} 件`
    : `${prefix}${quoted}共 ${items.length} 件`;
  document.getElementById('btn-clear-filters').hidden = query.cat === '全部' && !query.q.trim() && !query.fav;

  const grid = document.getElementById('exhibit-grid');
  if (!pageItems.length) {
    grid.className = 'exhibit-grid';
    const reason = query.fav
      ? '心头还空着。在展签或卡片上点一下心形，就能把旧物留在这里。'
      : `没有找到和「${query.q.trim() || query.cat}」有关的旧物。`;
    grid.innerHTML = `<div class="empty-gallery"><p>${escapeHtml(reason)}</p><a class="btn btn-outline btn-sm" href="./gallery.html">显示全部馆藏</a></div>`;
  } else {
    fillExhibitList(grid, pageItems, query.view);
  }
  renderPager(items.length);
  renderTabs();
  syncControls();
}

function syncControls() {
  const search = document.getElementById('gallery-search-input');
  if (search.value !== query.q) search.value = query.q;
  document.getElementById('gallery-search-clear').hidden = query.q.length === 0;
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

loadArchive();
initShell();
readQuery();
if (new URLSearchParams(location.search).get('removed') === '1') {
  showToast('这件旧物已移出馆藏。');
  history.replaceState(null, '', './gallery.html');
}
render();

document.getElementById('gallery-search-input').addEventListener('input', (event) => {
  query.q = event.target.value;
  query.page = 1;
  writeQuery(false);
  render();
});
document.getElementById('gallery-search-clear').addEventListener('click', () => {
  query.q = '';
  query.page = 1;
  writeQuery(false);
  render();
  document.getElementById('gallery-search-input').focus();
});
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
  query.cat = '全部';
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

bindFavoriteClicks(document.getElementById('exhibit-grid'), (id) => {
  if (!findExhibit(id)) return;
  toggleFavorite(id);
  render();
});

window.addEventListener('popstate', () => {
  readQuery();
  render();
});
