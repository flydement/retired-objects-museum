import { visualMarkup } from './cards.js';
import { escapeHtml } from './html.js';
import { bindModalDismiss, closeModal, openModal } from './modal.js';
import { Catalog, commitArchive, findExhibit, isFavorite, state, todayIsoDate, toggleFavorite } from './store.js';
import { drawTicket, saveTicketPng } from './ticket.js';
import { showToast } from './toast.js';

let currentId = null;
let browseList = [];
let ticketTheme = 'day';
let hooks = { onEdit() {}, onChanged() {}, onDeleted() {}, onSelectCategory() {}, onSelectDestination() {} };

function syncDetailNav() {
  const nav = document.getElementById('detail-nav');
  if (!nav) return;
  const list = browseList.filter((id) => Boolean(findExhibit(id)));
  const index = list.indexOf(currentId);
  if (list.length <= 1 || index < 0) {
    nav.hidden = true;
    return;
  }
  nav.hidden = false;
  document.getElementById('detail-nav-pos').textContent = `${index + 1} / ${list.length}`;
  const prevBtn = document.getElementById('detail-prev-btn');
  const nextBtn = document.getElementById('detail-next-btn');
  const prevItem = findExhibit(list[(index - 1 + list.length) % list.length]);
  const nextItem = findExhibit(list[(index + 1) % list.length]);
  prevBtn.setAttribute('aria-label', prevItem ? `上一件：${prevItem.name}` : '上一件');
  nextBtn.setAttribute('aria-label', nextItem ? `下一件：${nextItem.name}` : '下一件');
}

function stepExhibit(delta) {
  const list = browseList.filter((id) => Boolean(findExhibit(id)));
  const index = list.indexOf(currentId);
  if (list.length <= 1 || index < 0) return;
  const nextId = list[(index + delta + list.length) % list.length];
  const exhibit = findExhibit(nextId);
  if (!exhibit) return;
  currentId = exhibit.id;
  renderSheet(exhibit);
  const dialog = document.querySelector('#detail-modal .modal-dialog');
  if (dialog) dialog.scrollTop = 0;
}

function renderSheet(exhibit) {
  const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
  const dest = Catalog.DESTINATIONS.find((item) => item.value === exhibit.destination);
  const artFrame = document.getElementById('detail-art-frame');
  artFrame.dataset.category = exhibit.category;
  artFrame.innerHTML = `${visualMarkup(exhibit)}<span class="detail-seal-inline">已温柔退役</span>`;
  document.getElementById('detail-catalog-no').textContent = exhibit.catalogNo;
  document.getElementById('detail-header-no').textContent = exhibit.catalogNo;
  const catBtn = document.getElementById('detail-category');
  catBtn.textContent = exhibit.category;
  catBtn.setAttribute('aria-label', `查看「${exhibit.category}」分类馆藏`);
  const destBtn = document.getElementById('detail-destination');
  destBtn.textContent = exhibit.destination;
  destBtn.setAttribute('aria-label', `查看「${exhibit.destination}」去向馆藏`);
  document.getElementById('detail-dest-note').textContent = dest ? dest.note : '';
  document.getElementById('detail-retired-at').textContent = exhibit.retiredAt;
  document.getElementById('detail-collection-type').textContent = exhibit.isBuiltIn ? '常设馆藏' : '个人入馆';
  document.getElementById('detail-title').textContent = exhibit.name;
  document.getElementById('detail-start-year').textContent = String(exhibit.startYear);
  document.getElementById('detail-end-year').textContent = String(exhibit.endYear);
  document.getElementById('detail-duration-text').textContent = `服役 ${dur.yearsLabel} · ${dur.daysLabel}`;
  document.getElementById('detail-highlight').textContent = exhibit.highlight;
  document.getElementById('detail-eulogy').textContent = exhibit.eulogy;
  document.getElementById('detail-tribute-count').textContent = String(exhibit.tributes);
  document.getElementById('detail-tribute-feedback').textContent = '';
  document.getElementById('detail-edit-btn').hidden = Boolean(exhibit.isBuiltIn);
  document.getElementById('detail-delete-group').hidden = Boolean(exhibit.isBuiltIn);
  document.getElementById('detail-delete-btn').hidden = false;
  document.getElementById('detail-delete-confirm-btn').hidden = true;
  document.getElementById('detail-delete-cancel-btn').hidden = true;
  renderNotes(exhibit);
  syncFav(isFavorite(exhibit.id));
  syncDetailNav();
}

