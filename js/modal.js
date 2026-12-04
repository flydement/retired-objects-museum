const focusStack = [];

function topModal() {
  return [...document.querySelectorAll('.modal-backdrop.is-open')].pop() || null;
}

function lockBackground(locked) {
  document.querySelector('.site-shell')?.toggleAttribute('inert', locked);
  document.getElementById('back-top')?.toggleAttribute('inert', locked);
}

function focusable(modalEl) {
  return [...modalEl.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((el) => {
    if (el.closest('[hidden]')) return false;
    return el.getClientRects().length > 0;
  });
}

function trapTab(event) {
  if (event.key !== 'Tab') return;
  const modal = topModal();
  if (!modal) return;
  const items = focusable(modal);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const inside = modal.contains(document.activeElement);
  if (!inside || (event.shiftKey && document.activeElement === first)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

document.addEventListener('keydown', trapTab);

export function openModal(modalEl) {
  if (!modalEl) return;
  focusStack.push(document.activeElement);
  modalEl.hidden = false;
  void modalEl.offsetWidth;
  modalEl.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  lockBackground(true);
  const closeBtn = modalEl.querySelector('.modal-close');
  if (closeBtn) closeBtn.focus();
}

export function closeModal(modalEl) {
  if (!modalEl) return;
  const wasTop = modalEl === topModal();
  const restore = wasTop ? focusStack.pop() : null;
  modalEl.classList.remove('is-open');
  setTimeout(() => {
    if (!modalEl.classList.contains('is-open')) modalEl.hidden = true;
    const still = topModal();
    if (!still) {
      document.body.style.overflow = '';
      lockBackground(false);
      if (restore && typeof restore.focus === 'function' && document.contains(restore)) restore.focus();
      return;
    }
    if (restore && still.contains(restore)) restore.focus();
  }, 240);
}

export function bindModalDismiss(modalEl) {
  if (!modalEl) return;
  modalEl.addEventListener('click', (event) => {
    if (event.target === modalEl) closeModal(modalEl);
  });
  modalEl.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(modalEl));
  });
}
