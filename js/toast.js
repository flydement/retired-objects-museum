const MAX_TOASTS = 3;

export function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  while (container.children.length >= MAX_TOASTS) {
    container.firstElementChild.remove();
  }
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-shown'));
  setTimeout(() => {
    el.classList.remove('is-shown');
    setTimeout(() => el.remove(), 260);
  }, 3200);
}
