import { drawAnnualReport, saveAnnualPng } from './annual.js';
import { escapeHtml } from './html.js';
import { bindModalDismiss, openModal } from './modal.js';
import {
  Catalog,
  commitArchive,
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

const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024;
let hooks = { onMutated() {}, onSelectCategory() {}, onSelectDestination() {} };
let resetArmed = false;
let resetTimer = null;
let importArmed = false;
let importTimer = null;
let annualTheme = 'day';
let annualYear = 'all';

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
        value: dest.value,
        label: dest.label,
        count: state.exhibits.filter((item) => item.destination === dest.value).length
      }))
      .filter((entry) => entry.count > 0);
    destHost.hidden = !destCounts.length;
    destHost.innerHTML = destCounts.length
      ? `<span class="dest-summary-label">告别去向</span>${destCounts.map((entry) => `<button type="button" class="dest-pill dest-pill-btn" data-gallery-dest="${escapeHtml(entry.value)}" title="去策展厅查看「${escapeHtml(entry.label)}」">${escapeHtml(entry.label)} <em>${entry.count}</em></button>`).join('')}`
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

function measureStorageBytes() {
  try {
    const raw = localStorage.getItem('retired_objects_museum_v1') || '';
    return new Blob([raw]).size;
  } catch (err) {
    return 0;
  }
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function renderStorageMeter(bytes) {
  const host = document.getElementById('storage-meter');
  const label = document.getElementById('storage-meter-label');
  const fill = document.getElementById('storage-meter-fill');
  if (!host || !label || !fill) return;
  if (!bytes) {
    host.hidden = true;
    return;
  }
  host.hidden = false;
  const pct = Math.min(100, Math.max(2, Math.round((bytes / STORAGE_QUOTA_BYTES) * 100)));
  label.textContent = `${formatBytes(bytes)} / 5 MB`;
  fill.style.width = `${pct}%`;
  host.classList.toggle('is-warn', pct >= 75);
}

function renderSummary() {
  const customCount = state.exhibits.filter((item) => !item.isBuiltIn).length;
  const bytes = measureStorageBytes();
  renderStorageMeter(bytes);
  document.getElementById('archive-summary-text').textContent =
    `馆内现有 ${state.exhibits.length} 件旧物，其中 ${customCount} 件是你亲手登记的。累计 ${totalServiceYears()} 年服役，${totalTributes()} 次致敬，${state.favorites.length} 件放在心头。年鉴、备份与手账都在这一页完成。`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
  downloadBlob(blob, `retired-objects-museum-backup-${todayIsoDate().replace(/-/g, '')}.json`);
  showToast('馆藏 JSON 备份已导出。');
}

function exportMarkdown() {
  const today = todayIsoDate();
  const customCount = state.exhibits.filter((item) => !item.isBuiltIn).length;
  const lines = [
    '# 旧物退役博物馆 · 馆藏手账',
    '',
    `> 导出日期：${today} · 馆藏 ${state.exhibits.length} 件（个人入馆 ${customCount} 件） · 累计服役 ${totalServiceYears()} 年 · 致敬 ${totalTributes()} 次`,
    ''
  ];

  state.exhibits.forEach((item) => {
    const dur = Catalog.computeServiceDuration(item.startYear, item.endYear);
    const fav = state.favorites.includes(item.id) ? ' · 心头藏品' : '';
    const origin = item.isBuiltIn ? '常设馆藏' : '个人入馆';
    lines.push(`## ${item.catalogNo} · ${item.name}`);
    lines.push('');
    lines.push(`- **分类与去向**：${item.category} · ${item.destination}（${origin}${fav}）`);
    lines.push(`- **服役时长**：${item.startYear} — ${item.endYear}（${dur.yearsLabel}，${dur.daysLabel}）`);
    lines.push(`- **入馆与致敬**：${item.retiredAt} · ❀ ${item.tributes}`);
    lines.push(`- **高光瞬间**：${item.highlight}`);
    lines.push('');
    lines.push(`> ${item.eulogy}`);
    if (Array.isArray(item.notes) && item.notes.length) {
      lines.push('');
      item.notes.forEach((n) => lines.push(`- 追记（${n.date}）：${n.text}`));
    }
    lines.push('');
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  downloadBlob(blob, `旧物退役馆藏手账-${today.replace(/-/g, '')}.md`);
  showToast('馆藏手账（Markdown）已导出。');
}

function readBackupFile(file, inputId, onParsed) {
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    showToast('备份超过 8 MB，请确认它是本馆导出的 JSON。');
    document.getElementById(inputId).value = '';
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
      onParsed(parsed, sanitized, list.length - sanitized.length);
    } catch (err) {
      console.error(err);
      showToast('无法解析这个 JSON。请确认它是本馆导出的备份。');
    } finally {
      document.getElementById(inputId).value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}

function importFile(file) {
  readBackupFile(file, 'import-json-input', (parsed, sanitized, skipped) => {
    const maxSeq = sanitized.reduce((max, item) => {
      const matched = String(item.catalogNo || '').match(/NO\.(\d+)/);
      const num = matched ? parseInt(matched[1], 10) : 0;
      return Math.max(max, num);
    }, 6);
    const nextSequence = Math.max(maxSeq + 1, parseInt(parsed.nextSequence, 10) || maxSeq + 1);
    const saved = replaceArchive(sanitized, nextSequence, Array.isArray(parsed.favorites) ? parsed.favorites : []);
    if (!saved) return;
    refreshArchive();
    if (hooks.onMutated) hooks.onMutated();
    showToast(skipped
      ? `已恢复 ${sanitized.length} 件，跳过 ${skipped} 件无法识别的记录。`
      : `已恢复 ${sanitized.length} 件馆藏。`);
  });
}

function mergeBackupFile(file) {
  readBackupFile(file, 'merge-json-input', (parsed, sanitized) => {
    const existingIds = new Set(state.exhibits.map((item) => item.id));
    const existingKeys = new Set(state.exhibits.map((item) => `${item.name}|${item.startYear}|${item.endYear}`));
    const existingNos = new Set(state.exhibits.map((item) => item.catalogNo));
    let added = 0;
    const incomingFavs = new Set(Array.isArray(parsed.favorites) ? parsed.favorites : []);
    const saved = commitArchive(() => {
      sanitized.forEach((item) => {
        const key = `${item.name}|${item.startYear}|${item.endYear}`;
        if (existingIds.has(item.id) || existingKeys.has(key)) return;
        const copy = { ...item };
        if (existingNos.has(copy.catalogNo)) {
          copy.catalogNo = Catalog.formatCatalogNo(state.nextSequence);
          state.nextSequence += 1;
        } else {
          const matched = String(copy.catalogNo).match(/NO\.(\d+)/);
          if (matched) {
            const num = parseInt(matched[1], 10);
            if (Number.isFinite(num) && num >= state.nextSequence) state.nextSequence = num + 1;
          }
        }
        state.exhibits.unshift(copy);
        existingIds.add(copy.id);
        existingKeys.add(key);
        existingNos.add(copy.catalogNo);
        if (incomingFavs.has(item.id) && !state.favorites.includes(copy.id)) {
          state.favorites.push(copy.id);
        }
        added += 1;
      });
    });
    if (!saved) return;
    refreshArchive();
    if (hooks.onMutated) hooks.onMutated();
    showToast(added ? `已合并新增 ${added} 件旧物，跳过重复记录。` : '这份备份里的旧物都已经在本馆里了。');
  });
}

function syncAnnualThemeButtons() {
  const dayBtn = document.getElementById('annual-theme-day');
  const nightBtn = document.getElementById('annual-theme-night');
  if (!dayBtn || !nightBtn) return;
  const isNight = annualTheme === 'night';
  dayBtn.classList.toggle('is-active', !isNight);
  nightBtn.classList.toggle('is-active', isNight);
  dayBtn.setAttribute('aria-pressed', isNight ? 'false' : 'true');
  nightBtn.setAttribute('aria-pressed', isNight ? 'true' : 'false');
}

function annualExhibitsFor(year) {
  if (!year || year === 'all') return state.exhibits.slice();
  const y = Number(year);
  return state.exhibits.filter((item) => Number(item.endYear) === y);
}

async function renderAnnualCanvas() {
  const canvas = document.getElementById('annual-canvas');
  if (!canvas) return;
  await drawAnnualReport(canvas, annualExhibitsFor(annualYear), {
    year: annualYear,
    theme: annualTheme
  });
}

async function openAnnualModal() {
  const select = document.getElementById('annual-year-select');
  if (select) {
    const years = [...new Set(state.exhibits.map((item) => Number(item.endYear)).filter(Number.isFinite))].sort((a, b) => b - a);
    select.innerHTML = '<option value="all">全部馆藏年鉴</option>'
      + years.map((y) => `<option value="${y}">${y} 年度退役回顾</option>`).join('');
    annualYear = 'all';
    select.value = 'all';
  }
  annualTheme = state.theme === 'night' ? 'night' : 'day';
  syncAnnualThemeButtons();
  openModal(document.getElementById('annual-modal'));
  await renderAnnualCanvas();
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
  refreshArchive();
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
      button.textContent = '覆盖恢复';
      button.classList.remove('btn-danger-outline');
    }, 4200);
    return false;
  }
  clearTimeout(importTimer);
  importArmed = false;
  button.textContent = '覆盖恢复';
  button.classList.remove('btn-danger-outline');
  return true;
}

