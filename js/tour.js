import { visualMarkup } from './cards.js';
import { escapeHtml } from './html.js';
import { bindModalDismiss, closeModal, openModal } from './modal.js';
import { Catalog, commitArchive, findExhibit, isFavorite, state, toggleFavorite } from './store.js';
import { showToast } from './toast.js';

let playlist = [];
let index = 0;
let playing = true;
let intervalMs = 7000;
let timer = 0;
let hooks = { onChanged() {}, onOpenDetail() {} };

function stopTimer() {
  window.clearTimeout(timer);
  timer = 0;
}

function restartProgressBar() {
  const fill = document.getElementById('tour-progress-fill');
  if (!fill) return;
  fill.style.transition = 'none';
  fill.style.transform = 'scaleX(0)';
  if (!playing || playlist.length <= 1) return;
  void fill.offsetWidth;
  fill.style.transition = `transform ${intervalMs}ms linear`;
  fill.style.transform = 'scaleX(1)';
}

function scheduleNext() {
  stopTimer();
  restartProgressBar();
  if (!playing || playlist.length <= 1) return;
  timer = window.setTimeout(() => {
    step(1);
  }, intervalMs);
}

function syncPlayButton() {
  const btn = document.getElementById('tour-play-btn');
  if (!btn) return;
  btn.textContent = playing ? '暂停' : '继续漫游';
  btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
}

function renderSlide() {
  playlist = playlist.filter((id) => Boolean(findExhibit(id)));
  if (!playlist.length) {
    closeTour();
    return;
  }
  if (index >= playlist.length) index = 0;
  if (index < 0) index = playlist.length - 1;
  const item = findExhibit(playlist[index]);
  if (!item) return;

  const dur = Catalog.computeServiceDuration(item.startYear, item.endYear);
  const stage = document.getElementById('tour-visual');
  stage.dataset.category = item.category;
  stage.innerHTML = visualMarkup(item);

  document.getElementById('tour-pos').textContent = `${index + 1} / ${playlist.length}`;
  document.getElementById('tour-meta').textContent = `${item.catalogNo} · ${item.category} · ${item.destination}`;
  document.getElementById('tour-title').textContent = item.name;
  document.getElementById('tour-years').textContent = `${item.startYear} — ${item.endYear} · 服役 ${dur.yearsLabel}（${dur.daysLabel}）`;
  document.getElementById('tour-highlight').textContent = item.highlight;
  document.getElementById('tour-eulogy').textContent = item.eulogy;
  document.getElementById('tour-tribute-count').textContent = String(item.tributes || 0);

  const favBtn = document.getElementById('tour-fav-btn');
  const fav = isFavorite(item.id);
  favBtn.classList.toggle('detail-fav-on', fav);
  favBtn.setAttribute('aria-pressed', fav ? 'true' : 'false');
  favBtn.textContent = fav ? '已在心头' : '收入心头';

  syncPlayButton();
  scheduleNext();
}

function step(delta) {
  if (playlist.length <= 1) return;
  index = (index + delta + playlist.length) % playlist.length;
  renderSlide();
}

function closeTour() {
  stopTimer();
  const modal = document.getElementById('tour-modal');
  if (modal && modal.classList.contains('is-open')) {
    closeModal(modal);
  }
}

export function openTour(ids, startId) {
  const source = Array.isArray(ids) && ids.length ? ids : state.exhibits.map((item) => item.id);
  playlist = source.filter((id) => Boolean(findExhibit(id)));
  if (!playlist.length) {
    showToast('当前展柜里还没有可漫游的旧物。');
    return;
  }
  const startIdx = startId ? playlist.indexOf(startId) : 0;
  index = startIdx >= 0 ? startIdx : 0;
  playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const modal = document.getElementById('tour-modal');
  openModal(modal);
  renderSlide();
}

export function mountTour(nextHooks = {}) {
  hooks = { onChanged() {}, onOpenDetail() {}, ...nextHooks };
  const modal = document.getElementById('tour-modal');
  if (!modal) return;
  bindModalDismiss(modal);

  const observer = new MutationObserver(() => {
    if (!modal.classList.contains('is-open')) stopTimer();
  });
  observer.observe(modal, { attributes: true, attributeFilter: ['class'] });

  document.getElementById('tour-prev-btn').addEventListener('click', () => step(-1));
  document.getElementById('tour-next-btn').addEventListener('click', () => step(1));
  document.getElementById('tour-play-btn').addEventListener('click', () => {
    playing = !playing;
    syncPlayButton();
    scheduleNext();
  });

  document.getElementById('tour-speed').addEventListener('change', (event) => {
    const val = parseInt(event.target.value, 10);
    intervalMs = [5000, 7000, 12000].includes(val) ? val : 7000;
    scheduleNext();
  });

  document.getElementById('tour-tribute-btn').addEventListener('click', () => {
    const item = findExhibit(playlist[index]);
    if (!item) return;
    const saved = commitArchive(() => {
      item.tributes = (item.tributes || 0) + 1;
    });
    if (!saved) return;
    document.getElementById('tour-tribute-count').textContent = String(item.tributes);
    showToast(`已向「${item.name}」放下一枝素花。`);
    hooks.onChanged();
  });

  document.getElementById('tour-fav-btn').addEventListener('click', () => {
    const item = findExhibit(playlist[index]);
    if (!item) return;
    const on = toggleFavorite(item.id);
    const favBtn = document.getElementById('tour-fav-btn');
    favBtn.classList.toggle('detail-fav-on', on);
    favBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    favBtn.textContent = on ? '已在心头' : '收入心头';
    hooks.onChanged();
  });

  document.getElementById('tour-detail-btn').addEventListener('click', () => {
    const item = findExhibit(playlist[index]);
    if (!item) return;
    stopTimer();
    closeModal(modal, { restoreFocus: false });
    hooks.onOpenDetail(item.id, { list: playlist.slice() });
  });

  document.addEventListener('keydown', (event) => {
    const openModals = [...document.querySelectorAll('.modal-backdrop.is-open')];
    if (!openModals.length || openModals[openModals.length - 1] !== modal) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
    } else if (event.key === ' ') {
      event.preventDefault();
      playing = !playing;
      syncPlayButton();
      scheduleNext();
    }
  });
}
