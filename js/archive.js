import { escapeHtml } from './html.js';
import {
  Catalog,
  renderCounts,
  replaceArchive,
  resetArchive,
  sanitizeExhibit,
  state,
  totalServiceYears,
  totalTributes,
  todayIsoDate
} from './store.js';
import { showToast } from './toast.js';

let hooks = { onMutated() {}, onSelectCategory() {} };
let resetArmed = false;
let resetTimer = null;
let importArmed = false;
let importTimer = null;

function renderInsights() {
  const cats = Catalog.CATEGORIES.filter((cat) => cat !== '全部' && state.exhibits.some((item) => item.category === cat));
  const total = state.exhibits.length || 1;
  document.getElementById('insight-bars').innerHTML = cats
    .map((cat) => {
      const list = state.exhibits.filter((item) => item.category === cat);
      const years = list.reduce((sum, item) => sum + Catalog.computeServiceDuration(item.startYear, item.endYear).years, 0);
      const pct = state.exhibits.length ? Math.round((list.length / total) * 100) : 0;
      return `<button type="button" class="bar-row bar-row-btn" data-gallery-cat="${escapeHtml(cat)}" title="去策展厅查看「${escapeHtml(cat)}」">
        <span class="bar-label"><span>${escapeHtml(cat)}</span><span>${list.length} 件 · ${years} 年</span></span>
        <span class="bar-track"><span class="bar-fill" data-category="${escapeHtml(cat)}" style="width:${pct}%"></span></span>
      </button>`;
    })
    .join('');

  const destHost = document.getElementById('insight-destinations');
  if (destHost) {
    const destCounts = Catalog.DESTINATIONS
      .map((dest) => ({
        label: dest.label,
        count: state.exhibits.filter((item) => item.destination === dest.value).length
      }))
      .filter((entry) => entry.count > 0);
    destHost.hidden = !destCounts.length;
    destHost.innerHTML = destCounts.length
      ? `<span class="dest-summary-label">告别去向</span>${destCounts.map((entry) => `<span class="dest-pill">${escapeHtml(entry.label)} <em>${entry.count}</em></span>`).join('')}`
      : '';
  }

  const spot = document.getElementById('insight-spotlight');
  if (!state.exhibits.length) {
    spot.textContent = '馆里还空着。办完第一件退役后，这里会记下服役最久的那一件。';
    return;
  }
  let best = state.exhibits[0];
  state.exhibits.forEach((item) => {
    const years = item.endYear - item.startYear;
    const bestYears = best.endYear - best.startYear;
    if (years > bestYears || (years === bestYears && item.tributes > best.tributes)) best = item;
  });
  const dur = Catalog.computeServiceDuration(best.startYear, best.endYear);
  spot.innerHTML = `服役最久的是「<button type="button" class="text-btn" data-open-exhibit="${escapeHtml(best.id)}">${escapeHtml(best.name)}</button>」，从 ${best.startYear} 年到 ${best.endYear} 年，${escapeHtml(dur.daysLabel)}。`;
}

function estimateStorageLabel() {
  try {
    const raw = localStorage.getItem('retired_objects_museum_v1') || '';
    const bytes = new Blob([raw]).size;
    if (!bytes) return '';
    if (bytes >= 1024 * 1024) return `本机存档约 ${(bytes / (1024 * 1024)).toFixed(2)} MB。`;
    return `本机存档约 ${Math.max(1, Math.round(bytes / 1024))} KB。`;
  } catch (err) {
    return '';
  }
}

function renderSummary() {
  const customCount = state.exhibits.filter((item) => !item.isBuiltIn).length;
  const storageNote = estimateStorageLabel();
  document.getElementById('archive-summary-text').textContent =
    `馆内现有 ${state.exhibits.length} 件旧物，其中 ${customCount} 件是你亲手登记的。累计 ${totalServiceYears()} 年服役，${totalTributes()} 次致敬，${state.favorites.length} 件放在心头。${storageNote}备份和恢复都在这一页完成。`;
}