function renderEraChart() {
  const host = document.getElementById('era-chart');
  if (!host) return;
  if (!state.exhibits.length) {
    host.innerHTML = '<p class="era-empty">馆里还没有旧物，办完第一件退役后这里会铺开时间长河。</p>';
    return;
  }
  const items = state.exhibits
    .slice()
    .sort((a, b) => a.startYear - b.startYear || a.endYear - b.endYear);
  const minYear = Math.min(...items.map((item) => Number(item.startYear)));
  const maxYear = Math.max(...items.map((item) => Number(item.endYear)));
  const span = Math.max(1, maxYear - minYear + 1);
  const midYear = Math.round((minYear + maxYear) / 2);

  const ruler = `<div class="era-ruler" aria-hidden="true"><span>${minYear}</span><span>${midYear}</span><span>${maxYear}</span></div>`;
  const rows = items
    .map((item) => {
      const start = Number(item.startYear);
      const end = Number(item.endYear);
      const left = ((start - minYear) / span) * 100;
      const width = Math.max(4, ((end - start + 1) / span) * 100);
      return `<button type="button" class="era-row" data-open-exhibit="${escapeHtml(item.id)}" title="查看 ${escapeHtml(item.name)}（${start}—${end}）">
        <span class="era-name">${escapeHtml(item.name)}</span>
        <span class="era-track"><span class="era-bar" data-category="${escapeHtml(item.category)}" style="left:${left.toFixed(2)}%;width:${Math.min(100 - left, width).toFixed(2)}%"></span></span>
        <span class="era-span">${start}—${end}</span>
      </button>`;
    })
    .join('');
  host.innerHTML = `${ruler}<div class="era-list">${rows}</div>`;
}

