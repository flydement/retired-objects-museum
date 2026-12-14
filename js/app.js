import { refreshArchive, mountArchive } from './archive.js';
import { mountCeremony, refreshCeremony, startEdit } from './ceremony.js';
import {
  applyGalleryHash,
  galleryHash,
  galleryVisibleIds,
  mountGallery,
  openGalleryCategory,
  openGalleryDestination,
  openGalleryPreset,
  refreshGallery,
  revealFreshExhibit
} from './gallery.js';
import { refreshHall, mountHall } from './home.js';
import { mountExhibit, openExhibit } from './exhibit.js';
import { closeModal } from './modal.js';
import { applyTheme, initShell } from './shell.js';
import { findExhibit, loadArchive, renderCounts, state, watchCrossTabSync } from './store.js';
import { mountTour, openTour } from './tour.js';

const VIEWS = ['hall', 'gallery', 'ceremony', 'archive'];
const TITLES = {
  hall: '今日',
  gallery: '策展厅',
  ceremony: '退役仪式',
  archive: '馆务'
};

function readExhibitDeepLink() {
  const raw = location.hash.startsWith('#') ? location.hash.slice(1) : '';
  const path = raw.split('?')[0];
  if (!path.startsWith('exhibit/')) return null;
  const encoded = path.slice('exhibit/'.length);
  try {
    return decodeURIComponent(encoded);
  } catch (err) {
    return encoded;
  }
}

function readView() {
  const raw = location.hash.startsWith('#') ? location.hash.slice(1) : '';
  const name = raw.split('?')[0];
  let decoded = name;
  try {
    decoded = decodeURIComponent(name);
  } catch (err) {
    decoded = name;
  }
  return VIEWS.includes(decoded) ? decoded : 'hall';
}

function sameHash(current, next) {
  try {
    return decodeURIComponent(current) === decodeURIComponent(next);
  } catch (err) {
    return current === next;
  }
}

function viewHash(name) {
  return name === 'gallery' ? galleryHash() : `#${name}`;
}

function scrollTop() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

function closeOpenModals() {
  [...document.querySelectorAll('.modal-backdrop.is-open')].reverse().forEach((modal) => closeModal(modal, { restoreFocus: false }));
}

function announceView(view) {
  const live = document.getElementById('view-announce');
  if (!live) return;
  live.textContent = '';
  queueMicrotask(() => {
    live.textContent = `已进入${TITLES[view]}`;
  });
}

function applyView(view) {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const on = btn.dataset.view === view;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
    btn.tabIndex = on ? 0 : -1;
  });
  document.querySelectorAll('.view-panel').forEach((panel) => {
    panel.classList.toggle('is-active', panel.id === `view-${view}`);
  });
  if (view === 'hall') refreshHall();
  if (view === 'gallery') refreshGallery();
  if (view === 'ceremony') refreshCeremony();
  if (view === 'archive') refreshArchive();
  if (view !== 'gallery') document.title = `${TITLES[view]} · 旧物退役博物馆`;
  announceView(view);
  renderCounts();
}

function switchView(view, historyMode, options = {}) {
  const name = VIEWS.includes(view) ? view : 'hall';
  closeOpenModals();
  applyView(name);
  const hash = viewHash(name);
  if (!sameHash(location.hash, hash)) {
    const data = { view: name };
    if (historyMode === 'push') history.pushState(data, '', hash);
    if (historyMode === 'replace') history.replaceState(data, '', hash);
  }
  if (options.scroll !== false) scrollTop();
}

let historySync = 0;

function syncFromHistory() {
  const ticket = historySync + 1;
  historySync = ticket;
  queueMicrotask(() => {
    if (ticket !== historySync) return;
    const deepId = readExhibitDeepLink();
    if (deepId && findExhibit(deepId)) {
      applyView('gallery');
      openExhibit(deepId);
      return;
    }
    closeOpenModals();
    if (readView() === 'gallery') applyGalleryHash();
    applyView(readView());
    scrollTop();
  });
}

function showExhibit(id, options) {
  openExhibit(id, options);
}