function renderNotes(exhibit) {
  const listEl = document.getElementById('detail-notes-list');
  if (!listEl) return;
  const notes = Array.isArray(exhibit.notes) ? exhibit.notes : [];
  if (!notes.length) {
    listEl.innerHTML = '<li class="notes-empty">还没有追记。以后哪天突然想起一个小细节，可以随时补在这里。</li>';
    return;
  }
  listEl.innerHTML = notes
    .map(
      (note) => `<li class="note-item">
        <span class="note-date">${escapeHtml(note.date)}</span>
        <p class="note-text">${escapeHtml(note.text)}</p>
        <button type="button" class="note-del-btn" data-del-note="${escapeHtml(note.id)}" aria-label="删除这条追记">×</button>
      </li>`
    )
    .join('');
}

function syncFav(on) {
  const button = document.getElementById('detail-fav-btn');
  button.classList.toggle('detail-fav-on', on);
  button.setAttribute('aria-pressed', on ? 'true' : 'false');
  button.textContent = on ? '已在心头' : '收入心头';
}

function syncTicketThemeButtons() {
  const dayBtn = document.getElementById('ticket-theme-day');
  const nightBtn = document.getElementById('ticket-theme-night');
  if (!dayBtn || !nightBtn) return;
  const isNight = ticketTheme === 'night';
  dayBtn.classList.toggle('is-active', !isNight);
  nightBtn.classList.toggle('is-active', isNight);
  dayBtn.setAttribute('aria-pressed', isNight ? 'false' : 'true');
  nightBtn.setAttribute('aria-pressed', isNight ? 'true' : 'false');
}

async function renderCurrentTicket() {
  const current = findExhibit(currentId);
  if (!current) return;
  await drawTicket(document.getElementById('ticket-canvas'), current, { theme: ticketTheme });
}

async function openTicket(exhibit) {
  ticketTheme = state.theme === 'night' ? 'night' : 'day';
  syncTicketThemeButtons();
  document.getElementById('ticket-modal-title').textContent = `${exhibit.catalogNo} · ${exhibit.name}`;
  openModal(document.getElementById('ticket-modal'));
  await drawTicket(document.getElementById('ticket-canvas'), exhibit, { theme: ticketTheme });
}

export function openExhibit(id, options = {}) {
  const exhibit = findExhibit(id);
  if (!exhibit) {
    showToast('这件展品不在馆里。');
    return;
  }
  currentId = exhibit.id;
  browseList = Array.isArray(options.list) && options.list.includes(exhibit.id)
    ? options.list.slice()
    : state.exhibits.map((item) => item.id);
  renderSheet(exhibit);
  openModal(document.getElementById('detail-modal'));
  if (options.ticket) openTicket(exhibit);
}

