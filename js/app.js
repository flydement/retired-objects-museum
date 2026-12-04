import { refreshArchive, mountArchive } from './archive.js';
import { mountCeremony, startEdit } from './ceremony.js';
import { refreshGallery, mountGallery } from './gallery.js';
import { refreshHall, mountHall } from './home.js';
import { mountExhibit, openExhibit } from './exhibit.js';
import { initShell } from './shell.js';
import { loadArchive, renderCounts } from './store.js';

const VIEWS = ['hall', 'gallery', 'ceremony', 'archive'];

function readView() {
  const name = location.hash.replace('#', '');
  return VIEWS.includes(name) ? name : 'hall';
}

function applyView(view) {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const on = btn.dataset.view === view;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  document.querySelectorAll('.view-panel').forEach((panel) => {
    panel.classList.toggle('is-active', panel.id === `view-${view}`);
  });
  if (view === 'hall') refreshHall();
  if (view === 'gallery') refreshGallery();
  if (view === 'archive') refreshArchive();
  renderCounts();
}

function switchView(view, historyMode) {
  const name = VIEWS.includes(view) ? view : 'hall';
  applyView(name);
  const hash = name === 'hall' ? '#hall' : `#${name}`;
  if (historyMode === 'push' && location.hash !== hash) history.pushState({ view: name }, '', hash);
  if (historyMode === 'replace') history.replaceState({ view: name }, '', hash);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

function showExhibit(id, options) {
  openExhibit(id, options);
}

loadArchive();
initShell();
mountHall(showExhibit);
mountGallery();
mountArchive();
mountExhibit({
  onEdit(id) {
    switchView('ceremony', 'push');
    startEdit(id);
  },
  onChanged() {
    refreshHall();
    refreshGallery();
    refreshArchive();
  },
  onDeleted() {
    refreshHall();
    refreshGallery();
    refreshArchive();
    switchView('gallery', 'push');
  }
});
mountCeremony({
  onOpen(id, options) {
    showExhibit(id, options);
  },
  onEdited(id) {
    refreshHall();
    refreshGallery();
    refreshArchive();
    showExhibit(id);
  },
  onGallery() {
    switchView('gallery', 'push');
  }
});

document.querySelectorAll('.nav-tab, [data-switch-view]').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.view || btn.dataset.switchView, 'push'));
});

document.getElementById('brand-home').addEventListener('click', () => switchView('hall', 'push'));

document.addEventListener('click', (event) => {
  const opener = event.target.closest('[data-open-exhibit]');
  if (!opener || event.target.closest('[data-fav]')) return;
  event.preventDefault();
  showExhibit(opener.dataset.openExhibit);
});

document.addEventListener('keydown', (event) => {
  const opener = event.target.closest('[data-open-exhibit]');
  if (!opener || event.target !== opener) return;
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  showExhibit(opener.dataset.openExhibit);
});

window.addEventListener('popstate', () => applyView(readView()));

switchView(readView(), 'replace');
