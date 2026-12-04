import { bindFavoriteClicks, fillExhibitList, visualMarkup } from './cards.js';
import { exhibitUrl } from './html.js';
import { escapeHtml } from './html.js';
import { initShell } from './shell.js';
import { Catalog, findExhibit, loadArchive, renderCounts, state, toggleFavorite } from './store.js';

const spotlight = { shift: 0 };

function renderSpotlight() {
  const host = document.getElementById('hero-feature');
  const items = state.exhibits;
  if (!items.length) {
    host.innerHTML = '<div class="feature-body"><p class="feature-loading">馆里暂时没有展品。</p></div>';
    return;
  }
  const exhibit = items[Math.abs(Math.floor(Date.now() / 86400000) + spotlight.shift) % items.length];
  const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
  host.dataset.category = exhibit.category;
  host.innerHTML = `
    <div class="feature-stage">
      <span class="feature-flag">今日镇馆</span>
      <button type="button" class="feature-shuffle" id="hero-shuffle">换一件</button>
      ${visualMarkup(exhibit)}
    </div>
    <div class="feature-body">
      <div class="feature-kicker"><span>${escapeHtml(exhibit.catalogNo)} · ${escapeHtml(exhibit.category)}</span><span>${exhibit.startYear}—${exhibit.endYear}</span></div>
      <h2 class="feature-title">${escapeHtml(exhibit.name)}</h2>
      <p class="feature-eulogy">“${escapeHtml(exhibit.eulogy)}”</p>
      <p class="feature-kicker" style="margin-top:10px"><span>服役 ${escapeHtml(dur.yearsLabel)}</span><span>❀ ${exhibit.tributes}</span></p>
    </div>`;
  host.querySelector('#hero-shuffle').addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    spotlight.shift += 1;
    renderSpotlight();
  });
  host.onclick = (event) => {
    if (event.target.closest('button')) return;
    location.href = exhibitUrl(exhibit.id);
  };
}

function renderRecent() {
  const grid = document.getElementById('recent-grid');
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

loadArchive();
initShell();
renderCounts();
renderSpotlight();
renderRecent();

document.getElementById('hero-wander').addEventListener('click', () => {
  if (!state.exhibits.length) return;
  const pick = state.exhibits[Math.floor(Math.random() * state.exhibits.length)];
  location.href = exhibitUrl(pick.id);
});

const recent = document.getElementById('recent-grid');
bindFavoriteClicks(recent, (id) => {
  if (!findExhibit(id)) return;
  toggleFavorite(id);
  renderCounts();
  renderRecent();
});
