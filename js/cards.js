import { escapeHtml, heartIcon } from './html.js';
import { Catalog, isFavorite, serviceYears, state } from './store.js';

export function visualMarkup(exhibit) {
  if (exhibit.photoDataUrl) {
    return `<img src="${escapeHtml(exhibit.photoDataUrl)}" alt="${escapeHtml(exhibit.name)}" loading="lazy" decoding="async" />`;
  }
  return Catalog.getIllustrationById(exhibit.illustrationId).svg.replace('<svg ', '<svg aria-hidden="true" ');
}

function highlightText(text, keyword) {
  const raw = String(text ?? '');
  const needle = String(keyword || '').trim();
  if (!needle) return escapeHtml(raw);
  const lowerRaw = raw.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  let cursor = 0;
  let out = '';
  let idx = lowerRaw.indexOf(lowerNeedle, cursor);
  while (idx >= 0) {
    out += escapeHtml(raw.slice(cursor, idx));
    out += `<mark class="search-hl">${escapeHtml(raw.slice(idx, idx + needle.length))}</mark>`;
    cursor = idx + needle.length;
    idx = lowerRaw.indexOf(lowerNeedle, cursor);
  }
  out += escapeHtml(raw.slice(cursor));
  return out;
}

function favoriteButton(item) {
  const on = isFavorite(item.id);
  return `<button type="button" class="card-fav${on ? ' is-on' : ''}" data-fav="${escapeHtml(item.id)}" aria-label="${on ? '移出心头' : '收入心头'}" aria-pressed="${on ? 'true' : 'false'}">${heartIcon()}</button>`;
}

function selectBadge(selected) {
  return `<span class="card-select-mark${selected ? ' is-checked' : ''}" aria-hidden="true">${selected ? '✓' : ''}</span>`;
}

export function fillExhibitList(container, items, view, options = {}) {
  const keyword = options.highlight || '';
  const groupByYear = Boolean(options.groupByYear);
  const batchMode = Boolean(options.batchMode);
  const selectedIds = options.selectedIds || null;
  const maxYears = Math.max(1, ...state.exhibits.map((item) => Math.max(1, serviceYears(item))), 1);
  container.className = view === 'timeline' ? 'timeline' : 'exhibit-grid';
  container.classList.toggle('is-batch-mode', batchMode);
  container.innerHTML = '';
  let lastYear = null;
  items.forEach((item) => {
    if (view === 'timeline' && groupByYear && item.endYear !== lastYear) {
      lastYear = item.endYear;
      const heading = document.createElement('div');
      heading.className = 'tl-year-heading';
      heading.innerHTML = `<span>${escapeHtml(String(item.endYear))} 年退役</span>`;
      container.appendChild(heading);
    }
    const selected = Boolean(batchMode && selectedIds && selectedIds.has(item.id));
    container.appendChild(
      view === 'timeline'
        ? timelineCard(item, keyword, batchMode, selected)
        : gridCard(item, maxYears, keyword, batchMode, selected)
    );
  });
}

function actionAttr(item, batchMode, selected) {
  if (batchMode) {
    return `data-batch-toggle="${escapeHtml(item.id)}" aria-pressed="${selected ? 'true' : 'false'}" aria-label="${selected ? '取消选中' : '选中'}：${escapeHtml(item.name)}"`;
  }
  return `data-open-exhibit="${escapeHtml(item.id)}" aria-label="查看展签：${escapeHtml(item.name)}（${escapeHtml(item.catalogNo)}）"`;
}

function gridCard(item, maxYears, keyword, batchMode, selected) {
  const dur = Catalog.computeServiceDuration(item.startYear, item.endYear);
  const width = Math.max(8, Math.round((Math.max(serviceYears(item), 0.4) / maxYears) * 100));
  const card = document.createElement('article');
  card.className = 'exhibit-card' + (selected ? ' is-selected' : '');
  card.dataset.exhibitId = item.id;
  card.dataset.category = item.category;
  card.innerHTML = `
    <div class="card-stage">
      ${visualMarkup(item)}
      ${item.isBuiltIn ? '' : '<span class="card-badge">个人入馆</span>'}
      ${batchMode ? selectBadge(selected) : favoriteButton(item)}
    </div>
    <div class="card-body">
      <div class="card-kicker"><span>${highlightText(item.catalogNo, keyword)}</span><span>${escapeHtml(item.category)}</span></div>
      <h3 class="card-title"><button type="button" class="card-open-btn" ${actionAttr(item, batchMode, selected)}>${highlightText(item.name, keyword)}</button></h3>
      <p class="card-eulogy">“${highlightText(item.eulogy, keyword)}”</p>
      <div class="card-meter">
        <span>${item.startYear}</span>
        <span class="meter-track"><span class="meter-fill" style="width:${width}%"></span></span>
        <span>${escapeHtml(dur.yearsLabel)}</span>
      </div>
      <div class="card-footer"><span>❀ ${item.tributes}</span><span>${escapeHtml(item.destination)}</span></div>
    </div>`;
  return card;
}

function timelineCard(item, keyword, batchMode, selected) {
  const dur = Catalog.computeServiceDuration(item.startYear, item.endYear);
  const row = document.createElement('div');
  row.className = 'tl-item';
  row.innerHTML = `
    <div class="tl-marker" aria-hidden="true"></div>
    <article class="tl-card${selected ? ' is-selected' : ''}" data-exhibit-id="${escapeHtml(item.id)}" data-category="${escapeHtml(item.category)}">
      <div class="tl-thumb">${visualMarkup(item)}</div>
      <div>
        <div class="tl-when">${item.startYear} — ${item.endYear} · ${escapeHtml(dur.yearsLabel)} · ${escapeHtml(item.destination)}</div>
        <div class="tl-kicker"><span>${highlightText(item.catalogNo, keyword)} · ${escapeHtml(item.category)}</span><span>❀ ${item.tributes}</span></div>
        <h3><button type="button" class="card-open-btn" ${actionAttr(item, batchMode, selected)}>${highlightText(item.name, keyword)}</button></h3>
        <p>“${highlightText(item.eulogy, keyword)}”</p>
      </div>
      ${batchMode ? selectBadge(selected) : favoriteButton(item)}
    </article>`;
  return row;
}

export function bindFavoriteClicks(container, onToggle) {
  container.addEventListener('click', (event) => {
    const button = event.target.closest('[data-fav]');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    onToggle(button.dataset.fav);
  });
}
