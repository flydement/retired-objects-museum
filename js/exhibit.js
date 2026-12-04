import { visualMarkup } from './cards.js';
import { bindModalDismiss, openModal } from './modal.js';
import { initShell } from './shell.js';
import { Catalog, findExhibit, isFavorite, loadArchive, saveState, state, toggleFavorite } from './store.js';
import { drawTicket, saveTicketPng } from './ticket.js';
import { showToast } from './toast.js';

const params = new URLSearchParams(location.search);
const exhibitId = params.get('id');

function renderSheet(exhibit) {
  const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
  const dest = Catalog.DESTINATIONS.find((item) => item.value === exhibit.destination);
  const fav = isFavorite(exhibit.id);
  document.title = `${exhibit.name} · 旧物退役博物馆`;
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
  const edit = document.getElementById('detail-edit-btn');
  const remove = document.getElementById('detail-delete-group');
  edit.hidden = Boolean(exhibit.isBuiltIn);
  remove.hidden = Boolean(exhibit.isBuiltIn);
  edit.href = `./ceremony.html?edit=${encodeURIComponent(exhibit.id)}`;
  syncFav(fav);
  document.getElementById('exhibit-sheet').hidden = false;
  document.getElementById('exhibit-missing').hidden = true;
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

loadArchive();
initShell();

const exhibit = findExhibit(exhibitId);
const ticketModal = document.getElementById('ticket-modal');
bindModalDismiss(ticketModal);

if (!exhibit) {
  document.getElementById('exhibit-sheet').hidden = true;
  document.getElementById('exhibit-missing').hidden = false;
} else {
  renderSheet(exhibit);
  if (params.get('saved') === '1') showToast(`已修订 ${exhibit.catalogNo} 的馆藏详签。`);
  if (params.get('ticket') === '1') openTicket(exhibit);
  if (params.get('saved') === '1' || params.get('ticket') === '1') {
    history.replaceState(null, '', `./exhibit.html?id=${encodeURIComponent(exhibit.id)}`);
  }

  document.getElementById('detail-tribute-btn').addEventListener('click', () => {
    const current = findExhibit(exhibit.id);
    current.tributes = (current.tributes || 0) + 1;
    saveState();
    document.getElementById('detail-tribute-count').textContent = String(current.tributes);
    document.getElementById('detail-tribute-feedback').textContent = '已放下一枝素花。';
    const blossom = document.createElement('span');
    blossom.className = 'floating-blossom';
    blossom.setAttribute('aria-hidden', 'true');
    blossom.textContent = '❀';
    document.getElementById('detail-tribute-btn').appendChild(blossom);
    setTimeout(() => blossom.remove(), 920);
  });

  document.getElementById('detail-fav-btn').addEventListener('click', () => {
    syncFav(toggleFavorite(exhibit.id));
  });

  document.getElementById('detail-copy-btn').addEventListener('click', async () => {
    const current = findExhibit(exhibit.id);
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

  document.getElementById('detail-ticket-btn').addEventListener('click', () => openTicket(findExhibit(exhibit.id)));
  document.getElementById('btn-download-ticket').addEventListener('click', () => {
    const current = findExhibit(exhibit.id);
    try {
      saveTicketPng(document.getElementById('ticket-canvas'), current);
      showToast(`已保存 ${current.catalogNo} 纪念门票。`);
    } catch (err) {
      showToast('纪念门票导出失败，请重试。');
    }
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
    const current = findExhibit(exhibit.id);
    if (!current || current.isBuiltIn) return;
    state.exhibits = state.exhibits.filter((item) => item.id !== current.id);
    state.favorites = state.favorites.filter((id) => id !== current.id);
    saveState();
    location.href = './gallery.html?removed=1';
  });
}
