import { bindFavoriteClicks, fillExhibitList, visualMarkup } from './cards.js';
import { escapeHtml } from './html.js';
import { Catalog, findExhibit, renderCounts, state, toggleFavorite } from './store.js';

const spotlight = { shift: 0 };
let openExhibit = () => {};

function renderSpotlight() {
  const host = document.getElementById('hero-feature');
  const items = state.exhibits;
  if (!host) return;
  if (!items.length) {
    host.innerHTML = '<div class="feature-body"><p class="feature-loading">馆里暂时没有展品。</p></div>';
    return;
  }
  const exhibit = items[Math.abs(Math.floor(Date.now() / 86400000) + spotlight.shift) % items.length];
  const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
  host.dataset.category = exhibit.category;
  host.setAttribute('aria-label', `今日镇馆之宝：${exhibit.name}`);
  host.innerHTML = `
    <div class="feature-stage">
      <span class="feature-flag">今日镇馆</span>
      <button type="button" class="feature-shuffle" id="hero-shuffle">换一件</button>
      ${visualMarkup(exhibit)}
    </div>
    <div class="feature-body">
      <div class="feature-kicker"><span>${escapeHtml(exhibit.catalogNo)} · ${escapeHtml(exhibit.category)}</span><span>${exhibit.startYear}—${exhibit.endYear}</span></div>
      <h2 class="feature-title" id="hero-feature-title">${escapeHtml(exhibit.name)}</h2>
      <p class="feature-eulogy">“${escapeHtml(exhibit.eulogy)}”</p>
      <p class="feature-kicker" style="margin-top:10px"><span>服役 ${escapeHtml(dur.yearsLabel)}</span><span>❀ ${exhibit.tributes}</span></p>
      <button type="button" class="feature-open">查看这件展签</button>
    </div>`;
  host.querySelector('#hero-shuffle').addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    spotlight.shift += 1;
    renderSpotlight();
  });
  host.querySelector('.feature-open').addEventListener('click', (event) => {
    event.stopPropagation();
    openExhibit(exhibit.id);
  });
}

function renderRecent() {
  const grid = document.getElementById('recent-grid');
  if (!grid) return;
  const items = state.exhibits
    .slice()
    .sort((a, b) => String(b.retiredAt).localeCompare(String(a.retiredAt)))
    .slice(0, 3);
  if (!items.length) {
    grid.innerHTML = '<p class="gallery-loading">还没有展品。</p>';
    return;
  }
  fillExhibitList(grid, items, 'grid');
}

export function refreshHall() {
  renderCounts();
  renderSpotlight();
  renderRecent();
}

let lastWanderId = null;

export function mountHall(open, hooks = {}) {
  openExhibit = open;
  refreshHall();
  document.getElementById('hero-wander').addEventListener('click', () => {
    if (!state.exhibits.length) return;
    const pool = state.exhibits.length > 1
      ? state.exhibits.filter((item) => item.id !== lastWanderId)
      : state.exhibits;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    lastWanderId = pick.id;
    openExhibit(pick.id);
  });
  document.querySelectorAll('[data-stat-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (typeof hooks.onStatJump === 'function') hooks.onStatJump(btn.dataset.statJump);
    });
  });
  bindFavoriteClicks(document.getElementById('recent-grid'), (id) => {
    if (!findExhibit(id)) return;
    toggleFavorite(id);
    refreshHall();
  });
}
