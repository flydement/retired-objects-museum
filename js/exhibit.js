import { visualMarkup } from './cards.js';
import { bindModalDismiss, closeModal, openModal } from './modal.js';
import { Catalog, commitArchive, findExhibit, isFavorite, state, toggleFavorite } from './store.js';
import { drawTicket, saveTicketPng } from './ticket.js';
import { showToast } from './toast.js';

let currentId = null;
let hooks = { onEdit() {}, onChanged() {}, onDeleted() {} };

function renderSheet(exhibit) {
  const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
  const dest = Catalog.DESTINATIONS.find((item) => item.value === exhibit.destination);
  document.getElementById('detail-art-frame').innerHTML = `${visualMarkup(exhibit)}<span class="detail-seal-inline">已温柔退役</span>`;
  document.getElementById('detail-catalog-no').textContent = exhibit.catalogNo;
  document.getElementById('detail-header-no').textContent = exhibit.catalogNo;
  document.getElementById('detail-category').textContent = exhibit.category;
  document.getElementById('detail-destination').textContent = exhibit.destination;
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
  syncFav(isFavorite(exhibit.id));
}

function syncFav(on) {
  const button = document.getElementById('detail-fav-btn');
  button.classList.toggle('detail-fav-on', on);
  button.setAttribute('aria-pressed', on ? 'true' : 'false');
  button.textContent = on ? '已在心头' : '收入心头';
}

async function openTicket(exhibit) {
  document.getElementById('ticket-modal-title').textContent = `${exhibit.catalogNo} · ${exhibit.name}`;
  openModal(document.getElementById('ticket-modal'));
  await drawTicket(document.getElementById('ticket-canvas'), exhibit);
}

export function openExhibit(id, options = {}) {
  const exhibit = findExhibit(id);
  if (!exhibit) {
    showToast('这件展品不在馆里。');
    return;
  }
  currentId = exhibit.id;
  renderSheet(exhibit);
  openModal(document.getElementById('detail-modal'));
  if (options.ticket) openTicket(exhibit);
}

export function mountExhibit(nextHooks) {
  hooks = nextHooks;
  const detailModal = document.getElementById('detail-modal');
  const ticketModal = document.getElementById('ticket-modal');
  bindModalDismiss(detailModal);
  bindModalDismiss(ticketModal);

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

  document.getElementById('detail-ticket-btn').addEventListener('click', () => {
    const current = findExhibit(currentId);
    if (current) openTicket(current);
  });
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

  document.getElementById('detail-edit-btn').addEventListener('click', () => {
    const id = currentId;
    closeModal(detailModal);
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
    closeModal(detailModal);
    showToast(`已将 ${current.catalogNo}「${current.name}」移出馆藏。`);
    hooks.onDeleted();
  });
}
