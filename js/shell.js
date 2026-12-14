import { closeModal } from './modal.js';
import { registerVisit, savePrefs, state } from './store.js';

export function applyTheme() {
  const night = state.theme === 'night';
  if (night) document.documentElement.setAttribute('data-theme', 'night');
  else document.documentElement.removeAttribute('data-theme');
  const toggle = document.getElementById('theme-toggle');
  if (!toggle) return;
  toggle.setAttribute('aria-pressed', night ? 'true' : 'false');
  toggle.setAttribute('aria-label', night ? '切换到日间开馆' : '切换到夜间观展');
  const label = toggle.querySelector('.theme-label');
  if (label) label.textContent = night ? '日间开馆' : '夜间观展';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', night ? '#10141b' : '#f2f5f6');
}

function onScroll() {
  const header = document.getElementById('site-header');
  const bar = document.getElementById('scroll-progress');
  const back = document.getElementById('back-top');
  const y = window.scrollY || document.documentElement.scrollTop;
  if (header) header.classList.toggle('is-scrolled', y > 8);
  if (bar) {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  }
  if (back) back.classList.toggle('is-visible', y > 640);
}

export function renderHeroDate() {
  const el = document.getElementById('hero-date');
  if (!el) return;
  const now = new Date();
  const weeks = ['日', '一', '二', '三', '四', '五', '六'];
  el.textContent = `周${weeks[now.getDay()]} · ${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · 馆门已开`;
}

function watchHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;
  const mobileQuery = window.matchMedia('(max-width: 860px)');
  const apply = () => {
    if (!mobileQuery.matches) {
      document.documentElement.style.removeProperty('--header-h');
      return;
    }
    const height = Math.ceil(header.getBoundingClientRect().height);
    if (height > 0) document.documentElement.style.setProperty('--header-h', `${height}px`);
  };
  apply();
  mobileQuery.addEventListener('change', apply);
  if (typeof ResizeObserver === 'undefined') {
    window.addEventListener('resize', apply);
    return;
  }
  const observer = new ResizeObserver(apply);
  observer.observe(header);
}

export function initShell(hooks = {}) {
  applyTheme();
  registerVisit();
  renderHeroDate();
  watchHeader();
  onScroll();

  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      state.theme = state.theme === 'night' ? 'day' : 'night';
      applyTheme();
      savePrefs();
    });
  }

  const back = document.getElementById('back-top');
  if (back) {
    back.addEventListener('click', () => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      const open = [...document.querySelectorAll('.modal-backdrop.is-open')].pop();
      if (open) closeModal(open);
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (document.querySelector('.modal-backdrop.is-open')) return;
    if (event.key === '/') {
      event.preventDefault();
      if (hooks.onSearch) hooks.onSearch();
      return;
    }
    const viewKeys = { '1': 'hall', '2': 'gallery', '3': 'ceremony', '4': 'archive' };
    if (viewKeys[event.key] && hooks.onSwitchView) {
      event.preventDefault();
      hooks.onSwitchView(viewKeys[event.key]);
      return;
    }
    if ((event.key === 'r' || event.key === 'R') && hooks.onRandom) {
      event.preventDefault();
      hooks.onRandom();
    }
  });
}