loadArchive();
initShell({
  onSearch() {
    if (readView() !== 'gallery') switchView('gallery', 'push', { scroll: false });
    const search = document.getElementById('gallery-search-input');
    if (search) search.focus();
  },
  onSwitchView(view) {
    switchView(view, 'push');
  },
  onRandom() {
    if (!state.exhibits.length) return;
    const pick = state.exhibits[Math.floor(Math.random() * state.exhibits.length)];
    showExhibit(pick.id);
  }
});
mountHall(showExhibit, {
  onStatJump(preset) {
    switchView('gallery', 'push');
    openGalleryPreset(preset);
  }
});
mountGallery({
  onChanged() {
    refreshHall();
    refreshArchive();
  },
  onStartTour(ids) {
    openTour(ids);
  }
});
mountTour({
  onChanged() {
    refreshAllRooms();
  },
  onOpenDetail(id, options) {
    showExhibit(id, options);
  }
});

function refreshAllRooms() {
  refreshHall();
  refreshGallery();
  refreshArchive();
  refreshCeremony();
}

watchCrossTabSync((prefsChanged) => {
  if (prefsChanged) applyTheme();
  refreshAllRooms();
});

function goToCategory(cat) {
  switchView('gallery', 'push');
  openGalleryCategory(cat);
}

function goToDestination(dest) {
  switchView('gallery', 'push');
  openGalleryDestination(dest);
}

mountArchive({
  onMutated() {
    refreshAllRooms();
  },
  onSelectCategory(cat) {
    goToCategory(cat);
  },
  onSelectDestination(dest) {
    goToDestination(dest);
  }
});
mountExhibit({
  onEdit(id) {
    switchView('ceremony', 'push');
    startEdit(id);
  },
  onChanged() {
    refreshAllRooms();
  },
  onDeleted() {
    refreshAllRooms();
    switchView('gallery', 'push');
  },
  onSelectCategory(cat) {
    goToCategory(cat);
  },
  onSelectDestination(dest) {
    goToDestination(dest);
  }
});
mountCeremony({
  onOpen(id, options) {
    showExhibit(id, options);
  },
  onEdited(id) {
    refreshAllRooms();
    showExhibit(id);
  },
  onGallery(id) {
    switchView('gallery', 'push');
    if (id) revealFreshExhibit(id);
  }
});

document.querySelectorAll('.nav-tab, [data-switch-view]').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.view || btn.dataset.switchView, 'push'));
});

document.getElementById('site-nav').addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return;
  const tabs = [...document.querySelectorAll('.nav-tab')];
  const index = tabs.indexOf(document.activeElement);
  if (index < 0) return;
  event.preventDefault();
  let next = index;
  if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
  if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
  if (event.key === 'Home') next = 0;
  if (event.key === 'End') next = tabs.length - 1;
  tabs[next].focus();
  switchView(tabs[next].dataset.view, 'push');
});

document.getElementById('brand-home').addEventListener('click', () => switchView('hall', 'push'));

function openFromElement(opener) {
  const fromGallery = Boolean(opener.closest('#exhibit-grid'));
  showExhibit(opener.dataset.openExhibit, fromGallery ? { list: galleryVisibleIds() } : {});
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const opener = event.target.closest('[data-open-exhibit]');
  if (!opener || event.target.closest('[data-fav]')) return;
  event.preventDefault();
  openFromElement(opener);
});

document.addEventListener('keydown', (event) => {
  if (!(event.target instanceof Element)) return;
  const opener = event.target.closest('[data-open-exhibit]');
  if (!opener || event.target !== opener) return;
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  openFromElement(opener);
});

window.addEventListener('popstate', syncFromHistory);
window.addEventListener('hashchange', syncFromHistory);

const skip = document.querySelector('.skip-link');
if (skip) {
  skip.addEventListener('click', (event) => {
    const main = document.getElementById('top');
    if (!main) return;
    event.preventDefault();
    main.focus({ preventScroll: true });
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    main.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });
}

const initialExhibitId = readExhibitDeepLink();
if (initialExhibitId && findExhibit(initialExhibitId)) {
  switchView('gallery', 'replace');
  openExhibit(initialExhibitId);
} else {
  if (readView() === 'gallery') applyGalleryHash();
  switchView(readView(), 'replace');
}

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