function exportJson() {
  const blob = new Blob(
    [
      JSON.stringify(
        {
          museum: '旧物退役博物馆 · Museum of Retired Objects',
          version: 2,
          exportedAt: new Date().toISOString(),
          nextSequence: state.nextSequence,
          favorites: state.favorites,
          exhibits: state.exhibits
        },
        null,
        2
      )
    ],
    { type: 'application/json;charset=utf-8' }
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `retired-objects-museum-backup-${todayIsoDate().replace(/-/g, '')}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('馆藏备份已导出。');
}

function importFile(file) {
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    showToast('备份超过 8 MB，请确认它是本馆导出的 JSON。');
    document.getElementById('import-json-input').value = '';
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => showToast('读取备份失败，请换一个文件试试。');
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''));
      const list = Array.isArray(parsed) ? parsed : parsed.exhibits;
      if (!Array.isArray(list) || !list.length) {
        showToast('这份备份里没有馆藏记录。');
        return;
      }
      const sanitized = list.map((item, idx) => sanitizeExhibit(item, idx + 1)).filter(Boolean);
      if (!sanitized.length) {
        showToast('备份格式无法识别，已取消导入。');
        return;
      }
      const maxSeq = sanitized.reduce((max, item) => {
        const matched = String(item.catalogNo || '').match(/NO\.(\d+)/);
        const num = matched ? parseInt(matched[1], 10) : 0;
        return Math.max(max, num);
      }, 6);
      const nextSequence = Math.max(maxSeq + 1, parseInt(parsed.nextSequence, 10) || maxSeq + 1);
      const saved = replaceArchive(sanitized, nextSequence, Array.isArray(parsed.favorites) ? parsed.favorites : []);
      if (!saved) return;
      renderCounts();
      renderInsights();
      renderSummary();
      if (hooks.onMutated) hooks.onMutated();
      const skipped = list.length - sanitized.length;
      showToast(skipped
        ? `已恢复 ${sanitized.length} 件，跳过 ${skipped} 件无法识别的记录。`
        : `已恢复 ${sanitized.length} 件馆藏。`);
    } catch (err) {
      console.error(err);
      showToast('无法解析这个 JSON。请确认它是本馆导出的备份。');
    } finally {
      document.getElementById('import-json-input').value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}

function onReset() {
  const button = document.getElementById('btn-reset-archive');
  if (!resetArmed) {
    resetArmed = true;
    button.textContent = '再点一次确认恢复';
    button.classList.add('btn-danger-outline');
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      resetArmed = false;
      button.textContent = '恢复开馆馆藏';
      button.classList.remove('btn-danger-outline');
    }, 4200);
    return;
  }
  clearTimeout(resetTimer);
  resetArmed = false;
  button.textContent = '恢复开馆馆藏';
  button.classList.remove('btn-danger-outline');
  if (!resetArchive()) return;
  renderCounts();
  renderInsights();
  renderSummary();
  if (hooks.onMutated) hooks.onMutated();
  showToast('已恢复 6 件开馆馆藏。');
}

function armImport() {
  const button = document.getElementById('btn-import-json');
  if (!importArmed) {
    importArmed = true;
    button.textContent = '再点一次确认覆盖';
    button.classList.add('btn-danger-outline');
    clearTimeout(importTimer);
    importTimer = setTimeout(() => {
      importArmed = false;
      button.textContent = '从备份恢复';
      button.classList.remove('btn-danger-outline');
    }, 4200);
    return false;
  }
  clearTimeout(importTimer);
  importArmed = false;
  button.textContent = '从备份恢复';
  button.classList.remove('btn-danger-outline');
  return true;
}

export function refreshArchive() {
  renderCounts();
  renderInsights();
  renderSummary();
}

export function mountArchive(nextHooks = {}) {
  hooks = { onMutated() {}, onSelectCategory() {}, ...nextHooks };
  refreshArchive();
  document.getElementById('insight-bars').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-gallery-cat]');
    if (btn && hooks.onSelectCategory) hooks.onSelectCategory(btn.dataset.galleryCat);
  });
  document.getElementById('btn-export-json').addEventListener('click', exportJson);
  document.getElementById('btn-import-json').addEventListener('click', () => {
    if (!armImport()) return;
    document.getElementById('import-json-input').click();
  });
  document.getElementById('import-json-input').addEventListener('change', (event) => {
    const file = event.target.files && event.target.files[0];
    if (file) importFile(file);
  });
  document.getElementById('btn-reset-archive').addEventListener('click', onReset);
}