export function mountExhibit(nextHooks) {
  hooks = { onEdit() {}, onChanged() {}, onDeleted() {}, onSelectCategory() {}, onSelectDestination() {}, ...nextHooks };
  const detailModal = document.getElementById('detail-modal');
  const ticketModal = document.getElementById('ticket-modal');
  bindModalDismiss(detailModal);
  bindModalDismiss(ticketModal);

  document.getElementById('detail-prev-btn').addEventListener('click', () => stepExhibit(-1));
  document.getElementById('detail-next-btn').addEventListener('click', () => stepExhibit(1));

  document.getElementById('detail-category').addEventListener('click', () => {
    const current = findExhibit(currentId);
    if (!current) return;
    closeModal(detailModal, { restoreFocus: false });
    hooks.onSelectCategory(current.category);
  });
  document.getElementById('detail-destination').addEventListener('click', () => {
    const current = findExhibit(currentId);
    if (!current) return;
    closeModal(detailModal, { restoreFocus: false });
    hooks.onSelectDestination(current.destination);
  });

  const sheet = document.getElementById('detail-sheet');
  let touchStartX = 0;
  let touchStartY = 0;
  let trackingSwipe = false;
  sheet.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1) {
      trackingSwipe = false;
      return;
    }
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
    trackingSwipe = true;
  }, { passive: true });
  sheet.addEventListener('touchend', (event) => {
    if (!trackingSwipe || event.changedTouches.length !== 1) return;
    trackingSwipe = false;
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      stepExhibit(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const openModals = [...document.querySelectorAll('.modal-backdrop.is-open')];
    if (!openModals.length || openModals[openModals.length - 1] !== detailModal) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    event.preventDefault();
    stepExhibit(event.key === 'ArrowRight' ? 1 : -1);
  });

  document.getElementById('detail-tribute-btn').addEventListener('click', () => {
    const current = findExhibit(currentId);
    if (!current) return;
    const saved = commitArchive(() => {
      current.tributes = (current.tributes || 0) + 1;
    });
    if (!saved) return;
    document.getElementById('detail-tribute-count').textContent = String(current.tributes);
    document.getElementById('detail-tribute-feedback').textContent = '已放下一枝素花。';
    const blossom = document.createElement('span');
    blossom.className = 'floating-blossom';
    blossom.setAttribute('aria-hidden', 'true');
    blossom.textContent = '❀';
    document.getElementById('detail-tribute-btn').appendChild(blossom);
    setTimeout(() => blossom.remove(), 920);
    hooks.onChanged();
  });

  document.getElementById('detail-fav-btn').addEventListener('click', () => {
    if (!currentId) return;
    syncFav(toggleFavorite(currentId));
    hooks.onChanged();
  });

  document.getElementById('detail-copy-btn').addEventListener('click', async () => {
    const current = findExhibit(currentId);
    if (!current) return;
    const dur = Catalog.computeServiceDuration(current.startYear, current.endYear);
    const text = [
      `旧物退役博物馆 · ${current.catalogNo}`,
      current.name,
      `${current.startYear}—${current.endYear} · 服役 ${dur.yearsLabel} · ${current.category} · ${current.destination}`,
      '',
      current.eulogy
    ].join('\n');
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
      else {
        const area = document.createElement('textarea');
        area.value = text;
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      showToast('馆签已复制，可以贴进日记或聊天。');
    } catch (err) {
      showToast('复制没有成功，请长按文字手动选取。');
    }
  });

  const linkBtn = document.getElementById('detail-link-btn');
  if (linkBtn) {
    linkBtn.addEventListener('click', async () => {
      const current = findExhibit(currentId);
      if (!current) return;
      const url = `${window.location.origin}${window.location.pathname}#exhibit/${encodeURIComponent(current.id)}`;
      try {
        if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(url);
        else {
          const area = document.createElement('textarea');
          area.value = url;
          document.body.appendChild(area);
          area.select();
          document.execCommand('copy');
          area.remove();
        }
        showToast(current.isBuiltIn ? '展签链接已复制。' : '链接已复制（个人入馆仅在本机浏览器可打开）。');
      } catch (err) {
        showToast('链接复制未成功，请直接复制地址栏。');
      }
    });
  }

  document.getElementById('detail-ticket-btn').addEventListener('click', () => {
    const current = findExhibit(currentId);
    if (current) openTicket(current);
  });

  const dayBtn = document.getElementById('ticket-theme-day');
  const nightBtn = document.getElementById('ticket-theme-night');
  if (dayBtn && nightBtn) {
    dayBtn.addEventListener('click', () => {
      if (ticketTheme === 'day') return;
      ticketTheme = 'day';
      syncTicketThemeButtons();
      renderCurrentTicket();
    });
    nightBtn.addEventListener('click', () => {
      if (ticketTheme === 'night') return;
      ticketTheme = 'night';
      syncTicketThemeButtons();
      renderCurrentTicket();
    });
  }

  document.getElementById('btn-download-ticket').addEventListener('click', async () => {
    const current = findExhibit(currentId);
    if (!current) return;
    const button = document.getElementById('btn-download-ticket');
    button.disabled = true;
    try {
      const result = await saveTicketPng(document.getElementById('ticket-canvas'), current);
      if (result === 'shared') showToast(`已唤起系统分享 · ${current.catalogNo} 纪念门票。`);
      else if (result === 'downloaded') showToast(`已保存 ${current.catalogNo} 纪念门票。`);
    } catch (err) {
      showToast('纪念门票导出失败，请重试。');
    } finally {
      button.disabled = false;
    }
  });

  const noteForm = document.getElementById('detail-note-form');
  const noteInput = document.getElementById('detail-note-input');
  if (noteForm && noteInput) {
    noteForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const current = findExhibit(currentId);
      if (!current) return;
      const text = noteInput.value.trim().slice(0, 160);
      if (!text) {
        noteInput.focus();
        return;
      }
      const existing = Array.isArray(current.notes) ? current.notes : [];
      if (existing.length >= 20) {
        showToast('单件旧物最多保留 20 条追记。');
        return;
      }
      const saved = commitArchive(() => {
        if (!Array.isArray(current.notes)) current.notes = [];
        current.notes.push({
          id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          date: todayIsoDate(),
          text
        });
      });
      if (!saved) return;
      noteInput.value = '';
      renderNotes(current);
      showToast('已记下一句追记。');
      hooks.onChanged();
    });
  }

  const notesList = document.getElementById('detail-notes-list');
  if (notesList) {
    notesList.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-del-note]');
      if (!btn) return;
      const current = findExhibit(currentId);
      if (!current || !Array.isArray(current.notes)) return;
      const noteId = btn.dataset.delNote;
      const saved = commitArchive(() => {
        current.notes = current.notes.filter((n) => n.id !== noteId);
      });
      if (!saved) return;
      renderNotes(current);
      showToast('已删除这条追记。');
      hooks.onChanged();
    });
  }

  document.getElementById('detail-edit-btn').addEventListener('click', () => {
    const id = currentId;
    closeModal(detailModal, { restoreFocus: false });
    hooks.onEdit(id);
  });

  const deleteBtn = document.getElementById('detail-delete-btn');
  const confirmBtn = document.getElementById('detail-delete-confirm-btn');
  const cancelBtn = document.getElementById('detail-delete-cancel-btn');
  deleteBtn.addEventListener('click', () => {
    deleteBtn.hidden = true;
    confirmBtn.hidden = false;
    cancelBtn.hidden = false;
  });
  cancelBtn.addEventListener('click', () => {
    deleteBtn.hidden = false;
    confirmBtn.hidden = true;
    cancelBtn.hidden = true;
  });
  confirmBtn.addEventListener('click', () => {
    const current = findExhibit(currentId);
    if (!current || current.isBuiltIn) return;
    const saved = commitArchive(() => {
      state.exhibits = state.exhibits.filter((item) => item.id !== current.id);
      state.favorites = state.favorites.filter((id) => id !== current.id);
    });
    if (!saved) return;
    closeModal(detailModal, { restoreFocus: false });
    showToast(`已将 ${current.catalogNo}「${current.name}」移出馆藏。`);
    hooks.onDeleted();
  });
}
