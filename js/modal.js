export function openModal(modalEl) {
  if (!modalEl) return;
  modalEl.hidden = false;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => modalEl.classList.add('is-open'));
  });
  document.body.style.overflow = 'hidden';
  const closeBtn = modalEl.querySelector('.modal-close');
  if (closeBtn) closeBtn.focus();
}

export function closeModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.remove('is-open');
  setTimeout(() => {
    if (!modalEl.classList.contains('is-open')) modalEl.hidden = true;
    if (!document.querySelector('.modal-backdrop.is-open')) document.body.style.overflow = '';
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
