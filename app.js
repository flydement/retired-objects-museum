/**
 * 旧物退役博物馆 · 展厅、仪式与门票
 * Museum of Retired Objects — gallery, ceremony, and ticket engine
 */
(function () {
  'use strict';

  const Catalog = window.MuseumCatalog;
  if (!Catalog) {
    console.error('MuseumCatalog is not loaded.');
    return;
  }

  const STORAGE_KEY = 'retired_objects_museum_v1';
  const PREFS_KEY = 'retired_objects_museum_prefs';
  const CURRENT_YEAR = new Date().getFullYear();
  const SORT_KEYS = ['display', 'years', 'tributes', 'end', 'start', 'name'];

  const state = {
    exhibits: [],
    favorites: [],
    nextSequence: 7,
    activeCategory: '全部',
    searchQuery: '',
    sortKey: 'display',
    viewMode: 'grid',
    favoritesOnly: false,
    activeDetailId: null,
    activeTicketExhibit: null,
    lastRetiredExhibit: null,
    mediaMode: 'illustration',
    selectedIllustrationId: Catalog.ILLUSTRATIONS[0].id,
    uploadedPhotoDataUrl: null,
    resetConfirmTimer: null,
    isResetArmed: false,
    ceremonyStep: 1,
    editingId: null,
    categoryTouched: false,
    spotlightShift: 0,
    freshId: null,
    theme: 'day',
    visits: 0
  };

  const dom = {
    themeToggle: document.getElementById('theme-toggle'),
    navToggle: document.getElementById('nav-toggle'),
    siteNav: document.getElementById('site-nav'),
    siteHeader: document.getElementById('site-header'),
    scrollProgress: document.getElementById('scroll-progress'),
    backTop: document.getElementById('back-top'),
    heroDate: document.getElementById('hero-date'),
    heroFeature: document.getElementById('hero-feature'),
    heroWander: document.getElementById('hero-wander'),
    statTotalObjects: document.getElementById('stat-total-objects'),
    statTotalYears: document.getElementById('stat-total-years'),
    statTotalTributes: document.getElementById('stat-total-tributes'),
    statFavorites: document.getElementById('stat-favorites'),
    visitNote: document.getElementById('visit-note'),
    categoryTabs: document.getElementById('category-tabs'),
    searchInput: document.getElementById('gallery-search-input'),
    searchClear: document.getElementById('gallery-search-clear'),
    galleryCountLabel: document.getElementById('gallery-count-label'),
    gallerySort: document.getElementById('gallery-sort'),
    viewGridBtn: document.getElementById('view-grid-btn'),
    viewTimelineBtn: document.getElementById('view-timeline-btn'),
    favoritesOnlyBtn: document.getElementById('favorites-only-btn'),
    clearFiltersBtn: document.getElementById('btn-clear-filters'),
    exhibitGrid: document.getElementById('exhibit-grid'),
    ceremonyStepper: document.getElementById('ceremony-stepper'),
    editBanner: document.getElementById('edit-banner'),
    editBannerText: document.getElementById('edit-banner-text'),
    btnCancelEdit: document.getElementById('btn-cancel-edit'),
    workbenchNextNo: document.getElementById('workbench-next-no'),
    stepPanel1: document.getElementById('step-panel-1'),
    stepPanel2: document.getElementById('step-panel-2'),
    stepPanel3: document.getElementById('step-panel-3'),
    modeIllustrationBtn: document.getElementById('mode-illustration-btn'),
    modeUploadBtn: document.getElementById('mode-upload-btn'),
    specimenPreview: document.getElementById('specimen-preview'),
    previewModeCaption: document.getElementById('preview-mode-caption'),
    previewTitleCaption: document.getElementById('preview-title-caption'),
    illustrationPanel: document.getElementById('illustration-panel'),
    illustrationPicker: document.getElementById('illustration-picker'),
    uploadPanel: document.getElementById('upload-panel'),
    photoDropzone: document.getElementById('photo-dropzone'),
    photoFileInput: document.getElementById('photo-file-input'),
    uploadStatusText: document.getElementById('upload-status-text'),
    btnClearPhoto: document.getElementById('btn-clear-photo'),
    retireForm: document.getElementById('retire-form'),
    inputName: document.getElementById('input-name'),
    inputCategory: document.getElementById('input-category'),
    inputStartYear: document.getElementById('input-start-year'),
    inputEndYear: document.getElementById('input-end-year'),
    durationReadout: document.getElementById('duration-readout'),
    durationReadoutValue: document.getElementById('duration-readout-value'),
    destinationGrid: document.getElementById('destination-grid'),
    inputHighlight: document.getElementById('input-highlight'),
    inputEulogy: document.getElementById('input-eulogy'),
    countHighlight: document.getElementById('count-highlight'),
    countEulogy: document.getElementById('count-eulogy'),
    retireFormError: document.getElementById('retire-form-error'),
    btnToStory: document.getElementById('btn-to-story'),
    btnBackPhoto: document.getElementById('btn-back-photo'),
    btnToReview: document.getElementById('btn-to-review'),
    btnBackStory: document.getElementById('btn-back-story'),
    btnSubmitRetire: document.getElementById('btn-submit-retire'),
    reviewSheet: document.getElementById('review-sheet'),
    insightBars: document.getElementById('insight-bars'),
    insightSpotlight: document.getElementById('insight-spotlight'),
    archiveSummaryText: document.getElementById('archive-summary-text'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    importJsonInput: document.getElementById('import-json-input'),
    btnResetArchive: document.getElementById('btn-reset-archive'),
    detailModal: document.getElementById('detail-modal'),
    detailCloseBtn: document.getElementById('detail-close-btn'),
    detailArtFrame: document.getElementById('detail-art-frame'),
    detailCatalogNo: document.getElementById('detail-catalog-no'),
    detailHeaderNo: document.getElementById('detail-header-no'),
    detailCategory: document.getElementById('detail-category'),
    detailDestination: document.getElementById('detail-destination'),
    detailDestNote: document.getElementById('detail-dest-note'),
    detailRetiredAt: document.getElementById('detail-retired-at'),
    detailCollectionType: document.getElementById('detail-collection-type'),
    detailTitle: document.getElementById('detail-title'),
    detailStartYear: document.getElementById('detail-start-year'),
    detailEndYear: document.getElementById('detail-end-year'),
    detailDurationText: document.getElementById('detail-duration-text'),
    detailHighlight: document.getElementById('detail-highlight'),
    detailEulogy: document.getElementById('detail-eulogy'),
    detailTributeBtn: document.getElementById('detail-tribute-btn'),
    detailTributeCount: document.getElementById('detail-tribute-count'),
    detailTributeFeedback: document.getElementById('detail-tribute-feedback'),
    detailTicketBtn: document.getElementById('detail-ticket-btn'),
    detailFavBtn: document.getElementById('detail-fav-btn'),
    detailCopyBtn: document.getElementById('detail-copy-btn'),
    detailEditBtn: document.getElementById('detail-edit-btn'),
    detailDeleteGroup: document.getElementById('detail-delete-group'),
    detailDeleteBtn: document.getElementById('detail-delete-btn'),
    detailDeleteConfirmBtn: document.getElementById('detail-delete-confirm-btn'),
    detailDeleteCancelBtn: document.getElementById('detail-delete-cancel-btn'),
    ticketModal: document.getElementById('ticket-modal'),
    ticketCloseBtn: document.getElementById('ticket-close-btn'),
    ticketModalTitle: document.getElementById('ticket-modal-title'),
    ticketCanvas: document.getElementById('ticket-canvas'),
    ticketBackBtn: document.getElementById('ticket-back-btn'),
    btnDownloadTicket: document.getElementById('btn-download-ticket'),
    stampModal: document.getElementById('stamp-modal'),
    stampDialog: document.getElementById('stamp-dialog'),
    stampKicker: document.getElementById('stamp-kicker'),
    stampObjectName: document.getElementById('stamp-object-name'),
    stampObjectMeta: document.getElementById('stamp-object-meta'),
    ceremonySeal: document.getElementById('ceremony-seal'),
    stampActions: document.getElementById('stamp-actions'),
    stampOpenTicketBtn: document.getElementById('stamp-open-ticket-btn'),
    stampViewGalleryBtn: document.getElementById('stamp-view-gallery-btn'),
    toastContainer: document.getElementById('toast-container')
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function heartIcon() {
    return '<svg class="icon-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z"></path></svg>';
  }

  function cloneDefaults() {
    return Catalog.DEFAULT_EXHIBITS.map((item) => ({ ...item }));
  }

  function todayIsoDate() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    dom.toastContainer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-shown'));
    setTimeout(() => {
      el.classList.remove('is-shown');
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  function anyModalOpen() {
    return [dom.detailModal, dom.ticketModal, dom.stampModal].some((modal) =>
      modal.classList.contains('is-open')
    );
  }

  function sanitizeExhibit(raw, fallbackSeq) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name || '').trim().slice(0, 48);
    if (!name) return null;

    const validCategories = Catalog.CATEGORIES.filter((c) => c !== '全部');
    const category = validCategories.includes(raw.category) ? raw.category : '纪念';
    const validDestinations = Catalog.DESTINATIONS.map((d) => d.value);
    const destination = validDestinations.includes(raw.destination) ? raw.destination : '安心告别';
    const startYear = Math.min(2035, Math.max(1950, Number(raw.startYear) || CURRENT_YEAR - 3));
    const endYear = Math.min(2035, Math.max(startYear, Number(raw.endYear) || CURRENT_YEAR));
    const validIllus = Catalog.ILLUSTRATIONS.some((i) => i.id === raw.illustrationId);
    const illustrationId = validIllus ? raw.illustrationId : Catalog.ILLUSTRATIONS[0].id;
    const photoDataUrl =
      typeof raw.photoDataUrl === 'string' && raw.photoDataUrl.startsWith('data:image/')
        ? raw.photoDataUrl
        : null;

    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `item-${Date.now()}-${fallbackSeq}`,
      catalogNo:
        typeof raw.catalogNo === 'string' && /^NO\.\d{3,}$/.test(raw.catalogNo.trim())
          ? raw.catalogNo.trim()
          : Catalog.formatCatalogNo(fallbackSeq),
      name,
      category,
      startYear,
      endYear,
      destination,
      illustrationId,
      photoDataUrl,
      highlight: String(raw.highlight || '曾安静陪伴过一段珍贵的日常岁月。').trim().slice(0, 300),
      eulogy: String(raw.eulogy || '感谢这些年的默默相伴，请安心退役。').trim().slice(0, 300),
      tributes: Math.max(0, parseInt(raw.tributes, 10) || 0),
      isBuiltIn: Boolean(raw.isBuiltIn),
      retiredAt:
        typeof raw.retiredAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.retiredAt)
          ? raw.retiredAt
          : todayIsoDate()
    };
  }

  function extractMaxSequence(exhibits) {
    let maxSeq = 6;
    for (const item of exhibits) {
      const matched = String(item.catalogNo || '').match(/NO\.(\d+)/);
      if (matched) {
        const num = parseInt(matched[1], 10);
        if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
      }
    }
    return maxSeq;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.exhibits) && parsed.exhibits.length > 0) {
          const sanitized = parsed.exhibits
            .map((item, idx) => sanitizeExhibit(item, idx + 1))
            .filter(Boolean);
          if (sanitized.length > 0) {
            state.exhibits = sanitized;
            const computedNext = extractMaxSequence(sanitized) + 1;
            state.nextSequence = Math.max(computedNext, parseInt(parsed.nextSequence, 10) || computedNext);
            const known = new Set(sanitized.map((item) => item.id));
            state.favorites = Array.isArray(parsed.favorites)
              ? parsed.favorites.filter((id) => typeof id === 'string' && known.has(id))
              : [];
            return;
          }
        }
      }
    } catch (err) {
      console.warn('Failed to parse local archive, restoring defaults.', err);
    }
    state.exhibits = cloneDefaults();
    state.nextSequence = 7;
    state.favorites = [];
  }

  function saveState() {
    const payload = {
      version: 2,
      updatedAt: new Date().toISOString(),
      nextSequence: state.nextSequence,
      favorites: state.favorites,
      exhibits: state.exhibits
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (err) {
      console.error('Failed to persist archive:', err);
      showToast('本地空间不足。请先导出备份，再清理体积较大的照片。');
      return false;
    }
  }

  function loadPrefs() {
    try {
      const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      state.theme = prefs.theme === 'night' ? 'night' : 'day';
      state.sortKey = SORT_KEYS.includes(prefs.sortKey) ? prefs.sortKey : 'display';
      state.viewMode = prefs.viewMode === 'timeline' ? 'timeline' : 'grid';
      state.visits = Number(prefs.visits) || 0;
    } catch (err) {
      state.theme = 'day';
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          theme: state.theme,
          sortKey: state.sortKey,
          viewMode: state.viewMode,
          visits: state.visits
        })
      );
    } catch (err) {
      console.warn('Could not save preferences.', err);
    }
  }

  function applyTheme() {
    const night = state.theme === 'night';
    if (night) document.documentElement.setAttribute('data-theme', 'night');
    else document.documentElement.removeAttribute('data-theme');
    dom.themeToggle.setAttribute('aria-pressed', night ? 'true' : 'false');
    const label = dom.themeToggle.querySelector('.theme-label');
    if (label) label.textContent = night ? '日间开馆' : '夜间观展';
    dom.themeToggle.setAttribute('aria-label', night ? '切换到日间开馆' : '切换到夜间观展');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', night ? '#10141b' : '#efe8dc');
  }

  function registerVisit() {
    try {
      if (!sessionStorage.getItem('mro-session')) {
        sessionStorage.setItem('mro-session', '1');
        state.visits += 1;
        savePrefs();
      }
    } catch (err) {
      state.visits = Math.max(1, state.visits);
    }
    if (state.visits <= 1) {
      dom.visitNote.textContent = '欢迎第一次推开这座馆的门。';
    } else {
      dom.visitNote.textContent = `这是你第 ${state.visits} 次走进这座馆。`;
    }
  }

  function renderHeroDate() {
    const now = new Date();
    const weeks = ['日', '一', '二', '三', '四', '五', '六'];
    dom.heroDate.textContent = `周${weeks[now.getDay()]} · ${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · 馆门已开`;
  }

  function serviceYears(item) {
    return Math.max(0, Number(item.endYear) - Number(item.startYear));
  }

  function renderStats() {
    const totalYears = state.exhibits.reduce((sum, item) => {
      return sum + Catalog.computeServiceDuration(item.startYear, item.endYear).years;
    }, 0);
    const totalTributes = state.exhibits.reduce((sum, item) => sum + (item.tributes || 0), 0);
    const customCount = state.exhibits.filter((item) => !item.isBuiltIn).length;
    dom.statTotalObjects.textContent = String(state.exhibits.length);
    dom.statTotalYears.textContent = String(totalYears);
    dom.statTotalTributes.textContent = String(totalTributes);
    dom.statFavorites.textContent = String(state.favorites.length);

    if (state.editingId) {
      const editing = state.exhibits.find((item) => item.id === state.editingId);
      dom.workbenchNextNo.textContent = editing ? `修订 ${editing.catalogNo}` : `下一件 ${Catalog.formatCatalogNo(state.nextSequence)}`;
    } else {
      dom.workbenchNextNo.textContent = `下一件 ${Catalog.formatCatalogNo(state.nextSequence)}`;
    }

    dom.archiveSummaryText.textContent =
      `馆内现有 ${state.exhibits.length} 件旧物，其中 ${customCount} 件是你亲手登记的。累计 ${totalYears} 年服役，${totalTributes} 次致敬，${state.favorites.length} 件放在心头。`;
  }

  function renderInsights() {
    const cats = Catalog.CATEGORIES.filter((cat) => cat !== '全部');
    const total = state.exhibits.length || 1;
    dom.insightBars.innerHTML = cats
      .map((cat) => {
        const list = state.exhibits.filter((item) => item.category === cat);
        const years = list.reduce((sum, item) => sum + Catalog.computeServiceDuration(item.startYear, item.endYear).years, 0);
        const pct = state.exhibits.length ? Math.round((list.length / total) * 100) : 0;
        return `<div class="bar-row">
          <div class="bar-label"><span>${escapeHtml(cat)}</span><span>${list.length} 件 · ${years} 年</span></div>
          <div class="bar-track"><div class="bar-fill" data-category="${escapeHtml(cat)}" style="width:${pct}%"></div></div>
        </div>`;
      })
      .join('');

    if (!state.exhibits.length) {
      dom.insightSpotlight.textContent = '馆里还空着。办理第一件退役后，这里会记下服役最久的那一件。';
      return;
    }
    let best = state.exhibits[0];
    state.exhibits.forEach((item) => {
      const years = serviceYears(item);
      const bestYears = serviceYears(best);
      if (years > bestYears || (years === bestYears && item.tributes > best.tributes)) best = item;
    });
    const dur = Catalog.computeServiceDuration(best.startYear, best.endYear);
    dom.insightSpotlight.innerHTML = `服役最久的是「<button type="button" id="insight-open">${escapeHtml(best.name)}</button>」，从 ${best.startYear} 年到 ${best.endYear} 年，${escapeHtml(dur.daysLabel)}。`;
    const openBtn = document.getElementById('insight-open');
    if (openBtn) openBtn.addEventListener('click', () => openDetailModal(best.id));
  }

  function renderCategoryTabs() {
    dom.categoryTabs.innerHTML = '';
    Catalog.CATEGORIES.forEach((cat) => {
      const count = cat === '全部' ? state.exhibits.length : state.exhibits.filter((item) => item.category === cat).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'category-tab' + (state.activeCategory === cat ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', state.activeCategory === cat ? 'true' : 'false');
      btn.innerHTML = `<span>${escapeHtml(cat)}</span><em>${count}</em>`;
      btn.addEventListener('click', () => {
        state.activeCategory = cat;
        renderCategoryTabs();
        renderGallery();
      });
      dom.categoryTabs.appendChild(btn);
    });
  }

  function getVisibleExhibits() {
    const query = state.searchQuery.trim().toLowerCase();
    let items = state.exhibits.filter((item) => {
      const matchesCat = state.activeCategory === '全部' || item.category === state.activeCategory;
      if (!matchesCat) return false;
      if (state.favoritesOnly && !state.favorites.includes(item.id)) return false;
      if (!query) return true;
      const haystack = [
        item.catalogNo,
        item.name,
        item.category,
        item.destination,
        item.highlight,
        item.eulogy,
        String(item.startYear),
        String(item.endYear)
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });

    const sorters = {
      years: (a, b) => serviceYears(b) - serviceYears(a),
      tributes: (a, b) => b.tributes - a.tributes,
      end: (a, b) => b.endYear - a.endYear || b.startYear - a.startYear,
      start: (a, b) => a.startYear - b.startYear || a.endYear - b.endYear,
      name: (a, b) => a.name.localeCompare(b.name, 'zh')
    };
    if (sorters[state.sortKey]) items = items.slice().sort(sorters[state.sortKey]);
    return items;
  }

  function renderExhibitVisualMarkup(exhibit) {
    if (exhibit.photoDataUrl) {
      return `<img src="${escapeHtml(exhibit.photoDataUrl)}" alt="${escapeHtml(exhibit.name)}" />`;
    }
    return Catalog.getIllustrationById(exhibit.illustrationId).svg;
  }

  function filtersActive() {
    return state.activeCategory !== '全部' || state.searchQuery.trim() !== '' || state.favoritesOnly;
  }

  function bindCard(card, exhibit) {
    const open = () => openDetailModal(exhibit.id);
    card.addEventListener('click', (event) => {
      if (event.target.closest('.card-fav')) return;
      open();
    });
    card.addEventListener('keydown', (event) => {
      if (event.target !== card) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
    const fav = card.querySelector('.card-fav');
    if (fav) {
      fav.addEventListener('click', (event) => {
        event.stopPropagation();
        toggleFavorite(exhibit.id);
      });
    }
  }

  function renderGallery() {
    const items = getVisibleExhibits();
    const query = state.searchQuery.trim();
    let label = `正在展出 ${items.length} / ${state.exhibits.length} 件`;
    if (state.favoritesOnly) label = `心头藏品 · ${label}`;
    if (query) label = `「${query}」· ${label}`;
    dom.galleryCountLabel.textContent = label;
    dom.clearFiltersBtn.hidden = !filtersActive();

    const maxYears = Math.max(1, ...state.exhibits.map((item) => Math.max(1, serviceYears(item))));
    dom.exhibitGrid.className = state.viewMode === 'timeline' ? 'timeline' : 'exhibit-grid';
    dom.exhibitGrid.innerHTML = '';

    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-gallery';
      const reason = state.favoritesOnly
        ? '心头还空着。在展签或卡片上点一下心形，就能把旧物留在这里。'
        : `没有找到和「${query || state.activeCategory}」有关的旧物。`;
      empty.innerHTML = `<p>${escapeHtml(reason)}</p><button type="button" class="btn btn-outline btn-sm" id="btn-reset-gallery-filters">显示全部馆藏</button>`;
      dom.exhibitGrid.appendChild(empty);
      empty.querySelector('#btn-reset-gallery-filters').addEventListener('click', clearFilters);
      return;
    }

    if (state.viewMode === 'timeline') {
      items.forEach((item) => dom.exhibitGrid.appendChild(buildTimelineItem(item)));
      return;
    }
    items.forEach((item) => dom.exhibitGrid.appendChild(buildExhibitCard(item, maxYears)));
  }

  function buildExhibitCard(item, maxYears) {
    const dur = Catalog.computeServiceDuration(item.startYear, item.endYear);
    const card = document.createElement('article');
    card.className = 'exhibit-card' + (item.id === state.freshId ? ' is-fresh' : '');
    card.id = `exhibit-card-${item.id}`;
    card.dataset.category = item.category;
    card.tabIndex = 0;
    card.setAttribute('aria-label', `查看 ${item.catalogNo} ${item.name}`);
    const favOn = state.favorites.includes(item.id);
    const width = Math.max(8, Math.round((Math.max(serviceYears(item), 0.4) / maxYears) * 100));
    card.innerHTML = `
      <div class="card-stage">
        ${renderExhibitVisualMarkup(item)}
        ${item.isBuiltIn ? '' : '<span class="card-badge">个人入馆</span>'}
        <button type="button" class="card-fav${favOn ? ' is-on' : ''}" aria-label="${favOn ? '移出心头' : '收入心头'}" aria-pressed="${favOn ? 'true' : 'false'}">${heartIcon()}</button>
      </div>
      <div class="card-body">
        <div class="card-kicker"><span>${escapeHtml(item.catalogNo)}</span><span>${escapeHtml(item.category)}</span></div>
        <h3 class="card-title">${escapeHtml(item.name)}</h3>
        <p class="card-eulogy">“${escapeHtml(item.eulogy)}”</p>
        <div class="card-meter">
          <span>${item.startYear}</span>
          <span class="meter-track"><span class="meter-fill" style="width:${width}%"></span></span>
          <span>${escapeHtml(dur.yearsLabel)}</span>
        </div>
        <div class="card-footer">
          <span>❀ ${item.tributes}</span>
          <span>${escapeHtml(item.destination)}</span>
        </div>
      </div>`;
    bindCard(card, item);
    return card;
  }

  function buildTimelineItem(item) {
    const dur = Catalog.computeServiceDuration(item.startYear, item.endYear);
    const li = document.createElement('div');
    li.className = 'tl-item';
    const favOn = state.favorites.includes(item.id);
    li.innerHTML = `
      <div class="tl-marker" aria-hidden="true"></div>
      <article class="tl-card${item.id === state.freshId ? ' is-fresh' : ''}" id="exhibit-card-${item.id}" tabindex="0" aria-label="查看 ${escapeHtml(item.catalogNo)} ${escapeHtml(item.name)}">
        <div class="tl-thumb">${renderExhibitVisualMarkup(item)}</div>
        <div>
          <div class="tl-when">${item.startYear} — ${item.endYear} · ${escapeHtml(dur.yearsLabel)} · ${escapeHtml(item.destination)}</div>
          <div class="tl-kicker"><span>${escapeHtml(item.catalogNo)} · ${escapeHtml(item.category)}</span><span>❀ ${item.tributes}</span></div>
          <h3>${escapeHtml(item.name)}</h3>
          <p>“${escapeHtml(item.eulogy)}”</p>
        </div>
        <button type="button" class="card-fav${favOn ? ' is-on' : ''}" aria-label="${favOn ? '移出心头' : '收入心头'}" aria-pressed="${favOn ? 'true' : 'false'}">${heartIcon()}</button>
      </article>`;
    bindCard(li.querySelector('.tl-card'), item);
    return li;
  }

  function clearFilters() {
    state.activeCategory = '全部';
    state.searchQuery = '';
    state.favoritesOnly = false;
    dom.searchInput.value = '';
    dom.searchClear.hidden = true;
    syncFavoriteToggle();
    renderCategoryTabs();
    renderGallery();
  }

  function syncFavoriteToggle() {
    dom.favoritesOnlyBtn.classList.toggle('is-on', state.favoritesOnly);
    dom.favoritesOnlyBtn.setAttribute('aria-pressed', state.favoritesOnly ? 'true' : 'false');
  }

  function syncViewToggle() {
    const grid = state.viewMode === 'grid';
    dom.viewGridBtn.classList.toggle('is-active', grid);
    dom.viewTimelineBtn.classList.toggle('is-active', !grid);
    dom.viewGridBtn.setAttribute('aria-pressed', grid ? 'true' : 'false');
    dom.viewTimelineBtn.setAttribute('aria-pressed', grid ? 'false' : 'true');
  }

  function toggleFavorite(id) {
    const index = state.favorites.indexOf(id);
    if (index >= 0) state.favorites.splice(index, 1);
    else state.favorites.push(id);
    saveState();
    renderStats();
    renderGallery();
    if (state.activeDetailId === id && dom.detailModal.classList.contains('is-open')) {
      syncDetailFavButton();
    }
  }

  function renderSpotlight() {
    const items = state.exhibits;
    if (!items.length) {
      dom.heroFeature.dataset.category = '';
      dom.heroFeature.innerHTML = '<div class="feature-body"><p class="feature-loading">馆里暂时没有展品。</p></div>';
      return;
    }
    const day = Math.floor(Date.now() / 86400000);
    const exhibit = items[Math.abs(day + state.spotlightShift) % items.length];
    const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
    dom.heroFeature.dataset.category = exhibit.category;
    dom.heroFeature.innerHTML = `
      <div class="feature-stage">
        <span class="feature-flag">今日镇馆</span>
        <button type="button" class="feature-shuffle" id="hero-shuffle">换一件</button>
        ${renderExhibitVisualMarkup(exhibit)}
      </div>
      <div class="feature-body">
        <div class="feature-kicker"><span>${escapeHtml(exhibit.catalogNo)} · ${escapeHtml(exhibit.category)}</span><span>${exhibit.startYear}—${exhibit.endYear}</span></div>
        <h2 class="feature-title">${escapeHtml(exhibit.name)}</h2>
        <p class="feature-eulogy">“${escapeHtml(exhibit.eulogy)}”</p>
        <p class="feature-kicker" style="margin-top:10px"><span>服役 ${escapeHtml(dur.yearsLabel)}</span><span>❀ ${exhibit.tributes}</span></p>
      </div>`;
    dom.heroFeature.querySelector('#hero-shuffle').addEventListener('click', (event) => {
      event.stopPropagation();
      state.spotlightShift += 1;
      renderSpotlight();
    });
    dom.heroFeature.onclick = (event) => {
      if (event.target.closest('button')) return;
      openDetailModal(exhibit.id);
    };
  }

  function initWorkbenchControls() {
    dom.inputEndYear.value = String(CURRENT_YEAR);
    dom.inputStartYear.value = String(Math.max(1950, CURRENT_YEAR - 4));
    updateDurationReadout();
    updateCharCounts();

    dom.illustrationPicker.innerHTML = '';
    Catalog.ILLUSTRATIONS.forEach((illus) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'illus-option' + (illus.id === state.selectedIllustrationId ? ' is-selected' : '');
      btn.id = `illus-opt-${illus.id}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', illus.id === state.selectedIllustrationId ? 'true' : 'false');
      btn.innerHTML = `${illus.svg}<span>${escapeHtml(illus.name)}</span>`;
      btn.addEventListener('click', () => {
        state.selectedIllustrationId = illus.id;
        state.mediaMode = 'illustration';
        if (!state.categoryTouched && !state.editingId && illus.category) {
          dom.inputCategory.value = illus.category;
        }
        syncMediaModeUI();
        renderIllustrationSelection();
        renderSpecimenPreview();
      });
      dom.illustrationPicker.appendChild(btn);
    });

    dom.destinationGrid.innerHTML = '';
    Catalog.DESTINATIONS.forEach((dest, idx) => {
      const label = document.createElement('label');
      label.className = 'dest-option';
      label.innerHTML = `
        <input type="radio" name="destination" id="dest-opt-${idx}" value="${escapeHtml(dest.value)}" ${dest.value === '安心告别' ? 'checked' : ''} />
        <span class="dest-card"><strong>${escapeHtml(dest.label)}</strong><small>${escapeHtml(dest.note)}</small></span>`;
      dom.destinationGrid.appendChild(label);
    });

    syncMediaModeUI();
    renderSpecimenPreview();
    renderCeremonyStep();
  }

  function renderIllustrationSelection() {
    dom.illustrationPicker.querySelectorAll('.illus-option').forEach((btn) => {
      const selected = btn.id === `illus-opt-${state.selectedIllustrationId}`;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', selected ? 'true' : 'false');
    });
  }

  function syncMediaModeUI() {
    const upload = state.mediaMode === 'upload';
    dom.modeIllustrationBtn.classList.toggle('is-active', !upload);
    dom.modeUploadBtn.classList.toggle('is-active', upload);
    dom.modeIllustrationBtn.setAttribute('aria-selected', upload ? 'false' : 'true');
    dom.modeUploadBtn.setAttribute('aria-selected', upload ? 'true' : 'false');
    dom.illustrationPanel.hidden = upload;
    dom.uploadPanel.hidden = !upload;
  }

  function renderSpecimenPreview() {
    const usePhoto = state.mediaMode === 'upload' && state.uploadedPhotoDataUrl;
    if (usePhoto) {
      dom.specimenPreview.innerHTML = `<img src="${escapeHtml(state.uploadedPhotoDataUrl)}" alt="旧物照片预览" />`;
      dom.previewModeCaption.textContent = '照片存档';
    } else {
      dom.specimenPreview.innerHTML = Catalog.getIllustrationById(state.selectedIllustrationId).svg;
      dom.previewModeCaption.textContent = state.mediaMode === 'upload' ? '还没有照片，先用线描占位' : '静物线描';
    }
    dom.previewTitleCaption.textContent = dom.inputName.value.trim() || '未命名旧物';
  }

  function updateDurationReadout() {
    const start = parseInt(dom.inputStartYear.value, 10);
    const end = parseInt(dom.inputEndYear.value, 10);
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      dom.durationReadoutValue.textContent = '请填写起止年份';
      dom.durationReadout.classList.remove('is-warn');
      return;
    }
    if (end < start) {
      dom.durationReadoutValue.textContent = '退役年份不能早于开始陪伴的年份';
      dom.durationReadout.classList.add('is-warn');
      return;
    }
    const dur = Catalog.computeServiceDuration(start, end);
    dom.durationReadoutValue.textContent = `服役 ${dur.yearsLabel} · ${dur.daysLabel}`;
    dom.durationReadout.classList.remove('is-warn');
  }

  function updateCharCounts() {
    dom.countHighlight.textContent = `${dom.inputHighlight.value.length}/240`;
    dom.countEulogy.textContent = `${dom.inputEulogy.value.length}/220`;
  }

  function clearInvalid() {
    [dom.inputName, dom.inputStartYear, dom.inputEndYear, dom.inputHighlight, dom.inputEulogy].forEach((el) => {
      el.classList.remove('is-invalid');
    });
  }

  function renderCeremonyStep() {
    dom.stepPanel1.hidden = state.ceremonyStep !== 1;
    dom.stepPanel2.hidden = state.ceremonyStep !== 2;
    dom.stepPanel3.hidden = state.ceremonyStep !== 3;
    dom.ceremonyStepper.querySelectorAll('[data-step-item]').forEach((item) => {
      const step = Number(item.dataset.stepItem);
      item.classList.toggle('is-current', step === state.ceremonyStep);
      item.classList.toggle('is-done', step < state.ceremonyStep);
      const button = item.querySelector('button');
      if (button) {
        if (step === state.ceremonyStep) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      }
    });
  }

  function goToStep(target) {
    const next = Math.min(3, Math.max(1, target));
    if (next === 3 && !validateStory()) return;
    state.ceremonyStep = next;
    renderCeremonyStep();
    if (next === 3) renderReview();
    if (next !== 2) dom.retireFormError.textContent = '';
    const anchor = document.querySelector('.ceremony-top');
    if (anchor) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      anchor.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function validateStory() {
    clearInvalid();
    const name = dom.inputName.value.trim();
    const startYear = parseInt(dom.inputStartYear.value, 10);
    const endYear = parseInt(dom.inputEndYear.value, 10);
    const highlight = dom.inputHighlight.value.trim();
    const eulogy = dom.inputEulogy.value.trim();
    const destination = dom.retireForm.querySelector('input[name="destination"]:checked');

    const fail = (el, message) => {
      dom.retireFormError.textContent = message;
      state.ceremonyStep = 2;
      renderCeremonyStep();
      if (el) {
        el.classList.add('is-invalid');
        el.focus();
      }
      return false;
    };

    if (!name) return fail(dom.inputName, '请先写下这件旧物的名字。');
    if (!Number.isFinite(startYear) || !Number.isFinite(endYear) || startYear < 1950 || endYear > 2035) {
      return fail(dom.inputStartYear, '年份请落在 1950 到 2035 之间。');
    }
    if (endYear < startYear) return fail(dom.inputEndYear, '退役年份不能早于开始陪伴的那一年。');
    if (!destination) return fail(null, '请选择它的告别去向。');
    if (!highlight) return fail(dom.inputHighlight, '请记下一段它的高光瞬间。');
    if (!eulogy) return fail(dom.inputEulogy, '请写下一句送给它的退役感言。');
    dom.retireFormError.textContent = '';
    return true;
  }

  function readFormFields() {
    const dest = dom.retireForm.querySelector('input[name="destination"]:checked');
    return {
      name: dom.inputName.value.trim(),
      category: dom.inputCategory.value,
      startYear: parseInt(dom.inputStartYear.value, 10),
      endYear: parseInt(dom.inputEndYear.value, 10),
      destination: dest ? dest.value : '安心告别',
      highlight: dom.inputHighlight.value.trim(),
      eulogy: dom.inputEulogy.value.trim(),
      illustrationId: state.selectedIllustrationId,
      photoDataUrl: state.mediaMode === 'upload' ? state.uploadedPhotoDataUrl : null
    };
  }

  function renderReview() {
    const fields = readFormFields();
    const dur = Catalog.computeServiceDuration(fields.startYear, fields.endYear);
    const editing = state.exhibits.find((item) => item.id === state.editingId);
    const no = editing ? editing.catalogNo : Catalog.formatCatalogNo(state.nextSequence);
    const visual = fields.photoDataUrl
      ? `<img src="${escapeHtml(fields.photoDataUrl)}" alt="" />`
      : Catalog.getIllustrationById(fields.illustrationId).svg;
    dom.reviewSheet.innerHTML = `
      <div class="review-visual">${visual}</div>
      <div class="review-copy">
        <p class="review-no">${escapeHtml(no)} · ${editing ? '修订存档' : '即将入馆'}</p>
        <h3>${escapeHtml(fields.name)}</h3>
        <p class="review-meta">${escapeHtml(fields.category)} · ${escapeHtml(fields.destination)}<br />${fields.startYear} — ${fields.endYear} · 服役 ${escapeHtml(dur.yearsLabel)} · ${escapeHtml(dur.daysLabel)}</p>
        <p class="review-label">高光瞬间</p>
        <p>${escapeHtml(fields.highlight)}</p>
        <p class="review-label">退役感言</p>
        <blockquote>${escapeHtml(fields.eulogy)}</blockquote>
      </div>`;
  }

  function resetCeremonyForm() {
    state.editingId = null;
    state.uploadedPhotoDataUrl = null;
    state.mediaMode = 'illustration';
    state.selectedIllustrationId = Catalog.ILLUSTRATIONS[0].id;
    state.categoryTouched = false;
    state.ceremonyStep = 1;
    dom.retireForm.reset();
    dom.inputCategory.value = Catalog.ILLUSTRATIONS[0].category || '器物';
    dom.inputStartYear.value = String(Math.max(1950, CURRENT_YEAR - 4));
    dom.inputEndYear.value = String(CURRENT_YEAR);
    const defaultDest = dom.retireForm.querySelector('input[name="destination"][value="安心告别"]');
    if (defaultDest) defaultDest.checked = true;
    dom.photoFileInput.value = '';
    dom.uploadStatusText.textContent = '尚未上传照片';
    dom.btnClearPhoto.hidden = true;
    dom.editBanner.hidden = true;
    dom.btnSubmitRetire.textContent = '加盖印章，正式入馆';
    dom.retireFormError.textContent = '';
    clearInvalid();
    syncMediaModeUI();
    renderIllustrationSelection();
    renderSpecimenPreview();
    updateDurationReadout();
    updateCharCounts();
    renderCeremonyStep();
    renderStats();
  }

  function startEditing(exhibit) {
    state.editingId = exhibit.id;
    state.categoryTouched = true;
    state.selectedIllustrationId = exhibit.illustrationId;
    state.uploadedPhotoDataUrl = exhibit.photoDataUrl || null;
    state.mediaMode = exhibit.photoDataUrl ? 'upload' : 'illustration';
    dom.inputName.value = exhibit.name;
    dom.inputCategory.value = exhibit.category;
    dom.inputStartYear.value = String(exhibit.startYear);
    dom.inputEndYear.value = String(exhibit.endYear);
    dom.inputHighlight.value = exhibit.highlight;
    dom.inputEulogy.value = exhibit.eulogy;
    const radio = dom.retireForm.querySelector(`input[name="destination"][value="${CSS.escape(exhibit.destination)}"]`);
    if (radio) radio.checked = true;
    dom.editBanner.hidden = false;
    dom.editBannerText.textContent = `正在修订 ${exhibit.catalogNo}「${exhibit.name}」。保存后仍沿用原编号。`;
    dom.btnSubmitRetire.textContent = '保存修订';
    dom.photoFileInput.value = '';
    dom.uploadStatusText.textContent = exhibit.photoDataUrl ? '沿用已存档的照片，可重新上传替换' : '尚未上传照片';
    dom.btnClearPhoto.hidden = !exhibit.photoDataUrl;
    dom.retireFormError.textContent = '';
    clearInvalid();
    syncMediaModeUI();
    renderIllustrationSelection();
    renderSpecimenPreview();
    updateDurationReadout();
    updateCharCounts();
    renderStats();
    closeModalElement(dom.detailModal);
    goToStep(2);
    const section = document.getElementById('ceremony-section');
    if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function commitExhibit() {
    if (!validateStory()) return;
    const fields = readFormFields();

    if (state.editingId) {
      const index = state.exhibits.findIndex((item) => item.id === state.editingId);
      if (index === -1) {
        showToast('没有找到要修订的展品。');
        resetCeremonyForm();
        return;
      }
      const prev = state.exhibits[index];
      state.exhibits[index] = { ...prev, ...fields };
      saveState();
      const id = prev.id;
      resetCeremonyForm();
      renderStats();
      renderCategoryTabs();
      renderInsights();
      renderGallery();
      renderSpotlight();
      showToast(`已修订 ${prev.catalogNo} 的馆藏详签。`);
      openDetailModal(id);
      return;
    }

    const catalogNo = Catalog.formatCatalogNo(state.nextSequence);
    const created = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      catalogNo,
      ...fields,
      tributes: 1,
      isBuiltIn: false,
      retiredAt: todayIsoDate()
    };
    state.exhibits.unshift(created);
    state.nextSequence += 1;
    state.lastRetiredExhibit = created;
    state.freshId = created.id;
    state.activeCategory = '全部';
    state.searchQuery = '';
    state.favoritesOnly = false;
    dom.searchInput.value = '';
    dom.searchClear.hidden = true;
    syncFavoriteToggle();
    saveState();
    resetCeremonyForm();
    renderStats();
    renderCategoryTabs();
    renderInsights();
    renderGallery();
    renderSpotlight();
    openStampCeremony(created);
    setTimeout(() => {
      state.freshId = null;
      const card = document.getElementById(`exhibit-card-${created.id}`);
      if (card) card.classList.remove('is-fresh');
    }, 4200);
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('请选择 JPG、PNG 或 WebP 图片。'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取图片失败，请重试。'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('无法解析这张图片。'));
        img.onload = () => {
          const maxDim = 960;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#F4EFE4';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          resolve({
            dataUrl,
            width: canvas.width,
            height: canvas.height,
            approxKb: Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024))
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handlePhotoUpload(file) {
    if (!file) return;
    dom.uploadStatusText.textContent = '正在压缩照片…';
    try {
      const result = await compressImageFile(file);
      state.uploadedPhotoDataUrl = result.dataUrl;
      state.mediaMode = 'upload';
      syncMediaModeUI();
      renderSpecimenPreview();
      dom.uploadStatusText.textContent = `已压缩为 ${result.width}×${result.height}，约 ${result.approxKb} KB`;
      dom.btnClearPhoto.hidden = false;
      showToast('照片已放上留影台。');
    } catch (err) {
      dom.uploadStatusText.textContent = err.message || '图片处理失败';
      showToast(err.message || '图片处理失败，请重试。');
    }
  }

  function openStampCeremony(exhibit) {
    const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
    dom.stampKicker.textContent = `已入馆 · ${exhibit.catalogNo}`;
    dom.stampObjectName.textContent = exhibit.name;
    dom.stampObjectMeta.textContent = `${exhibit.startYear} — ${exhibit.endYear} · 服役 ${dur.yearsLabel} · ${exhibit.destination}`;
    dom.ceremonySeal.classList.remove('is-stamped');
    dom.stampDialog.classList.remove('is-impact');
    dom.stampActions.classList.remove('is-visible');
    openModalElement(dom.stampModal);
    setTimeout(() => dom.ceremonySeal.classList.add('is-stamped'), 180);
    setTimeout(() => dom.stampDialog.classList.add('is-impact'), 420);
    setTimeout(() => dom.stampActions.classList.add('is-visible'), 620);
  }

  function openModalElement(modalEl) {
    modalEl.hidden = false;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => modalEl.classList.add('is-open'));
    });
    document.body.style.overflow = 'hidden';
    const closeBtn = modalEl.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModalElement(modalEl) {
    modalEl.classList.remove('is-open');
    setTimeout(() => {
      if (!modalEl.classList.contains('is-open')) modalEl.hidden = true;
      if (!anyModalOpen()) document.body.style.overflow = '';
    }, 240);
  }

  function resetDeleteConfirmUI() {
    dom.detailDeleteBtn.hidden = false;
    dom.detailDeleteConfirmBtn.hidden = true;
    dom.detailDeleteCancelBtn.hidden = true;
  }

  function syncDetailFavButton() {
    const on = state.favorites.includes(state.activeDetailId);
    dom.detailFavBtn.classList.toggle('detail-fav-on', on);
    dom.detailFavBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    dom.detailFavBtn.textContent = on ? '已在心头' : '收入心头';
  }

  function openDetailModal(exhibitId) {
    const exhibit = state.exhibits.find((item) => item.id === exhibitId);
    if (!exhibit) return;
    state.activeDetailId = exhibit.id;
    const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
    const dest = Catalog.DESTINATIONS.find((item) => item.value === exhibit.destination);
    dom.detailArtFrame.innerHTML = `${renderExhibitVisualMarkup(exhibit)}<span class="detail-seal-inline">已温柔退役</span>`;
    dom.detailCatalogNo.textContent = exhibit.catalogNo;
    dom.detailHeaderNo.textContent = exhibit.catalogNo;
    dom.detailCategory.textContent = exhibit.category;
    dom.detailDestination.textContent = exhibit.destination;
    dom.detailDestNote.textContent = dest ? dest.note : '';
    dom.detailRetiredAt.textContent = exhibit.retiredAt;
    dom.detailCollectionType.textContent = exhibit.isBuiltIn ? '常设馆藏' : '个人入馆';
    dom.detailTitle.textContent = exhibit.name;
    dom.detailStartYear.textContent = String(exhibit.startYear);
    dom.detailEndYear.textContent = String(exhibit.endYear);
    dom.detailDurationText.textContent = `服役 ${dur.yearsLabel} · ${dur.daysLabel}`;
    dom.detailHighlight.textContent = exhibit.highlight;
    dom.detailEulogy.textContent = exhibit.eulogy;
    dom.detailTributeCount.textContent = String(exhibit.tributes);
    dom.detailTributeFeedback.textContent = '';
    dom.detailTributeBtn.classList.remove('is-pulsing');
    dom.detailDeleteGroup.hidden = Boolean(exhibit.isBuiltIn);
    dom.detailEditBtn.hidden = Boolean(exhibit.isBuiltIn);
    resetDeleteConfirmUI();
    syncDetailFavButton();
    openModalElement(dom.detailModal);
  }

  function handleTributeClick() {
    const exhibit = state.exhibits.find((item) => item.id === state.activeDetailId);
    if (!exhibit) return;
    exhibit.tributes = (exhibit.tributes || 0) + 1;
    saveState();
    dom.detailTributeCount.textContent = String(exhibit.tributes);
    dom.detailTributeBtn.classList.add('is-pulsing');
    dom.detailTributeFeedback.textContent = '已放下一枝素花。';
    const blossom = document.createElement('span');
    blossom.className = 'floating-blossom';
    blossom.setAttribute('aria-hidden', 'true');
    blossom.textContent = '❀';
    dom.detailTributeBtn.appendChild(blossom);
    setTimeout(() => blossom.remove(), 920);
    renderStats();
    renderInsights();
    renderGallery();
    renderSpotlight();
  }

  function handleDeleteCustomExhibit() {
    const index = state.exhibits.findIndex((item) => item.id === state.activeDetailId);
    if (index === -1) return;
    const target = state.exhibits[index];
    if (target.isBuiltIn) return;
    state.exhibits.splice(index, 1);
    state.favorites = state.favorites.filter((id) => id !== target.id);
    if (state.editingId === target.id) resetCeremonyForm();
    saveState();
    renderStats();
    renderCategoryTabs();
    renderInsights();
    renderGallery();
    renderSpotlight();
    closeModalElement(dom.detailModal);
    showToast(`已将 ${target.catalogNo}「${target.name}」移出馆藏。`);
  }

  async function copyPlaque() {
    const exhibit = state.exhibits.find((item) => item.id === state.activeDetailId);
    if (!exhibit) return;
    const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
    const text = [
      `旧物退役博物馆 · ${exhibit.catalogNo}`,
      exhibit.name,
      `${exhibit.startYear}—${exhibit.endYear} · 服役 ${dur.yearsLabel} · ${exhibit.category} · ${exhibit.destination}`,
      '',
      exhibit.eulogy
    ].join('\n');
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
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
  }

  function wander() {
    if (!state.exhibits.length) return;
    const pick = state.exhibits[Math.floor(Math.random() * state.exhibits.length)];
    openDetailModal(pick.id);
  }

  function createSeededRandom(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return function next() {
      h += 0x6d2b79f5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function loadImageSafe(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function wrapTextLines(ctx, text, maxWidth, maxLines) {
    const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim());
    const lines = [];
    let current = '';

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
        if (lines.length === maxLines) {
          let last = lines[maxLines - 1];
          while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) {
            last = last.slice(0, -1);
          }
          lines[maxLines - 1] = last + '…';
          return lines;
        }
      } else {
        current = test;
      }
    }
    if (current && lines.length < maxLines) {
      lines.push(current);
    }
    return lines;
  }

  /**
   * Traces the die-cut physical museum ticket silhouette with rounded corners
   * and semicircular punch notches on left, right, and top/bottom of the tear-off line.
   */
  function traceTicketPath(ctx, w, h, stubX, cornerR, notchR) {
    const midY = h / 2;
    ctx.beginPath();
    // Top-left corner
    ctx.moveTo(cornerR, 0);
    // Top edge to perforation notch
    ctx.lineTo(stubX - notchR, 0);
    ctx.arc(stubX, 0, notchR, Math.PI, 0, true);
    // Top edge to top-right corner
    ctx.lineTo(w - cornerR, 0);
    ctx.quadraticCurveTo(w, 0, w, cornerR);
    // Right edge to side notch
    ctx.lineTo(w, midY - notchR);
    ctx.arc(w, midY, notchR, -Math.PI / 2, Math.PI / 2, true);
    // Right edge to bottom-right corner
    ctx.lineTo(w, h - cornerR);
    ctx.quadraticCurveTo(w, h, w - cornerR, h);
    // Bottom edge to perforation notch
    ctx.lineTo(stubX + notchR, h);
    ctx.arc(stubX, h, notchR, 0, Math.PI, true);
    // Bottom edge to bottom-left corner
    ctx.lineTo(cornerR, h);
    ctx.quadraticCurveTo(0, h, 0, h - cornerR);
    // Left edge to side notch
    ctx.lineTo(0, midY + notchR);
    ctx.arc(0, midY, notchR, Math.PI / 2, -Math.PI / 2, true);
    // Left edge back to top-left corner
    ctx.lineTo(0, cornerR);
    ctx.quadraticCurveTo(0, 0, cornerR, 0);
    ctx.closePath();
  }

  function drawVermilionSeal(ctx, cx, cy, rand) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);

    const size = 116;
    const half = size / 2;
    const red = '#B83B28';

    // Subtle ink wash backing
    ctx.fillStyle = 'rgba(184, 59, 40, 0.045)';
    ctx.fillRect(-half, -half, size, size);

    // Outer thick hanko border
    ctx.strokeStyle = 'rgba(184, 59, 40, 0.88)';
    ctx.lineWidth = 4;
    ctx.strokeRect(-half, -half, size, size);

    // Inner hairline border
    ctx.strokeStyle = 'rgba(184, 59, 40, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-half + 7, -half + 7, size - 14, size - 14);

    // Seal characters
    ctx.fillStyle = red;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 24px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText('已温柔', 0, -18);
    ctx.font = '700 26px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText('退 役', 0, 14);

    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(184, 59, 40, 0.82)';
    ctx.fillText('ARCHIVED', 0, 39);

    // Subtle organic paper-ink break flecks so seal feels hand-stamped
    ctx.fillStyle = '#F5F1E8';
    for (let i = 0; i < 42; i++) {
      const fx = (rand() - 0.5) * size;
      const fy = (rand() - 0.5) * size;
      const r = 0.6 + rand() * 1.1;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawVintageBarcode(ctx, x, y, w, h, seedStr) {
    const rand = createSeededRandom(seedStr + '-barcode');
    ctx.save();
    ctx.fillStyle = '#1C1B18';
    let cursor = x;
    const endX = x + w;
    while (cursor < endX - 2) {
      const barW = rand() > 0.62 ? 4 : rand() > 0.3 ? 2.2 : 1.2;
      const gapW = rand() > 0.68 ? 4.2 : 2.1;
      if (cursor + barW <= endX) {
        const barH = h - (rand() > 0.85 ? 5 : 0);
        ctx.fillRect(cursor, y, barW, barH);
      }
      cursor += barW + gapW;
    }
    ctx.restore();
  }

  async function renderTicketCanvas(exhibit) {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch (_) {
        // Proceed with available system fallback fonts
      }
    }

    const canvas = dom.ticketCanvas;
    const ctx = canvas.getContext('2d');
    const W = 1600;
    const H = 680;
    const STUB_X = 1152;
    const CORNER_R = 14;
    const NOTCH_R = 26;

    const rand = createSeededRandom(`${exhibit.catalogNo}-${exhibit.name}`);
    const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);

    ctx.clearRect(0, 0, W, H);
    ctx.save();

    // 1. Clip to die-cut physical ticket silhouette
    traceTicketPath(ctx, W, H, STUB_X, CORNER_R, NOTCH_R);
    ctx.clip();

    // 2. Warm archival cotton paper gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#FAF7F0');
    bgGrad.addColorStop(0.55, '#F4EFE4');
    bgGrad.addColorStop(1, '#ECE5D6');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle archival cotton speckles & fine paper fibers
    for (let i = 0; i < 650; i++) {
      const px = rand() * W;
      const py = rand() * H;
      const alpha = 0.025 + rand() * 0.04;
      ctx.fillStyle = rand() > 0.45 ? `rgba(28,27,24,${alpha})` : `rgba(158,123,59,${alpha})`;
      ctx.fillRect(px, py, 1.3, 1.3);
    }
    ctx.strokeStyle = 'rgba(158, 123, 59, 0.06)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 40; i++) {
      const fx = rand() * W;
      const fy = rand() * H;
      const len = 8 + rand() * 18;
      const ang = rand() * Math.PI;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
      ctx.stroke();
    }

    // 3. Double architectural museum frames (Main body & Stub)
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 28, STUB_X - 64, H - 56);

    ctx.strokeStyle = 'rgba(158, 123, 59, 0.46)';
    ctx.lineWidth = 1;
    ctx.strokeRect(44, 36, STUB_X - 80, H - 72);

    ctx.strokeStyle = 'rgba(28, 27, 24, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(STUB_X + 28, 28, W - STUB_X - 64, H - 56);

    // 4. Vertical tear-off perforation line
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.moveTo(STUB_X, NOTCH_R + 6);
    ctx.lineTo(STUB_X, H - NOTCH_R - 6);
    ctx.stroke();
    ctx.restore();

    // 5. Main Ticket Header
    ctx.fillStyle = '#1C1B18';
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.font = '600 22px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText('旧物退役博物馆  ·  温柔告别馆', 68, 82);

    ctx.fillStyle = '#6C6860';
    ctx.font = '400 13px "JetBrains Mono", monospace';
    ctx.fillText('MUSEUM OF RETIRED OBJECTS  /  COMMEMORATIVE PASS', 68, 105);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#9E7B3B';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText(exhibit.catalogNo, STUB_X - 58, 88);

    // Header divider hairline
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(68, 124);
    ctx.lineTo(STUB_X - 58, 124);
    ctx.stroke();

    // 6. Framed Specimen Artwork (Photo or Bespoke Still-Life SVG)
    const artX = 68;
    const artY = 152;
    const artW = 326;
    const artH = 344;

    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(artX, artY, artW, artH);
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(artX, artY, artW, artH);

    const innerPad = 16;
    const matX = artX + innerPad;
    const matY = artY + innerPad;
    const matW = artW - innerPad * 2;
    const matH = artH - 64;

    ctx.fillStyle = '#F5F1E7';
    ctx.fillRect(matX, matY, matW, matH);
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.1)';
    ctx.lineWidth = 1;
    ctx.strokeRect(matX, matY, matW, matH);

    const imgSrc = exhibit.photoDataUrl
      ? exhibit.photoDataUrl
      : Catalog.svgToDataUrl(Catalog.getIllustrationById(exhibit.illustrationId).svg);
    const loadedImg = await loadImageSafe(imgSrc);

    if (loadedImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(matX + 1, matY + 1, matW - 2, matH - 2);
      ctx.clip();

      if (exhibit.photoDataUrl) {
        // Cover-crop uploaded photograph neatly inside mat
        const scale = Math.max(matW / loadedImg.width, matH / loadedImg.height);
        const drawW = loadedImg.width * scale;
        const drawH = loadedImg.height * scale;
        const drawX = matX + (matW - drawW) / 2;
        const drawY = matY + (matH - drawH) / 2;
        ctx.drawImage(loadedImg, drawX, drawY, drawW, drawH);
      } else {
        // Contain-center crisp minimalist still-life SVG illustration
        const pad = 16;
        const scale = Math.min((matW - pad * 2) / loadedImg.width, (matH - pad * 2) / loadedImg.height);
        const drawW = loadedImg.width * scale;
        const drawH = loadedImg.height * scale;
        const drawX = matX + (matW - drawW) / 2;
        const drawY = matY + (matH - drawH) / 2;
        ctx.drawImage(loadedImg, drawX, drawY, drawW, drawH);
      }
      ctx.restore();
    }

    // Caption inside mat frame
    ctx.fillStyle = '#6C6860';
    ctx.textAlign = 'center';
    ctx.font = '400 13px "JetBrains Mono", monospace';
    ctx.fillText(`SPECIMEN ${exhibit.catalogNo}  ·  ${exhibit.category}`, artX + artW / 2, artY + artH - 18);

    // 7. Right Editorial Text Column in Main Ticket
    const colX = 434;
    const colMaxW = STUB_X - colX - 66;

    // Category & Destination subtitle
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9E7B3B';
    ctx.font = '500 15px "Noto Sans SC", sans-serif';
    ctx.fillText(`馆藏分类：${exhibit.category}   ·   告别去向：${exhibit.destination}`, colX, 178);

    // Exhibit Title (1-2 lines)
    ctx.fillStyle = '#1C1B18';
    ctx.font = '600 36px "Noto Serif SC", "Songti SC", serif';
    const titleLines = wrapTextLines(ctx, exhibit.name, colMaxW, 2);
    let cursorY = 230;
    titleLines.forEach((line) => {
      ctx.fillText(line, colX, cursorY);
      cursorY += 48;
    });

    // Service Timeline Brass Strip
    const barY = cursorY + 4;
    ctx.fillStyle = 'rgba(158, 123, 59, 0.1)';
    ctx.fillRect(colX, barY, colMaxW, 44);
    ctx.fillStyle = '#9E7B3B';
    ctx.fillRect(colX, barY, 4, 44);

    ctx.fillStyle = '#1C1B18';
    ctx.font = '500 17px "JetBrains Mono", "Noto Sans SC", monospace';
    ctx.fillText(
      `${exhibit.startYear} — ${exhibit.endYear}   |   服役 ${dur.yearsLabel}（${dur.daysLabel}）`,
      colX + 18,
      barY + 28
    );

    // Poignant Farewell Eulogy Quote
    const quoteTop = barY + 80;
    ctx.fillStyle = '#6C6860';
    ctx.font = '400 13px "JetBrains Mono", monospace';
    ctx.fillText('FAREWELL NOTE · 退役感言', colX, quoteTop);

    ctx.fillStyle = '#2F2D28';
    ctx.font = '400 20px "Noto Serif SC", "Songti SC", serif';
    const eulogyLines = wrapTextLines(ctx, `“${exhibit.eulogy}”`, colMaxW - 24, 4);
    let qY = quoteTop + 36;
    eulogyLines.forEach((line) => {
      ctx.fillText(line, colX, qY);
      qY += 34;
    });

    // 8. Main Ticket Footer Strip
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(68, H - 96);
    ctx.lineTo(STUB_X - 58, H - 96);
    ctx.stroke();

    ctx.fillStyle = '#6C6860';
    ctx.font = '400 14px "Noto Serif SC", serif';
    ctx.fillText('物尽其用，温柔道别 · 凭此券留念一段安静陪伴的岁月', 68, H - 62);

    ctx.textAlign = 'right';
    ctx.font = '400 13px "JetBrains Mono", monospace';
    ctx.fillText(`ARCHIVED ${exhibit.retiredAt}`, STUB_X - 58, H - 62);

    // 9. Vermilion Seal Stamp overlapping lower right of main ticket
    drawVermilionSeal(ctx, STUB_X - 134, H - 186, rand);

    // 10. Right Tear-Off Stub
    const stubLeft = STUB_X + 54;
    const stubRight = W - 58;
    const stubCenter = (stubLeft + stubRight) / 2;
    const stubInnerW = stubRight - stubLeft;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9E7B3B';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText('ARCHIVE STUB · 纪念副券', stubCenter, 76);

    ctx.fillStyle = '#1C1B18';
    ctx.font = '500 42px "JetBrains Mono", monospace';
    ctx.fillText(exhibit.catalogNo, stubCenter, 134);

    ctx.strokeStyle = 'rgba(28, 27, 24, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(stubLeft, 158);
    ctx.lineTo(stubRight, 158);
    ctx.stroke();

    // Structured stub metadata rows
    const stubNameLines = wrapTextLines(ctx, exhibit.name, stubInnerW - 72, 1);
    const metaRows = [
      ['品名', stubNameLines[0] || exhibit.name],
      ['分类', exhibit.category],
      ['服役', `${exhibit.startYear}–${exhibit.endYear}`],
      ['时长', dur.yearsLabel],
      ['去向', exhibit.destination],
      ['日期', exhibit.retiredAt]
    ];

    let rowY = 200;
    metaRows.forEach(([label, val]) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6C6860';
      ctx.font = '400 14px "Noto Sans SC", sans-serif';
      ctx.fillText(label, stubLeft, rowY);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1C1B18';
      ctx.font = '500 15px "Noto Serif SC", serif';
      ctx.fillText(val, stubRight, rowY);

      ctx.strokeStyle = 'rgba(28, 27, 24, 0.08)';
      ctx.beginPath();
      ctx.moveTo(stubLeft, rowY + 14);
      ctx.lineTo(stubRight, rowY + 14);
      ctx.stroke();

      rowY += 42;
    });

    // Vintage deterministic barcode
    const barcodeY = 468;
    drawVintageBarcode(ctx, stubLeft + 6, barcodeY, stubInnerW - 12, 86, `${exhibit.catalogNo}-${exhibit.retiredAt}`);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#413F3A';
    ctx.font = '400 13px "JetBrains Mono", monospace';
    const serialCode = `MRO-${exhibit.endYear}-${exhibit.catalogNo.replace('NO.', '')}-FAREWELL`;
    ctx.fillText(serialCode, stubCenter, barcodeY + 108);

    ctx.fillStyle = '#6C6860';
    ctx.font = '400 12px "Noto Serif SC", serif';
    ctx.fillText('旧物退役博物馆印制', stubCenter, H - 56);

    ctx.restore();

    // Outer subtle outline around die-cut ticket silhouette
    ctx.save();
    traceTicketPath(ctx, W, H, STUB_X, CORNER_R, NOTCH_R);
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  async function openTicketModal(exhibit) {
    if (!exhibit) return;
    state.activeTicketExhibit = exhibit;
    dom.ticketModalTitle.textContent = `${exhibit.catalogNo} · ${exhibit.name}`;
    openModalElement(dom.ticketModal);
    await renderTicketCanvas(exhibit);
  }

  function downloadCurrentTicket() {
    if (!state.activeTicketExhibit) return;
    const exhibit = state.activeTicketExhibit;
    try {
      const url = dom.ticketCanvas.toDataURL('image/png');
      const a = document.createElement('a');
      const safeName = exhibit.name.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 20);
      a.href = url;
      a.download = `旧物退役纪念门票_${exhibit.catalogNo}_${safeName}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(`已保存 ${exhibit.catalogNo} 实体感纪念门票（PNG）。`);
    } catch (err) {
      console.error('Ticket PNG export failed:', err);
      showToast('纪念门票导出失败，请重试。');
    }
  }


  function handleExportJson() {
    const payload = {
      museum: '旧物退役博物馆 · Museum of Retired Objects',
      version: 2,
      exportedAt: new Date().toISOString(),
      nextSequence: state.nextSequence,
      favorites: state.favorites,
      exhibits: state.exhibits
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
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

  function handleImportJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => showToast('读取备份失败，请换一个文件试试。');
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const list = Array.isArray(parsed) ? parsed : parsed.exhibits;
        if (!Array.isArray(list) || list.length === 0) {
          showToast('这份备份里没有馆藏记录。');
          return;
        }
        const sanitized = list.map((item, idx) => sanitizeExhibit(item, idx + 1)).filter(Boolean);
        if (!sanitized.length) {
          showToast('备份格式无法识别，已取消导入。');
          return;
        }
        state.exhibits = sanitized;
        const maxSeq = extractMaxSequence(sanitized);
        state.nextSequence = Math.max(maxSeq + 1, parseInt(parsed.nextSequence, 10) || maxSeq + 1);
        const known = new Set(sanitized.map((item) => item.id));
        state.favorites = Array.isArray(parsed.favorites)
          ? parsed.favorites.filter((id) => known.has(id))
          : [];
        clearFilters();
        saveState();
        renderStats();
        renderCategoryTabs();
        renderInsights();
        renderSpotlight();
        showToast(`已恢复 ${sanitized.length} 件馆藏。`);
      } catch (err) {
        console.error('JSON import failed:', err);
        showToast('无法解析这个 JSON。请确认它是本馆导出的备份。');
      } finally {
        dom.importJsonInput.value = '';
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function handleResetArchiveClick() {
    if (!state.isResetArmed) {
      state.isResetArmed = true;
      dom.btnResetArchive.textContent = '再点一次确认恢复';
      dom.btnResetArchive.classList.add('btn-danger-outline');
      clearTimeout(state.resetConfirmTimer);
      state.resetConfirmTimer = setTimeout(() => {
        state.isResetArmed = false;
        dom.btnResetArchive.textContent = '恢复开馆馆藏';
        dom.btnResetArchive.classList.remove('btn-danger-outline');
      }, 4200);
      return;
    }
    clearTimeout(state.resetConfirmTimer);
    state.isResetArmed = false;
    dom.btnResetArchive.textContent = '恢复开馆馆藏';
    dom.btnResetArchive.classList.remove('btn-danger-outline');
    state.exhibits = cloneDefaults();
    state.nextSequence = 7;
    const keep = new Set(state.exhibits.map((item) => item.id));
    state.favorites = state.favorites.filter((id) => keep.has(id));
    if (state.editingId) resetCeremonyForm();
    clearFilters();
    saveState();
    renderStats();
    renderCategoryTabs();
    renderInsights();
    renderSpotlight();
    showToast('已恢复 6 件开馆馆藏。');
  }

  function closeMobileNav() {
    dom.siteNav.classList.remove('is-open');
    dom.navToggle.setAttribute('aria-expanded', 'false');
    const label = dom.navToggle.querySelector('.sr-only');
    if (label) label.textContent = '打开菜单';
  }

  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop;
    dom.siteHeader.classList.toggle('is-scrolled', y > 8);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    dom.scrollProgress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    dom.backTop.classList.toggle('is-visible', y > 640);
  }

  function bindEvents() {
    dom.themeToggle.addEventListener('click', () => {
      state.theme = state.theme === 'night' ? 'day' : 'night';
      applyTheme();
      savePrefs();
    });

    dom.navToggle.addEventListener('click', () => {
      const open = !dom.siteNav.classList.contains('is-open');
      dom.siteNav.classList.toggle('is-open', open);
      dom.navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      const label = dom.navToggle.querySelector('.sr-only');
      if (label) label.textContent = open ? '关闭菜单' : '打开菜单';
    });
    dom.siteNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMobileNav));

    dom.heroWander.addEventListener('click', wander);
    dom.backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    window.addEventListener('scroll', onScroll, { passive: true });

    dom.searchInput.addEventListener('input', () => {
      state.searchQuery = dom.searchInput.value;
      dom.searchClear.hidden = state.searchQuery.length === 0;
      renderGallery();
    });
    dom.searchClear.addEventListener('click', () => {
      state.searchQuery = '';
      dom.searchInput.value = '';
      dom.searchClear.hidden = true;
      dom.searchInput.focus();
      renderGallery();
    });
    dom.clearFiltersBtn.addEventListener('click', clearFilters);

    dom.gallerySort.addEventListener('change', () => {
      state.sortKey = SORT_KEYS.includes(dom.gallerySort.value) ? dom.gallerySort.value : 'display';
      savePrefs();
      renderGallery();
    });
    dom.viewGridBtn.addEventListener('click', () => {
      state.viewMode = 'grid';
      savePrefs();
      syncViewToggle();
      renderGallery();
    });
    dom.viewTimelineBtn.addEventListener('click', () => {
      state.viewMode = 'timeline';
      savePrefs();
      syncViewToggle();
      renderGallery();
    });
    dom.favoritesOnlyBtn.addEventListener('click', () => {
      state.favoritesOnly = !state.favoritesOnly;
      syncFavoriteToggle();
      renderGallery();
    });

    dom.ceremonyStepper.addEventListener('click', (event) => {
      const button = event.target.closest('[data-step]');
      if (!button) return;
      goToStep(parseInt(button.dataset.step, 10));
    });
    dom.btnToStory.addEventListener('click', () => goToStep(2));
    dom.btnBackPhoto.addEventListener('click', () => goToStep(1));
    dom.btnToReview.addEventListener('click', () => goToStep(3));
    dom.btnBackStory.addEventListener('click', () => goToStep(2));
    dom.btnCancelEdit.addEventListener('click', () => {
      resetCeremonyForm();
      showToast('已取消修订。');
    });

    dom.modeIllustrationBtn.addEventListener('click', () => {
      state.mediaMode = 'illustration';
      syncMediaModeUI();
      renderSpecimenPreview();
    });
    dom.modeUploadBtn.addEventListener('click', () => {
      state.mediaMode = 'upload';
      syncMediaModeUI();
      renderSpecimenPreview();
    });

    dom.photoDropzone.addEventListener('click', () => dom.photoFileInput.click());
    dom.photoDropzone.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        dom.photoFileInput.click();
      }
    });
    dom.photoFileInput.addEventListener('change', (event) => {
      const file = event.target.files && event.target.files[0];
      if (file) handlePhotoUpload(file);
    });
    ['dragenter', 'dragover'].forEach((name) => {
      dom.photoDropzone.addEventListener(name, (event) => {
        event.preventDefault();
        dom.photoDropzone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach((name) => {
      dom.photoDropzone.addEventListener(name, (event) => {
        event.preventDefault();
        dom.photoDropzone.classList.remove('is-dragover');
      });
    });
    dom.photoDropzone.addEventListener('drop', (event) => {
      const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (file) handlePhotoUpload(file);
    });
    dom.btnClearPhoto.addEventListener('click', () => {
      state.uploadedPhotoDataUrl = null;
      dom.photoFileInput.value = '';
      dom.uploadStatusText.textContent = '已清除照片';
      dom.btnClearPhoto.hidden = true;
      renderSpecimenPreview();
    });

    dom.inputName.addEventListener('input', () => {
      dom.inputName.classList.remove('is-invalid');
      renderSpecimenPreview();
    });
    dom.inputCategory.addEventListener('change', () => {
      state.categoryTouched = true;
    });
    dom.inputStartYear.addEventListener('input', () => {
      dom.inputStartYear.classList.remove('is-invalid');
      updateDurationReadout();
    });
    dom.inputEndYear.addEventListener('input', () => {
      dom.inputEndYear.classList.remove('is-invalid');
      updateDurationReadout();
    });
    dom.inputHighlight.addEventListener('input', () => {
      dom.inputHighlight.classList.remove('is-invalid');
      updateCharCounts();
    });
    dom.inputEulogy.addEventListener('input', () => {
      dom.inputEulogy.classList.remove('is-invalid');
      updateCharCounts();
    });
    dom.retireForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (state.ceremonyStep < 3) {
        goToStep(state.ceremonyStep + 1);
        return;
      }
      commitExhibit();
    });

    dom.detailCloseBtn.addEventListener('click', () => closeModalElement(dom.detailModal));
    dom.detailModal.addEventListener('click', (event) => {
      if (event.target === dom.detailModal) closeModalElement(dom.detailModal);
    });
    dom.detailTributeBtn.addEventListener('click', handleTributeClick);
    dom.detailFavBtn.addEventListener('click', () => {
      if (state.activeDetailId) toggleFavorite(state.activeDetailId);
    });
    dom.detailCopyBtn.addEventListener('click', copyPlaque);
    dom.detailEditBtn.addEventListener('click', () => {
      const exhibit = state.exhibits.find((item) => item.id === state.activeDetailId);
      if (exhibit && !exhibit.isBuiltIn) startEditing(exhibit);
    });
    dom.detailTicketBtn.addEventListener('click', () => {
      const exhibit = state.exhibits.find((item) => item.id === state.activeDetailId);
      if (!exhibit) return;
      closeModalElement(dom.detailModal);
      setTimeout(() => openTicketModal(exhibit), 250);
    });
    dom.detailDeleteBtn.addEventListener('click', () => {
      dom.detailDeleteBtn.hidden = true;
      dom.detailDeleteConfirmBtn.hidden = false;
      dom.detailDeleteCancelBtn.hidden = false;
    });
    dom.detailDeleteCancelBtn.addEventListener('click', resetDeleteConfirmUI);
    dom.detailDeleteConfirmBtn.addEventListener('click', handleDeleteCustomExhibit);

    dom.ticketCloseBtn.addEventListener('click', () => closeModalElement(dom.ticketModal));
    dom.ticketBackBtn.addEventListener('click', () => closeModalElement(dom.ticketModal));
    dom.ticketModal.addEventListener('click', (event) => {
      if (event.target === dom.ticketModal) closeModalElement(dom.ticketModal);
    });
    dom.btnDownloadTicket.addEventListener('click', downloadCurrentTicket);

    dom.stampModal.addEventListener('click', (event) => {
      if (event.target === dom.stampModal) closeModalElement(dom.stampModal);
    });
    dom.stampOpenTicketBtn.addEventListener('click', () => {
      closeModalElement(dom.stampModal);
      if (state.lastRetiredExhibit) setTimeout(() => openTicketModal(state.lastRetiredExhibit), 250);
    });
    dom.stampViewGalleryBtn.addEventListener('click', () => {
      closeModalElement(dom.stampModal);
      const card = state.lastRetiredExhibit && document.getElementById(`exhibit-card-${state.lastRetiredExhibit.id}`);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else document.getElementById('gallery-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    dom.btnExportJson.addEventListener('click', handleExportJson);
    dom.btnImportJson.addEventListener('click', () => dom.importJsonInput.click());
    dom.importJsonInput.addEventListener('change', (event) => {
      const file = event.target.files && event.target.files[0];
      if (file) handleImportJsonFile(file);
    });
    dom.btnResetArchive.addEventListener('click', handleResetArchiveClick);

    document.addEventListener('paste', (event) => {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!event.clipboardData) return;
      const item = Array.from(event.clipboardData.items || []).find((entry) => entry.type.startsWith('image/'));
      if (!item) return;
      const file = item.getAsFile();
      if (!file) return;
      state.mediaMode = 'upload';
      syncMediaModeUI();
      if (state.ceremonyStep !== 1) goToStep(1);
      handlePhotoUpload(file);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (dom.siteNav.classList.contains('is-open')) closeMobileNav();
        else if (dom.ticketModal.classList.contains('is-open')) closeModalElement(dom.ticketModal);
        else if (dom.stampModal.classList.contains('is-open')) closeModalElement(dom.stampModal);
        else if (dom.detailModal.classList.contains('is-open')) closeModalElement(dom.detailModal);
        return;
      }
      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (anyModalOpen()) return;
        event.preventDefault();
        dom.searchInput.focus();
      }
    });

    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          document.querySelectorAll('.nav-link').forEach((link) => link.classList.remove('is-current'));
          const link = document.querySelector(`.site-nav a[href="#${entry.target.id}"]`);
          if (link) link.classList.add('is-current');
        });
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0.01 }
    );
    ['gallery-section', 'ceremony-section', 'archive-section'].forEach((id) => {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }

  function requireDom() {
    const missing = Object.entries(dom)
      .filter(([, el]) => !el)
      .map(([key]) => key);
    if (missing.length) {
      console.error('Missing museum nodes:', missing.join(', '));
      return false;
    }
    return true;
  }

  function init() {
    if (!requireDom()) return;
    loadPrefs();
    loadState();
    applyTheme();
    registerVisit();
    renderHeroDate();
    dom.gallerySort.value = state.sortKey;
    syncViewToggle();
    syncFavoriteToggle();
    initWorkbenchControls();
    renderStats();
    renderCategoryTabs();
    renderInsights();
    renderGallery();
    renderSpotlight();
    bindEvents();
    onScroll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