export function refreshArchive() {
  renderCounts();
  renderInsights();
  renderEraChart();
  renderSummary();
}

export function mountArchive(nextHooks = {}) {
  hooks = { onMutated() {}, onSelectCategory() {}, onSelectDestination() {}, ...nextHooks };
  refreshArchive();

  const annualModal = document.getElementById('annual-modal');
  if (annualModal) bindModalDismiss(annualModal);
  document.getElementById('btn-open-annual')?.addEventListener('click', openAnnualModal);
  document.getElementById('annual-year-select')?.addEventListener('change', (event) => {
    annualYear = event.target.value || 'all';
    renderAnnualCanvas();
  });
  document.getElementById('annual-theme-day')?.addEventListener('click', () => {
    if (annualTheme === 'day') return;
    annualTheme = 'day';
    syncAnnualThemeButtons();
    renderAnnualCanvas();
  });
  document.getElementById('annual-theme-night')?.addEventListener('click', () => {
    if (annualTheme === 'night') return;
    annualTheme = 'night';
    syncAnnualThemeButtons();
    renderAnnualCanvas();
  });
  document.getElementById('btn-download-annual')?.addEventListener('click', async () => {
    const btn = document.getElementById('btn-download-annual');
    btn.disabled = true;
    try {
      const result = await saveAnnualPng(document.getElementById('annual-canvas'), annualYear);
      if (result === 'shared') showToast('已唤起系统分享 · 年度回顾卡。');
      else if (result === 'downloaded') showToast('已保存年度回顾卡图片。');
    } catch (err) {
      showToast('年度回顾卡导出失败，请重试。');
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('insight-bars').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-gallery-cat]');
    if (btn && hooks.onSelectCategory) hooks.onSelectCategory(btn.dataset.galleryCat);
  });
  const destHost = document.getElementById('insight-destinations');
  if (destHost) {
    destHost.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-gallery-dest]');
      if (btn && hooks.onSelectDestination) hooks.onSelectDestination(btn.dataset.galleryDest);
    });
  }
  document.getElementById('btn-export-json').addEventListener('click', exportJson);
  document.getElementById('btn-export-markdown')?.addEventListener('click', exportMarkdown);
  document.getElementById('btn-print-archive')?.addEventListener('click', () => window.print());
  document.getElementById('btn-merge-json')?.addEventListener('click', () => {
    document.getElementById('merge-json-input').click();
  });
  document.getElementById('merge-json-input')?.addEventListener('change', (event) => {
    const file = event.target.files && event.target.files[0];
    if (file) mergeBackupFile(file);
  });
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
