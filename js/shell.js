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
  if (meta) meta.setAttribute('content', night ? '#10141b' : '#efe8dc');
}

function closeMobileNav() {
  const nav = document.getElementById('site-nav');
  const toggle = document.getElementById('nav-toggle');
  if (!nav || !toggle) return;
  nav.classList.remove('is-open');
  toggle.setAttribute('aria-expanded', 'false');
  const label = toggle.querySelector('.sr-only');
  if (label) label.textContent = '打开菜单';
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

export function initShell() {
  applyTheme();
  registerVisit();
  renderHeroDate();
  onScroll();

  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      state.theme = state.theme === 'night' ? 'day' : 'night';
      applyTheme();
      savePrefs();
    });
  }

  const navToggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('site-nav');
  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      const open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      const label = navToggle.querySelector('.sr-only');
      if (label) label.textContent = open ? '关闭菜单' : '打开菜单';
    });
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMobileNav));
  }

  const back = document.getElementById('back-top');
  if (back) back.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  window.addEventListener('scroll', onScroll, { passive: true });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (nav && nav.classList.contains('is-open')) {
        closeMobileNav();
        return;
      }
      const open = [...document.querySelectorAll('.modal-backdrop.is-open')].pop();
      if (open) closeModal(open);
      return;
    }
    if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const search = document.getElementById('gallery-search-input');
      if (!search) return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.querySelector('.modal-backdrop.is-open')) return;
      event.preventDefault();
      search.focus();
    }
  });
}
